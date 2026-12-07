"""Tax calculation and reference mapping rules for CBA Drawback (Suspensão & Isenção)."""
from __future__ import annotations
from typing import Any

# Reference active ACs from Looker Studio ("Atos Concessórios Vigentes")
CBA_VIGENTES_FALLBACK: set[str] = {
    "20240024028",
    "20240029038",
    "20250005697",
    "20250018560",
    "20260002526",
    "20260013145",
    "240012739",
    "250003147",
}

# Fallback NF (Mercado Interno) tax rules extracted from Looker Studio (tabela_drawback_notas)
# Used when BigQuery NF aliquots (PIS_PPIS, COFINS_PCOFINS, IPI_PIPI, ICMS_PICMS) are 0 or null.
NF_PIS_ACS = {"20200023080", "20240024028", "20250018560", "20260002526"}
NF_COFINS_ACS = {"20220031967", "20240024028", "20250018560", "20260002526"}
NF_IPI_BY_NCM: dict[str, float] = {
    "72029990": 0.0325,
    "28046900": 0.0260,
    "27131200": 0.0260,
}

# Non-maritime URF keywords/codes for AFRMM validation
NON_MARITIME_URF_KW = (
    "AEROPORTO",
    "FRONTEIRA",
    "RODOVI",
    "FERROVI",
    "POSTAL",
    "CORREIOS",
    "FOZ DO IGUACU",
    "URUGUAIANA",
    "CORUMBA",
)
NON_MARITIME_URF_CODES = {
    "0717700", "0817600", "0817700", "0917900", "1017800", "0917500", "1017500",
}
PORT_URF_CODES = {
    "0717600", "0727600", "0717800", "0817800", "1017700", "0417902", "0317902",
}


def norm_ncm(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).split(".")[0].strip()
    digits = "".join(ch for ch in s if ch.isdigit())
    return digits.zfill(8) if digits else ""


def norm_ac(val: Any) -> str:
    s = str(val or "").split(".")[0].strip()
    return s


def calc_impo_taxes(row: dict[str, Any]) -> dict[str, Any]:
    """Calculate import taxes matching CBA Looker Studio (tabela_drawback_importação) formulas."""
    va = float(row.get("VALOR_BASE_CALCULO_II") or 0.0)
    frete_merc = float(row.get("VALOR_FRETE_RS_MERCADORIA") or 0.0)
    frete_di = float(row.get("VALOR_FRETE_RS") or 0.0)
    frete = frete_merc if frete_merc > 0 else frete_di
    siscomex = float(row.get("VALOR_TAXA_SISCOMEX_ITEM") or 0.0)

    aliq_ii = float(row.get("ALIQUOTA_II") or 0.0) / 100.0
    aliq_ipi = float(row.get("ALIQUOTA_IPI") or 0.0) / 100.0
    aliq_pis = float(row.get("ALIQUOTA_PIS") or 0.0) / 100.0
    aliq_cofins = float(row.get("ALIQUOTA_COFINS") or 0.0) / 100.0
    bq_icms = float(row.get("ICMS_ALIQUOTA") or 0.0) / 100.0
    aliq_icms = bq_icms

    ii = va * aliq_ii
    ipi = (va + ii) * aliq_ipi
    pis = va * aliq_pis
    cofins = va * aliq_cofins

    # AFRMM: Looker uses VALOR_FRETE_RS_MERCADORIA * (AFRMM_ALIQUOTA / 100),
    # with maritime modal guard when AFRMM_ALIQUOTA is populated on non-maritime URF.
    via = str(row.get("VIA_TRANSPORTE") or "").strip().upper()
    urf_ent_cod = str(row.get("URF_ENTRADA") or "").split(".")[0].strip().zfill(7) if row.get("URF_ENTRADA") else ""
    urf_desp_cod = str(row.get("URF_DESPACHO") or "").split(".")[0].strip().zfill(7) if row.get("URF_DESPACHO") else ""
    urf_ent = str(row.get("URF_ENTRADA_NOME") or "").strip().upper()
    urf_desp = str(row.get("URF_DESPACHO_NOME") or "").strip().upper()
    bq_afrmm = float(row.get("AFRMM_ALIQUOTA") or 0.0) / 100.0

    maritime_via = via in ("1", "01", "2", "02", "3", "03") or any(
        k in via for k in ("MARIT", "MARÍT", "AQUAV", "FLUV", "LACUST")
    )
    non_maritime_via = bool(via) and not maritime_via
    entry_is_port = ("PORTO" in urf_ent and "AEROPORTO" not in urf_ent) or urf_ent_cod in PORT_URF_CODES
    is_non_maritime = (
        non_maritime_via
        or (
            not maritime_via
            and not entry_is_port
            and (
                any(k in urf_ent for k in NON_MARITIME_URF_KW)
                or any(k in urf_desp for k in NON_MARITIME_URF_KW)
                or urf_ent_cod in NON_MARITIME_URF_CODES
                or urf_desp_cod in NON_MARITIME_URF_CODES
            )
        )
    )
    aliq_afrmm = 0.0 if is_non_maritime else bq_afrmm
    afrmm = frete * aliq_afrmm

    # Base ICMS (Looker formula: (VA + II + IPI + PIS + COFINS + AFRMM + SISCOMEX) / (1 - aliq_icms))
    base_sem_db = (
        (va + ii + ipi + pis + cofins + afrmm + siscomex) / (1.0 - aliq_icms)
        if 0.0 < aliq_icms < 1.0
        else 0.0
    )
    icms_sem_db = base_sem_db * aliq_icms
    base_com_db = (va / (1.0 - aliq_icms)) if 0.0 < aliq_icms < 1.0 else 0.0
    icms_com_db = base_com_db * aliq_icms
    dif_icms = max(0.0, icms_sem_db - icms_com_db)

    saving = ii + afrmm
    cash = ipi + pis + cofins

    issues: list[str] = []
    if va > 0 and aliq_pis == 0 and aliq_cofins == 0:
        issues.append("Alíquotas PIS/COFINS zeradas na origem")
    if va > 0 and aliq_icms == 0:
        issues.append("ICMS_ALIQUOTA zerada/nula na origem")
    if frete_di > 0 and frete_merc > 0 and abs(frete_di - frete_merc) > 1.0:
        issues.append(f"Frete DI ({frete_di:,.2f}) != Frete Mercadoria ({frete_merc:,.2f})")

    return {
        "ii": round(ii, 2),
        "ipi": round(ipi, 2),
        "pis": round(pis, 2),
        "cofins": round(cofins, 2),
        "afrmm": round(afrmm, 2),
        "icms": round(dif_icms, 2),
        "saving": round(saving, 2),
        "cash": round(cash, 2),
        "aliq_ii": round(aliq_ii * 100, 2),
        "aliq_ipi": round(aliq_ipi * 100, 2),
        "aliq_pis": round(aliq_pis * 100, 2),
        "aliq_cofins": round(aliq_cofins * 100, 2),
        "aliq_icms": round(aliq_icms * 100, 2),
        "frete": round(frete, 2),
        "siscomex": round(siscomex, 2),
        "base_icms_sem_db": round(base_sem_db, 2),
        "icms_sem_db": round(icms_sem_db, 2),
        "base_icms_com_db": round(base_com_db, 2),
        "icms_com_db": round(icms_com_db, 2),
        "issues": issues,
    }


