
import type { ReactNode } from 'react'

export interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
}

interface DataTableProps {
  columns: TableColumn[]
  rows: Record<string, ReactNode>[]
  emptyMessage?: string
}

const alinhamentos = { left: 'text-left', center: 'text-center', right: 'text-right' }

function DataTable({ columns, rows, emptyMessage = 'Nenhum registro encontrado.' }: DataTableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-4">
      <table className="w-full min-w-max border-collapse text-xs">
        <thead className="bg-slate-800">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`whitespace-nowrap px-4 py-3 font-semibold text-slate-300 ${alinhamentos[column.align ?? 'left']}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {rows.length > 0 ? rows.map((row, index) => (
            <tr key={index} className="transition hover:bg-slate-800/60">
              {columns.map((column) => (
                <td key={column.key} className={`whitespace-nowrap px-4 py-3 text-slate-300 ${alinhamentos[column.align ?? 'left']}`}>
                  {row[column.key] ?? '—'}
                </td>
              ))}
            </tr>
          )) : (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-slate-500">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export default DataTable
