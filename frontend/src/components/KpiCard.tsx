import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: 'navy' | 'emerald' | 'amber' | 'rose' | 'blue';
  icon?: React.ReactNode;
}

const BORDER_COLORS: Record<NonNullable<KpiCardProps['accent']>, string> = {
  navy: 'border-l-gerdau-navy',
  emerald: 'border-l-emerald-600',
  amber: 'border-l-amber-500',
  rose: 'border-l-rose-600',
  blue: 'border-l-blue-600',
};

const ICON_BG: Record<NonNullable<KpiCardProps['accent']>, string> = {
  navy: 'bg-slate-100 text-gerdau-navy dark:bg-slate-800 dark:text-blue-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
};

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, sub, accent = 'navy', icon }) => {
  const len = value.length;
  const valSize =
    len >= 16
      ? 'text-[15px] sm:text-base xl:text-[17px]'
      : len >= 13
        ? 'text-base sm:text-[17px] xl:text-[19px]'
        : 'text-lg sm:text-xl xl:text-[22px]';

  return (
    <div className={`min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 border-l-4 ${BORDER_COLORS[accent]} p-4 shadow-sm hover:shadow-md transition-all`}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
        {icon && <div className={`p-1.5 rounded-lg ${ICON_BG[accent]}`}>{icon}</div>}
      </div>
      <div className={`mt-1.5 ${valSize} font-bold text-slate-900 dark:text-white tabular-nums tracking-tight whitespace-nowrap`}>{value}</div>
      {sub && <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{sub}</div>}
    </div>
  );
};
