
import { useEffect, useMemo, useState } from 'react'
import { PackageCheck, DollarSign } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import { buscarSaldoImportacoesIsencao } from '../services/saldoImportacoesIsencaoService'
import type { SaldoImportacoesIsencaoData } from '../types/saldoImportacoesIsencao'

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const moeda = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'USD' })

export default function SaldoImportacoesIsencao() {
  const [dados, setDados] = useState<SaldoImportacoesIsencaoData | null>(null)
  const [numeroAC, setNumeroAC] = useState('')
  const [planta, setPlanta] = useState('')
  const [procedencia, setProcedencia] = useState('')
  const [insumo, setInsumo] = useState('')
  const [numeroItem, setNumeroItem] = useState('')
  const [ncm, setNcm] = useState('')
  const [numeroDI, setNumeroDI] = useState('')
  const [periodo, setPeriodo] = useState('')

  useEffect(() => {
    buscarSaldoImportacoesIsencao().then(setDados)
  }, [])

  const itensFiltrados = useMemo(() => {
    if (!dados) return []
    return dados.itens.filter(item =>
      (!numeroAC || item.numeroAC === numeroAC) &&
      (!planta || item.planta === planta) &&
      (!insumo || item.insumo === insumo) &&
      (!numeroItem || item.numeroItem === numeroItem) &&
      (!ncm || item.ncm === ncm)
    )
  }, [dados, numeroAC, planta, insumo, numeroItem, ncm])

  const processosFiltrados = useMemo(() => {
    if (!dados) return []
    return dados.processos.filter(item =>
      (!numeroAC || item.numeroAC === numeroAC) &&
      (!planta || item.planta === planta) &&
      (!procedencia || procedencia === 'IMPORTAÇÃO') &&
      (!numeroDI || item.numeroDI.includes(numeroDI))
    )
  }, [dados, numeroAC, planta, procedencia, numeroDI])

  const opcoes = (valores: string[]) => [...new Set(valores)].map(value => ({ label: value, value }))

  if (!dados) return <div className="p-6 text-sm text-slate-400">Carregando Saldo de Importações...</div>

  const colunasItens = [
    { key: 'planta', label: 'Planta' },
    { key: 'numeroAC', label: 'Nº AC' },
    { key: 'numeroItem', label: 'Nº Item' },
    { key: 'insumo', label: 'Insumo' },
    { key: 'ncm', label: 'NCM' },
    { key: 'unidade', label: 'Unidade' },
    { key: 'quantidadeAprovada', label: 'Qtd. Aprovada' },
    { key: 'quantidadeRealizada', label: 'Qtd. Realizada' },
    { key: 'saldoQuantidade', label: 'Saldo Quantidade' },
    { key: 'valorAprovado', label: 'Valor Aprovado (USD)' },
    { key: 'valorRealizado', label: 'Valor Realizado (USD)' },
    { key: 'saldoValor', label: 'Saldo Valor (USD)' },
    { key: 'importadoPercentual', label: 'Importado (%)' }
  ]

  const linhasItens = itensFiltrados.map(item => ({
    planta: item.planta,
    numeroAC: item.numeroAC,
    numeroItem: item.numeroItem,
    insumo: item.insumo,
    ncm: item.ncm,
    unidade: item.unidade,
    quantidadeAprovada: numero(item.quantidadeAprovada),
    quantidadeRealizada: numero(item.quantidadeRealizada),
    saldoQuantidade: numero(item.saldoQuantidade),
    valorAprovado: moeda(item.valorAprovado),
    valorRealizado: moeda(item.valorRealizado),
    saldoValor: moeda(item.saldoValor),
    importadoPercentual: `${numero(item.importadoPercentual)}%`
  }))

  const colunasProcessos = [
    { key: 'planta', label: 'Planta' },
    { key: 'numeroAC', label: 'Nº AC' },
    { key: 'numeroDI', label: 'Nº DI/DUIMP' },
    { key: 'dataDesembaraco', label: 'Data Desembaraço' },
    { key: 'numeroItem', label: 'Nº Item' },
    { key: 'insumo', label: 'Insumo' },
    { key: 'ncm', label: 'NCM' },
    { key: 'quantidadeAprovada', label: 'Qtd. Aprovada' },
    { key: 'quantidadeRealizada', label: 'Qtd. Realizada' },
    { key: 'saldoQuantidade', label: 'Saldo Quantidade' },
    { key: 'valorAprovado', label: 'Valor Aprovado' },
    { key: 'valorMLE', label: 'ITEM_VMLE_US' },
    { key: 'valorRealizado', label: 'Valor Realizado' },
    { key: 'saldoValor', label: 'Saldo Valor' },
    { key: 'importadoPercentual', label: 'Importado (%)' }
  ]

  const linhasProcessos = processosFiltrados.map(item => ({
    planta: item.planta,
    numeroAC: item.numeroAC,
    numeroDI: item.numeroDI,
    dataDesembaraco: item.dataDesembaraco,
    numeroItem: item.numeroItem,
    insumo: item.insumo,
    ncm: item.ncm,
    quantidadeAprovada: numero(item.quantidadeAprovada),
    quantidadeRealizada: numero(item.quantidadeRealizada),
    saldoQuantidade: numero(item.saldoQuantidade),
    valorAprovado: moeda(item.valorAprovado),
    valorMLE: moeda(item.valorMLE),
    valorRealizado: moeda(item.valorRealizado),
    saldoValor: moeda(item.saldoValor),
    importadoPercentual: `${numero(item.importadoPercentual)}%`
  }))

const dadosMensais = periodo
  ? dados.evolucaoMensal.slice(-Number(periodo))
  : dados.evolucaoMensal

  return (
    <div className="flex flex-col gap-8 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Controle de Saldo - Importações</h1>
          <p className="mt-1 text-sm text-slate-400">Drawback Isenção</p>
        </div>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-xs font-semibold text-amber-300">Dados demonstrativos</span>
      </header>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-white">Filtros</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <FilterSelect label="Nº AC" options={opcoes(dados.itens.map(item => item.numeroAC))} value={numeroAC} onChange={setNumeroAC} />
          <FilterSelect label="Planta" options={opcoes(dados.itens.map(item => item.planta))} value={planta} onChange={setPlanta} />
          <FilterSelect label="Procedência" options={[{ label: 'IMPORTAÇÃO', value: 'IMPORTAÇÃO' }, { label: 'REPOSIÇÃO', value: 'REPOSIÇÃO' }]} value={procedencia} onChange={setProcedencia} />
        <FilterSelect label="Período" options={[  { label: 'Todos os meses', value: '' },  { label: 'Últimos 6 meses', value: '6' },  { label: 'Últimos 12 meses', value: '12' } ]} value={periodo} onChange={setPeriodo}/>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard title="Quantidade Estatística Total Aprovada (KG)" value={`${numero(dados.quantidadeTotalAprovada)} KG`} icon={PackageCheck} description="Total aprovado apresentado no relatório" />
        <KpiCard title="Valor Total Aprovado (USD)" value={moeda(dados.valorTotalAprovado)} icon={DollarSign} description="Valor aprovado apresentado no relatório" />
      </div>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Saldo - Item</h2>
          <p className="mt-1 text-sm text-slate-400">Consulte quantidades e valores aprovados, realizados e disponíveis</p>
        </div>
        <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-3">
          <FilterSelect label="Insumo" options={opcoes(dados.itens.map(item => item.insumo))} value={insumo} onChange={setInsumo} />
          <FilterSelect label="Nº Item" options={opcoes(dados.itens.map(item => item.numeroItem))} value={numeroItem} onChange={setNumeroItem} />
          <FilterSelect label="NCM" options={opcoes(dados.itens.map(item => item.ncm))} value={ncm} onChange={setNcm} />
        </div>
        <DataTable columns={colunasItens} rows={linhasItens} />
        <p className="text-xs text-slate-500">Exibição de amostra: o relatório apresenta 38 itens. A tabela será alimentada integralmente após a conexão com a base.</p>
      </section>

      <section className="flex flex-col gap-6">
        <ChartCard title="Controle de Saldo - Quantidade Estatística">
          <div className="mb-3 text-xs text-slate-400">Quantidade aprovada, quantidade realizada e saldo por item</div>
          <BarChartComponent data={dados.saldoQuantidade} xKey="item" series={[
            { key: 'aprovado', label: 'Quantidade Aprovada', color: '#1d4ed8' },
            { key: 'realizado', label: 'Quantidade Estatística Realizada', color: '#0ea5e9' },
            { key: 'saldo', label: 'Saldo Quantidade', color: '#dc6b6b' }
          ]} height={320} />
        </ChartCard>

        <ChartCard title="Controle de Saldo - Valor (USD)">
          <div className="mb-3 text-xs text-slate-400">Valor aprovado, realizado e saldo por item</div>
          <BarChartComponent data={dados.saldoValor} xKey="item" series={[
            { key: 'aprovado', label: 'Valor (USD) Aprovado', color: '#1d4ed8' },
            { key: 'realizado', label: 'Valor (USD) Realizado', color: '#0ea5e9' },
            { key: 'saldo', label: 'Saldo Valor (USD)', color: '#dc6b6b' }
          ]} height={320} />
        </ChartCard>

        <ChartCard title="Evolução Mensal da Quantidade Importada">
          <div className="mb-3 text-xs text-slate-400">Quantidade realizada e quantidade acumulada por mês</div>
          <LineChartComponent data={dadosMensais} xKey="mes" series={[
            { key: 'realizada', label: 'Quantidade Realizada', color: '#2563eb' },
            { key: 'acumulada', label: 'Quantidade Acumulada', color: '#dc6b6b' }
          ]} height={320} />
        </ChartCard>

        <ChartCard title="Evolução Mensal da Quantidade Importada por Insumo">
          <div className="mb-3 text-xs text-slate-400">Evolução percentual demonstrativa por insumo</div>
          <LineChartComponent data={dados.evolucaoPorInsumo} xKey="mes" series={[
            { key: 'insumoA', label: 'Insumo 97218089-21', color: '#2563eb' },
            { key: 'insumoB', label: 'Insumo 95694836-18', color: '#0ea5e9' },
            { key: 'insumoC', label: 'Insumo 91104363-1', color: '#dc6b6b' }
          ]} height={340} />
        </ChartCard>
      </section>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Saldo por Processo</h2>
          <p className="mt-1 text-sm text-slate-400">Detalhamento do saldo por DI/DUIMP</p>
        </div>
        <div className="max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-4">
          <label className="mb-2 block text-xs font-medium text-slate-300">Nº DI/DUIMP</label>
          <input value={numeroDI} onChange={event => setNumeroDI(event.target.value)} placeholder="Insira um valor" className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm text-slate-200 outline-none focus:border-blue-500" />
        </div>
        <DataTable columns={colunasProcessos} rows={linhasProcessos} />
        <p className="text-xs text-slate-500">Exibição de amostra: o relatório apresenta 146 registros de processos.</p>
      </section>

      <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-4 text-sm text-amber-200">
        <strong>Atenção:</strong> os indicadores e registros de exemplo foram transcritos do relatório. Os gráficos são demonstrativos e precisam ser substituídos pelos cálculos reais da base antes de serem utilizados como informação operacional.
      </div>
    </div>
  )
}
