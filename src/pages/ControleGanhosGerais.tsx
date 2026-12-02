
import { useEffect, useMemo, useState } from 'react'
import { BarChart3, ChartNoAxesCombined, TrendingUp } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import PieChartComponent from '../components/ui/charts/PieChartComponent'
import { buscarGanhosGerais } from '../services/ganhosService'
import type { GanhosGeraisData } from '../types/ganhos'
import type { TableColumn } from '../components/ui/DataTable'

const colunasGanhos: TableColumn[] = ['Planta', 'N° AC', 'N° Item', 'Insumo', 'NCM', 'II', 'II (CO)', 'IPI', 'IPI (emissão CO)', 'PIS', 'COFINS', 'AFRMM', 'ICMS', 'ICMS (CO)'].map((label) => ({ key: label, label }))
const colunasProcessos: TableColumn[] = ['N° AC', 'N° DI/DUIMP', 'N° Adição', 'Data Desembaraço', 'País Origem (Nome)', 'N° Item', 'Insumo', 'NCM', 'II', 'II (CO)'].map((label) => ({ key: label, label }))

const opcoesAnoFiscal = [{ label: '2026', value: '2026' }, { label: '2025', value: '2025' }]
const opcoesPeriodo = [{ label: 'Janeiro', value: 'Jan' }, { label: 'Fevereiro', value: 'Fev' }, { label: 'Março', value: 'Mar' }, { label: 'Abril', value: 'Abr' }, { label: 'Maio', value: 'Mai' }, { label: 'Junho', value: 'Jun' }, { label: 'Julho', value: 'Jul' }, { label: 'Agosto', value: 'Ago' }, { label: 'Setembro', value: 'Set' }, { label: 'Outubro', value: 'Out' }, { label: 'Novembro', value: 'Nov' }, { label: 'Dezembro', value: 'Dez' }]

const formatarMoeda = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)
const formatarValorGrafico = (valor: number) => formatarMoeda(valor)

