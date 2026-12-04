
import { useEffect, useMemo, useState } from 'react'
import { DollarSign, Wallet } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import { buscarGanhosGeraisIsencao } from '../services/ganhosGeraisIsencaoService'
import type { GanhosGeraisData, GanhoGeralItem, GanhoGeralProcesso } from '../types/ganhosGeraisIsencao'

const moeda = (valor: number | null | undefined) => valor == null ? '—' : valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const percentual = (valor: number | null | undefined) => valor == null ? '—' : `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`

const colunasItens = [
  { key: 'planta', label: 'Planta' },
  { key: 'numeroAC', label: 'Nº AC' },
  { key: 'numeroItem', label: 'Nº Item' },
  { key: 'insumo', label: 'Insumo' },
  { key: 'ncm', label: 'NCM' },
  { key: 'ii', label: 'II' },
  { key: 'iiCO', label: 'II (CO)' },
  { key: 'ipi', label: 'IPI' },
  { key: 'ipiCO', label: 'IPI (CO)' },
  { key: 'pis', label: 'PIS' },
  { key: 'cofins', label: 'COFINS' },
  { key: 'afrmm', label: 'AFRMM' },
  { key: 'icms', label: 'ICMS' },
  { key: 'icmsCO', label: 'ICMS (CO)' },
  { key: 'tempoUsoAC', label: 'Tempo de Uso AC' }
]

const colunasProcessos = [
  { key: 'numeroAC', label: 'Nº AC' },
  { key: 'numeroDI', label: 'Nº DI/DUIMP' },
  { key: 'numeroAdicao', label: 'Nº Adição' },
  { key: 'dataDesembaraco', label: 'Data Desembaraço' },
  { key: 'paisOrigem', label: 'País Origem' },
  { key: 'numeroItem', label: 'Nº Item' },
  { key: 'insumo', label: 'Insumo' },
  { key: 'ncm', label: 'NCM' },
  { key: 'ii', label: 'II' },
  { key: 'iiCO', label: 'II (CO)' },
  { key: 'ipi', label: 'IPI' },
  { key: 'pis', label: 'PIS' },
  { key: 'cofins', label: 'COFINS' },
  { key: 'afrmm', label: 'AFRMM' },
  { key: 'icms', label: 'ICMS' }
]

