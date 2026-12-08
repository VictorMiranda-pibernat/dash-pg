"""FastAPI backend for CBA Drawback Analytics WebApp (Suspensão & Isenção)."""
from __future__ import annotations
from datetime import date, datetime
from io import BytesIO
from pathlib import Path
import re
from typing import Any, Optional
import unicodedata

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from bq_service import CbaRepository

WORKSPACE_DIR = Path(__file__).resolve().parents[2]
repo = CbaRepository(WORKSPACE_DIR)

app = FastAPI(title="CBA Drawback Analytics API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_FILTER_STOPWORDS = {"de", "da", "do", "das", "dos", "e", "em", "com", "para", "por", "a", "o", "as", "os"}


def _norm_text(value: Any) -> str:
    raw = unicodedata.normalize("NFKD", str(value or ""))
    return "".join(ch for ch in raw if not unicodedata.combining(ch)).lower()


def _match_insumo(query: str, text: Any) -> bool:
    haystack = _norm_text(text)
    groups = [g.strip() for g in re.split(r"[;,]+", _norm_text(query)) if g.strip()]
    if not groups:
        return True
    for group in groups:
        raw_tokens = [t for t in re.split(r"\s+", group) if t]
        tokens = [t for t in raw_tokens if t not in _FILTER_STOPWORDS] or raw_tokens
        if all((tok in haystack) or (len(tok) >= 5 and tok.endswith("s") and tok[:-1] in haystack) for tok in tokens):
            return True
    return False


def _filter_rows(
    rows: list[dict[str, Any]],
    ac: Optional[str] = None,
    planta: Optional[str] = None,
    modalidade: Optional[str] = None,
    vigencia: Optional[str] = None,
    insumo: Optional[str] = None,
    ncm: Optional[str] = None,
    nro_item: Optional[str] = None,
    doc: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    date_key: str = "data_desembaraco",
) -> list[dict[str, Any]]:
    out = rows
    if ac:
        acs = {x.strip() for x in ac.split(",") if x.strip()}
        out = [r for r in out if str(r.get("ac")) in acs]
    if planta:
        ps = {x.strip() for x in planta.split(",") if x.strip()}
        out = [r for r in out if str(r.get("planta")) in ps]
    if modalidade:
        mods = {x.strip().upper() for x in modalidade.split(",") if x.strip()}
        out = [r for r in out if str(r.get("modalidade", "")).upper() in mods]
    if vigencia:
        vigs = {x.strip().lower() for x in vigencia.split(",") if x.strip()}
        out = [r for r in out if str(r.get("vigencia", "")).lower() in vigs]
    if insumo and insumo.strip():
        out = [r for r in out if _match_insumo(insumo, r.get("insumo", ""))]
    if ncm:
        q = ncm.strip().replace(".", "")
        out = [r for r in out if q in str(r.get("ncm", "") or r.get("ncm_str", ""))]
    if nro_item:
        out = [r for r in out if str(r.get("nro_item")) == str(nro_item).strip()]
    if doc:
        q = doc.strip().lower()
        out = [
            r for r in out
            if q in str(r.get("nro_declaracao", "")).lower()
            or q in str(r.get("numero_nf", "")).lower()
            or q in str(r.get("nro_due", "")).lower()
        ]
    if date_from:
        out = [r for r in out if (r.get(date_key) or "") >= date_from]
    if date_to:
        out = [r for r in out if (r.get(date_key) or "") <= date_to]
    return out


def _build_monthly_series(rows: list[dict[str, Any]], date_key: str, fields: list[str]) -> list[dict[str, Any]]:
    by_month: dict[str, dict[str, float]] = {}
    for r in rows:
        d = str(r.get(date_key) or "")
        if len(d) < 7:
            continue
        ym = d[:7]
        bucket = by_month.setdefault(ym, {f: 0.0 for f in fields})
        for f in fields:
            bucket[f] += float(r.get(f) or 0.0)
    months = sorted(by_month.keys())
    cum = {f: 0.0 for f in fields}
    series = []
    for m in months:
        entry: dict[str, Any] = {"mes": m}
        for f in fields:
            val = round(by_month[m][f], 2)
            cum[f] += val
            entry[f] = val
            entry[f"{f}_acum"] = round(cum[f], 2)
        series.append(entry)
    return series


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", **repo.cache_info()}


@app.post("/api/refresh")
def refresh() -> dict[str, Any]:
    data = repo.get_data(force_refresh=True)
    return {
        "status": "refreshed",
        "items": len(data["ac_items"]),
        "imp_rows": len(data["imp_rows"]),
        "nf_rows": len(data["nf_rows"]),
        **repo.cache_info(),
    }


@app.get("/api/meta")
def get_meta() -> dict[str, Any]:
    data = repo.get_data()
    items = data["ac_items"]
    ac_meta = data["ac_meta"]
    return {
        "acs": sorted(ac_meta.keys()),
        "plantas": sorted({m["planta"] for m in ac_meta.values() if m.get("planta")}),
        "modalidades": sorted({m["modalidade"] for m in ac_meta.values() if m.get("modalidade")}),
        "insumos": sorted({r["insumo"] for r in items if r.get("insumo")}),
        "ncms": sorted({r["ncm_str"] for r in items if r.get("ncm_str")}),
        **repo.cache_info(),
    }


def _compute_estimados(
    data: dict[str, Any],
    ac: Optional[str] = None,
    planta: Optional[str] = None,
    modalidade: Optional[str] = None,
    vigencia: Optional[str] = None,
    insumo: Optional[str] = None,
    ncm: Optional[str] = None,
) -> dict[str, Any]:
    """Estimate total Saving, Cash and ICMS per item and AC without altering realized data."""
    items = _filter_rows(data["ac_items"], ac, planta, modalidade, vigencia, insumo, ncm)
    all_procs = data["imp_rows"] + data["nf_rows"]

    # Implied R$/USD exchange rate per AC (fallback 5.50)
    fx_by_ac: dict[str, tuple[float, float]] = {}
    for r in all_procs:
        usd = float(r.get("valor_usd") or 0.0)
        brl = float(r.get("valor_aduaneiro") or r.get("valor_rs") or 0.0)
        if usd > 0 and brl > 0:
            cur_brl, cur_usd = fx_by_ac.get(r["ac"], (0.0, 0.0))
            fx_by_ac[r["ac"]] = (cur_brl + brl, cur_usd + usd)

    real_by_item: dict[tuple[str, int], dict[str, Any]] = {}
    for r in all_procs:
        k = (r["ac"], r["nro_item"])
        cur = real_by_item.setdefault(k, {
            "qtd": 0.0, "usd": 0.0, "brl": 0.0,
            "ii": 0.0, "ipi": 0.0, "pis": 0.0, "cofins": 0.0, "afrmm": 0.0,
            "saving": 0.0, "cash": 0.0, "icms": 0.0, "docs": [],
        })
        cur["qtd"] += float(r.get("qtd_realizada") or 0.0)
        cur["usd"] += float(r.get("valor_usd") or 0.0)
        cur["brl"] += float(r.get("valor_aduaneiro") or r.get("valor_rs") or 0.0)
        for f in ("ii", "ipi", "pis", "cofins", "afrmm", "saving", "cash", "icms"):
            cur[f] += float(r.get(f) or 0.0)
        cur["docs"].append(r)

    por_item: list[dict[str, Any]] = []
    by_ac: dict[str, dict[str, Any]] = {}

    for it in items:
        k = (it["ac"], it["nro_item"])
        real = real_by_item.get(k, {
            "qtd": 0.0, "usd": 0.0, "brl": 0.0,
            "ii": 0.0, "ipi": 0.0, "pis": 0.0, "cofins": 0.0, "afrmm": 0.0,
            "saving": 0.0, "cash": 0.0, "icms": 0.0, "docs": [],
        })
        aprov_qtd = float(it.get("quantidade") or 0.0)
        aprov_usd = float(it.get("valor_usd") or 0.0)
        real_qtd = real["qtd"]
        real_usd = real["usd"]
        saldo_qtd = max(0.0, aprov_qtd - real_qtd)
        saldo_usd = max(0.0, aprov_usd - real_usd)

        sav_real = real["saving"]
        cash_real = real["cash"]
        icms_real = real["icms"]

        if real_usd > 0 and (sav_real > 0 or cash_real > 0 or icms_real > 0):
            sav_rem = saldo_usd * (sav_real / real_usd)
            cash_rem = saldo_usd * (cash_real / real_usd)
            icms_rem = saldo_usd * (icms_real / real_usd)
            metodo = "Projeção s/ Alíquota Realizada"
        else:
            brl_sum, usd_sum = fx_by_ac.get(it["ac"], (0.0, 0.0))
            fx = (brl_sum / usd_sum) if usd_sum > 0 else 5.50
            base_rem_brl = saldo_usd * fx
            is_imp = "IMPORT" in str(it.get("procedencia") or "").upper()
            if is_imp:
                sav_rem = base_rem_brl * 0.054
                cash_rem = base_rem_brl * 0.1175
                icms_rem = base_rem_brl * 0.03
            else:
                sav_rem = 0.0
                cash_rem = base_rem_brl * 0.0925
                icms_rem = base_rem_brl * 0.02
            metodo = "Estimativa Referência (Sem Realizado)"

        sav_est = sav_real + sav_rem
        cash_est = cash_real + cash_rem
        icms_est = icms_real + icms_rem
        tot_real = sav_real + cash_real
        tot_est = sav_est + cash_est
        ating_pct = (tot_real / tot_est * 100.0) if tot_est > 0 else 0.0

        por_item.append({
            "ac": it["ac"],
            "planta": it["planta"],
            "modalidade": it["modalidade"],
            "vigencia": it["vigencia"],
            "nro_item": it["nro_item"],
            "insumo": it["insumo"],
            "ncm": it["ncm_str"],
            "procedencia": it["procedencia"],
            "unidade": it.get("UNID_ESTAT") or "KG",
            "qtd_aprovada": round(aprov_qtd, 2),
            "qtd_realizada": round(real_qtd, 2),
            "saldo_qtd": round(saldo_qtd, 2),
            "usd_aprovado": round(aprov_usd, 2),
            "usd_realizado": round(real_usd, 2),
            "saldo_usd": round(saldo_usd, 2),
            "saving_realizado": round(sav_real, 2),
            "cash_realizado": round(cash_real, 2),
            "icms_realizado": round(icms_real, 2),
            "saving_a_realizar": round(sav_rem, 2),
            "cash_a_realizar": round(cash_rem, 2),
            "saving_estimado": round(sav_est, 2),
            "cash_estimado": round(cash_est, 2),
            "icms_estimado": round(icms_est, 2),
            "total_realizado": round(tot_real, 2),
            "total_estimado": round(tot_est, 2),
            "atingimento_pct": round(ating_pct, 2),
            "metodo": metodo,
            # Fields for ProcessDetailModal
            "saving": round(sav_real, 2),
            "cash": round(cash_real, 2),
            "icms": round(icms_real, 2),
            "ii": round(real["ii"], 2),
            "ipi": round(real["ipi"], 2),
            "pis": round(real["pis"], 2),
            "cofins": round(real["cofins"], 2),
            "afrmm": round(real["afrmm"], 2),
            "valor_aduaneiro": round(real["brl"], 2),
        })

        ac_cur = by_ac.setdefault(it["ac"], {
            "ac": it["ac"],
            "planta": it["planta"],
            "modalidade": it["modalidade"],
            "vigencia": it["vigencia"],
            "saving_realizado": 0.0,
            "cash_realizado": 0.0,
            "icms_realizado": 0.0,
            "saving_a_realizar": 0.0,
            "cash_a_realizar": 0.0,
            "saving_estimado": 0.0,
            "cash_estimado": 0.0,
            "icms_estimado": 0.0,
            "total_realizado": 0.0,
            "total_estimado": 0.0,
        })
        ac_cur["saving_realizado"] = round(ac_cur["saving_realizado"] + sav_real, 2)
        ac_cur["cash_realizado"] = round(ac_cur["cash_realizado"] + cash_real, 2)
        ac_cur["icms_realizado"] = round(ac_cur["icms_realizado"] + icms_real, 2)
        ac_cur["saving_a_realizar"] = round(ac_cur["saving_a_realizar"] + sav_rem, 2)
        ac_cur["cash_a_realizar"] = round(ac_cur["cash_a_realizar"] + cash_rem, 2)
        ac_cur["saving_estimado"] = round(ac_cur["saving_estimado"] + sav_est, 2)
        ac_cur["cash_estimado"] = round(ac_cur["cash_estimado"] + cash_est, 2)
        ac_cur["icms_estimado"] = round(ac_cur["icms_estimado"] + icms_est, 2)
        ac_cur["total_realizado"] = round(ac_cur["total_realizado"] + tot_real, 2)
        ac_cur["total_estimado"] = round(ac_cur["total_estimado"] + tot_est, 2)

    por_ac = []
    for v in sorted(by_ac.values(), key=lambda x: x["ac"]):
        v["a_realizar_total"] = round(v["saving_a_realizar"] + v["cash_a_realizar"], 2)
        v["atingimento_pct"] = round((v["total_realizado"] / v["total_estimado"] * 100.0) if v["total_estimado"] > 0 else 0.0, 2)
        por_ac.append(v)

    tot_sav_est = round(sum(r["saving_estimado"] for r in por_item), 2)
    tot_cash_est = round(sum(r["cash_estimado"] for r in por_item), 2)
    tot_icms_est = round(sum(r["icms_estimado"] for r in por_item), 2)
    tot_real = round(sum(r["total_realizado"] for r in por_item), 2)
    tot_est = round(tot_sav_est + tot_cash_est, 2)

    return {
        "kpis": {
            "saving_estimado": tot_sav_est,
            "cash_estimado": tot_cash_est,
            "icms_estimado": tot_icms_est,
            "total_estimado": tot_est,
            "total_realizado": tot_real,
            "a_realizar_total": round(max(0.0, tot_est - tot_real), 2),
            "atingimento_pct": round((tot_real / tot_est * 100.0) if tot_est > 0 else 0.0, 2),
        },
        "por_ac": por_ac,
        "por_item": sorted(por_item, key=lambda x: (x["ac"], x["nro_item"])),
    }


@app.get("/api/ganhos-estimados")
def ganhos_estimados(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    return _compute_estimados(data, ac, planta, modalidade, vigencia, insumo, ncm)


@app.get("/api/ganhos/impo")
def ganhos_impo(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
    nro_item: Optional[str] = Query(None),
    doc: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    rows = _filter_rows(
        data["imp_rows"], ac, planta, modalidade, vigencia, insumo, ncm, nro_item, doc, date_from, date_to, "data_desembaraco"
    )
    by_item: dict[tuple[str, int], dict[str, Any]] = {}
    for r in rows:
        k = (r["ac"], r["nro_item"])
        cur = by_item.setdefault(k, {
            "ac": r["ac"], "planta": r["planta"], "modalidade": r["modalidade"],
            "nro_item": r["nro_item"], "insumo": r["insumo"], "ncm": r["ncm"], "unidade": r["unidade"],
            "qtd_realizada": 0.0, "valor_aduaneiro": 0.0,
            "ii": 0.0, "ipi": 0.0, "pis": 0.0, "cofins": 0.0,
            "afrmm": 0.0, "icms": 0.0, "saving": 0.0, "cash": 0.0,
        })
        for f in ("qtd_realizada", "valor_aduaneiro", "ii", "ipi", "pis", "cofins", "afrmm", "icms", "saving", "cash"):
            cur[f] = round(cur[f] + float(r[f]), 2)

    monthly = _build_monthly_series(
        rows, "data_desembaraco", ["saving", "cash", "ii", "ipi", "pis", "cofins", "afrmm", "icms"]
    )
    return {
        "kpis": {
            "saving_total": round(sum(r["saving"] for r in rows), 2),
            "cash_total": round(sum(r["cash"] for r in rows), 2),
            "processos": len(rows),
            "valor_aduaneiro": round(sum(r["valor_aduaneiro"] for r in rows), 2),
            "icms_total": round(sum(r["icms"] for r in rows), 2),
        },
        "por_item": sorted(by_item.values(), key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": rows,
        "mensal": monthly,
    }


@app.get("/api/ganhos/mi")
def ganhos_mi(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
    nro_item: Optional[str] = Query(None),
    doc: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    rows = _filter_rows(
        data["nf_rows"], ac, planta, modalidade, vigencia, insumo, ncm, nro_item, doc, date_from, date_to, "data_emissao"
    )
    by_item: dict[tuple[str, int], dict[str, Any]] = {}
    for r in rows:
        k = (r["ac"], r["nro_item"])
        cur = by_item.setdefault(k, {
            "ac": r["ac"], "planta": r["planta"], "modalidade": r["modalidade"],
            "nro_item": r["nro_item"], "insumo": r["insumo"], "ncm": r["ncm"], "unidade": r["unidade"],
            "qtd_realizada": 0.0, "valor_rs": 0.0,
            "ipi": 0.0, "pis": 0.0, "cofins": 0.0, "icms": 0.0, "cash": 0.0,
        })
        for f in ("qtd_realizada", "valor_rs", "ipi", "pis", "cofins", "icms", "cash"):
            cur[f] = round(cur[f] + float(r[f]), 2)

    monthly = _build_monthly_series(rows, "data_emissao", ["cash", "ipi", "pis", "cofins", "icms"])
    return {
        "kpis": {
            "notas_vinculadas": len({(r["ac"], r["numero_nf"]) for r in rows}),
            "cash_total": round(sum(r["cash"] for r in rows), 2),
            "valor_rs": round(sum(r["valor_rs"] for r in rows), 2),
            "icms_total": round(sum(r["icms"] for r in rows), 2),
        },
        "por_item": sorted(by_item.values(), key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": rows[:1500],
        "total_processos": len(rows),
        "mensal": monthly,
    }


@app.get("/api/saldos/expo")
def saldos_expo(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    items = _filter_rows(data["ac_expo_items"], ac, planta, modalidade, vigencia, insumo, ncm)
    comp_exp = _filter_rows(data["comp_exp_rows"], ac, planta, modalidade, vigencia, insumo, ncm)

    exp_by_item: dict[tuple[str, int], dict[str, float]] = {}
    for r in comp_exp:
        k = (r["ac"], r["nro_item"])
        cur = exp_by_item.setdefault(k, {"qtd_exp": 0.0, "qtd_comp": 0.0, "usd_exp": 0.0, "usd_comp": 0.0})
        cur["qtd_exp"] += float(r.get("qtd_estatistica") or 0.0)
        cur["qtd_comp"] += float(r.get("qtd_comprovada") or 0.0)
        cur["usd_exp"] += float(r.get("valor_usd") or 0.0)
        cur["usd_comp"] += float(r.get("valor_comprovado") or 0.0)

    rows = []
    tot_aprov_qtd = 0.0
    tot_comp_qtd = 0.0
    tot_aprov_usd = 0.0
    tot_comp_usd = 0.0

    for it in items:
        k = (it["ac"], it["nro_item"])
        ex = exp_by_item.get(k, {"qtd_exp": 0.0, "qtd_comp": 0.0, "usd_exp": 0.0, "usd_comp": 0.0})
        aprov_q = it["quantidade"]
        comp_q = ex["qtd_comp"] or ex["qtd_exp"]
        saldo_q = aprov_q - comp_q
        pct = (comp_q / aprov_q * 100.0) if aprov_q > 0 else 0.0
        tot_aprov_qtd += aprov_q
        tot_comp_qtd += comp_q
        tot_aprov_usd += it["valor_usd"]
        tot_comp_usd += ex["usd_comp"] or ex["usd_exp"]

        rows.append({
            "ac": it["ac"],
            "planta": it["planta"],
            "modalidade": it["modalidade"],
            "nro_item": it["nro_item"],
            "insumo": it["insumo"],
            "ncm": it["ncm_str"],
            "unidade": it.get("UNID_ESTAT") or "KG",
            "qtd_aprovada": round(aprov_q, 2),
            "qtd_comprovada": round(comp_q, 2),
            "saldo_exportar": round(saldo_q, 2),
            "usd_aprovado": round(it["valor_usd"], 2),
            "usd_comprovado": round(ex["usd_comp"] or ex["usd_exp"], 2),
            "comprovado_pct": round(pct, 2),
        })

    maior_saldo = max((r["saldo_exportar"] for r in rows), default=0.0)
    return {
        "kpis": {
            "qtd_a_comprovar": round(tot_aprov_qtd, 2),
            "qtd_comprovada": round(tot_comp_qtd, 2),
            "saldo_exportar": round(tot_aprov_qtd - tot_comp_qtd, 2),
            "maior_saldo": round(maior_saldo, 2),
            "comprovado_pct": round((tot_comp_qtd / tot_aprov_qtd * 100.0) if tot_aprov_qtd > 0 else 0.0, 2),
        },
        "por_item": sorted(rows, key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": comp_exp[:1500],
    }


@app.get("/api/saldos/{procedencia}")
def saldos(
    procedencia: str,
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
) -> dict[str, Any]:
    proc_target = "IMPORTADO" if procedencia.lower() == "impo" else "NACIONAL"
    data = repo.get_data()

    items = [r for r in data["ac_items"] if r["procedencia"] in (proc_target, "NACIONAL / IMPORTADO")]
    items = _filter_rows(items, ac, planta, modalidade, vigencia, insumo, ncm)

    real_rows = data["imp_rows"] if proc_target == "IMPORTADO" else data["nf_rows"]
    real_by_item: dict[tuple[str, int], dict[str, float]] = {}
    for r in real_rows:
        k = (r["ac"], r["nro_item"])
        cur = real_by_item.setdefault(k, {"qtd": 0.0, "usd": 0.0})
        cur["qtd"] += float(r.get("qtd_realizada") or 0.0)
        cur["usd"] += float(r.get("valor_usd") or 0.0)

    consumed_by_item: dict[tuple[str, int], dict[str, float]] = {}
    for r in data["imp_rows"] + data["nf_rows"]:
        k = (r["ac"], r["nro_item"])
        cur = consumed_by_item.setdefault(k, {"qtd": 0.0, "usd": 0.0})
        cur["qtd"] += float(r.get("qtd_realizada") or 0.0)
        cur["usd"] += float(r.get("valor_usd") or 0.0)

    result_items = []
    tot_aprov_qtd = 0.0
    tot_aprov_qtd_full = 0.0
    tot_real_qtd = 0.0
    tot_consumed_qtd = 0.0
    tot_saldo_qtd = 0.0

    for it in items:
        k = (it["ac"], it["nro_item"])
        real = real_by_item.get(k, {"qtd": 0.0, "usd": 0.0})
        consumed = consumed_by_item.get(k, {"qtd": 0.0, "usd": 0.0})
        aprov_qtd_item = it["quantidade"]
        is_dual_in_mi = proc_target == "NACIONAL" and it["procedencia"] == "NACIONAL / IMPORTADO"
        aprov_qtd = 0.0 if is_dual_in_mi else aprov_qtd_item
        real_qtd = real["qtd"]
        consumed_qtd = consumed["qtd"]
        aprov_usd_item = it["valor_usd"]
        aprov_usd = 0.0 if is_dual_in_mi else aprov_usd_item
        real_usd = real["usd"]
        consumed_usd = consumed["usd"]
        saldo_item_qtd = aprov_qtd_item - consumed_qtd
        adq_pct = (consumed_qtd / aprov_qtd_item * 100.0) if aprov_qtd_item > 0 else 0.0

        tot_aprov_qtd += aprov_qtd
        tot_aprov_qtd_full += aprov_qtd_item
        tot_real_qtd += real_qtd
        tot_consumed_qtd += consumed_qtd
        tot_saldo_qtd += saldo_item_qtd

        result_items.append({
            "ac": it["ac"],
            "planta": it["planta"],
            "modalidade": it["modalidade"],
            "nro_item": it["nro_item"],
            "insumo": it["insumo"],
            "procedencia": it["procedencia"],
            "ncm": it["ncm_str"],
            "unidade": it.get("UNID_ESTAT") or "KG",
            "qtd_aprovada": round(aprov_qtd, 2),
            "qtd_realizada": round(real_qtd, 2),
            "qtd_provisionada": 0.0,
            "saldo_qtd": round(saldo_item_qtd, 2),
            "usd_aprovado": round(aprov_usd, 2),
            "usd_realizado": round(real_usd, 2),
            "usd_provisionado": 0.0,
            "saldo_usd": round(aprov_usd_item - consumed_usd, 2),
            "adquirido_pct": round(adq_pct, 2),
        })

    proc_rows = _filter_rows(real_rows, ac, planta, modalidade, vigencia, insumo, ncm)
    return {
        "kpis": {
            "qtd_aprovada": round(tot_aprov_qtd, 2),
            "qtd_realizada": round(tot_real_qtd, 2),
            "qtd_provisionada": 0.0,
            "saldo_qtd": round(tot_saldo_qtd, 2),
            "adquirido_pct": round((tot_consumed_qtd / tot_aprov_qtd_full * 100.0) if tot_aprov_qtd_full > 0 else 0.0, 2),
        },
        "por_item": sorted(result_items, key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": proc_rows[:1500],
    }


@app.get("/api/comprovacao")
def comprovacao(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
    doc: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    imp_rows = _filter_rows(data["comp_imp_rows"], ac, planta, modalidade, vigencia, insumo, ncm, None, doc)
    exp_rows = _filter_rows(data["comp_exp_rows"], ac, planta, modalidade, vigencia, insumo, ncm, None, doc)

    imp_by_item: dict[tuple[str, int], dict[str, Any]] = {}
    for r in imp_rows:
        k = (r["ac"], r["nro_item"])
        cur = imp_by_item.setdefault(k, {
            "ac": r["ac"], "planta": r["planta"], "modalidade": r["modalidade"],
            "nro_item": r["nro_item"], "insumo": r["insumo"], "ncm": r["ncm"],
            "unidade": r["unidade"], "qtd_insumo": 0.0, "qtd_comprovada_exp": 0.0,
        })
        cur["qtd_insumo"] = round(cur["qtd_insumo"] + float(r["qtd_insumo"]), 2)
        cur["qtd_comprovada_exp"] = round(cur["qtd_comprovada_exp"] + float(r["qtd_comprovada_exp"]), 2)

    tot_imp_qtd = sum(r["qtd_insumo"] for r in imp_rows)
    tot_imp_comp = sum(r["qtd_comprovada_exp"] for r in imp_rows)
    tot_exp_qtd = sum(r["qtd_estatistica"] for r in exp_rows)
    tot_exp_comp = sum(r["qtd_comprovada"] for r in exp_rows)

    return {
        "kpis": {
            "insumo_realizado": round(tot_imp_qtd, 2),
            "insumo_comprovado": round(tot_imp_comp, 2),
            "exp_exportada": round(tot_exp_qtd, 2),
            "exp_utilizada": round(tot_exp_comp, 2),
        },
        "insumo_por_item": sorted(imp_by_item.values(), key=lambda x: (x["ac"], x["nro_item"])),
        "insumo_por_processo": imp_rows[:1500],
        "exp_por_processo": exp_rows[:1500],
    }


@app.get("/api/nacionalizacao")
def nacionalizacao(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
    doc: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    rows = _filter_rows(
        data["nac_rows"], ac, planta, modalidade, vigencia, insumo, ncm, None, doc, date_from, date_to, "data_desembaraco"
    )
    by_item: dict[tuple[str, int], dict[str, Any]] = {}
    for r in rows:
        k = (r["ac"], r["nro_item"])
        cur = by_item.setdefault(k, {
            "ac": r["ac"], "planta": r["planta"], "modalidade": r["modalidade"],
            "nro_item": r["nro_item"], "insumo": r["insumo"], "ncm": r["ncm"],
            "qtd_nacionalizar": 0.0, "beneficio": 0.0, "juros": 0.0, "multa": 0.0, "total_nacionalizar": 0.0,
        })
        for f in ("qtd_nacionalizar", "beneficio", "juros", "multa", "total_nacionalizar"):
            cur[f] = round(cur[f] + float(r[f]), 2)

    return {
        "kpis": {
            "qtd_total": round(sum(r["qtd_nacionalizar"] for r in rows), 2),
            "estimativa_total": round(sum(r["total_nacionalizar"] for r in rows), 2),
            "beneficio_total": round(sum(r["beneficio"] for r in rows), 2),
            "juros_multa_total": round(sum(r["juros"] + r["multa"] for r in rows), 2),
        },
        "por_item": sorted(by_item.values(), key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": rows[:1500],
    }


@app.get("/api/aditivo")
def aditivo(
    ac: Optional[str] = Query(None),
    planta: Optional[str] = Query(None),
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
    insumo: Optional[str] = Query(None),
    ncm: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    items = _filter_rows(data["ac_items"], ac, planta, modalidade, vigencia, insumo, ncm)
    real_by_item: dict[tuple[str, int], dict[str, float]] = {}
    for r in data["imp_rows"] + data["nf_rows"]:
        k = (r["ac"], r["nro_item"])
        cur = real_by_item.setdefault(k, {"qtd": 0.0, "usd": 0.0})
        cur["qtd"] += float(r.get("qtd_realizada") or 0.0)
        cur["usd"] += float(r.get("valor_usd") or 0.0)

    rows = []
    need_update = 0
    no_update = 0
    unit_ini_by_item: dict[tuple[str, int], float] = {}
    aprov_by_item: dict[tuple[str, int], tuple[float, float]] = {}
    for it in items:
        k = (it["ac"], it["nro_item"])
        real = real_by_item.get(k, {"qtd": 0.0, "usd": 0.0})
        aprov_qtd = it["quantidade"]
        aprov_usd = it["valor_usd"]
        unit_ini = (aprov_usd / aprov_qtd) if aprov_qtd > 0 else 0.0
        unit_ini_by_item[k] = unit_ini
        aprov_by_item[k] = (aprov_qtd, aprov_usd)
        unit_real = (real["usd"] / real["qtd"]) if real["qtd"] > 0 else 0.0
        atualizar = real["qtd"] > 0 and round(unit_real, 2) > round(unit_ini, 2)
        if atualizar:
            need_update += 1
        else:
            no_update += 1
        rows.append({
            "ac": it["ac"],
            "planta": it["planta"],
            "modalidade": it["modalidade"],
            "nro_item": it["nro_item"],
            "insumo": it["insumo"],
            "ncm": it["ncm_str"],
            "unidade": it.get("UNID_ESTAT") or "KG",
            "procedencia": it["procedencia"],
            "atualizar": "Sim" if atualizar else "Não",
            "qtd_aprovada": round(aprov_qtd, 2),
            "usd_aprovado": round(aprov_usd, 2),
            "unit_inicial": round(unit_ini, 4),
            "qtd_realizada": round(real["qtd"], 2),
            "usd_realizado": round(real["usd"], 2),
            "unit_realizado": round(unit_real, 4),
        })

    proc_rows = []
    filtered_procs = _filter_rows(data["imp_rows"] + data["nf_rows"], ac, planta, modalidade, vigencia, insumo, ncm)
    for r in filtered_procs[:1000]:
        k = (r["ac"], r["nro_item"])
        unit_ini = unit_ini_by_item.get(k, 0.0)
        aprov_qtd, aprov_usd = aprov_by_item.get(k, (0.0, 0.0))
        q_r = float(r.get("qtd_realizada") or 0.0)
        u_r = float(r.get("valor_usd") or 0.0)
        unit_r = (u_r / q_r) if q_r > 0 else 0.0
        atualizar_p = q_r > 0 and unit_ini > 0 and round(unit_r, 2) > round(unit_ini, 2)
        proc_rows.append({
            "ac": r["ac"],
            "planta": r["planta"],
            "nro_item": r["nro_item"],
            "documento": r.get("nro_declaracao") or r.get("numero_nf") or "",
            "insumo": r["insumo"],
            "ncm": r["ncm"],
            "unidade": r["unidade"],
            "atualizar": "Sim" if atualizar_p else "Não",
            "qtd_aprovada": round(aprov_qtd, 2),
            "qtd_realizada": round(q_r, 2),
            "usd_aprovado": round(aprov_usd, 2),
            "usd_realizado": round(u_r, 2),
            "unit_inicial": round(unit_ini, 4),
            "unit_realizado": round(unit_r, 4),
        })

    return {
        "kpis": {"sem_necessidade": no_update, "com_necessidade": need_update},
        "rows": sorted(rows, key=lambda x: (x["ac"], x["nro_item"])),
        "por_processo": proc_rows,
    }


@app.get("/api/indice-cambial")
def indice_cambial(
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    items = _filter_rows(data["ac_items"], modalidade=modalidade, vigencia=vigencia)
    by_ac: dict[str, dict[str, Any]] = {}
    for it in items:
        ac = it["ac"]
        if ac not in by_ac:
            by_ac[ac] = {
                "ac": ac,
                "planta": it["planta"],
                "tipo": it.get("TIPO") or "COMUM",
                "modalidade": it.get("modalidade") or "N/D",
                "situacao": it.get("situacao") or "DEFERIDO",
                "vigencia": it.get("vigencia") or "Vigente",
                "data_abertura": str(it.get("data_abertura") or "")[:10],
                "data_vencimento": str(it.get("data_vencimento") or "")[:10],
                "indice_autorizado": round(float(it.get("INDICE_TOTAL") or 0.0), 2),
                "usd_aprovado": 0.0,
            }
        by_ac[ac]["usd_aprovado"] += it["valor_usd"]

    usd_real_by_ac: dict[str, float] = {}
    for r in data["imp_rows"] + data["nf_rows"]:
        usd_real_by_ac[r["ac"]] = usd_real_by_ac.get(r["ac"], 0.0) + float(r.get("valor_usd") or 0.0)

    rows = []
    for ac, row in sorted(by_ac.items()):
        real_usd = usd_real_by_ac.get(ac, 0.0)
        aprov_usd = row["usd_aprovado"]
        real_pct = (real_usd / aprov_usd * 100.0) if aprov_usd > 0 else 0.0
        rows.append({**row, "indice_realizado": round(real_pct, 2)})

    avg_real = sum(r["indice_realizado"] for r in rows) / len(rows) if rows else 0.0
    return {
        "kpis": {"acs_vigentes": len(rows), "indice_medio_realizado": round(avg_real, 2)},
        "rows": rows,
    }


@app.get("/api/vencimentos")
def vencimentos(
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    today = date.today()
    ac_list = list(data["ac_meta"].values())
    ac_list = _filter_rows(ac_list, modalidade=modalidade, vigencia=vigencia)
    rows = []
    for am in sorted(ac_list, key=lambda x: x["ac"]):
        ab_str = am.get("data_abertura") or ""
        vc_str = am.get("data_vencimento") or ""
        try:
            d_ab = datetime.strptime(ab_str[:10], "%Y-%m-%d").date()
            d_vc = datetime.strptime(vc_str[:10], "%Y-%m-%d").date()
            vig = (d_vc - d_ab).days
            rest = (d_vc - today).days
            uso = ((today - d_ab).days / vig * 100.0) if vig > 0 else 0.0
        except Exception:
            vig, rest, uso = 0, 0, 0.0
        rows.append({
            "ac": am["ac"],
            "planta": am["planta"],
            "tipo": am.get("tipo") or "COMUM",
            "modalidade": am.get("modalidade") or "N/D",
            "situacao": am.get("situacao") or "DEFERIDO",
            "vigencia": am.get("vigencia") or "Vigente",
            "data_abertura": ab_str,
            "data_vencimento": vc_str,
            "vigencia_dias": vig,
            "dias_para_vencimento": rest,
            "tempo_uso_pct": round(max(0.0, uso), 2),
        })
    avg_uso = sum(r["tempo_uso_pct"] for r in rows) / len(rows) if rows else 0.0
    return {
        "kpis": {"acs_vigentes": len(rows), "tempo_uso_medio_pct": round(avg_uso, 2)},
        "rows": rows,
    }


@app.get("/api/auditoria")
def auditoria(
    modalidade: Optional[str] = Query(None),
    vigencia: Optional[str] = Query(None),
) -> dict[str, Any]:
    data = repo.get_data()
    imp_all = _filter_rows(data["imp_rows"], modalidade=modalidade, vigencia=vigencia)
    nf_all = _filter_rows(data["nf_rows"], modalidade=modalidade, vigencia=vigencia)
    items_all = _filter_rows(data["ac_items"], modalidade=modalidade, vigencia=vigencia)

    anomalies = [
        {
            "ac": r["ac"],
            "nro_item": r["nro_item"],
            "doc": r["nro_declaracao"],
            "insumo": r["insumo"],
            "ncm": r["ncm"],
            "issues": r["issues"],
        }
        for r in imp_all
        if r.get("issues")
    ]

    est = _compute_estimados(data, modalidade=modalidade, vigencia=vigencia)
    est_by_ac = {r["ac"]: r for r in est["por_ac"]}
    est_by_item = {(r["ac"], r["nro_item"]): r for r in est["por_item"]}

    by_ac: dict[str, dict[str, Any]] = {}
    for ac, am in sorted(data["ac_meta"].items()):
        if modalidade and am["modalidade"] not in {x.strip().upper() for x in modalidade.split(",")}:
            continue
        if vigencia and am["vigencia"].lower() not in {x.strip().lower() for x in vigencia.split(",")}:
            continue
        imp = [r for r in imp_all if r["ac"] == ac]
        nf = [r for r in nf_all if r["ac"] == ac]
        e_ac = est_by_ac.get(ac, {})
        by_ac[ac] = {
            "planta": am["planta"],
            "modalidade": am["modalidade"],
            "vigencia": am["vigencia"],
            "impo_saving": round(sum(r["saving"] for r in imp), 2),
            "impo_cash": round(sum(r["cash"] for r in imp), 2),
            "impo_icms": round(sum(r["icms"] for r in imp), 2),
            "mi_cash": round(sum(r["cash"] for r in nf), 2),
            "mi_icms": round(sum(r["icms"] for r in nf), 2),
            "saving_estimado": e_ac.get("saving_estimado", 0.0),
            "cash_estimado": e_ac.get("cash_estimado", 0.0),
            "icms_estimado": e_ac.get("icms_estimado", 0.0),
            "a_realizar_total": e_ac.get("a_realizar_total", 0.0),
        }

    docs_by_item: dict[tuple[str, int], list[dict[str, Any]]] = {}
    real_by_item: dict[tuple[str, int], dict[str, float]] = {}
    for r in imp_all + nf_all:
        k = (r["ac"], r["nro_item"])
        docs_by_item.setdefault(k, []).append(r)
        cur = real_by_item.setdefault(k, {
            "qtd": 0.0, "usd": 0.0, "brl": 0.0,
            "ii": 0.0, "ipi": 0.0, "pis": 0.0, "cofins": 0.0, "afrmm": 0.0,
            "saving": 0.0, "cash": 0.0, "icms": 0.0,
        })
        cur["qtd"] += float(r.get("qtd_realizada") or 0.0)
        cur["usd"] += float(r.get("valor_usd") or 0.0)
        cur["brl"] += float(r.get("valor_aduaneiro") or r.get("valor_rs") or 0.0)
        for f in ("ii", "ipi", "pis", "cofins", "afrmm", "saving", "cash", "icms"):
            cur[f] += float(r.get(f) or 0.0)

    alertas_saldo = []
    for it in items_all:
        aprov = it["quantidade"]
        if aprov <= 0:
            continue
        k = (it["ac"], it["nro_item"])
        real_d = real_by_item.get(k, {
            "qtd": 0.0, "usd": 0.0, "brl": 0.0,
            "ii": 0.0, "ipi": 0.0, "pis": 0.0, "cofins": 0.0, "afrmm": 0.0,
            "saving": 0.0, "cash": 0.0, "icms": 0.0,
        })
        real = real_d["qtd"]
        pct = real / aprov * 100.0
        if pct >= 90.0:
            e_it = est_by_item.get(k, {})
            alertas_saldo.append({
                "ac": it["ac"],
                "planta": it["planta"],
                "modalidade": it["modalidade"],
                "vigencia": it["vigencia"],
                "nro_item": it["nro_item"],
                "ncm": it["ncm_str"],
                "unidade": it.get("UNID_ESTAT") or "KG",
                "insumo": it["insumo"],
                "procedencia": it["procedencia"],
                "adquirido_pct": round(pct, 2),
                "qtd_aprovada": round(aprov, 2),
                "qtd_realizada": round(real, 2),
                "saldo_qtd": round(aprov - real, 2),
                "usd_aprovado": round(it["valor_usd"], 2),
                "usd_realizado": round(real_d["usd"], 2),
                "valor_aduaneiro": round(real_d["brl"], 2),
                "ii": round(real_d["ii"], 2),
                "ipi": round(real_d["ipi"], 2),
                "pis": round(real_d["pis"], 2),
                "cofins": round(real_d["cofins"], 2),
                "afrmm": round(real_d["afrmm"], 2),
                "saving": round(real_d["saving"], 2),
                "cash": round(real_d["cash"], 2),
                "icms": round(real_d["icms"], 2),
                "saving_estimado": e_it.get("saving_estimado", 0.0),
                "cash_estimado": e_it.get("cash_estimado", 0.0),
                "linked_processes": docs_by_item.get(k, [])[:50],
            })
    alertas_saldo.sort(key=lambda x: -x["adquirido_pct"])

    return {
        "resumo_por_ac": by_ac,
        "anomalias_origem": anomalies[:500],
        "alertas_saldo": alertas_saldo,
        "planilha_nf_sync": data.get("nf_sync_info", {}),
    }


class ExportXlsxRequest(BaseModel):
    filename: str = "export.xlsx"
    title: str = "Dados"
    columns: list[dict[str, str]]
    rows: list[dict[str, Any]]


@app.post("/api/export/xlsx")
def export_xlsx(req: ExportXlsxRequest):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = (req.title or "Dados")[:31]
    headers = [c.get("label", c["key"]) for c in req.columns]
    keys = [c["key"] for c in req.columns]
    ws.append(headers)
    hdr_fill = PatternFill("solid", fgColor="0B2545")
    hdr_font = Font(color="FFFFFF", bold=True, size=10)
    for c_idx in range(1, len(headers) + 1):
        cell = ws.cell(1, c_idx)
        cell.fill = hdr_fill
        cell.font = hdr_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
    for r_idx, row in enumerate(req.rows, 2):
        vals = [row.get(k) for k in keys]
        ws.append([", ".join(map(str, v)) if isinstance(v, list) else v for v in vals])
        for c_idx, v in enumerate(vals, 1):
            if isinstance(v, (int, float)):
                ws.cell(r_idx, c_idx).number_format = "#,##0.00"
    for c_idx in range(1, len(headers) + 1):
        col_letter = get_column_letter(c_idx)
        max_len = max([len(str(ws.cell(r, c_idx).value or "")) for r in range(1, min(ws.max_row, 100) + 1)] + [12])
        ws.column_dimensions[col_letter].width = min(max_len + 4, 48)
    ws.freeze_panes = "A2"
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    fname = req.filename if req.filename.endswith(".xlsx") else f"{req.filename}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


_DIST_DIR = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if _DIST_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(_DIST_DIR / "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = _DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_DIST_DIR / "index.html")
