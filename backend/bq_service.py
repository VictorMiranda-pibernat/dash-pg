"""BigQuery data loader for CBA Drawback (Suspensão & Isenção) with TTL cache and CLI fallback."""
from __future__ import annotations
from datetime import date, datetime, timezone
import io
import json
import os
import re
import subprocess
import threading
import time
from pathlib import Path
from typing import Any

from tax_rules import (
    CBA_ACS,
    CBA_VIGENTES_FALLBACK,
    calc_impo_taxes,
    calc_mi_taxes,
    norm_ac,
    norm_ncm,
)

PROJECT_ID = "warehouse-pibernat"
DATASET = "Sesiom_Drawback_Novo"
CACHE_TTL_SECONDS = 5 * 3600  # 5 horas
GSHEET_CBA_NF_ID = "14MY9IOUHkJ7_1XWFPCqcc8SgEI08mpRJykquVAsswPo"
GSHEET_CBA_NF_EXPORT_URL = f"https://docs.google.com/spreadsheets/d/{GSHEET_CBA_NF_ID}/export?format=xlsx"


def _num(v: Any) -> float:
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    try:
        return float(v) if v is not None and str(v).strip() != "" else 0.0
    except ValueError:
        return 0.0


def _norm_modalidade(v: Any) -> str:
    s = str(v or "").strip().upper()
    if "SUSP" in s:
        return "SUSPENSÃO"
    if "ISEN" in s:
        return "ISENÇÃO"
    return s or "N/D"


def _norm_procedencia(v: Any) -> str:
    s = str(v or "").strip().upper()
    if "EXPORT" in s:
        return "EXPORTAÇÃO"
    if "IMP" in s:
        return "IMPORTAÇÃO"
    if "MERC" in s or "NAC" in s:
        return "MERCADO INTERNO"
    return s


def _build_planta(row: dict[str, Any]) -> str:
    cidade = str(row.get("CLIENTE_CIDADE") or "").strip()
    cliente = str(row.get("CLIENTE") or "").strip()
    if cidade:
        return f"CBA - {cidade.title()}"
    if cliente:
        return cliente
    return "CBA"


def _norm_nf(v: Any) -> str:
    s = str(v or "").strip()
    if s.endswith(".0"):
        s = s[:-2]
    return re.sub(r"\s*-\s*", "-", s)


def _base_nf(s: str) -> str:
    return re.sub(r"-\d+$", "", _norm_nf(s))


def _parse_money(v: Any) -> float:
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    s = str(v or "").replace("R$", "").replace("$", "").strip()
    if not s or s == "-":
        return 0.0
    if "," in s:
        s = s.replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return 0.0


def _parse_rate_pct(v: Any) -> float:
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        val = float(v)
        return round(val * 100.0, 2) if val <= 1.0 else round(val, 2)
    s = str(v or "").replace("%", "").strip().replace(",", ".")
    try:
        val = float(s)
        return round(val * 100.0, 2) if val <= 1.0 else round(val, 2)
    except ValueError:
        return 0.0


def _parse_date_iso(v: Any) -> str:
    if isinstance(v, datetime):
        return v.strftime("%Y-%m-%d")
    s = str(v or "").strip()
    if not s:
        return ""
    if re.match(r"^\d{4}-\d{2}-\d{2}", s):
        return s[:10]
    m = re.match(r"^(\d{2})/(\d{2})/(\d{4})", s)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    return s[:10]