def calc_mi_taxes(row: dict[str, Any]) -> dict[str, Any]:
    """Calculate domestic (Mercado Interno) taxes matching CBA Looker Studio rules."""
    ac = norm_ac(row.get("ac") or row.get("NUMERO_DRAWBACK"))
    ncm = norm_ncm(row.get("NRO_NCM") or row.get("ncm"))
    valor_nf = float(row.get("VALOR_TOTAL_NF") or row.get("VALOR_RS") or 0.0)

    aliq_ipi = float(row.get("IPI_PIPI") or 0.0) / 100.0
    if aliq_ipi == 0.0 and ncm in NF_IPI_BY_NCM:
        if ac == "20260002526" or ncm == "72029990":
            aliq_ipi = NF_IPI_BY_NCM[ncm]

    aliq_pis = float(row.get("PIS_PPIS") or 0.0) / 100.0
    if aliq_pis == 0.0 and (ac in NF_PIS_ACS or valor_nf > 0):
        # Standard non-cumulative PIS for CBA domestic drawback
        aliq_pis = 0.0165 if ac in NF_PIS_ACS or not row.get("PIS_PPIS") else 0.0

    aliq_cofins = float(row.get("COFINS_PCOFINS") or 0.0) / 100.0
    if aliq_cofins == 0.0 and (ac in NF_COFINS_ACS or valor_nf > 0):
        aliq_cofins = 0.076 if ac in NF_COFINS_ACS or not row.get("COFINS_PCOFINS") else 0.0

    aliq_icms = float(row.get("ICMS_PICMS") or 0.0) / 100.0
    if aliq_icms == 0.0:
        aliq_icms = 0.12

    raw_icms_nf = row.get("ICMS_VICMS")
    icms_nf = float(raw_icms_nf) if raw_icms_nf is not None and float(raw_icms_nf) > 0 else (valor_nf * aliq_icms)

    # Looker formula: Base = VALOR_TOTAL_NF / (1 - PIS - COFINS - ICMS) for ICMS estimation,
    # while standard federal tax base is (VALOR_TOTAL_NF - ICMS) or VALOR_TOTAL_NF.
    denom = 1.0 - aliq_pis - aliq_cofins - aliq_icms
    base_looker = (valor_nf / denom) if denom > 0.05 else valor_nf
    base_pis_cofins = max(0.0, valor_nf - icms_nf)

    ipi = float(row.get("IPI_VIPI") or 0.0) or (valor_nf * aliq_ipi)
    pis = float(row.get("PIS_VPIS") or 0.0) or (base_pis_cofins * aliq_pis)
    cofins = float(row.get("COFINS_VCOFINS") or 0.0) or (base_pis_cofins * aliq_cofins)

    base_icms_sem_db = base_looker
    icms_sem_db = base_icms_sem_db * aliq_icms
    icms_com_db = valor_nf * aliq_icms
    dif_icms = max(0.0, icms_sem_db - icms_com_db)

    cash = ipi + pis + cofins

    return {
        "ii": 0.0,
        "ipi": round(ipi, 2),
        "pis": round(pis, 2),
        "cofins": round(cofins, 2),
        "afrmm": 0.0,
        "icms": round(dif_icms, 2),
        "saving": 0.0,
        "cash": round(cash, 2),
        "aliq_ipi": round(aliq_ipi * 100, 2),
        "aliq_pis": round(aliq_pis * 100, 2),
        "aliq_cofins": round(aliq_cofins * 100, 2),
        "aliq_icms": round(aliq_icms * 100, 2),
        "base_pis_cofins": round(base_pis_cofins, 2),
        "base_icms_sem_db": round(base_icms_sem_db, 2),
        "icms_sem_db": round(icms_sem_db, 2),
        "base_icms_com_db": round(valor_nf, 2),
        "icms_com_db": round(icms_com_db, 2),
    }
