import { useEffect, useMemo, useState } from 'react'
import { PackageCheck, Scale, Percent, DollarSign } from 'lucide-react'

import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import PieChartComponent from '../components/ui/charts/PieChartComponent'
import { buscarComprovacoesExportacoes } from '../services/comprovacoesExportacoesService'
import type { ComprovacaoExportacoesData } from '../types/comprovacoesExportacoes'

const formatarNumero = (valor: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor)
const formatarPercentual = (valor: number) => `${formatarNumero(valor)}%`

export default function ComprovacoesExportacoes() {
  const [dados, setDados] = useState<ComprovacaoExportacoesData | null>(null)
  const [referencia, setReferencia] = useState('Todos')
  const [item, setItem] = useState('Todos')
  const [ncm, setNcm] = useState('Todos')
  const [numeroDUE, setNumeroDUE] = useState('')
  const [periodo, setPeriodo] = useState('12 meses')

  useEffect(() => { buscarComprovacoesExportacoes().then(setDados) }, [])

  const opcoes = (valores: string[]) => [
    { label: 'Todos', value: 'Todos' },
    ...Array.from(new Set(valores)).sort().map((valor) => ({ label: valor, value: valor })),
  ]

  const itensFiltrados = useMemo(() => dados?.itens.filter((registro) =>
    (referencia === 'Todos' || registro.referencia === referencia) &&
    (item === 'Todos' || registro.numeroItem === item) &&
    (ncm === 'Todos' || registro.ncm === ncm)
  ) ?? [], [dados, referencia, item, ncm])

  const processosFiltrados = useMemo(() => dados?.processos.filter((registro) =>
    registro.numeroDUE.toLowerCase().includes(numeroDUE.toLowerCase())
  ) ?? [], [dados, numeroDUE])

  const mesesFiltrados = useMemo(() => {
    const quantidade = periodo === '3 meses' ? 3 : periodo === '6 meses' ? 6 : 12
    return dados?.evolucaoMensal.slice(-quantidade) ?? []
  }, [dados, periodo])

  const saldoPorReferencia = useMemo(() => {
    const agrupado = new Map<string, number>()
    itensFiltrados.forEach((registro) => agrupado.set(registro.referencia, (agrupado.get(registro.referencia) || 0) + registro.saldoAComprovar))
    return Array.from(agrupado, ([referencia, saldo]) => ({ referencia, saldo }))
  }, [itensFiltrados])

  if (!dados) return <div className="p-6 text-sm text-gray-300">Carregando comprovações...</div>

  const colunasItens = [
    { key: 'cliente', label: 'Cliente' }, { key: 'numeroAC', label: 'Nº AC' },
    { key: 'numeroItem', label: 'Nº Item' }, { key: 'referencia', label: 'Referência' },
    { key: 'ncm', label: 'NCM' }, { key: 'unidadeEstatistica', label: 'Unidade' },
    { key: 'quantidadeExportada', label: 'Exportada' }, { key: 'quantidadeComprovada', label: 'Comprovada' },
    { key: 'saldoAComprovar', label: 'Saldo' }, { key: 'percentualComprovacao', label: 'Comprovação' },
  ]

  const linhasItens = itensFiltrados.map((registro) => ({
    ...registro,
    quantidadeExportada: formatarNumero(registro.quantidadeExportada),
    quantidadeComprovada: formatarNumero(registro.quantidadeComprovada),
    saldoAComprovar: formatarNumero(registro.saldoAComprovar),
    percentualComprovacao: formatarPercentual(registro.percentualComprovacao),
  }))

  const colunasProcessos = [
    { key: 'numeroAC', label: 'Nº AC' }, { key: 'numeroDUE', label: 'Nº DUE' },
    { key: 'dataRegistro', label: 'Data Registro' }, { key: 'dataEmbarque', label: 'Data Embarque' },
    { key: 'situacaoDUE', label: 'Situação DUE' }, { key: 'numeroItem', label: 'Nº Item' },
    { key: 'referencia', label: 'Referência' }, { key: 'ncm', label: 'NCM' },
    { key: 'unidadeEstatistica', label: 'Unidade' }, { key: 'quantidadeExportada', label: 'Exportada' },
    { key: 'quantidadeComprovada', label: 'Comprovada' }, { key: 'saldoAComprovar', label: 'Saldo' },
  ]

  const linhasProcessos = processosFiltrados.map((registro) => ({
    ...registro,
    quantidadeExportada: formatarNumero(registro.quantidadeExportada),
    quantidadeComprovada: formatarNumero(registro.quantidadeComprovada),
    saldoAComprovar: formatarNumero(registro.saldoAComprovar),
  }))

  const dadosGraficos = mesesFiltrados.map((registro) => ({
    mes: registro.mes,
    quantidadeExportada: registro.quantidadeExportada,
    quantidadeComprovada: registro.quantidadeComprovada,
  }))

  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-300">Comprovação de Exportações</h1>
        <p className="mt-1 text-sm text-gray-300">Acompanhamento das quantidades exportadas e comprovadas dos atos concessórios.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Quantidade Total Exportada" value={`${formatarNumero(dados.quantidadeTotalExportada)} KG`} icon={Scale} />
        <KpiCard title="Quantidade Total Comprovada" value={`${formatarNumero(dados.quantidadeTotalComprovada)} KG`} icon={PackageCheck} />
        <KpiCard title="Comprovação Total" value={formatarPercentual(dados.percentualComprovacaoTotal)} icon={Percent} />
        <KpiCard title="Valor Total Comprovado" value={formatarNumero(dados.valorTotalComprovado)} description="Valor demonstrativo, sem moeda definida." icon={DollarSign} />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-300">Controle de Comprovação por Item</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <FilterSelect label="Referência" options={opcoes(dados.itens.map((r) => r.referencia))} value={referencia} onChange={setReferencia} />
          <FilterSelect label="Nº Item" options={opcoes(dados.itens.map((r) => r.numeroItem))} value={item} onChange={setItem} />
          <FilterSelect label="NCM" options={opcoes(dados.itens.map((r) => r.ncm))} value={ncm} onChange={setNcm} />
        </div>
        <DataTable columns={colunasItens} rows={linhasItens} emptyMessage="Nenhum item encontrado." />
      </section>

      <div className="flex flex-col gap-4">
        <ChartCard title="Quantidade Exportada x Comprovada">
          <BarChartComponent data={dadosGraficos} xKey="mes" series={[
            { key: 'quantidadeExportada', label: 'Exportada', color: '#2563eb' },
            { key: 'quantidadeComprovada', label: 'Comprovada', color: '#16a34a' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Evolução Mensal da Comprovação">
          <div className="mb-3 max-w-xs">
            <FilterSelect label="Período" options={[
              { label: '3 meses', value: '3 meses' },
              { label: '6 meses', value: '6 meses' },
              { label: '12 meses', value: '12 meses' },
            ]} value={periodo} onChange={setPeriodo} />
          </div>
          <LineChartComponent data={dadosGraficos} xKey="mes" series={[
            { key: 'quantidadeComprovada', label: 'Quantidade Comprovada', color: '#16a34a' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Saldo a Comprovar por Referência">
          <BarChartComponent data={saldoPorReferencia} xKey="referencia" series={[
            { key: 'saldo', label: 'Saldo a Comprovar', color: '#f59e0b' },
          ]} height={300} />
        </ChartCard>

        <ChartCard title="Distribuição da Comprovação">
          <PieChartComponent data={[
            { name: 'Comprovada', value: dados.quantidadeTotalComprovada },
            { name: 'Saldo a Comprovar', value: Math.max(dados.quantidadeTotalExportada - dados.quantidadeTotalComprovada, 0) },
          ]} height={300} />
        </ChartCard>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-300">Controle de Comprovação por DUE</h2>
        <div className="max-w-sm">
          <label className="mb-1 block text-sm font-medium text-gray-300">Nº DUE</label>
          <input type="text" value={numeroDUE} onChange={(event) => setNumeroDUE(event.target.value)} placeholder="Pesquisar DUE..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none text-gray-300 focus:border-blue-300" />
        </div>
        <DataTable columns={colunasProcessos} rows={linhasProcessos} emptyMessage="Nenhuma DUE encontrada." />
      </section>

      <p className="text-xs text-gray-400">Dados demonstrativos: os registros e gráficos serão conectados à base real após a validação das regras de relacionamento e cálculo da comprovação de exportações.</p>
    </div>
  )
}