def _download_cba_nf_xlsx() -> bytes:
    """Download 'CBA - Notas Fiscais Vinculadas' via Drive API, public export, or local snapshot."""
    import requests

    # 1) Try authenticated Google Drive export (works on Cloud Run when shared with SA)
    try:
        import google.auth
        from google.auth.transport.requests import AuthorizedSession

        creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/drive.readonly"])
        authed = AuthorizedSession(creds)
        resp = authed.get(
            f"https://www.googleapis.com/drive/v3/files/{GSHEET_CBA_NF_ID}/export",
            params={"mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
            timeout=30,
        )
        if resp.status_code == 200 and resp.content[:2] == b"PK":
            return resp.content
    except Exception:
        pass

    # 2) Try public Google Sheets export URL
    try:
        resp = requests.get(GSHEET_CBA_NF_EXPORT_URL, timeout=30, allow_redirects=True)
        if resp.status_code == 200 and resp.content[:2] == b"PK":
            return resp.content
    except Exception:
        pass

    # 3) Fallback to bundled snapshot
    snapshot = Path(__file__).resolve().parent / "cba_nf_snapshot.xlsx"
    if snapshot.exists():
        return snapshot.read_bytes()
    raise RuntimeError("Could not load CBA Notas Fiscais Vinculadas spreadsheet")


def _fetch_cba_gsheet_nf(
    item_lookup: dict[tuple[str, int], dict[str, Any]],
    ac_items: list[dict[str, Any]],
    ac_meta: dict[str, dict[str, Any]],
    sesiom_nf_rows: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], set[tuple[str, str]], dict[str, Any]]:
    """Read audited NFs from 'CBA - Notas Fiscais Vinculadas' and reconcile with Sesiom BQ."""
    import openpyxl

    content = _download_cba_nf_xlsx()
    wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)

    # Index Sesiom NFs by (ac, base_nf) to inherit item/emissor when blank in sheet
    sesiom_by_nf: dict[tuple[str, str], dict[str, Any]] = {}
    for r in sesiom_nf_rows:
        nf_n = _norm_nf(r.get("numero_nf"))
        if nf_n:
            sesiom_by_nf.setdefault((r["ac"], _base_nf(nf_n)), r)

    # Index AC items by (ac, ncm) as secondary fallback when ITEM DO AC is blank
    item_by_ac_ncm: dict[tuple[str, str], dict[str, Any]] = {}
    for it in ac_items:
        item_by_ac_ncm.setdefault((it["ac"], it["ncm_str"]), it)

    sheet_rows: list[dict[str, Any]] = []
    sheet_keys: set[tuple[str, str]] = set()
    replaced_from_sesiom = 0

    for sheet_name in wb.sheetnames:
        m_ac = re.search(r"\d{9,11}", sheet_name)
        if not m_ac:
            continue
        ac = m_ac.group(0)
        if ac not in CBA_ACS:
            continue
        ws = wb[sheet_name]
        am = ac_meta.get(ac, {})
        for idx, r in enumerate(ws.iter_rows(values_only=True)):
            if idx == 0 or not r or len(r) < 13 or r[2] is None:
                continue
            nf_norm = _norm_nf(r[2])
            if not nf_norm:
                continue
            bnf = _base_nf(nf_norm)
            ncm = norm_ncm(r[1])
            bq_match = sesiom_by_nf.get((ac, bnf))

            nro_item = 0
            if r[0] is not None and str(r[0]).strip() != "":
                try:
                    nro_item = int(float(r[0]))
                except Exception:
                    nro_item = 0
            if nro_item == 0 and bq_match:
                nro_item = int(bq_match.get("nro_item") or 0)
            if nro_item == 0 and (ac, ncm) in item_by_ac_ncm:
                nro_item = int(item_by_ac_ncm[(ac, ncm)]["nro_item"])

            meta = item_lookup.get((ac, nro_item), {}) or item_by_ac_ncm.get((ac, ncm), {})
            insumo = meta.get("insumo") or str(r[12] or r[9] or "").strip()

            unid_nf = str(r[7] or "KG").strip().upper()
            unid_ac = str(meta.get("UNID_ESTAT") or "KG").strip().upper()
            qtd_nf = _parse_money(r[6])
            valor_rs = _parse_money(r[8])
            valor_usd = _parse_money(r[10])
            if unid_nf in ("T", "TN", "TO", "TL", "TON", "TONELADA") and unid_ac == "KG":
                if qtd_nf > 0 and (valor_rs <= 0 or (valor_rs / qtd_nf) >= 100.0):
                    qtd_nf *= 1000.0
                unid_nf = "KG"
            elif "QUILO" in unid_nf:
                unid_nf = "KG"

            aliq_ipi = _parse_rate_pct(r[13] if len(r) > 13 else 0)
            ipi = _parse_money(r[14] if len(r) > 14 else 0)
            aliq_pis = _parse_rate_pct(r[15] if len(r) > 15 else 0)
            pis = _parse_money(r[16] if len(r) > 16 else 0)
            aliq_cofins = _parse_rate_pct(r[17] if len(r) > 17 else 0)
            cofins = _parse_money(r[18] if len(r) > 18 else 0)
            aliq_icms = _parse_rate_pct(r[19] if len(r) > 19 else 0)
            base_va = _parse_money(r[11] if len(r) > 11 else 0)
            base_icms_sem_db = _parse_money(r[20] if len(r) > 20 else 0)
            icms_sem_db = _parse_money(r[21] if len(r) > 21 else 0)
            base_icms_com_db = _parse_money(r[22] if len(r) > 22 else 0) or base_va or valor_rs
            icms_com_db = _parse_money(r[23] if len(r) > 23 else 0)
            dif_icms = _parse_money(r[24] if len(r) > 24 else 0)
            cash = round(ipi + pis + cofins, 2)

            if bq_match:
                replaced_from_sesiom += 1
            sheet_keys.add((ac, bnf))

            sheet_rows.append({
                "ac": ac,
                "planta": am.get("planta") or (bq_match.get("planta") if bq_match else "CBA"),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": meta.get("ncm_str") or ncm,
                "insumo": insumo,
                "numero_nf": nf_norm,
                "data_emissao": _parse_date_iso(r[5]) or (bq_match.get("data_emissao", "") if bq_match else ""),
                "emissor": str(r[3] or (bq_match.get("emissor", "") if bq_match else "")).strip(),
                "unidade": unid_nf,
                "qtd_realizada": round(qtd_nf, 2),
                "valor_rs": round(valor_rs, 2),
                "valor_usd": round(valor_usd, 2),
                "ii": 0.0,
                "ipi": round(ipi, 2),
                "pis": round(pis, 2),
                "cofins": round(cofins, 2),
                "afrmm": 0.0,
                "icms": round(dif_icms, 2),
                "saving": 0.0,
                "cash": round(cash, 2),
                "aliq_ipi": aliq_ipi,
                "aliq_pis": aliq_pis,
                "aliq_cofins": aliq_cofins,
                "aliq_icms": aliq_icms,
                "base_pis_cofins": round(base_va, 2),
                "base_icms_sem_db": round(base_icms_sem_db, 2),
                "icms_sem_db": round(icms_sem_db, 2),
                "base_icms_com_db": round(base_icms_com_db, 2),
                "icms_com_db": round(icms_com_db, 2),
                "fonte": "Planilha + Sesiom" if bq_match else "Planilha Complementar",
            })

    wb.close()
    sync_info = {
        "total_planilha": len(sheet_rows),
        "conciliadas_sesiom": replaced_from_sesiom,
        "complementares": len(sheet_rows) - replaced_from_sesiom,
    }
    return sheet_rows, sheet_keys, sync_info


