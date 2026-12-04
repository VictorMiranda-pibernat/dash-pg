
import { useEffect, useMemo, useState } from 'react'
import { PackageCheck, Scale, Percent, Clock3 } from 'lucide-react'

import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import PieChartComponent from '../components/ui/charts/PieChartComponent'
import { buscarComprovacoesImportacoes } from '../services/comprovacoesImportacoesService'
import type { ComprovacaoImportacoesData } from '../types/comprovacoesImportacoes'

const formatarNumero = (valor: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor)
const formatarPercentual = (valor: number) => `${formatarNumero(valor)}%`

export default function ComprovacoesImportacoes() {
  const [dados, setDados] = useState<ComprovacaoImportacoesData | null>(null)
  const [insumo, setInsumo] = useState('Todos')
  const [item, setItem] = useState('Todos')
  const [ncm, setNcm] = useState('Todos')
  const [numeroDI, setNumeroDI] = useState('')
  const [periodo, setPeriodo] = useState('12 meses')

  useEffect(() => { buscarComprovacoesImportacoes().then(setDados) }, [])

const opcoes = (valores: string[]) => [
   { label: 'Todos', value: 'Todos' },
  ...Array.from(new Set(valores)).sort().map((valor) => ({ label: valor, value: valor })),
]
  const itensFiltrados = useMemo(() => dados?.itens.filter((registro) =>
    (insumo === 'Todos' || registro.insumo === insumo) &&
    (item === 'Todos' || registro.numeroItem === item) &&
    (ncm === 'Todos' || registro.ncm === ncm)
  ) ?? [], [dados, insumo, item, ncm])

  const processosFiltrados = useMemo(() => dados?.processos.filter((registro) =>
    registro.numeroDI.toLowerCase().includes(numeroDI.toLowerCase())
  ) ?? [], [dados, numeroDI])

  const mesesFiltrados = useMemo(() => {
    const quantidade = periodo === '3 meses' ? 3 : periodo === '6 meses' ? 6 : 12
    return dados?.evolucaoMensal.slice(-quantidade) ?? []
  }, [dados, periodo])

  const saldoPorInsumo = useMemo(() => {
    const agrupado = new Map<string, number>()
    itensFiltrados.forEach((registro) => agrupado.set(registro.insumo, (agrupado.get(registro.insumo) || 0) + registro.saldoAComprovar))
    return Array.from(agrupado, ([insumo, saldo]) => ({ insumo, saldo }))
  }, [itensFiltrados])

  if (!dados) return <div className="p-6 text-sm text-gray-300">Carregando comprovações...</div>

  const colunasItens = [
    { key: 'planta', label: 'Planta' }, { key: 'numeroAC', label: 'Nº AC' },
    { key: 'numeroItem', label: 'Nº Item' }, { key: 'insumo', label: 'Insumo' },
    { key: 'ncm', label: 'NCM' }, { key: 'unidadeEstatistica', label: 'Unidade' },
    { key: 'quantidadeRealizada', label: 'Realizada' }, { key: 'quantidadeComprovada', label: 'Comprovada' },
    { key: 'saldoAComprovar', label: 'Saldo' }, { key: 'percentualComprovacao', label: 'Comprovação' },
  ]

  const linhasItens = itensFiltrados.map((registro) => ({
    ...registro,
    quantidadeRealizada: formatarNumero(registro.quantidadeRealizada),
    quantidadeComprovada: formatarNumero(registro.quantidadeComprovada),
    saldoAComprovar: formatarNumero(registro.saldoAComprovar),
    percentualComprovacao: formatarPercentual(registro.percentualComprovacao),
  }))

  const colunasProcessos = [
    { key: 'numeroAC', label: 'Nº AC' }, { key: 'numeroDI', label: 'Nº DI/DUIMP' },
    { key: 'dataDesembaraco', label: 'Data Desembaraço' }, { key: 'numeroItem', label: 'Nº Item' },
    { key: 'insumo', label: 'Insumo' }, { key: 'ncm', label: 'NCM' },
    { key: 'unidadeEstatistica', label: 'Unidade' }, { key: 'quantidadeRealizada', label: 'Realizada' },
    { key: 'quantidadeComprovada', label: 'Comprovada' }, { key: 'saldoAComprovar', label: 'Saldo' },
  ]

  const linhasProcessos = processosFiltrados.map((registro) => ({
    ...registro,
    quantidadeRealizada: formatarNumero(registro.quantidadeRealizada),
    quantidadeComprovada: formatarNumero(registro.quantidadeComprovada),
    saldoAComprovar: formatarNumero(registro.saldoAComprovar),
  }))

  const dadosGraficos = mesesFiltrados.map((registro) => ({
  mes: registro.mes,
  quantidadeRealizada: registro.quantidadeRealizada,
  quantidadeComprovada: registro.quantidadeComprovada,
}))

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-300">Comprovações de Importações</h1>
        <p className="mt-1 text-sm text-gray-300">Acompanhamento das quantidades realizadas e comprovadas dos atos concessórios.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Quantidade Total Realizada" value={`${formatarNumero(dados.quantidadeTotalRealizada)} KG`} icon={Scale} />
        <KpiCard title="Quantidade Total Comprovada" value={`${formatarNumero(dados.quantidadeTotalComprovada)} KG`} icon={PackageCheck} />
        <KpiCard title="Comprovação Total" value={formatarPercentual(dados.percentualComprovacaoTotal)} icon={Percent} />
        <KpiCard title="Tempo de Uso do AC" value="A validar" description="Unidade e regra de cálculo pendentes de confirmação." icon={Clock3} />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-300">Controle de Comprovação por Item</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <FilterSelect label="Insumo" options={opcoes(dados.itens.map((r) => r.insumo))} value={insumo} onChange={setInsumo} />
          <FilterSelect label="Nº Item" options={opcoes(dados.itens.map((r) => r.numeroItem))} value={item} onChange={setItem} />
          <FilterSelect label="NCM" options={opcoes(dados.itens.map((r) => r.ncm))} value={ncm} onChange={setNcm} />
        </div>
        <DataTable columns={colunasItens} rows={linhasItens} emptyMessage="Nenhum item encontrado." />
      </section>

      <div className="flex flex-col gap-4">
        <ChartCard title="Quantidade Realizada x Comprovada">
          <BarChartComponent data={dadosGraficos} xKey="mes" series={[
            { key: 'quantidadeRealizada', label: 'Realizada', color: '#2563eb' },
            { key: 'quantidadeComprovada', label: 'Comprovada', color: '#16a34a' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Evolução Mensal da Comprovação">
          <div className="mb-3 max-w-xs">
          <FilterSelect label="Período" options={[ { label: '3 meses', value: '3 meses' }, { label: '6 meses', value: '6 meses' }, { label: '12 meses', value: '12 meses' }, ]} value={periodo} onChange={setPeriodo}/>          </div>
          <LineChartComponent data={dadosGraficos} xKey="mes" series={[
            { key: 'quantidadeComprovada', label: 'Quantidade Comprovada', color: '#16a34a' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Saldo a Comprovar por Insumo">
          <BarChartComponent data={saldoPorInsumo} xKey="insumo" series={[
            { key: 'saldo', label: 'Saldo a Comprovar', color: '#f59e0b' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Distribuição da Comprovação">
          <PieChartComponent data={[
            { name: 'Comprovada', value: dados.quantidadeTotalComprovada },
            { name: 'Saldo a Comprovar', value: Math.max(dados.quantidadeTotalRealizada - dados.quantidadeTotalComprovada, 0) },
          ]} height={300} />
        </ChartCard>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-300">Controle de Comprovação por Processo</h2>
        <div className="max-w-sm">
          <label className="mb-1 block text-sm font-medium text-gray-300">Nº DI/DUIMP</label>
          <input type="text" value={numeroDI} onChange={(event) => setNumeroDI(event.target.value)} placeholder="Pesquisar declaração..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none text-gray-300 focus:border-blue-300" />
        </div>
        <DataTable columns={colunasProcessos} rows={linhasProcessos} emptyMessage="Nenhum processo encontrado." />
      </section>

      <p className="text-xs text-gray-400">Dados demonstrativos: os registros e gráficos serão conectados à base real após a validação das regras de relacionamento e cálculo da comprovação.</p>
    </div>
  )
}
