
import { useEffect, useMemo, useState } from 'react'
import { TrendingUp, Target } from 'lucide-react'

import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import DataTable from '../components/ui/DataTable'
import { buscarControleIndiceCambial } from '../services/controleIndiceCambialService'

import type { ControleIndiceCambialData } from '../types/controleIndiceCambial'

const opcoesFiltro = (valores: string[]) => [
  { label: 'Todos', value: 'Todos' },
  ...[...new Set(valores)].map((valor) => ({
    label: valor,
    value: valor,
  })),
]

const formatarPercentual = (valor: number | null) =>
  valor == null
    ? '—'
    : `${valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}%`

const colunas = [
  { key: 'planta', label: 'Planta' },
  { key: 'numeroAC', label: 'Nº AC' },
  { key: 'modalidade', label: 'Modalidade' },
  { key: 'tipo', label: 'Tipo' },
  { key: 'situacao', label: 'Situação' },
  { key: 'dataAbertura', label: 'Data de Abertura' },
  { key: 'dataVencimento', label: 'Data de Vencimento' },
  { key: 'indiceRealizado', label: 'Índice Cambial Realizado', align: 'right' as const },
  { key: 'indiceEstimado', label: 'Índice Cambial Total Estimado', align: 'right' as const },
]

const filtrosIniciais = {
  numeroAC: 'Todos',
  planta: 'Todos',
  situacao: 'Todos',
  periodo: 'Todos',
  modalidade: 'Todos',
  tipo: 'Todos',
}

export default function ControleIndiceCambial() {
  const [dados, setDados] = useState<ControleIndiceCambialData | null>(null)
  const [filtros, setFiltros] = useState(filtrosIniciais)

  const atualizarFiltro = (campo: keyof typeof filtros, valor: string) => {
    setFiltros((anterior) => ({ ...anterior, [campo]: valor }))
  }

  useEffect(() => {
    buscarControleIndiceCambial().then(setDados)
  }, [])

  const processosFiltrados = useMemo(() => {
    if (!dados) return []

    return dados.processos.filter((item) => {
      const anoAbertura = item.dataAbertura?.split('/')[2] ?? ''

      return (
        (filtros.numeroAC === 'Todos' || item.numeroAC === filtros.numeroAC) &&
        (filtros.planta === 'Todos' || item.planta === filtros.planta) &&
        (filtros.situacao === 'Todos' || item.situacao === filtros.situacao) &&
        (filtros.periodo === 'Todos' || anoAbertura === filtros.periodo) &&
        (filtros.modalidade === 'Todos' || item.modalidade === filtros.modalidade) &&
        (filtros.tipo === 'Todos' || item.tipo === filtros.tipo)
      )
    })
  }, [dados, filtros])

  if (!dados) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-gray-400">
        Carregando Controle de Índice Cambial...
      </div>
    )
  }

  const opcoesPeriodo = [
    { label: 'Todos', value: 'Todos' },
    { label: '2025', value: '2025' },
    { label: '2026', value: '2026' },
  ]

  const linhas = processosFiltrados.map((item) => ({
    planta: item.planta,
    numeroAC: item.numeroAC,
    modalidade: item.modalidade,
    tipo: item.tipo,
    situacao: item.situacao,
    dataAbertura: item.dataAbertura ?? '—',
    dataVencimento: item.dataVencimento,
    indiceRealizado: formatarPercentual(item.indiceCambialRealizado),
    indiceEstimado: formatarPercentual(item.indiceCambialEstimado),
  }))

  return (
    <div className="flex flex-col gap-10 text-white">

      {/* CABEÇALHO */}
      <header>
        <h1 className="text-2xl font-bold">Controle de Índice Cambial</h1>
        <p className="mt-1 text-sm text-gray-400">
          Acompanhamento dos índices cambiais por ato concessório.
        </p>
      </header>

      {/* FILTROS */}
      <section className="rounded-xl border border-white/10 bg-[#17212b] !p-3">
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
            label="Situação"
            options={opcoesFiltro(dados.processos.map((item) => item.situacao))}
            value={filtros.situacao}
            onChange={(valor) => atualizarFiltro('situacao', valor)}
          />
          <FilterSelect
            label="Período (ano de abertura)"
            options={opcoesPeriodo}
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
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <KpiCard
          title="Índice Cambial Realizado"
          value={formatarPercentual(dados.indiceCambialRealizado)}
          icon={TrendingUp}
          description="Valor apresentado no relatório"
        />
        <KpiCard
          title="Índice Cambial Estimado"
          value={
            dados.indiceCambialEstimado == null
              ? 'Não há dados'
              : formatarPercentual(dados.indiceCambialEstimado)
          }
          icon={Target}
          description="Sem informação disponível na fonte"
        />
      </section>

      {/* TABELA */}
      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold">
            Controle de Índice Cambial por Ato Concessório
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
          O cálculo do índice cambial precisa ser validado antes da conexão
          definitiva com o BigQuery.
        </p>
      </div>

    </div>
  )
}
