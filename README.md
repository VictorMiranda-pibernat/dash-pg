# CBA — Drawback Analytics WebApp

Painel executivo para gestão estratégica de benefícios fiscais de **Drawback (Suspensão e Isenção)** da **CBA (Companhia Brasileira de Alumínio)**, desenvolvido pela **Pibernat Logística**.

## Arquitetura
- **Backend**: FastAPI (`backend/main.py`) + BigQuery (`backend/bq_service.py`) + Regras Fiscais (`backend/tax_rules.py`)
- **Frontend**: React + TypeScript + Tailwind CSS + Recharts (`frontend/`)
- **Infraestrutura**: Google Cloud Run (`qualidade-poc` / `southamerica-east1`)
  - URL de produção: `https://cba-drawback-dashboard-1083642144808.southamerica-east1.run.app`

## Fontes de Dados (BigQuery `warehouse-pibernat.Sesiom_Drawback_Novo`)
- `powerbi_pbt_drawback`
- `powerbi_pbt_drawback_imp`
- `powerbi_pbt_drawback_nf`
- `powerbi_pbt_drawback_resumo_imp`
- `powerbi_pbt_drawback_resumo_exp`
- `powerbi_pbt_drawback_nacionalizacao`

## Execução Local
```powershell
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (dev)
cd frontend
npm install
npm run dev
```