def _run_bq_sql(sql: str) -> list[dict[str, Any]]:
    """Run SQL against BigQuery via python client or bq CLI fallback."""
    cert_path = r"C:\Users\marceloe\AppData\Roaming\gcloud\windows_root_ca_bundle.pem"
    if os.path.exists(cert_path):
        os.environ.setdefault("REQUESTS_CA_BUNDLE", cert_path)
        os.environ.setdefault("SSL_CERT_FILE", cert_path)
    try:
        from google.cloud import bigquery

        job_project = os.environ.get("BQ_JOB_PROJECT", "qualidade-poc")
        client = bigquery.Client(project=job_project)
        job = client.query(sql)
        return [dict(row.items()) for row in job.result()]
    except Exception:
        env = os.environ.copy()
        env["CLOUDSDK_METRICS_ENVIRONMENT"] = "datacloud.antigravity"
        proc = subprocess.run(
            [
                "bq",
                "--quiet",
                "query",
                f"--project_id={PROJECT_ID}",
                "--use_legacy_sql=false",
                "--label",
                "datacloud:antigravity",
                "--format=json",
                "--max_rows=100000",
            ],
            input=sql,
            text=True,
            capture_output=True,
            env=env,
            shell=True,
            check=True,
        )
        out = proc.stdout.strip()
        return json.loads(out) if out else []


