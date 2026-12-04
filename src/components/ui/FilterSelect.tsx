
interface FilterOption { label: string; value: string }

interface FilterSelectProps {
  label: string
  options?: FilterOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
}

function FilterSelect({ label, options = [], value, onChange, placeholder = 'Todos' }: FilterSelectProps) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm text-slate-200 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  )
}

export default FilterSelect
