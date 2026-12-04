
import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, Hourglass } from 'lucide-react'

import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import DataTable from '../components/ui/DataTable'

import { buscarControleVencimentos } from '../services/controleVencimentosService'
import type { ControleVencimentosData } from '../types/controleVencimentos'

const filtrosIniciais = {
  numeroAC: 'Todos',
  planta: 'Todos',
  statusAC: 'Todos',
  periodo: 'Todos',
  modalidade: 'Todos',
  tipo: 'Todos',
}

const opcoesFiltro = (valores: string[]) => [
  { label: 'Todos', value: 'Todos' },
  ...[...new Set(valores)].map((valor) => ({
    label: valor,
    value: valor,
  })),
]

const colunas = [
  { key: 'planta', label: 'Planta' },
  { key: 'numeroAC', label: 'Nº AC' },
  { key: 'modalidade', label: 'Modalidade' },
  { key: 'tipo', label: 'Tipo' },
  { key: 'dataAbertura', label: 'Data de Abertura' },
  { key: 'dataVencimento', label: 'Data de Vencimento' },
  { key: 'tempoVigencia', label: 'Tempo de Vigência', align: 'right' as const },
  { key: 'diasParaVencimento', label: 'Dias para Vencimento', align: 'right' as const },
  { key: 'tempoUsoAC', label: 'Tempo de Uso AC', align: 'right' as const },
]

const formatarPercentual = (valor: number | null) =>
  valor == null
    ? '—'
    : `${valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}%`

export default function ControleVencimentos() {
  const [dados, setDados] = useState<ControleVencimentosData | null>(null)
  const [filtros, setFiltros] = useState(filtrosIniciais)

  const atualizarFiltro = (campo: keyof typeof filtros, valor: string) => {
    setFiltros((anterior) => ({ ...anterior, [campo]: valor }))
  }

  useEffect(() => {
    buscarControleVencimentos().then(setDados)
  }, [])

  const processosFiltrados = useMemo(() => {
    if (!dados) return []

    return dados.processos.filter((item) => {
      const anoAbertura = item.dataAbertura?.split('/')[2] ?? ''

      return (
        (filtros.numeroAC === 'Todos' || item.numeroAC === filtros.numeroAC) &&
        (filtros.planta === 'Todos' || item.planta === filtros.planta) &&
        (filtros.statusAC === 'Todos' || item.statusAC === filtros.statusAC) &&
        (filtros.periodo === 'Todos' || anoAbertura === filtros.periodo) &&
        (filtros.modalidade === 'Todos' || item.modalidade === filtros.modalidade) &&
        (filtros.tipo === 'Todos' || item.tipo === filtros.tipo)
      )
    })
  }, [dados, filtros])

  if (!dados) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-gray-400">
        Carregando Controle de Vencimentos...
      </div>
    )
  }

  const linhas = processosFiltrados.map((item) => ({
    planta: item.planta,
    numeroAC: item.numeroAC,
    modalidade: item.modalidade,
    tipo: item.tipo,
    dataAbertura: item.dataAbertura ?? '—',
    dataVencimento: item.dataVencimento,
    tempoVigencia: item.tempoVigencia ?? '—',
    diasParaVencimento: item.diasParaVencimento,
    tempoUsoAC: formatarPercentual(item.tempoUsoAC),
  }))

  return (
    <div className="flex flex-col gap-10 text-white">

      {/* CABEÇALHO */}
      <header>
        <h1 className="text-2xl font-bold">Controle de Vencimentos</h1>
        <p className="mt-1 text-sm text-gray-400">
          Acompanhamento dos prazos e da utilização dos atos concessórios.
        </p>
      </header>

      {/* FILTROS */}
      <section className="rounded-xl border border-white/10 bg-[#17212b] !p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-200">Filtros</h2>

          <button
            type="button"
            onClick={() => setFiltros(filtrosIniciais)}
            className="text-xs text-blue-400 transition hover:text-blue-300"
          >
            Limpar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <FilterSelect
            label="Nº AC"
            options={opcoesFiltro(dados.processos.map((item) => item.numeroAC))}
            value={filtros.numeroAC}
            onChange={(valor) => atualizarFiltro('numeroAC', valor)}
          />

          <FilterSelect
            label="Planta"
            options={opcoesFiltro(dados.processos.map((item) => item.planta))}
            value={filtros.planta}
            onChange={(valor) => atualizarFiltro('planta', valor)}
          />

          <FilterSelect
            label="Status AC"
            options={opcoesFiltro(dados.processos.map((item) => item.statusAC))}
            value={filtros.statusAC}
            onChange={(valor) => atualizarFiltro('statusAC', valor)}
          />

          <FilterSelect
            label="Período (ano de abertura)"
            options={[
              { label: 'Todos', value: 'Todos' },
              { label: '2025', value: '2025' },
              { label: '2026', value: '2026' },
            ]}
            value={filtros.periodo}
            onChange={(valor) => atualizarFiltro('periodo', valor)}
          />

          <FilterSelect
            label="Modalidade"
            options={opcoesFiltro(dados.processos.map((item) => item.modalidade))}
            value={filtros.modalidade}
            onChange={(valor) => atualizarFiltro('modalidade', valor)}
          />

          <FilterSelect
            label="Tipo"
            options={opcoesFiltro(dados.processos.map((item) => item.tipo))}
            value={filtros.tipo}
            onChange={(valor) => atualizarFiltro('tipo', valor)}
          />
        </div>
      </section>

      {/* INDICADORES */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard
          title="Dias para Vencimento do Ato Concessório"
          value={dados.diasParaVencimento.toLocaleString('pt-BR')}
          icon={CalendarClock}
          description="Valor apresentado no relatório"
        />

        <KpiCard
          title="Tempo de Uso do Ato Concessório"
          value={formatarPercentual(dados.tempoUsoAC)}
          icon={Hourglass}
          description="Percentual apresentado no relatório"
        />
      </section>

      {/* TABELA */}
      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold">
            Controle de Vencimento - Ato Concessório
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            {processosFiltrados.length} atos concessórios encontrados
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#17212b]">
          <DataTable columns={colunas} rows={linhas} />
        </div>
      </section>

      {/* AVISO */}
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
        <p className="text-xs leading-relaxed text-amber-200/80">
          Os dados são demonstrativos e reproduzem os valores do relatório.
          O cálculo de tempo de vigência e tempo de uso deve ser validado
          antes da conexão definitiva com o BigQuery.
        </p>
      </div>

    </div>
  )
}
