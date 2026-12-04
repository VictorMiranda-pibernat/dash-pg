
import { useEffect, useMemo, useState } from 'react'
import { DollarSign, Wallet } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import { buscarGanhosMensaisIsencao } from '../services/ganhosMensaisIsencaoService'
import type { GanhosMensaisIsencaoData } from '../types/ganhosMensaisIsencao'

const moeda = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default function GanhosMensaisIsencao() {
  const [dados, setDados] = useState<GanhosMensaisIsencaoData | null>(null)
  const [numeroAC, setNumeroAC] = useState('')
  const [fiscalYear, setFiscalYear] = useState('')
  const [aplicacaoCO, setAplicacaoCO] = useState('')
  const [periodo, setPeriodo] = useState('')

  useEffect(() => {
    buscarGanhosMensaisIsencao().then(setDados)
  }, [])

  const seriesFiltradas = useMemo(() => {
    if (!dados) return []
    return dados.series.filter(serie =>
      (!numeroAC || serie.numeroAC === numeroAC) &&
      (!fiscalYear || serie.fiscalYear === fiscalYear) &&
      (!aplicacaoCO || serie.aplicacaoCO === aplicacaoCO)
    ).map(serie => ({
      ...serie,
      meses: serie.meses.filter(item => {
        if (!periodo) return true
        if (periodo === '2022') return item.mes.endsWith('/22')
        if (periodo === '2023') return item.mes.endsWith('/23')
        return item.mes.endsWith('/24')
      })
    }))
  }, [dados, numeroAC, fiscalYear, aplicacaoCO, periodo])

  const opcoesAC = useMemo(() => [...new Set((dados?.series ?? []).map(item => item.numeroAC))].map(value => ({ label: value, value })), [dados])

  if (!dados) return <div className="p-6 text-sm text-slate-400">Carregando Ganhos Mensais...</div>

  const totalSaving = aplicacaoCO === 'SIM' ? 3599428.08 : dados.totalSavingReal
  const totalCash = aplicacaoCO === 'SIM' ? 12278398.34 : dados.totalCashReal

  return (
    <div className="flex flex-col gap-8 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Controle de Ganhos - Mensais</h1>
          <p className="mt-1 text-sm text-slate-400">Drawback Isenção</p>
        </div>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-xs font-semibold text-amber-300">Dados demonstrativos</span>
      </header>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-white">Filtros</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <FilterSelect label="Nº AC" options={opcoesAC} value={numeroAC} onChange={setNumeroAC} />
          <FilterSelect label="Fiscal Year" options={[{ label: 'FY 25/26', value: 'FY 25/26' }, { label: 'FY 26/27', value: 'FY 26/27' }]} value={fiscalYear} onChange={setFiscalYear} />
          <FilterSelect label="Aplicação CO?" options={[{ label: 'SIM', value: 'SIM' }, { label: 'NÃO', value: 'NÃO' }]} value={aplicacaoCO} onChange={setAplicacaoCO} />
          <FilterSelect label="Período" options={[{ label: 'Todos os períodos', value: '' }, { label: '2022', value: '2022' }, { label: '2023', value: '2023' }, { label: '2024', value: '2024' }]} value={periodo} onChange={setPeriodo} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard title="Total Saving Real" value={moeda(totalSaving)} icon={DollarSign} description="Valor apresentado no relatório" />
        <KpiCard title="Total Cash Real" value={moeda(totalCash)} icon={Wallet} description="Valor apresentado no relatório" />
      </div>

      <section className="flex flex-col gap-6">
        {seriesFiltradas.map(serie => {
          let acumulado = 0
          const chartData: Record<string, string | number>[] = serie.meses.map(item => {
            acumulado += item.valor
            return { mes: item.mes, mensal: item.valor, acumulado }
          })

          return (
            <ChartCard key={serie.id} title={serie.titulo}>
              <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                <span>{serie.legendaMensal} e {serie.legendaAcumulada}</span>
                <span>Total do relatório: {moeda(serie.total)}</span>
              </div>
              <BarChartComponent
                data={chartData}
                xKey="mes"
                series={[
                  { key: 'mensal', label: serie.legendaMensal, color: '#2563eb' },
                  { key: 'acumulado', label: serie.legendaAcumulada, color: '#dc6b6b' }
                ]}
                height={320}
              />
            </ChartCard>
          )
        })}
        {seriesFiltradas.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
            Nenhum gráfico encontrado para os filtros selecionados.
          </div>
        )}
      </section>

      <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-4 text-sm text-amber-200">
        <strong>Atenção:</strong> os gráficos desta versão são demonstrativos. Os totais de Saving Real e Cash Real reproduzem os valores apresentados no relatório. As séries mensais e acumuladas precisam ser validadas com as regras de negócio antes da conexão com o BigQuery.
      </div>
    </div>
  )
}
