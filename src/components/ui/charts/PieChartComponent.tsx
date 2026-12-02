
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface PieChartComponentProps {
  data: { name: string; value: number }[]
  height?: number
  colors?: string[]
  formatter?: (value: number) => string
}

const CORES_PADRAO = ['#3b82f6', '#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899']

function PieChartComponent({
  data,
  height = 300,
  colors = CORES_PADRAO,
  formatter = (value) => value.toLocaleString('pt-BR'),
}: PieChartComponentProps) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            outerRadius="75%"
            paddingAngle={2}
          >
            {data.map((item, index) => (
              <Cell key={`${item.name}-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }}
            formatter={(value) => formatter(Number(value))}
          />
          <Legend wrapperStyle={{ color: '#cbd5e1', fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export default PieChartComponent
