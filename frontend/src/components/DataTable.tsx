import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, FileSpreadsheet, Search } from 'lucide-react';
import { exportCsv } from '../utils/format';

export interface Column<T> {
  key: keyof T & string;
  label: string;
  align?: 'left' | 'right';
  render?: (val: unknown, row: T) => React.ReactNode;
}

interface DataTableProps<T extends Record<string, unknown>> {
  title: string;
  subtitle?: string;
  rows: T[];
  columns: Column<T>[];
  exportName?: string;
  maxRows?: number;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, unknown>>({
  title,
  subtitle,
  rows,
  columns,
  exportName = 'export.csv',
  maxRows = 100,
  onRowClick,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);

  const filtered = useMemo(() => {
    const norm = (v: unknown) =>
      String(v ?? '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const stopwords = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'com', 'para', 'por', 'a', 'o', 'as', 'os']);
    const aliasGroups = [
      ['fesimn', 'ferro silico manganes'],
      ['femn', 'ferro manganes'],
      ['fesi', 'ferro silicio'],
      ['fecr', 'ferro cromo'],
      ['cal virgem', 'cal dolomitica'],
      ['eletrodo grafite', 'eletrodo'],
    ];
    const matchPhrase = (phrase: string, rowText: string) => {
      const rawTokens = phrase.split(/\s+/).filter(Boolean);
      const tokens = rawTokens.filter((t) => !stopwords.has(t));
      const active = tokens.length > 0 ? tokens : rawTokens;
      return active.every(
        (tok) => rowText.includes(tok) || (tok.length >= 5 && tok.endsWith('s') && rowText.includes(tok.slice(0, -1)))
      );
    };
    const groups = norm(search)
      .split(/[;,]+/)
      .map((g) => g.trim())
      .filter(Boolean);
    if (groups.length === 0) return rows;
    return rows.filter((r) => {
      const rowText = columns.map((c) => norm(r[c.key])).join(' ');
      return groups.some((group) => {
        if (matchPhrase(group, rowText)) return true;
        const cleanGroup = group.split(/\s+/).filter((t) => t && !stopwords.has(t)).join(' ') || group;
        return aliasGroups.some(
          (aliases) =>
            aliases.some((a) => cleanGroup.includes(a) || a.includes(cleanGroup)) &&
            aliases.some((a) => matchPhrase(a, rowText))
        );
      });
    });
  }, [rows, columns, search]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av ?? '').localeCompare(String(bv ?? ''))
        : String(bv ?? '').localeCompare(String(av ?? ''));
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / maxRows));
  const safePage = Math.min(page, totalPages - 1);
  const visible = sorted.slice(safePage * maxRows, (safePage + 1) * maxRows);

  const toggleSort = (k: string) => {
    if (sortKey === k) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(k);
      setSortDir('desc');
    }
  };

  const handleExportXlsx = async () => {
    if (!sorted.length) return;
    setExportingXlsx(true);
    try {
      const res = await fetch('/api/export/xlsx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: exportName.replace(/\.csv$/i, '.xlsx'),
          title,
          columns: columns.map((c) => ({ key: c.key, label: c.label })),
          rows: sorted,
        }),
      });
      if (!res.ok) throw new Error('Falha ao gerar Excel');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportName.replace(/\.csv$/i, '.xlsx');
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingXlsx(false);
    }
  };

  const NON_SUMMABLE_KEYS = new Set([
    'nro_item',
    'adquirido_pct',
    'unit_inicial',
    'unit_realizado',
    'indice_autorizado',
    'indice_realizado',
    'vigencia_dias',
    'dias_para_vencimento',
    'tempo_uso_pct',
  ]);

  const totals = useMemo(() => {
    if (sorted.length === 0) return null;
    const sumCols = columns.filter(
      (c) =>
        c.align === 'right' &&
        !NON_SUMMABLE_KEYS.has(c.key) &&
        sorted.some((r) => typeof r[c.key] === 'number')
    );
    if (sumCols.length === 0) return null;
    const acc: Record<string, number> = {};
    for (const c of sumCols) acc[c.key] = 0;
    for (const r of sorted) {
      for (const c of sumCols) {
        const v = r[c.key];
        if (typeof v === 'number' && Number.isFinite(v)) acc[c.key] += v;
      }
    }
    return acc;
  }, [sorted, columns]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {sorted.length.toLocaleString('pt-BR')} registros
            {subtitle ? ` • ${subtitle}` : ''}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar na tabela..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="pl-7 pr-2.5 py-1 text-xs border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 dark:text-slate-100 w-44 focus:outline-none focus:ring-1 focus:ring-gerdau-blue"
            />
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Ant
              </button>
              <span className="px-1.5 tabular-nums">
                {safePage + 1}/{totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePage >= totalPages - 1}
                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Próx
              </button>
            </div>
          )}
          <button
            onClick={() => setExpanded((e) => !e)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {expanded ? 'Recolher' : 'Ver tudo'}
          </button>
          <button
            onClick={() => exportCsv(exportName, sorted)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            onClick={handleExportXlsx}
            disabled={exportingXlsx || sorted.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {exportingXlsx ? 'Gerando...' : 'Excel (.xlsx)'}
          </button>
        </div>
      </div>

      <div className={`overflow-x-auto ${expanded ? '' : 'max-h-[520px]'}`}>
        <table className="w-full text-[10.5px] text-left border-collapse table-auto">
          <thead className="sticky top-0 bg-gerdau-navy text-white z-10">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  onClick={() => toggleSort(c.key)}
                  className={`px-1.5 py-2 font-semibold leading-tight cursor-pointer select-none hover:bg-gerdau-blue transition-colors ${
                    c.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <span className="inline-flex items-center gap-0.5">
                    {c.label}
                    <ArrowUpDown className="w-2.5 h-2.5 opacity-60 shrink-0" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-400">
                  Nenhum registro encontrado para os filtros aplicados.
                </td>
              </tr>
            ) : (
              visible.map((row, i) => (
                <tr
                  key={i}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  title={onRowClick ? 'Clique para ver detalhes e memória de cálculo' : undefined}
                  className={`even:bg-slate-50/50 dark:even:bg-slate-800/35 transition-colors ${
                    onRowClick
                      ? 'cursor-pointer hover:bg-blue-100/60 dark:hover:bg-blue-950/50'
                      : 'hover:bg-blue-50/50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {columns.map((c) => {
                    const raw = row[c.key];
                    const isTextCol = c.align !== 'right' && !c.render;
                    return (
                      <td
                        key={c.key}
                        title={isTextCol && raw != null ? String(raw) : undefined}
                        className={`px-1.5 py-1.5 ${
                          c.align === 'right'
                            ? 'text-right tabular-nums whitespace-nowrap'
                            : isTextCol
                            ? 'text-left max-w-[115px] truncate'
                            : 'text-left whitespace-nowrap'
                        }`}
                      >
                        {c.render ? c.render(raw, row) : String(raw ?? '-')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
          {totals && (
            <tfoot className="sticky bottom-0 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold border-t-2 border-slate-300 dark:border-slate-600 z-10">
              <tr>
                {columns.map((c, idx) => {
                  const hasSum = c.key in totals;
                  return (
                    <td
                      key={c.key}
                      className={`px-1.5 py-2 whitespace-nowrap ${
                        c.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                      }`}
                    >
                      {idx === 0
                        ? `Total (${sorted.length.toLocaleString('pt-BR')})`
                        : hasSum
                          ? c.render
                            ? c.render(totals[c.key], {} as T)
                            : totals[c.key].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                          : ''}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
