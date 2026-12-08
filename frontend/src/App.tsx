import React, { useEffect, useState, useCallback } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Coins,
  FileCheck2,
  FileSpreadsheet,
  Home,
  PackageCheck,
  Moon,
  Printer,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Filters, MetaData, PageId } from './types';
import { KpiCard } from './components/KpiCard';
import { DataTable, Column } from './components/DataTable';
import { MonthlyChart } from './components/MonthlyChart';
import { ModalKind, ProcessDetailModal } from './components/ProcessDetailModal';
import { CoverPage } from './components/CoverPage';
import { fmtBRL, fmtNum, fmtPct, fmtUSD } from './utils/format';

const EMPTY_FILTERS: Filters = {
  ac: '',
  planta: '',
  modalidade: '',
  vigencia: '',
  insumo: '',
  ncm: '',
  nro_item: '',
  doc: '',
  date_from: '',
  date_to: '',
};

function buildQuery(f: Filters): string {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => {
    if (v) p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export default function App() {
  const [showCover, setShowCover] = useState(true);
  const [page, setPage] = useState<PageId>('home');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [meta, setMeta] = useState<MetaData>({ acs: [], plantas: [], insumos: [], ncms: [] });
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [dataPage, setDataPage] = useState<PageId | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('pg_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [selectedProcess, setSelectedProcess] = useState<{
    row: Record<string, unknown>;
    kind: ModalKind;
    linkedProcesses?: Record<string, unknown>[];
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('pg_theme', theme);
    } catch {
      // ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    fetch('/api/meta')
      .then((r) => r.json())
      .then(setMeta)
      .catch(console.error);
  }, []);

  const loadPage = useCallback(async () => {
    setErrorMsg(null);
    const endpointMap: Record<PageId, string> = {
      home: '/api/auditoria',
      'ganhos-impo': '/api/ganhos/impo',
      'ganhos-mi': '/api/ganhos/mi',
      'ganhos-estimados': '/api/ganhos-estimados',
      'mensal-impo': '/api/ganhos/impo',
      'mensal-mi': '/api/ganhos/mi',
      'saldos-impo': '/api/saldos/impo',
      'saldos-mi': '/api/saldos/mi',
      'saldos-expo': '/api/saldos/expo',
      comprovacao: '/api/comprovacao',
      nacionalizacao: '/api/nacionalizacao',
      aditivo: '/api/aditivo',
      'indice-cambial': '/api/indice-cambial',
      vencimentos: '/api/vencimentos',
    };
    const qs = buildQuery(filters);
    const url = `${endpointMap[page]}${qs}`;

    setLoading(true);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setData(json);
        setDataPage(page);
        setLoading(false);
        return;
      } catch (e) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        setErrorMsg('Falha temporária ao consultar dados. Clique em Atualizar Dados.');
        console.error(e);
      }
    }
    setLoading(false);
  }, [page, filters]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (!data || errorMsg)) {
        loadPage();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [data, errorMsg, loadPage]);

  useEffect(() => {
    loadPage();
    // Auto-refresh UI every 5 hours
    const timer = setInterval(() => {
      loadPage();
    }, 5 * 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, [loadPage]);

  const handleRefreshBQ = async () => {
    setRefreshing(true);
    try {
      const r = await fetch('/api/refresh', { method: 'POST' });
      if (r.ok) {
        const info = await r.json();
        setMeta((m) => ({ ...m, last_updated: info.last_updated }));
      }
      await loadPage();
    } finally {
      setRefreshing(false);
    }
  };

  const navGroups: { label: string; items: { id: PageId; label: string; icon: React.ReactNode }[] }[] = [
    {
      label: 'Início',
      items: [{ id: 'home', label: 'Home / Visão Geral', icon: <Home className="w-4 h-4" /> }],
    },
    {
      label: 'Controle de Ganhos',
      items: [
        { id: 'ganhos-impo', label: 'Ganhos Gerais - Impo', icon: <Coins className="w-4 h-4" /> },
        { id: 'ganhos-mi', label: 'Ganhos Gerais - MI', icon: <Coins className="w-4 h-4" /> },
        { id: 'ganhos-estimados', label: 'Ganhos Estimados', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'mensal-impo', label: 'Ganhos Mensais - Impo', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'mensal-mi', label: 'Ganhos Mensais - MI', icon: <BarChart3 className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Controle de Saldo',
      items: [
        { id: 'saldos-impo', label: 'Saldo Aquisição - Impo', icon: <Scale className="w-4 h-4" /> },
        { id: 'saldos-mi', label: 'Saldo Aquisição - MI', icon: <Scale className="w-4 h-4" /> },
        { id: 'saldos-expo', label: 'Saldo Exportação', icon: <PackageCheck className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Comprovação & Nacionalização',
      items: [
        { id: 'comprovacao', label: 'Comprovação (Imp & Exp)', icon: <FileCheck2 className="w-4 h-4" /> },
        { id: 'nacionalizacao', label: 'Controle de Nacionalização', icon: <ShieldAlert className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Controles do AC',
      items: [
        { id: 'aditivo', label: 'Controle de Aditivo', icon: <FileSpreadsheet className="w-4 h-4" /> },
        { id: 'indice-cambial', label: 'Índice Cambial', icon: <TrendingUp className="w-4 h-4" /> },
        { id: 'vencimentos', label: 'Controle de Vencimentos', icon: <CalendarClock className="w-4 h-4" /> },
      ],
    },
  ];

  const renderContent = () => {
    if ((loading && !data) || !data || dataPage !== page) {
      return (
        <div className="p-12 text-center text-slate-500 dark:text-slate-400">
          Carregando dados...
        </div>
      );
    }

    if (page === 'home') {
      const resumo = Object.entries(data.resumo_por_ac || {}) as [string, any][];
      const totImpoSav = resumo.reduce((s, [, v]) => s + v.impo_saving, 0);
      const totImpoCash = resumo.reduce((s, [, v]) => s + v.impo_cash, 0);
      const totMiCash = resumo.reduce((s, [, v]) => s + v.mi_cash, 0);
      const totImpoIcms = resumo.reduce((s, [, v]) => s + v.impo_icms, 0);
      const totMiIcms = resumo.reduce((s, [, v]) => s + v.mi_icms, 0);

      const chartData = resumo
        .map(([ac, v]) => {
          const icmsVal = v.impo_icms + v.mi_icms;
          const totalGeral = v.impo_saving + v.impo_cash + v.mi_cash + icmsVal;
          const shortPlanta = String(v.planta || '')
            .replace('P&G - ', '');
          return {
            ac: `${ac} • ${shortPlanta}`,
            saving_impo: v.impo_saving,
            cash_impo: v.impo_cash,
            cash_mi: v.mi_cash,
            icms: icmsVal,
            total_geral: totalGeral,
          };
        })
        .sort((a, b) => b.total_geral - a.total_geral);

      return (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-gerdau-navy via-gerdau-blue to-slate-800 text-white rounded-2xl p-6 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-4 bg-white/95 px-4 py-2 rounded-xl shadow-sm">
                    <img src="/logos/pibernat-dark.svg" alt="Pibernat Logística" className="h-7 w-auto object-contain" />
                    <span className="h-5 w-px bg-slate-300" />
                    <img src="/logos/pg.png" alt="P&G" className="h-7 w-auto object-contain" />
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gerdau-accent/20 text-gerdau-accent text-[11px] font-semibold uppercase tracking-widest">
                    Drawback Suspensão & Isenção
                  </div>
                </div>
                <h1 className="text-2xl font-bold mt-2">Painel Executivo — Drawback P&G</h1>
                <p className="text-sm text-blue-100 mt-1">
                  Visão consolidada de benefícios fiscais, saldos e processos vinculados aos Atos Concessórios da P&amp;G.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 text-right">
                  <div className="text-[10px] text-blue-200 uppercase tracking-wider">Benefício Total (Saving + Cash)</div>
                  <div className="text-lg font-extrabold text-gerdau-accent tabular-nums">
                    {fmtBRL(totImpoSav + totImpoCash + totMiCash)}
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-3.5 py-2 rounded-xl text-xs font-medium border border-white/10">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{resumo.length} Atos Concessórios Monitorados</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="SAVING Importação" value={fmtBRL(totImpoSav)} sub="II + AFRMM" accent="navy" />
            <KpiCard label="CASH Importação" value={fmtBRL(totImpoCash)} sub="IPI + PIS + COFINS" accent="emerald" />
            <KpiCard label="CASH Mercado Interno" value={fmtBRL(totMiCash)} sub="IPI + PIS + COFINS" accent="blue" />
            <KpiCard
              label="ICMS (Demonstrativo Próprio)"
              value={fmtBRL(totImpoIcms + totMiIcms)}
              sub={`Impo: ${fmtBRL(totImpoIcms)} • MI: ${fmtBRL(totMiIcms)}`}
              accent="rose"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Comparativo de Benefícios por Ato Concessório (R$)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Ranking por volume total (Saving + Cash + ICMS)</p>
                </div>
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {resumo.length} Atos Concessórios
                </span>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 64, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
                    <XAxis
                      type="number"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : `${(v / 1_000).toFixed(0)}k`)}
                    />
                    <YAxis
                      type="category"
                      dataKey="ac"
                      width={155}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.96)',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
                        padding: '10px 12px',
                      }}
                      itemStyle={{ color: '#f8fafc', fontWeight: 600 }}
                      labelStyle={{ color: '#cbd5e1', fontWeight: 700, marginBottom: '4px' }}
                      formatter={(v: number) => fmtBRL(v)}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
                    <Bar dataKey="saving_impo" stackId="a" name="Saving Impo" fill="#134074" barSize={28} />
                    <Bar dataKey="cash_impo" stackId="a" name="Cash Impo" fill="#059669" barSize={28} />
                    <Bar dataKey="cash_mi" stackId="a" name="Cash MI" fill="#0284c7" barSize={28} />
                    <Bar dataKey="icms" stackId="a" name="ICMS (Dif.)" fill="#E11D48" radius={[0, 6, 6, 0]} barSize={28}>
                      <LabelList
                        dataKey="total_geral"
                        position="right"
                        formatter={(v: number) =>
                          v >= 1_000_000 ? `R$ ${(v / 1_000_000).toFixed(1)}M` : `R$ ${(v / 1_000).toFixed(0)}k`
                        }
                        style={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Composição dos Ganhos</h3>
                <span className="text-[11px] font-medium text-slate-400">% do total</span>
              </div>
              {(() => {
                const pieData = [
                  { name: 'Cash Impo', value: totImpoCash, color: '#059669' },
                  { name: 'Cash MI', value: totMiCash, color: '#0284c7' },
                  { name: 'Saving Impo', value: totImpoSav, color: '#134074' },
                  { name: 'ICMS (Dif.)', value: totImpoIcms + totMiIcms, color: '#E11D48' },
                ];
                const pieTotal = pieData.reduce((s, d) => s + d.value, 0) || 1;
                return (
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="relative h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={54}
                            outerRadius={78}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'rgba(15, 23, 42, 0.96)',
                              borderColor: '#334155',
                              borderRadius: '12px',
                              color: '#f8fafc',
                              fontSize: '12px',
                              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
                              padding: '8px 12px',
                            }}
                            itemStyle={{ color: '#f8fafc', fontWeight: 600 }}
                            labelStyle={{ color: '#cbd5e1', fontWeight: 700 }}
                            formatter={(v: number) => fmtBRL(v)}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Total Geral</span>
                        <span className="text-sm font-extrabold text-slate-800 dark:text-white tabular-nums">
                          {`R$ ${(pieTotal / 1_000_000).toFixed(1)}M`}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {pieData.map((d) => {
                        const pct = (d.value / pieTotal) * 100;
                        return (
                          <div key={d.name} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                                <span>{d.name}</span>
                              </div>
                              <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                                {pct.toFixed(1)}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: d.color }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {resumo.map(([ac, v]) => (
              <div key={ac} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-gerdau-navy text-white">AC {ac}</span>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      onClick={() => {
                        setFilters({ ...EMPTY_FILTERS, ac });
                        setPage('ganhos-impo');
                      }}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Ganhos →
                    </button>
                    <button
                      onClick={() => {
                        setFilters({ ...EMPTY_FILTERS, ac });
                        setPage('saldos-impo');
                      }}
                      className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                    >
                      Saldos →
                    </button>
                  </div>
                </div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-2">{v.planta}</div>
                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Saving Impo:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{fmtBRL(v.impo_saving)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash Impo:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{fmtBRL(v.impo_cash)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cash MI:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{fmtBRL(v.mi_cash)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ICMS Impo:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{fmtBRL(v.impo_icms)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ICMS MI:</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{fmtBRL(v.mi_icms)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-amber-600 dark:text-amber-400 font-medium">Estimado Total:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {fmtBRL((v.saving_estimado || 0) + (v.cash_estimado || 0))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {(data.alertas_saldo || []).length > 0 && (
            <DataTable
              title="Alertas de Saldo Crítico (Insumos com >= 90% adquirido)"
              rows={data.alertas_saldo || []}
              columns={[
                { key: 'planta', label: 'Planta' },
                { key: 'ac', label: 'N° AC' },
                { key: 'nro_item', label: 'Item', align: 'right' },
                { key: 'insumo', label: 'Insumo' },
                { key: 'procedencia', label: 'Procedência' },
                {
                  key: 'adquirido_pct',
                  label: 'Adquirido %',
                  align: 'right',
                  render: (v) => (
                    <span className={`font-bold ${(v as number) >= 100 ? 'text-rose-600' : 'text-amber-600'}`}>
                      {fmtPct(v as number)}
                    </span>
                  ),
                },
                { key: 'saldo_qtd', label: 'Saldo Restante', align: 'right', render: (v) => fmtNum(v as number) },
              ]}
              exportName="alertas_saldo_critico.csv"
              maxRows={25}
              onRowClick={(row) =>
                setSelectedProcess({
                  row,
                  kind: 'item',
                  linkedProcesses: (row.linked_processes as Record<string, unknown>[]) || [],
                })
              }
            />
          )}
        </div>
      );
    }

    if (page === 'ganhos-impo') {
      const itemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'qtd_realizada', label: 'Qtd (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'ii', label: 'II', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'ipi', label: 'IPI', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'pis', label: 'PIS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cofins', label: 'COFINS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'afrmm', label: 'AFRMM', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'icms', label: 'ICMS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'saving', label: 'SAVING', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
        { key: 'cash', label: 'CASH', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
      ];
      const procCols: Column<any>[] = [
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'nro_declaracao', label: 'N° DI / DUIMP' },
        { key: 'data_desembaraco', label: 'Desembaraço' },
        { key: 'ncm', label: 'NCM' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'qtd_realizada', label: 'Qtd (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'valor_aduaneiro', label: 'Valor Aduaneiro', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'saving', label: 'SAVING', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cash', label: 'CASH', align: 'right', render: (v) => fmtBRL(v as number) },
      ];
      const top10Impo = [...(data.por_item || [])]
        .sort((a, b) => (b.saving + b.cash) - (a.saving + a.cash))
        .slice(0, 10);
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <KpiCard label="Total SAVING Realizado" value={fmtBRL(data.kpis?.saving_total)} sub="II + AFRMM" accent="navy" />
            <KpiCard label="Total CASH Realizado" value={fmtBRL(data.kpis?.cash_total)} sub="IPI + PIS + COFINS" accent="emerald" />
            <KpiCard label="Total ICMS (Demonstrativo)" value={fmtBRL(data.kpis?.icms_total)} sub="Diferença ICMS s/ DB x c/ DB" accent="rose" />
            <KpiCard label="Valor Aduaneiro Total" value={fmtBRL(data.kpis?.valor_aduaneiro)} accent="blue" />
            <KpiCard label="DIs / DUIMPs Vinculadas" value={String(data.kpis?.processos ?? 0)} accent="amber" />
          </div>
          {top10Impo.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-800 mb-3">Top 10 Insumos — SAVING vs CASH vs ICMS (Importação)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top10Impo}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="insumo" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}k`)} />
                    <Tooltip formatter={(v: number) => fmtBRL(v)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="saving" name="SAVING" fill="#0B2545" />
                    <Bar dataKey="cash" name="CASH" fill="#059669" />
                    <Bar dataKey="icms" name="ICMS (Dif.)" fill="#E11D48" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          <DataTable
            title="Controle de Ganhos por Item (Importação)"
            subtitle="Clique em um item para ver os processos vinculados"
            rows={data.por_item || []}
            columns={itemCols}
            exportName="ganhos_impo_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'item',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item
                ),
              })
            }
          />
          <DataTable
            title="Controle de Ganhos por Processo (DI / DUIMP)"
            subtitle="Clique em uma linha para abrir os detalhes e a memória de cálculo"
            rows={data.por_processo || []}
            columns={procCols}
            exportName="ganhos_impo_processo.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'impo' })}
          />
        </div>
      );
    }

    if (page === 'ganhos-mi') {
      const itemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'qtd_realizada', label: 'Peso (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'valor_rs', label: 'Valor NF', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'ipi', label: 'IPI', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'pis', label: 'PIS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cofins', label: 'COFINS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'icms', label: 'ICMS', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cash', label: 'CASH', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
      ];
      const procCols: Column<any>[] = [
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'numero_nf', label: 'N° NF' },
        { key: 'data_emissao', label: 'Emissão' },
        { key: 'ncm', label: 'NCM' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'valor_rs', label: 'Valor NF', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cash', label: 'CASH', align: 'right', render: (v) => fmtBRL(v as number) },
      ];
      const top10Mi = [...(data.por_item || [])]
        .sort((a, b) => b.cash - a.cash)
        .slice(0, 10);
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Notas Fiscais Vinculadas" value={fmtNum(data.kpis?.notas_vinculadas, 0)} accent="navy" />
            <KpiCard label="Total CASH Realizado (MI)" value={fmtBRL(data.kpis?.cash_total)} sub="IPI + PIS + COFINS" accent="emerald" />
            <KpiCard label="Total ICMS (Demonstrativo)" value={fmtBRL(data.kpis?.icms_total)} sub="Diferença ICMS s/ DB x c/ DB" accent="rose" />
            <KpiCard label="Valor Total NFs (R$)" value={fmtBRL(data.kpis?.valor_rs)} accent="blue" />
          </div>
          {top10Mi.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-800 mb-3">Top 10 Insumos — CASH vs ICMS (Mercado Interno)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top10Mi}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="insumo" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}k`)} />
                    <Tooltip formatter={(v: number) => fmtBRL(v)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="cash" name="CASH (IPI+PIS+COFINS)" fill="#059669" />
                    <Bar dataKey="icms" name="ICMS (Dif.)" fill="#E11D48" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          <DataTable
            title="Controle de Ganhos por Item (Mercado Interno)"
            subtitle="Clique em um item para ver as NFs vinculadas"
            rows={data.por_item || []}
            columns={itemCols}
            exportName="ganhos_mi_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'item',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item
                ),
              })
            }
          />
          <DataTable
            title="Controle de Ganhos por Nota Fiscal (amostra até 1.000 linhas)"
            subtitle="Clique em uma linha para abrir os detalhes e a memória de cálculo"
            rows={data.por_processo || []}
            columns={procCols}
            exportName="ganhos_mi_nf.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'mi' })}
          />
        </div>
      );
    }

    if (page === 'ganhos-estimados') {
      const acCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'modalidade', label: 'Modalidade' },
        { key: 'saving_realizado', label: 'Saving Realizado', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cash_realizado', label: 'Cash Realizado', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'a_realizar_total', label: 'A Realizar (Saldo)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'saving_estimado', label: 'Saving Estimado', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'cash_estimado', label: 'Cash Estimado', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'total_estimado', label: 'Total Estimado', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
        { key: 'atingimento_pct', label: 'Realizado %', align: 'right', render: (v) => fmtPct(v as number) },
      ];
      const itemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'procedencia', label: 'Procedência' },
        { key: 'total_realizado', label: 'Realizado (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'total_estimado', label: 'Estimado Total (R$)', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
        { key: 'atingimento_pct', label: 'Realizado %', align: 'right', render: (v) => fmtPct(v as number) },
        { key: 'metodo', label: 'Metodologia' },
      ];
      const chartRows = (data.por_ac || []).map((r: any) => ({
        ac: r.ac,
        realizado: r.total_realizado,
        a_realizar: r.a_realizar_total,
      }));
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Ganho Total Estimado" value={fmtBRL(data.kpis?.total_estimado)} sub={`Realizado: ${fmtPct(data.kpis?.atingimento_pct)}`} accent="navy" />
            <KpiCard label="Total Realizado (Saving + Cash)" value={fmtBRL(data.kpis?.total_realizado)} accent="emerald" />
            <KpiCard label="Potencial a Realizar (Saldo)" value={fmtBRL(data.kpis?.a_realizar_total)} accent="amber" />
            <KpiCard label="ICMS Estimado Total" value={fmtBRL(data.kpis?.icms_estimado)} sub={`Saving Est: ${fmtBRL(data.kpis?.saving_estimado)}`} accent="rose" />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">
              Ganhos Estimados por Ato Concessório: Realizado vs A Realizar (R$)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartRows} margin={{ top: 8, right: 24, left: 16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
                  <XAxis dataKey="ac" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : `${(v / 1_000).toFixed(0)}k`)} />
                  <Tooltip formatter={(v: number) => fmtBRL(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="realizado" stackId="e" name="Realizado (R$)" fill="#059669" />
                  <Bar dataKey="a_realizar" stackId="e" name="A Realizar s/ Saldo (R$)" fill="#f5b800" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DataTable
            title="Ganhos Estimados por Ato Concessório"
            subtitle="Clique em uma linha para abrir os detalhes do AC"
            rows={data.por_ac || []}
            columns={acCols}
            exportName="ganhos_estimados_ac.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'ac' })}
          />
          <DataTable
            title="Ganhos Estimados por Item"
            subtitle="Clique em uma linha para abrir os detalhes e indicadores do item"
            rows={data.por_item || []}
            columns={itemCols}
            exportName="ganhos_estimados_item.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'item' })}
          />
        </div>
      );
    }

    if (page === 'mensal-impo') {
      const m = data.mensal || [];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <KpiCard label="Total SAVING Realizado" value={fmtBRL(data.kpis?.saving_total)} accent="navy" />
            <KpiCard label="Total CASH Realizado" value={fmtBRL(data.kpis?.cash_total)} sub="IPI + PIS + COFINS" accent="emerald" />
            <KpiCard label="Total ICMS (Demonstrativo)" value={fmtBRL(data.kpis?.icms_total)} accent="rose" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MonthlyChart title="Total SAVING Realizado e Acumulado" data={m} barKey="saving" lineKey="saving_acum" />
            <MonthlyChart title="Total CASH Realizado e Acumulado" data={m} barKey="cash" lineKey="cash_acum" barColor="#059669" />
            <MonthlyChart title="Total II Realizado e Acumulado" data={m} barKey="ii" lineKey="ii_acum" />
            <MonthlyChart title="Total IPI Realizado e Acumulado" data={m} barKey="ipi" lineKey="ipi_acum" />
            <MonthlyChart title="Total PIS Realizado e Acumulado" data={m} barKey="pis" lineKey="pis_acum" />
            <MonthlyChart title="Total COFINS Realizado e Acumulado" data={m} barKey="cofins" lineKey="cofins_acum" />
            <MonthlyChart title="Total AFRMM Realizado e Acumulado" data={m} barKey="afrmm" lineKey="afrmm_acum" />
            <MonthlyChart title="Total ICMS Realizado e Acumulado" data={m} barKey="icms" lineKey="icms_acum" />
          </div>
        </div>
      );
    }

    if (page === 'mensal-mi') {
      const m = data.mensal || [];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <KpiCard label="Notas Fiscais Vinculadas" value={fmtNum(data.kpis?.notas_vinculadas, 0)} accent="navy" />
            <KpiCard label="Total CASH Realizado (MI)" value={fmtBRL(data.kpis?.cash_total)} sub="IPI + PIS + COFINS" accent="emerald" />
            <KpiCard label="Total ICMS (Demonstrativo)" value={fmtBRL(data.kpis?.icms_total)} accent="rose" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MonthlyChart title="Total CASH Realizado e Acumulado (MI)" data={m} barKey="cash" lineKey="cash_acum" barColor="#059669" />
            <MonthlyChart title="Total IPI Realizado e Acumulado (MI)" data={m} barKey="ipi" lineKey="ipi_acum" />
            <MonthlyChart title="Total PIS Realizado e Acumulado (MI)" data={m} barKey="pis" lineKey="pis_acum" />
            <MonthlyChart title="Total COFINS Realizado e Acumulado (MI)" data={m} barKey="cofins" lineKey="cofins_acum" />
            <MonthlyChart title="Total ICMS Realizado e Acumulado (MI)" data={m} barKey="icms" lineKey="icms_acum" />
          </div>
        </div>
      );
    }

    if (page === 'saldos-expo') {
      const itemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'modalidade', label: 'Modalidade' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Produto Exportação' },
        { key: 'ncm', label: 'NCM' },
        { key: 'unidade', label: 'Unid' },
        { key: 'qtd_aprovada', label: 'Qtd a Comprovar', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'qtd_comprovada', label: 'Qtd Comprovada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'saldo_exportar', label: 'Saldo a Exportar', align: 'right', render: (v) => <b>{fmtNum(v as number)}</b> },
        { key: 'usd_aprovado', label: 'USD Aprovado', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'usd_comprovado', label: 'USD Comprovado', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'comprovado_pct', label: 'Comprovado %', align: 'right', render: (v) => fmtPct(v as number) },
      ];
      const procCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'nro_due', label: 'N° DUE' },
        { key: 'situacao_due', label: 'Situação DUE' },
        { key: 'data_embarque', label: 'Data Embarque' },
        { key: 'insumo', label: 'Produto' },
        { key: 'ncm', label: 'NCM' },
        { key: 'qtd_estatistica', label: 'Qtd Estatística', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'qtd_comprovada', label: 'Qtd Comprovada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'valor_comprovado', label: 'USD Comprovado', align: 'right', render: (v) => fmtUSD(v as number) },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Qtd Total a Comprovar" value={fmtNum(data.kpis?.qtd_a_comprovar)} accent="navy" />
            <KpiCard label="Qtd Comprovada (Exp)" value={fmtNum(data.kpis?.qtd_comprovada)} accent="emerald" />
            <KpiCard label="Saldo a Exportar" value={fmtNum(data.kpis?.saldo_exportar)} accent="amber" />
            <KpiCard label="Maior Saldo a Exportar" value={fmtNum(data.kpis?.maior_saldo)} sub={`Comprovado: ${fmtPct(data.kpis?.comprovado_pct)}`} accent="rose" />
          </div>
          <DataTable
            title="Controle de Saldo a Exportar por Produto"
            subtitle="Clique em uma linha para abrir os detalhes e as DUEs vinculadas"
            rows={data.por_item || []}
            columns={itemCols}
            exportName="saldo_exportacao_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'item',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item,
                ),
              })
            }
          />
          <DataTable
            title="Comprovação por DUE (Exportação)"
            subtitle="Clique em uma linha para abrir os detalhes da DUE"
            rows={data.por_processo || []}
            columns={procCols}
            exportName="saldo_exportacao_due.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'due' })}
          />
        </div>
      );
    }

    if (page === 'comprovacao') {
      const impItemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'modalidade', label: 'Modalidade' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'unidade', label: 'Unid' },
        { key: 'qtd_insumo', label: 'Qtd Realizada (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'qtd_comprovada_exp', label: 'Qtd Comprovada (KG)', align: 'right', render: (v) => <b>{fmtNum(v as number)}</b> },
      ];
      const expProcCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'nro_due', label: 'N° DUE' },
        { key: 'situacao_due', label: 'Situação DUE' },
        { key: 'data_registro', label: 'Data Registro' },
        { key: 'data_embarque', label: 'Data Embarque' },
        { key: 'insumo', label: 'Referência Exp' },
        { key: 'qtd_estatistica', label: 'Qtd Exportada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'qtd_comprovada', label: 'Qtd Utilizada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'valor_comprovado', label: 'Valor Comprovado (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Insumo Realizado (KG)" value={fmtNum(data.kpis?.insumo_realizado)} accent="navy" />
            <KpiCard label="Insumo Comprovado (KG)" value={fmtNum(data.kpis?.insumo_comprovado)} accent="emerald" />
            <KpiCard label="Exportação Realizada (KG)" value={fmtNum(data.kpis?.exp_exportada)} accent="blue" />
            <KpiCard label="Exportação Utilizada (KG)" value={fmtNum(data.kpis?.exp_utilizada)} accent="amber" />
          </div>
          <DataTable
            title="Controle de Comprovação — Insumo por Item"
            subtitle="Clique em uma linha para abrir os detalhes e os processos vinculados"
            rows={data.insumo_por_item || []}
            columns={impItemCols}
            exportName="comprovacao_insumo_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'item',
                linkedProcesses: (data.insumo_por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item,
                ),
              })
            }
          />
          <DataTable
            title="Controle de Utilização — Exportação (DUEs)"
            subtitle="Clique em uma linha para abrir os detalhes da DUE"
            rows={data.exp_por_processo || []}
            columns={expProcCols}
            exportName="comprovacao_exportacao_due.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'due' })}
          />
        </div>
      );
    }

    if (page === 'nacionalizacao') {
      const itemCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'modalidade', label: 'Modalidade' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'qtd_nacionalizar', label: 'Qtd a Nacionalizar (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'beneficio', label: 'Benefício (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'juros', label: 'Juros (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'multa', label: 'Multa (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'total_nacionalizar', label: 'Total a Nacionalizar (R$)', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
      ];
      const procCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'nro_declaracao', label: 'DI / DUIMP' },
        { key: 'data_desembaraco', label: 'Desembaraço' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'qtd_nacionalizar', label: 'Qtd (KG)', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'beneficio', label: 'Benefício (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'juros', label: 'Juros (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'multa', label: 'Multa (R$)', align: 'right', render: (v) => fmtBRL(v as number) },
        { key: 'total_nacionalizar', label: 'Total (R$)', align: 'right', render: (v) => <b>{fmtBRL(v as number)}</b> },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Qtd Total a Nacionalizar (KG)" value={fmtNum(data.kpis?.qtd_total)} accent="navy" />
            <KpiCard label="Estimativa Total (R$)" value={fmtBRL(data.kpis?.estimativa_total)} accent="rose" />
            <KpiCard label="Benefício Suspenso (R$)" value={fmtBRL(data.kpis?.beneficio_total)} accent="amber" />
            <KpiCard label="Juros + Multa (R$)" value={fmtBRL(data.kpis?.juros_multa_total)} accent="blue" />
          </div>
          <DataTable
            title="Controle de Nacionalização por Item"
            subtitle="Clique em uma linha para abrir os detalhes e processos de nacionalização"
            rows={data.por_item || []}
            columns={itemCols}
            exportName="nacionalizacao_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'nac',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item,
                ),
              })
            }
          />
          <DataTable
            title="Controle de Nacionalização por Processo"
            subtitle="Clique em uma linha para abrir o detalhamento (Benefício, Juros e Multa)"
            rows={data.por_processo || []}
            columns={procCols}
            exportName="nacionalizacao_processo.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'nac' })}
          />
        </div>
      );
    }

    if (page === 'saldos-impo' || page === 'saldos-mi') {
      const isImpo = page === 'saldos-impo';
      const cols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        {
          key: 'procedencia',
          label: 'Procedência',
          render: (v) => {
            const p = String(v || '');
            const cls =
              p === 'NACIONAL / IMPORTADO'
                ? 'bg-purple-100 text-purple-800'
                : p === 'IMPORTADO'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-emerald-100 text-emerald-800';
            return <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${cls}`}>{p}</span>;
          },
        },
        { key: 'ncm', label: 'NCM' },
        { key: 'unidade', label: 'Unid' },
        { key: 'qtd_aprovada', label: 'Qtd Aprovada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'qtd_realizada', label: 'Qtd Realizada', align: 'right', render: (v) => fmtNum(v as number) },
        ...(isImpo ? [{ key: 'qtd_provisionada' as const, label: 'Qtd Provisionada', align: 'right' as const, render: (v: unknown) => fmtNum(v as number) }] : []),
        { key: 'saldo_qtd', label: 'Saldo (Qtd)', align: 'right', render: (v) => <b>{fmtNum(v as number)}</b> },
        { key: 'usd_aprovado', label: 'USD Aprovado', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'usd_realizado', label: 'USD Realizado', align: 'right', render: (v) => fmtUSD(v as number) },
        ...(isImpo ? [{ key: 'usd_provisionado' as const, label: 'USD Provisionado', align: 'right' as const, render: (v: unknown) => fmtUSD(v as number) }] : []),
        { key: 'saldo_usd', label: 'Saldo (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
        {
          key: 'adquirido_pct',
          label: 'Adquirido %',
          align: 'right',
          render: (v) => {
            const pct = Number(v ?? 0);
            const barColor = pct >= 95 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
            return (
              <div className="flex items-center justify-end gap-2">
                <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
                </div>
                <span className="tabular-nums font-medium">{fmtPct(pct)}</span>
              </div>
            );
          },
        },
      ];
      const top10 = [...(data.por_item || [])].sort((a, b) => b.qtd_aprovada - a.qtd_aprovada).slice(0, 10);
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard label="Qtd Total Aprovada" value={fmtNum(data.kpis?.qtd_aprovada)} accent="navy" />
            <KpiCard label="Qtd Total Realizada" value={fmtNum(data.kpis?.qtd_realizada)} accent="emerald" />
            <KpiCard label="Saldo Restante" value={fmtNum(data.kpis?.saldo_qtd)} accent="blue" />
            <KpiCard label="Adquirido Total (Ponderado)" value={fmtPct(data.kpis?.adquirido_pct)} accent="amber" />
          </div>
          {top10.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Top 10 Insumos — Aprovado vs Realizado ({isImpo ? 'Importação' : 'Mercado Interno'})
                </h3>
                <span className="text-[11px] font-medium text-slate-400">Volume em KG</span>
              </div>
              <div className="h-68 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top10} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
                    <XAxis
                      dataKey="insumo"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      tickFormatter={(v) => {
                        const s = String(v ?? '');
                        return s.length > 16 ? `${s.slice(0, 16)}…` : s;
                      }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v) =>
                        v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}M` : v >= 1_000 ? `${(v / 1_000).toFixed(0)}k` : String(v)
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.96)',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#f8fafc', fontWeight: 600 }}
                      labelStyle={{ color: '#cbd5e1', fontWeight: 700, marginBottom: '4px' }}
                      formatter={(v: number) => `${fmtNum(v)} KG`}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
                    <Bar dataKey="qtd_aprovada" name="Aprovado" fill="#134074" radius={[5, 5, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="qtd_realizada" name="Realizado" fill="#059669" radius={[5, 5, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          <DataTable
            title={`Controle de Saldo por Item (${isImpo ? 'Importado' : 'Nacional'})`}
            subtitle="Clique em um item para ver os documentos vinculados"
            rows={data.por_item || []}
            columns={cols}
            exportName={`saldos_${isImpo ? 'impo' : 'mi'}_item.csv`}
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'item',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item
                ),
              })
            }
          />
          <DataTable
            title={`Controle de Saldo por Processo (${isImpo ? 'DI / DUIMP' : 'Notas Fiscais'})`}
            rows={data.por_processo || []}
            columns={
              isImpo
                ? [
                    { key: 'planta', label: 'Planta' },
                    { key: 'ac', label: 'N° AC' },
                    { key: 'nro_item', label: 'Item', align: 'right' },
                    { key: 'nro_declaracao', label: 'Declaração' },
                    { key: 'data_desembaraco', label: 'Desembaraço' },
                    { key: 'insumo', label: 'Insumo' },
                    { key: 'ncm', label: 'NCM' },
                    { key: 'unidade', label: 'Unid' },
                    { key: 'qtd_realizada', label: 'Qtd Realizada', align: 'right', render: (v) => fmtNum(v as number) },
                    { key: 'valor_usd', label: 'USD Realizado', align: 'right', render: (v) => fmtUSD(v as number) },
                  ]
                : [
                    { key: 'planta', label: 'Planta' },
                    { key: 'ac', label: 'N° AC' },
                    { key: 'nro_item', label: 'Item', align: 'right' },
                    { key: 'numero_nf', label: 'N° NF' },
                    { key: 'data_emissao', label: 'Emissão' },
                    { key: 'insumo', label: 'Insumo' },
                    { key: 'ncm', label: 'NCM' },
                    { key: 'unidade', label: 'Unid' },
                    { key: 'qtd_realizada', label: 'Qtd Realizada', align: 'right', render: (v) => fmtNum(v as number) },
                    { key: 'valor_usd', label: 'USD Realizado', align: 'right', render: (v) => fmtUSD(v as number) },
                  ]
            }
            exportName={`saldos_${isImpo ? 'impo' : 'mi'}_processo.csv`}
            subtitle="Clique em uma linha para abrir os detalhes e a memória de cálculo"
            onRowClick={(row) => setSelectedProcess({ row, kind: isImpo ? 'impo' : 'mi' })}
          />
        </div>
      );
    }

    if (page === 'aditivo') {
      const cols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'procedencia', label: 'Procedência' },
        {
          key: 'atualizar',
          label: 'Atualizar valor?',
          render: (v) => (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                v === 'Sim' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {String(v)}
            </span>
          ),
        },
        { key: 'unit_inicial', label: 'Unit. Inicial (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'unit_realizado', label: 'Unit. Realizado (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'usd_aprovado', label: 'USD Aprovado', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'usd_realizado', label: 'USD Realizado', align: 'right', render: (v) => fmtUSD(v as number) },
      ];
      const procCols: Column<any>[] = [
        { key: 'planta', label: 'Planta' },
        { key: 'ac', label: 'N° AC' },
        { key: 'nro_item', label: 'Item', align: 'right' },
        { key: 'documento', label: 'DI / DUIMP / NF' },
        { key: 'insumo', label: 'Insumo' },
        {
          key: 'atualizar',
          label: 'Atualizar valor?',
          render: (v) => (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                v === 'Sim' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {String(v)}
            </span>
          ),
        },
        { key: 'unit_inicial', label: 'Unit. Inicial (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'unit_realizado', label: 'Unit. Realizado (USD)', align: 'right', render: (v) => fmtUSD(v as number) },
        { key: 'qtd_realizada', label: 'Qtd Realizada', align: 'right', render: (v) => fmtNum(v as number) },
        { key: 'usd_realizado', label: 'USD Realizado', align: 'right', render: (v) => fmtUSD(v as number) },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KpiCard label="Sem necessidade de atualizar valor" value={String(data.kpis?.sem_necessidade ?? 0)} accent="emerald" />
            <KpiCard label="Com necessidade de atualizar valor" value={String(data.kpis?.com_necessidade ?? 0)} accent="rose" />
          </div>
          <DataTable
            title="Controle de Aditivo de Valor (USD) por Item"
            subtitle="Clique em uma linha para abrir os detalhes e processos vinculados"
            rows={data.rows || []}
            columns={cols}
            exportName="controle_aditivo_item.csv"
            onRowClick={(row) =>
              setSelectedProcess({
                row,
                kind: 'aditivo',
                linkedProcesses: (data.por_processo || []).filter(
                  (p: any) => p.ac === row.ac && p.nro_item === row.nro_item,
                ),
              })
            }
          />
          <DataTable
            title="Controle de Aditivo de Valor (USD) por Processo (DI / NF)"
            subtitle="Clique em uma linha para abrir os detalhes do processo"
            rows={data.por_processo || []}
            columns={procCols}
            exportName="controle_aditivo_processo.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'aditivo' })}
          />
        </div>
      );
    }

    if (page === 'indice-cambial') {
      const cols: Column<any>[] = [
        { key: 'planta', label: 'Planta P&G' },
        { key: 'ac', label: 'N° AC' },
        { key: 'tipo', label: 'Tipo' },
        { key: 'modalidade', label: 'Modalidade' },
        { key: 'situacao', label: 'Situação' },
        { key: 'data_abertura', label: 'Abertura' },
        { key: 'data_vencimento', label: 'Vencimento' },
        { key: 'indice_autorizado', label: 'Índice Autorizado %', align: 'right', render: (v) => fmtPct(v as number) },
        { key: 'indice_realizado', label: 'Índice Realizado %', align: 'right', render: (v) => fmtPct(v as number) },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KpiCard label="Atos Concessórios Vigentes" value={String(data.kpis?.acs_vigentes ?? 0)} accent="navy" />
            <KpiCard label="Índice Cambial Realizado Médio" value={fmtPct(data.kpis?.indice_medio_realizado)} accent="amber" />
          </div>
          <DataTable
            title="Controle de Índice Cambial por Ato Concessório"
            subtitle="Clique em uma linha para abrir os detalhes do Ato Concessório"
            rows={data.rows || []}
            columns={cols}
            exportName="indice_cambial.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'ac' })}
          />
        </div>
      );
    }

    if (page === 'vencimentos') {
      const cols: Column<any>[] = [
        { key: 'planta', label: 'Planta P&G' },
        { key: 'ac', label: 'N° AC' },
        { key: 'tipo', label: 'Tipo' },
        { key: 'situacao', label: 'Situação' },
        { key: 'data_abertura', label: 'Data Abertura' },
        { key: 'data_vencimento', label: 'Data Vencimento' },
        { key: 'vigencia_dias', label: 'Vigência (Dias)', align: 'right' },
        { key: 'dias_para_vencimento', label: 'Dias p/ Vencimento', align: 'right' },
        { key: 'tempo_uso_pct', label: 'Tempo de Uso %', align: 'right', render: (v) => fmtPct(v as number) },
      ];
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <KpiCard label="Atos Concessórios Vigentes" value={String(data.kpis?.acs_vigentes ?? 0)} accent="navy" />
            <KpiCard label="Tempo de Uso Médio (ACs)" value={fmtPct(data.kpis?.tempo_uso_medio_pct)} accent="amber" />
          </div>
          <DataTable
            title="Controle de Vencimento por Ato Concessório"
            subtitle="Clique em uma linha para abrir os detalhes do Ato Concessório"
            rows={data.rows || []}
            columns={cols}
            exportName="vencimentos.csv"
            onRowClick={(row) => setSelectedProcess({ row, kind: 'ac' })}
          />
        </div>
      );
    }
    return null;
  };

  if (showCover) {
    return (
      <CoverPage
        acs={meta.acs}
        onEnter={(target) => {
          if (target) setPage(target);
          setShowCover(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Sidebar */}
      <aside className="w-56 bg-gradient-to-b from-[#071930] via-gerdau-navy to-[#0c2b4f] text-slate-100 flex-shrink-0 flex flex-col">
        <div className="px-4 py-4 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <img src="/logos/pibernat-light.svg" alt="Pibernat Logística" className="h-7 w-auto object-contain" />
          </div>
          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
            <img src="/logos/pg.png" alt="P&G" className="h-6 w-auto object-contain brightness-0 invert" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-gerdau-accent">Drawback</span>
          </div>
          <button
            onClick={() => setShowCover(true)}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium text-blue-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-gerdau-accent" />
            <span>Voltar para a Capa</span>
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {navGroups.map((g) => (
            <div key={g.label}>
              <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {g.label}
              </div>
              <div className="space-y-0.5">
                {g.items.map((it) => (
                  <button
                    key={it.id}
                    onClick={() => setPage(it.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      page === it.id
                        ? 'bg-gerdau-accent text-gerdau-navy font-semibold'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {it.icon}
                    <span className="truncate">{it.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Filter Bar */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex flex-wrap items-center gap-2.5">
          <select
            value={filters.ac}
            onChange={(e) => setFilters((f) => ({ ...f, ac: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="">Todos os ACs</option>
            {meta.acs.map((a) => (
              <option key={a} value={a}>
                AC {a}
              </option>
            ))}
          </select>

          <select
            value={filters.modalidade}
            onChange={(e) => setFilters((f) => ({ ...f, modalidade: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="">Todas Modalidades</option>
            <option value="SUSPENSÃO">Suspensão</option>
            <option value="ISENÇÃO">Isenção</option>
          </select>

          <select
            value={filters.vigencia}
            onChange={(e) => setFilters((f) => ({ ...f, vigencia: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="">Todas Vigências</option>
            <option value="Vigente">Vigentes</option>
            <option value="Baixado">Baixados</option>
          </select>

          <select
            value={filters.planta}
            onChange={(e) => setFilters((f) => ({ ...f, planta: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="">Todas as Plantas</option>
            {meta.plantas.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Filtrar Insumo..."
            value={filters.insumo}
            onChange={(e) => setFilters((f) => ({ ...f, insumo: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 w-40 bg-white dark:bg-slate-800 dark:text-slate-100"
          />

          <input
            type="text"
            placeholder="NCM..."
            value={filters.ncm}
            onChange={(e) => setFilters((f) => ({ ...f, ncm: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 w-28 bg-white dark:bg-slate-800 dark:text-slate-100"
          />

          <input
            type="text"
            placeholder="DI / NF..."
            value={filters.doc}
            onChange={(e) => setFilters((f) => ({ ...f, doc: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 w-28 bg-white dark:bg-slate-800 dark:text-slate-100"
          />

          <input
            type="date"
            title="Data Inicial"
            value={filters.date_from}
            onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          />

          <input
            type="date"
            title="Data Final"
            value={filters.date_to}
            onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
            className="text-xs border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 dark:text-slate-100"
          />

          <button
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Limpar
          </button>

          <div className="ml-auto flex items-center gap-2">
            {meta.last_updated && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden xl:inline">
                Atualizado às {new Date(meta.last_updated).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Claro' : 'Escuro'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              onClick={handleRefreshBQ}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gerdau-navy text-white hover:bg-gerdau-blue disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Atualizando...' : 'Atualizar Dados'}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 overflow-y-auto">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={loadPage} className="underline font-semibold">Tentar novamente</button>
            </div>
          )}
          {renderContent()}
        </main>
      </div>
      <ProcessDetailModal
        row={selectedProcess?.row || null}
        kind={selectedProcess?.kind || 'impo'}
        linkedProcesses={selectedProcess?.linkedProcesses}
        onSelectProcess={(proc, k) => setSelectedProcess({ row: proc, kind: k })}
        onClose={() => setSelectedProcess(null)}
      />
    </div>
  );
}
