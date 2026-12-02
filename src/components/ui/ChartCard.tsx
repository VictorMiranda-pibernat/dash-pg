
import type { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  description?: string
  children: ReactNode
  className?: string
}

function ChartCard({ title, description, children, className = '' }: ChartCardProps) {
  return (
    <section className={`min-w-0 rounded-xl border border-slate-800 bg-slate-900 !p-5 flex flex-col gap-5 shadow-lg shadow-black/10 ${className}`}>
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  )
}

export default ChartCard