export default function GanhosGeraisIsencao() {
  const [dados, setDados] = useState<GanhosGeraisData | null>(null)
  const [numeroAC, setNumeroAC] = useState('')
  const [anoFiscal, setAnoFiscal] = useState('')
  const [aplicacaoCO, setAplicacaoCO] = useState('')
  const [insumo, setInsumo] = useState('')
  const [numeroItem, setNumeroItem] = useState('')
  const [ncm, setNcm] = useState('')
  const [numeroDI, setNumeroDI] = useState('')

  useEffect(() => {
    buscarGanhosGeraisIsencao().then(setDados)
  }, [])

  const itensFiltrados = useMemo(() => {
    if (!dados) return []
    return dados.itens.filter(item =>
      (!numeroAC || item.numeroAC === numeroAC) &&
      (!insumo || item.insumo === insumo) &&
      (!numeroItem || item.numeroItem === numeroItem) &&
      (!ncm || item.ncm === ncm)
    )
  }, [dados, numeroAC, insumo, numeroItem, ncm])

  const processosFiltrados = useMemo(() => {
    if (!dados) return []
    return dados.processos.filter(processo =>
      (!numeroAC || processo.numeroAC === numeroAC) &&
      (!numeroDI || processo.numeroDI.toLowerCase().includes(numeroDI.toLowerCase()))
    )
  }, [dados, numeroAC, numeroDI])

  const opcoesAC = useMemo(() => (dados?.ganhosPorAC ?? []).map(item => ({ label: item.numeroAC, value: item.numeroAC })), [dados])
  const opcoesInsumo = useMemo(() => [...new Set((dados?.itens ?? []).map(item => item.insumo))].map(value => ({ label: value, value })), [dados])
  const opcoesItem = useMemo(() => [...new Set((dados?.itens ?? []).map(item => item.numeroItem))].map(value => ({ label: value, value })), [dados])
  const opcoesNCM = useMemo(() => [...new Set((dados?.itens ?? []).map(item => item.ncm))].map(value => ({ label: value, value })), [dados])

  const savingPorAC = useMemo(() => (dados?.ganhosPorAC ?? []).filter(item => !numeroAC || item.numeroAC === numeroAC).map(item => ({ numeroAC: item.numeroAC, savingReal: item.savingReal, savingCO: item.savingCO })), [dados, numeroAC])
  const cashPorAC = useMemo(() => (dados?.ganhosPorAC ?? []).filter(item => !numeroAC || item.numeroAC === numeroAC).map(item => ({ numeroAC: item.numeroAC, cashReal: item.cashReal, cashCO: item.cashCO })), [dados, numeroAC])
  const mensal = useMemo(() => (dados?.evolucaoMensal ?? []).map(item => ({ mes: item.mes, savingReal: item.savingReal, cashReal: item.cashReal })), [dados])

  const ganhosInsumo = useMemo(() => {
    const agrupado = new Map<string, { savingReal: number; cashReal: number }>()
    itensFiltrados.forEach(item => {
      const atual = agrupado.get(item.insumo) ?? { savingReal: 0, cashReal: 0 }
      atual.savingReal += item.savingReal ?? 0
      atual.cashReal += item.cashReal ?? 0
      agrupado.set(item.insumo, atual)
    })
    return [...agrupado.entries()].map(([insumo, valores]) => ({ insumo, ...valores }))
  }, [itensFiltrados])

  const linhasItens = itensFiltrados.map((item: GanhoGeralItem) => ({
    ...item,
    ii: moeda(item.ii),
    iiCO: moeda(item.iiCO),
    ipi: moeda(item.ipi),
    ipiCO: moeda(item.ipiCO),
    pis: moeda(item.pis),
    cofins: moeda(item.cofins),
    afrmm: moeda(item.afrmm),
    icms: moeda(item.icms),
    icmsCO: moeda(item.icmsCO),
    tempoUsoAC: percentual(item.tempoUsoAC)
  }))

  const linhasProcessos = processosFiltrados.map((item: GanhoGeralProcesso) => ({
    ...item,
    dataDesembaraco: new Date(`${item.dataDesembaraco}T00:00:00`).toLocaleDateString('pt-BR'),
    ii: moeda(item.ii),
    iiCO: moeda(item.iiCO),
    ipi: moeda(item.ipi),
    pis: moeda(item.pis),
    cofins: moeda(item.cofins),
    afrmm: moeda(item.afrmm),
    icms: moeda(item.icms)
  }))

  if (!dados) return <div className="p-6 text-sm text-slate-400">Carregando Controle de Ganhos Gerais...</div>

  return (
    <div className="flex flex-col gap-8 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Controle de Ganhos - Gerais</h1>
          <p className="mt-1 text-sm text-slate-400">Drawback Isenção</p>
        </div>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-xs font-semibold text-amber-300">
          Dados demonstrativos
        </span>
      </header>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-white">Filtros</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <FilterSelect label="Nº AC" options={opcoesAC} value={numeroAC} onChange={setNumeroAC} />
          <FilterSelect label="Ano Fiscal" options={[{ label: 'FY 25/26', value: 'FY 25/26' }, { label: 'FY 26/27', value: 'FY 26/27' }]} value={anoFiscal} onChange={setAnoFiscal} />
          <FilterSelect label="Aplicação CO?" options={[{ label: 'SIM', value: 'SIM' }, { label: 'NÃO', value: 'NÃO' }]} value={aplicacaoCO} onChange={setAplicacaoCO} />
          <FilterSelect label="Insumo" options={opcoesInsumo} value={insumo} onChange={setInsumo} />
          <FilterSelect label="Nº Item" options={opcoesItem} value={numeroItem} onChange={setNumeroItem} />
          <FilterSelect label="NCM" options={opcoesNCM} value={ncm} onChange={setNcm} />
          <label className="flex min-w-0 flex-col gap-2 p-3">
            <span className="text-xs font-medium text-slate-300">Pesquisar Nº DI/DUIMP</span>
            <input
              value={numeroDI}
              onChange={event => setNumeroDI(event.target.value)}
              placeholder="Digite o número da DI/DUIMP"
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard title="Total Saving Real" value={moeda(dados.totalSavingReal)} icon={DollarSign} description="Valor demonstrativo" />
        <KpiCard title="Total Cash Real" value={moeda(dados.totalCashReal)} icon={Wallet} description="Valor demonstrativo" />
      </div>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Ganhos por Item</h2>
          <p className="mt-1 text-sm text-slate-400">Valores tributários e indicadores por item do ato concessório</p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
          <DataTable columns={colunasItens} rows={linhasItens} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartCard title="Total Saving por AC">
          <BarChartComponent data={savingPorAC} xKey="numeroAC" series={[{ key: 'savingReal', label: 'Saving Real', color: '#2563eb' }, { key: 'savingCO', label: 'Saving Real (CO)', color: '#16a34a' }]} height={300} />
        </ChartCard>
        <ChartCard title="Total Cash por AC">
          <BarChartComponent data={cashPorAC} xKey="numeroAC" series={[{ key: 'cashReal', label: 'Cash Real', color: '#2563eb' }, { key: 'cashCO', label: 'Cash Real (CO)', color: '#16a34a' }]} height={300} />
        </ChartCard>
      </div>

      <ChartCard title="Evolução Mensal de Ganhos (Saving e Cash)">
        <LineChartComponent data={mensal} xKey="mes" series={[{ key: 'savingReal', label: 'Saving Real', color: '#2563eb' }, { key: 'cashReal', label: 'Cash Real', color: '#16a34a' }]} height={340} />
      </ChartCard>

      <ChartCard title="Total Ganhos por Insumo">
        <BarChartComponent data={ganhosInsumo} xKey="insumo" series={[{ key: 'savingReal', label: 'Saving Real', color: '#2563eb' }, { key: 'cashReal', label: 'Cash Real', color: '#16a34a' }]} height={320} />
      </ChartCard>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Ganhos por Processo</h2>
          <p className="mt-1 text-sm text-slate-400">Consulte os valores tributários por DI/DUIMP</p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
          <DataTable columns={colunasProcessos} rows={linhasProcessos} />
        </div>
      </section>

      <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-4 text-sm text-amber-200">
        <strong>Atenção:</strong> os valores exibidos nesta versão são demonstrativos. A base atual disponibiliza valores tributários por DI/DUIMP, mas não fornece diretamente todos os indicadores do relatório, como Saving Real, Cash Real, valores com CO e Tempo de Uso AC. A regra de cálculo e os relacionamentos precisam ser validados antes da conexão com o BigQuery.
      </div>
    </div>
  )
}