class CbaRepository:
    def __init__(self, workspace_dir: Path):
        self.workspace_dir = workspace_dir
        self._cache: dict[str, Any] = {}
        self._last_fetch: float = 0.0
        self._last_updated_iso: str = ""
        self._lock = threading.Lock()

    def _ensure_loaded(self, force: bool = False) -> None:
        now = time.time()
        if not force and self._cache and (now - self._last_fetch) < CACHE_TTL_SECONDS:
            return

        with self._lock:
            now = time.time()
            if not force and self._cache and (now - self._last_fetch) < CACHE_TTL_SECONDS:
                return
            try:
                self._fetch_from_bq()
                self._last_fetch = time.time()
                self._last_updated_iso = datetime.now(timezone.utc).isoformat()
            except Exception:
                if self._cache:
                    return
                raise

    def _fetch_from_bq(self) -> None:
        acs_in = ", ".join(f"'{a}'" for a in CBA_ACS)

        sql_ac = f"""
        SELECT CAST(NUMERO_DRAWBACK AS STRING) AS ac,
               CLIENTE, CLIENTE_CIDADE, CLIENTE_CNPJ, TIPO, MODALIDADE, SITUACAO,
               CAST(DATA_ABERTURA AS STRING) AS data_abertura,
               CAST(DATA_VENCIMENTO AS STRING) AS data_vencimento,
               CAST(NRO_ITEM AS INT64) AS nro_item,
               CODIGO, DESCRICAO, NOME_COMERCIAL,
               CAST(NCM_CODIGO AS STRING) AS ncm,
               PROCEDENCIA, UNID_ESTAT, QUANTIDADE, VALOR, INDICE_TOTAL
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback`
        WHERE CAST(NUMERO_DRAWBACK AS STRING) IN ({acs_in})
        """

        sql_imp = f"""
        SELECT CAST(NUMERO_DRAWBACK AS STRING) AS ac,
               CLIENTE, CLIENTE_CNPJ,
               CAST(NRO_ITEM AS INT64) AS nro_item,
               CAST(NCM_CODIGO AS STRING) AS ncm,
               NRO_DECLARACAO, NRO_ADICAO, SEQUENCIA_PRODUTO,
               CAST(DATA_DECLARACAO AS STRING) AS data_declaracao,
               CAST(DATA_DESEMBARACO AS STRING) AS data_desembaraco,
               NRO_LI, SITUACAO_DI, ITEM_UNID_ESTATISTICA,
               QUANTIDADE_AUTORIZADA, ITEM_PESO_LIQUIDO, LI_QTD_ESTATISTICA,
               ITEM_VMLE_USS, LI_VMLE_USS,
               VALOR_BASE_CALCULO_II, VALOR_FRETE_RS, VALOR_FRETE_RS_MERCADORIA,
               VALOR_TAXA_SISCOMEX_ITEM,
               ALIQUOTA_II, ALIQUOTA_IPI, ALIQUOTA_PIS, ALIQUOTA_COFINS,
               AFRMM_ALIQUOTA, ICMS_ALIQUOTA, NOME_COMERCIAL,
               VIA_TRANSPORTE, URF_ENTRADA, URF_ENTRADA_NOME, URF_DESPACHO, URF_DESPACHO_NOME
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback_imp`
        WHERE CAST(NUMERO_DRAWBACK AS STRING) IN ({acs_in})
        """

        sql_nf = f"""
        SELECT CAST(NUMERO_DRAWBACK AS STRING) AS ac,
               CLIENTE, CLIENTE_CNPJ,
               CAST(NRO_ITEM AS INT64) AS nro_item,
               CAST(NRO_NCM AS STRING) AS ncm,
               NUMERO_NF, CAST(DATA_EMISSAO AS STRING) AS data_emissao,
               EMISSOR, ITEM, CHAVE_NFE, UNME_ESTATISTICA, UNME_COMERCIALIZADA,
               QUANTIDADE_ESTATISTICA, QUANTIDADE_COMERCIALIZADA,
               PESO_LIQUIDO, PESO_LIQUIDO_NF,
               VALOR_RS, VALOR_TOTAL_NF, VALOR_USS,
               ICMS_PICMS, ICMS_VICMS, IPI_PIPI, IPI_VIPI,
               PIS_PPIS, PIS_VPIS, COFINS_PCOFINS, COFINS_VCOFINS
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback_nf`
        WHERE CAST(NUMERO_DRAWBACK AS STRING) IN ({acs_in})
        """

        sql_resumo_imp = f"""
        SELECT CAST(NUMERO_DRAWBACK AS STRING) AS ac,
               CLIENTE, CLIENTE_CNPJ,
               CAST(NRO_ITEM_IMP AS INT64) AS nro_item,
               NRO_DECLARACAO, NRO_ADICAO, SEQUENCIA_PRODUTO,
               PRODUTO, NCMS_CODIGO_IMP, UNIDADE_INSUMO,
               CAST(DATA_DESEMBARACO AS STRING) AS data_desembaraco,
               QUANTIDADE_INSUMO, QUANTIDADE_EST_EXP
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback_resumo_imp`
        WHERE CAST(NUMERO_DRAWBACK AS STRING) IN ({acs_in})
        """

        sql_resumo_exp = f"""
        SELECT CAST(NUMERO_DRAWBACK AS STRING) AS ac,
               CLIENTE, CLIENTE_CNPJ,
               CAST(ITEM_ATO_CONCESSORIO AS INT64) AS nro_item,
               REFERENCIA_EXP, NCM_CODIGO, NRO_DUE,
               CAST(DATA_REGISTRO AS STRING) AS data_registro,
               CAST(DATA_EMBARQUE AS STRING) AS data_embarque,
               SITUACAO_DUE, CODIGO,
               QUANTIDADE_ESTATISTICA, QUANTIDADE_COMPROVADA,
               VALOR, VALOR_COMPROVADO
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback_resumo_exp`
        WHERE CAST(NUMERO_DRAWBACK AS STRING) IN ({acs_in})
        """

        sql_nac = f"""
        SELECT CAST(CAST(ATO_CONCESSORIO AS INT64) AS STRING) AS ac,
               CLIENTE, CLIENTE_CNPJ,
               SAFE_CAST(NRO_ITEM AS INT64) AS nro_item,
               NRO_DI AS NRO_DECLARACAO, NRO_ADICAO,
               CAST(DATA_DESEMBARACO AS STRING) AS data_desembaraco,
               NCM AS NCM_CODIGO, INSUMO AS NOME_COMERCIAL,
               QTD_A_NACIONALIZAR,
               BENEFICIO_II, BENEFICIO_IPI, BENEFICIO_PIS, BENEFICIO_COFINS, BENEFICIO_AFRMM, BENEFICIO_ICMS,
               JUROS_MORA_VLR_II, JUROS_MORA_VLR_IPI, JUROS_MORA_VLR_PIS, JUROS_MORA_VLR_COFINS, JUROS_MORA_VLR_AFRMM, JUROS_MORA_VLR_ICMS,
               MULTA_MORA_VLR_II, MULTA_MORA_VLR_IPI, MULTA_MORA_VLR_PIS, MULTA_MORA_VLR_COFINS, MULTA_MORA_VLR_AFRMM, MULTA_MORA_VLR_ICMS
        FROM `{PROJECT_ID}.{DATASET}.powerbi_pbt_drawback_nacionalizacao`
        WHERE CAST(CAST(ATO_CONCESSORIO AS INT64) AS STRING) IN ({acs_in})
        """

        raw_ac_items = _run_bq_sql(sql_ac)
        raw_imp = _run_bq_sql(sql_imp)
        raw_nf = _run_bq_sql(sql_nf)
        raw_res_imp = _run_bq_sql(sql_resumo_imp)
        raw_res_exp = _run_bq_sql(sql_resumo_exp)
        raw_nac = _run_bq_sql(sql_nac)

        today_iso = date.today().isoformat()
        ac_meta: dict[str, dict[str, Any]] = {}
        item_lookup: dict[tuple[str, int], dict[str, Any]] = {}
        ac_items: list[dict[str, Any]] = []
        ac_expo_items: list[dict[str, Any]] = []

        imp_item_keys = {(norm_ac(r["ac"]), int(float(r["nro_item"] or 0))) for r in raw_imp}
        nf_item_keys = {(norm_ac(r["ac"]), int(float(r["nro_item"] or 0))) for r in raw_nf}

        for r in raw_ac_items:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            ncm = norm_ncm(r.get("ncm"))
            modalidade = _norm_modalidade(r.get("MODALIDADE"))
            situacao = str(r.get("SITUACAO") or "").strip().upper()
            data_vc = str(r.get("data_vencimento") or "")[:10]
            is_vigente = (
                ac in CBA_VIGENTES_FALLBACK
                or ("BAIX" not in situacao and "ENCERR" not in situacao and "CANC" not in situacao and (not data_vc or data_vc >= today_iso))
            )
            vigencia = "Vigente" if is_vigente else "Baixado"
            planta = _build_planta(r)
            insumo = str(r.get("NOME_COMERCIAL") or r.get("DESCRICAO") or "").strip()
            proc_raw = _norm_procedencia(r.get("PROCEDENCIA"))

            if ac not in ac_meta:
                ac_meta[ac] = {
                    "ac": ac,
                    "planta": planta,
                    "modalidade": modalidade,
                    "situacao": situacao or "DEFERIDO",
                    "vigencia": vigencia,
                    "tipo": str(r.get("TIPO") or "COMUM").strip(),
                    "data_abertura": str(r.get("data_abertura") or "")[:10],
                    "data_vencimento": data_vc,
                    "indice_total": _num(r.get("INDICE_TOTAL")),
                }

            if proc_raw == "EXPORTAÇÃO":
                ac_expo_items.append({
                    "ac": ac,
                    "planta": planta,
                    "modalidade": modalidade,
                    "vigencia": vigencia,
                    "situacao": situacao,
                    "nro_item": nro_item,
                    "ncm_str": ncm,
                    "insumo": insumo,
                    "codigo": str(r.get("CODIGO") or "").strip(),
                    "UNID_ESTAT": str(r.get("UNID_ESTAT") or "KG").strip().upper(),
                    "quantidade": _num(r.get("QUANTIDADE")),
                    "valor_usd": _num(r.get("VALOR")),
                })
                continue

            has_imp = (ac, nro_item) in imp_item_keys
            has_nf = (ac, nro_item) in nf_item_keys
            if has_imp and has_nf:
                proc = "NACIONAL / IMPORTADO"
            elif has_imp or proc_raw == "IMPORTAÇÃO":
                proc = "IMPORTADO"
            else:
                proc = "NACIONAL"

            item_obj = {
                **r,
                "ac": ac,
                "planta": planta,
                "modalidade": modalidade,
                "vigencia": vigencia,
                "situacao": situacao,
                "nro_item": nro_item,
                "ncm_str": ncm,
                "insumo": insumo,
                "procedencia": proc,
                "quantidade": _num(r.get("QUANTIDADE")),
                "valor_usd": _num(r.get("VALOR")),
            }
            ac_items.append(item_obj)
            item_lookup[(ac, nro_item)] = item_obj

        # Enrich Importação
        enriched_imp: list[dict[str, Any]] = []
        for r in raw_imp:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            ncm = norm_ncm(r.get("ncm"))
            meta = item_lookup.get((ac, nro_item), {})
            am = ac_meta.get(ac, {})
            insumo = meta.get("insumo") or str(r.get("NOME_COMERCIAL") or "").strip()
            taxes = calc_impo_taxes({**r, "NCM_CODIGO": ncm, "INSUMO": insumo})
            qtd_item = _num(r.get("ITEM_PESO_LIQUIDO") or r.get("LI_QTD_ESTATISTICA") or r.get("QUANTIDADE_AUTORIZADA"))
            usd_item = _num(r.get("ITEM_VMLE_USS") or r.get("LI_VMLE_USS"))
            enriched_imp.append({
                "ac": ac,
                "planta": am.get("planta") or _build_planta(r),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": ncm,
                "insumo": insumo,
                "nro_declaracao": str(r.get("NRO_DECLARACAO") or ""),
                "nro_adicao": r.get("NRO_ADICAO") or "",
                "nro_li": str(r.get("NRO_LI") or "").split(".")[0] if r.get("NRO_LI") else "",
                "data_desembaraco": str(r.get("data_desembaraco") or r.get("data_declaracao") or "")[:10],
                "unidade": str(r.get("ITEM_UNID_ESTATISTICA") or meta.get("UNID_ESTAT") or "KG").strip().upper(),
                "qtd_realizada": round(qtd_item, 2),
                "qtd_autorizada_di": round(_num(r.get("QUANTIDADE_AUTORIZADA")), 2),
                "valor_usd": round(usd_item, 2),
                "valor_aduaneiro": round(_num(r.get("VALOR_BASE_CALCULO_II")), 2),
                "fonte": "Sesiom (BQ)",
                **taxes,
            })

        # Enrich Mercado Interno (NFs)
        enriched_nf: list[dict[str, Any]] = []
        for r in raw_nf:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            ncm = norm_ncm(r.get("ncm"))
            meta = item_lookup.get((ac, nro_item), {})
            am = ac_meta.get(ac, {})
            insumo = meta.get("insumo") or str(r.get("ITEM") or "").strip()
            unid_nf = str(r.get("UNME_ESTATISTICA") or r.get("UNME_COMERCIALIZADA") or "KG").strip().upper()
            unid_ac = str(meta.get("UNID_ESTAT") or "KG").strip().upper()
            qtd_nf = _num(r.get("QUANTIDADE_ESTATISTICA") or r.get("QUANTIDADE_COMERCIALIZADA") or r.get("PESO_LIQUIDO"))
            # Looker rule: convert TO/TON/T/UN to KG (* 1000) when AC item is in KG
            if unid_nf in ("T", "TN", "TO", "TL", "TON", "TONELADA") and unid_ac == "KG":
                qtd_nf *= 1000.0
                unid_nf = "KG"
            valor_rs = _num(r.get("VALOR_TOTAL_NF") or r.get("VALOR_RS"))
            taxes = calc_mi_taxes({**r, "ac": ac, "NRO_NCM": ncm, "VALOR_TOTAL_NF": valor_rs})
            enriched_nf.append({
                "ac": ac,
                "planta": am.get("planta") or _build_planta(r),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": ncm,
                "insumo": insumo,
                "numero_nf": str(r.get("NUMERO_NF") or ""),
                "data_emissao": str(r.get("data_emissao") or "")[:10],
                "emissor": str(r.get("EMISSOR") or ""),
                "unidade": unid_nf,
                "qtd_realizada": round(qtd_nf, 2),
                "valor_rs": round(valor_rs, 2),
                "valor_usd": round(_num(r.get("VALOR_USS")), 2),
                "fonte": "Sesiom (BQ)",
                **taxes,
            })

        # Reconcile/complement NFs with Google Sheet 'CBA - Notas Fiscais Vinculadas'
        nf_sync_info: dict[str, Any] = {"total_planilha": 0, "conciliadas_sesiom": 0, "complementares": 0}
        try:
            gs_nf_rows, gs_keys, nf_sync_info = _fetch_cba_gsheet_nf(
                item_lookup, ac_items, ac_meta, enriched_nf
            )
            if gs_nf_rows:
                enriched_nf = [
                    r for r in enriched_nf
                    if (r["ac"], _base_nf(_norm_nf(r.get("numero_nf")))) not in gs_keys
                ]
                enriched_nf.extend(gs_nf_rows)
        except Exception as exc:
            nf_sync_info["error"] = str(exc)

        # Enrich Comprovação Insumo (Resumo Imp)
        comp_imp: list[dict[str, Any]] = []
        for r in raw_res_imp:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            am = ac_meta.get(ac, {})
            meta = item_lookup.get((ac, nro_item), {})
            comp_imp.append({
                "ac": ac,
                "planta": am.get("planta") or _build_planta(r),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": norm_ncm(r.get("NCMS_CODIGO_IMP")),
                "insumo": meta.get("insumo") or str(r.get("PRODUTO") or "").strip(),
                "produto": str(r.get("PRODUTO") or "").strip(),
                "nro_declaracao": str(r.get("NRO_DECLARACAO") or ""),
                "nro_adicao": r.get("NRO_ADICAO") or "",
                "data_desembaraco": str(r.get("data_desembaraco") or "")[:10],
                "unidade": str(r.get("UNIDADE_INSUMO") or "KG").strip().upper(),
                "qtd_insumo": round(_num(r.get("QUANTIDADE_INSUMO")), 2),
                "qtd_comprovada_exp": round(_num(r.get("QUANTIDADE_EST_EXP")), 2),
            })

        # Enrich Comprovação / Utilização Exportação (Resumo Exp)
        comp_exp: list[dict[str, Any]] = []
        for r in raw_res_exp:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            am = ac_meta.get(ac, {})
            comp_exp.append({
                "ac": ac,
                "planta": am.get("planta") or _build_planta(r),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": norm_ncm(r.get("NCM_CODIGO")),
                "insumo": str(r.get("REFERENCIA_EXP") or r.get("CODIGO") or "").strip(),
                "nro_due": str(r.get("NRO_DUE") or ""),
                "situacao_due": str(r.get("SITUACAO_DUE") or "").strip().upper(),
                "data_registro": str(r.get("data_registro") or "")[:10],
                "data_embarque": str(r.get("data_embarque") or "")[:10],
                "qtd_estatistica": round(_num(r.get("QUANTIDADE_ESTATISTICA")), 2),
                "qtd_comprovada": round(_num(r.get("QUANTIDADE_COMPROVADA")), 2),
                "valor_usd": round(_num(r.get("VALOR")), 2),
                "valor_comprovado": round(_num(r.get("VALOR_COMPROVADO")), 2),
            })

        # Enrich Nacionalização
        nac_rows: list[dict[str, Any]] = []
        for r in raw_nac:
            ac = norm_ac(r.get("ac"))
            nro_item = int(float(r.get("nro_item") or 0))
            am = ac_meta.get(ac, {})
            beneficio = sum(
                _num(r.get(f"BENEFICIO_{t}")) for t in ("II", "IPI", "PIS", "COFINS", "AFRMM", "ICMS")
            )
            juros = sum(
                _num(r.get(f"JUROS_MORA_VLR_{t}")) for t in ("II", "IPI", "PIS", "COFINS", "AFRMM", "ICMS")
            )
            multa = sum(
                _num(r.get(f"MULTA_MORA_VLR_{t}")) for t in ("II", "IPI", "PIS", "COFINS", "AFRMM", "ICMS")
            )
            total_nac = beneficio + juros + multa
            nac_rows.append({
                "ac": ac,
                "planta": am.get("planta") or _build_planta(r),
                "modalidade": am.get("modalidade", "N/D"),
                "vigencia": am.get("vigencia", "Vigente"),
                "nro_item": nro_item,
                "ncm": norm_ncm(r.get("NCM_CODIGO")),
                "insumo": str(r.get("NOME_COMERCIAL") or "").strip(),
                "nro_declaracao": str(r.get("NRO_DECLARACAO") or ""),
                "nro_adicao": r.get("NRO_ADICAO") or "",
                "data_desembaraco": str(r.get("data_desembaraco") or "")[:10],
                "qtd_nacionalizar": round(_num(r.get("QTD_A_NACIONALIZAR")), 2),
                "beneficio": round(beneficio, 2),
                "juros": round(juros, 2),
                "multa": round(multa, 2),
                "total_nacionalizar": round(total_nac, 2),
            })

        self._cache = {
            "ac_meta": ac_meta,
            "ac_items": ac_items,
            "ac_expo_items": ac_expo_items,
            "item_lookup": item_lookup,
            "imp_rows": enriched_imp,
            "nf_rows": enriched_nf,
            "comp_imp_rows": comp_imp,
            "comp_exp_rows": comp_exp,
            "nac_rows": nac_rows,
            "nf_sync_info": nf_sync_info,
        }

    def get_data(self, force_refresh: bool = False) -> dict[str, Any]:
        self._ensure_loaded(force=force_refresh)
        return self._cache

    def cache_info(self) -> dict[str, Any]:
        remaining = max(0, int(CACHE_TTL_SECONDS - (time.time() - self._last_fetch))) if self._last_fetch else 0
        return {
            "ttl_seconds": CACHE_TTL_SECONDS,
            "last_updated": self._last_updated_iso,
            "next_refresh_seconds": remaining,
        }
