"""BigQuery data loader for P&G Drawback (Suspensão & Isenção) with TTL cache and CLI fallback."""
from __future__ import annotations
from datetime import date, datetime, timezone
import json
import os
import subprocess
import threading
import time
from pathlib import Path
from typing import Any

from tax_rules import (
    calc_impo_taxes,
    calc_mi_taxes,
    norm_ac,
    norm_ncm,
)

PROJECT_ID = "warehouse-pibernat"
DATASET = "Sesiom_Drawback_Novo"
CACHE_TTL_SECONDS = 5 * 3600  # 5 horas
PG_CLIENTE_FILTER = "UPPER(CLIENTE) LIKE '%PROCTER%'"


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
    if "REPOS" in s:
        return "REPOSIÇÃO"
    if "IMP" in s:
        return "IMPORTAÇÃO"
    if "MERC" in s or "NAC" in s:
        return "MERCADO INTERNO"
    return s


def _build_planta(row: dict[str, Any]) -> str:
    cidade = str(row.get("CLIENTE_CIDADE") or "").strip()
    cliente = str(row.get("CLIENTE") or "").strip()
    if cidade:
        base = cidade.split("/")[0].strip().title()
        if base.lower() == "seropedica":
            base = "Seropédica"
        return f"P&G - {base}"
    if cliente:
        if "LOUVEIRA" in cliente.upper():
            return "P&G - Louveira"
        if "SEROPEDICA" in cliente.upper():
            return "P&G - Seropédica"
        return cliente
    return "P&G"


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


class PgRepository:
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
        WHERE {PG_CLIENTE_FILTER}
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
        WHERE {PG_CLIENTE_FILTER}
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
        WHERE {PG_CLIENTE_FILTER}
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
        WHERE {PG_CLIENTE_FILTER}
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
        WHERE {PG_CLIENTE_FILTER}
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
        WHERE {PG_CLIENTE_FILTER}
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
                "BAIX" not in situacao
                and "ENCERR" not in situacao
                and "CANC" not in situacao
                and "FINALIZ" not in situacao
                and "VENCID" not in situacao
                and "INADIMPL" not in situacao
                and (not data_vc or data_vc >= today_iso)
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
            elif has_imp or proc_raw in ("IMPORTAÇÃO", "REPOSIÇÃO"):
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

        nf_sync_info: dict[str, Any] = {"total_planilha": 0, "conciliadas_sesiom": 0, "complementares": 0}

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
