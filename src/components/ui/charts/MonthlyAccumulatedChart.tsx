
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface MonthlyAccumulatedChartProps {
  data: Record<string, string | number>[]
  monthlyKey: string
  accumulatedKey: string
  monthlyLabel: string
  accumulatedLabel: string
  color?: string
  height?: number
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(valor)

function MonthlyAccumulatedChart({
  data,
  monthlyKey,
  accumulatedKey,
  monthlyLabel,
  accumulatedLabel,
  color = '#3B82F6',
  height = 320,
}: MonthlyAccumulatedChartProps) {
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 12, left: 12, bottom: 5 }}
        >
          <CartesianGrid
            stroke="#334155"
            strokeDasharray="3 3"
            vertical={false}
          />

          <XAxis
            dataKey="mes"
            tick={{ fill: '#94A3B8', fontSize: 11 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={false}
            interval="preserveStartEnd"
          />

          <YAxis
            tick={{ fill: '#94A3B8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(valor) => formatarMoeda(Number(valor))}
            width={90}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: '#0F172A',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#F8FAFC',
            }}
            labelStyle={{ color: '#CBD5E1' }}
            formatter={(valor) => formatarMoeda(Number(valor))}
          />

          <Legend
            wrapperStyle={{
              color: '#CBD5E1',
              fontSize: '12px',
              paddingTop: '12px',
            }}
          />

          <Bar
            dataKey={monthlyKey}
            name={monthlyLabel}
            fill={color}
            radius={[4, 4, 0, 0]}
            maxBarSize={38}
          />

          <Line
            type="monotone"
            dataKey={accumulatedKey}
            name={accumulatedLabel}
            stroke="#EF4444"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#EF4444' }}
            activeDot={{ r: 5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MonthlyAccumulatedChart
