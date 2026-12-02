
import type { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: string
  description?: string
  icon: LucideIcon
}

function KpiCard({ title, value, description, icon: Icon }: KpiCardProps) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 !p-2 flex flex-col gap-5 shadow-lg shadow-black/10">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{title}</span>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400"><Icon size={21} /></div>
      </div>
      <strong className="text-3xl font-bold tracking-tight text-white">{value}</strong>
      {description && <span className="text-xs text-slate-500">{description}</span>}
    </article>
  )
}

export default KpiCard
