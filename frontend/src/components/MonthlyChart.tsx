import React, { useId } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { fmtBRL } from '../utils/format';

interface MonthlyChartProps {
  title: string;
  data: Record<string, unknown>[];
  barKey: string;
  lineKey: string;
  barColor?: string;
  lineColor?: string;
}

function fmtMesBR(val: unknown): string {
  const s = String(val ?? '').trim();
  const m = s.match(/^(\d{4})-(\d{2})$/);
  return m ? `${m[2]}-${m[1]}` : s;
}

export const MonthlyChart: React.FC<MonthlyChartProps> = ({
  title,
  data,
  barKey,
  lineKey,
  barColor = '#134074',
  lineColor = '#EAB308',
}) => {
  const gradId = useId().replace(/:/g, '');
  const lastRow = data.length > 0 ? data[data.length - 1] : null;
  const lastAcum = lastRow ? Number(lastRow[lineKey] ?? 0) : 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
        {data.length > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Acum.: {fmtBRL(lastAcum)}
          </span>
        )}
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: 6, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={barColor} stopOpacity={0.95} />
                <stop offset="100%" stopColor={barColor} stopOpacity={0.65} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
            <XAxis
              dataKey="mes"
              tickFormatter={fmtMesBR}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickFormatter={(v) =>
                v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${(v / 1_000).toFixed(0)}k` : String(v)
              }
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
              labelFormatter={(label) => `Competência: ${fmtMesBR(label)}`}
              formatter={(value: number) => fmtBRL(value)}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
            <Bar
              dataKey={barKey}
              name="Mensal"
              fill={`url(#grad-${gradId})`}
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
            <Line
              type="monotone"
              dataKey={lineKey}
              name="Acumulado"
              stroke={lineColor}
              strokeWidth={2.5}
              dot={{ r: 3.5, strokeWidth: 2, fill: '#ffffff' }}
              activeDot={{ r: 5.5, strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