function ControleGanhosGerais() {
  const [dados, setDados] = useState<GanhosGeraisData | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  const [anoFiscal, setAnoFiscal] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [filtroInsumo, setFiltroInsumo] = useState('')
  const [filtroItem, setFiltroItem] = useState('')
  const [filtroNCM, setFiltroNCM] = useState('')
  const [filtroInsumoGrafico, setFiltroInsumoGrafico] = useState('')
  const [filtroDeclaracao, setFiltroDeclaracao] = useState('')
  const [filtroPais, setFiltroPais] = useState('')

  useEffect(() => {
    let ativo = true

    buscarGanhosGerais()
      .then((resultado) => {
        if (ativo) setDados(resultado)
      })
      .catch(() => {
        if (ativo) setErro(true)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => { ativo = false }
  }, [])

  const opcoesInsumo = useMemo(() => [...new Set(dados?.ganhosPorItem.map((item) => item.insumo) ?? [])].map((valor) => ({ label: valor, value: valor })), [dados])
  const opcoesItem = useMemo(() => [...new Set(dados?.ganhosPorItem.map((item) => String(item.numeroItem)) ?? [])].map((valor) => ({ label: valor, value: valor })), [dados])
  const opcoesNCM = useMemo(() => [...new Set(dados?.ganhosPorItem.map((item) => item.ncm) ?? [])].map((valor) => ({ label: valor, value: valor })), [dados])
  const opcoesDeclaracao = useMemo(() => [...new Set(dados?.ganhosPorProcesso.map((item) => item.numeroDI) ?? [])].map((valor) => ({ label: valor, value: valor })), [dados])
  const opcoesPais = useMemo(() => [...new Set(dados?.ganhosPorProcesso.map((item) => item.paisOrigem) ?? [])].map((valor) => ({ label: valor, value: valor })), [dados])

  const ganhosFiltrados = useMemo(() => (dados?.ganhosPorItem ?? []).filter((item) =>
    (!filtroInsumo || item.insumo === filtroInsumo) &&
    (!filtroItem || String(item.numeroItem) === filtroItem) &&
    (!filtroNCM || item.ncm === filtroNCM)
  ), [dados, filtroInsumo, filtroItem, filtroNCM])

  const processosFiltrados = useMemo(() => (dados?.ganhosPorProcesso ?? []).filter((item) =>
    (!filtroDeclaracao || item.numeroDI === filtroDeclaracao) &&
    (!filtroPais || item.paisOrigem === filtroPais)
  ), [dados, filtroDeclaracao, filtroPais])

  const ganhosPorInsumoFiltrados = useMemo(() => (dados?.ganhosPorInsumo ?? []).filter((item) =>
    !filtroInsumoGrafico || item.insumo === filtroInsumoGrafico
  ), [dados, filtroInsumoGrafico])

  const evolucaoMensalFiltrada = useMemo(() => (dados?.evolucaoMensal ?? []).filter((item) =>
    !periodo || item.mes === periodo
  ), [dados, periodo])

  const linhasGanhos = ganhosFiltrados.map((item) => ({
    Planta: item.planta,
    'N° AC': item.numeroAC,
    'N° Item': item.numeroItem,
    Insumo: item.insumo,
    NCM: item.ncm,
    II: formatarMoeda(item.ii),
    'II (CO)': formatarMoeda(item.iiCO),
    IPI: formatarMoeda(item.ipi),
    'IPI (emissão CO)': formatarMoeda(item.ipiEmissaoCO),
    PIS: formatarMoeda(item.pis),
    COFINS: formatarMoeda(item.cofins),
    AFRMM: formatarMoeda(item.afrmm),
    ICMS: formatarMoeda(item.icms),
    'ICMS (CO)': formatarMoeda(item.icmsCO),
  }))

  const linhasProcessos = processosFiltrados.map((item) => ({
    'N° AC': item.numeroAC,
    'N° DI/DUIMP': item.numeroDI,
    'N° Adição': item.numeroAdicao,
    'Data Desembaraço': item.dataDesembaraco,
    'País Origem (Nome)': item.paisOrigem,
    'N° Item': item.numeroItem,
    Insumo: item.insumo,
    NCM: item.ncm,
    II: formatarMoeda(item.ii),
    'II (CO)': formatarMoeda(item.iiCO),
  }))

  const dadosSavingPorAC = (dados?.ganhosPorAC ?? []).map((item) => ({ ac: item.numeroAC, saving: item.savingReal }))
  const dadosCashPorAC = (dados?.ganhosPorAC ?? []).map((item) => ({ ac: item.numeroAC, cash: item.cashReal }))
  const dadosPizza = (dados?.ganhosPorAC ?? []).map((item) => ({ name: item.numeroAC, value: item.cashReal }))
  const dadosInsumo = ganhosPorInsumoFiltrados.map((item) => ({ insumo: item.insumo, saving: item.savingReal, cash: item.cashReal }))

  if (carregando) {
    return <div className="flex min-h-96 items-center justify-center text-sm text-slate-400">Carregando dados de ganhos...</div>
  }

  if (erro || !dados) {
    return <div className="rounded-xl border border-red-900/50 bg-red-950/30 p-6 text-sm text-red-300">Não foi possível carregar os dados de ganhos. Verifique o serviço de dados e tente novamente.</div>
  }

  return (
    <div className="flex flex-col gap-6 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold tracking-[1.5px] text-blue-400">P&G | DRAWBACK</span>
          <h1 className="mt-1 text-2xl font-bold text-white">Controle de Ganhos - Gerais</h1>
          <p className="mt-1 text-sm text-slate-400">Visão geral dos ganhos relacionados aos Atos Concessórios.</p>
        </div>
      </header>

      <section className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <div className="w-full sm:max-w-52"><FilterSelect label="Fiscal year" options={opcoesAnoFiscal} value={anoFiscal} onChange={setAnoFiscal} /></div>
        <div className="w-full sm:max-w-52"><FilterSelect label="Período" options={opcoesPeriodo} value={periodo} onChange={setPeriodo} /></div>
        <p className="w-full text-xs text-slate-500">O ano fiscal ainda não está disponível na estrutura dos dados demonstrativos.</p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <KpiCard title="Total Saving Real (R$)" value={formatarMoeda(dados.totalSavingReal)} description="Valor demonstrativo" icon={ChartNoAxesCombined} />
        <KpiCard title="Total Cash Real (R$)" value={formatarMoeda(dados.totalCashReal)} description="Valor demonstrativo" icon={TrendingUp} />
      </section>

      <section className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg shadow-black/10">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="text-base font-semibold text-white">Controle de Ganhos por Item</h2><p className="mt-1 text-xs text-slate-500">Detalhamento dos valores por item do Ato Concessório.</p></div>
          <BarChart3 className="text-blue-400" size={21} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-40 flex-1"><FilterSelect label="Insumo" options={opcoesInsumo} value={filtroInsumo} onChange={setFiltroInsumo} /></div>
          <div className="min-w-40 flex-1"><FilterSelect label="N° Item" options={opcoesItem} value={filtroItem} onChange={setFiltroItem} /></div>
          <div className="min-w-40 flex-1"><FilterSelect label="NCM" options={opcoesNCM} value={filtroNCM} onChange={setFiltroNCM} /></div>
        </div>
        <DataTable columns={colunasGanhos} rows={linhasGanhos} />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard title="Total Saving por AC">
          <BarChartComponent data={dadosSavingPorAC} xKey="ac" series={[{ key: 'saving', label: 'Saving Real', color: '#3b82f6' }]} formatter={formatarValorGrafico} />
        </ChartCard>
        <ChartCard title="Total Cash por AC">
          <BarChartComponent data={dadosCashPorAC} xKey="ac" series={[{ key: 'cash', label: 'Cash Real', color: '#06b6d4' }]} formatter={formatarValorGrafico} />
        </ChartCard>
        <ChartCard title="Total Ganhos por AC" description="Distribuição demonstrativa de Cash Real por AC.">
          <PieChartComponent data={dadosPizza} formatter={formatarValorGrafico} />
        </ChartCard>
      </section>

      <ChartCard title="Evolução Mensal de Ganhos (Saving e Cash)" description="Comparativo mensal dos valores demonstrativos de Saving Real e Cash Real.">
        <LineChartComponent data={evolucaoMensalFiltrada.map((item) => ({ mes: item.mes, savingReal: item.savingReal, cashReal: item.cashReal }))} xKey="mes" series={[{ key: 'savingReal', label: 'Saving Real', color: '#3b82f6' }, { key: 'cashReal', label: 'Cash Real', color: '#06b6d4' }]} formatter={formatarValorGrafico} />
      </ChartCard>

      <ChartCard title="Total Ganhos por Insumo" description="Comparativo demonstrativo de Saving e Cash por insumo.">
        <div className="mb-5 max-w-xs"><FilterSelect label="Insumo" options={opcoesInsumo} value={filtroInsumoGrafico} onChange={setFiltroInsumoGrafico} /></div>
        <BarChartComponent data={dadosInsumo} xKey="insumo" series={[{ key: 'saving', label: 'Saving Real', color: '#3b82f6' }, { key: 'cash', label: 'Cash Real', color: '#06b6d4' }]} formatter={formatarValorGrafico} />
      </ChartCard>

      <section className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg shadow-black/10">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="text-base font-semibold text-white">Controle de Ganhos por Processo</h2><p className="mt-1 text-xs text-slate-500">Detalhamento dos ganhos por declaração de importação.</p></div>
          <ChartNoAxesCombined className="text-blue-400" size={21} />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="min-w-48 flex-1"><FilterSelect label="NRO_DECLARACAO" options={opcoesDeclaracao} value={filtroDeclaracao} onChange={setFiltroDeclaracao} /></div>
          <div className="min-w-48 flex-1"><FilterSelect label="País Origem" options={opcoesPais} value={filtroPais} onChange={setFiltroPais} /></div>
        </div>
        <DataTable columns={colunasProcessos} rows={linhasProcessos} />
      </section>
    </div>
  )
}

export default ControleGanhosGerais
