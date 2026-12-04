
import { useEffect, useMemo, useState } from 'react'
import { FileCheck, RefreshCw } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import DataTable from '../components/ui/DataTable'
import { buscarControleAditivosIsencao } from '../services/controleAditivosIsencaoService'
import type { AditivoItem, ControleAditivosData } from '../types/controleAditivosIsencao'

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const moeda = (valor: number) => valor.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

const opcoes = (valores: string[]) =>
  [...new Set(valores.filter(Boolean))].map(value => ({ label: value, value }))

const filtrarAditivos = (
  itens: AditivoItem[],
  filtros: { numeroAC: string; planta: string; procedencia: string; insumo: string; numeroItem: string; ncm: string }
) => itens.filter(item =>
  (!filtros.numeroAC || item.numeroAC === filtros.numeroAC) &&
  (!filtros.planta || item.planta === filtros.planta) &&
  (!filtros.procedencia || item.procedencia === filtros.procedencia) &&
  (!filtros.insumo || item.insumo === filtros.insumo) &&
  (!filtros.numeroItem || item.numeroItem === filtros.numeroItem) &&
  (!filtros.ncm || item.ncm === filtros.ncm)
)

const colunas = [
  { key: 'planta', label: 'Planta' },
  { key: 'numeroAC', label: 'Nº AC' },
  { key: 'procedencia', label: 'Procedência' },
  { key: 'numeroItem', label: 'Nº Item' },
  { key: 'insumo', label: 'Insumo' },
  { key: 'ncm', label: 'NCM' },
  { key: 'atualizarValor', label: 'Atualizar Valor?' },
  { key: 'valorAprovado', label: 'Valor (USD) Aprovado', align: 'right' as const },
  { key: 'quantidadeAprovada', label: 'Quantidade Estatística Aprovada', align: 'right' as const },
  { key: 'valorUnitarioInicial', label: 'Valor Unitário Inicial (USD)', align: 'right' as const },
  { key: 'valorRealizado', label: 'Valor (USD) Realizado', align: 'right' as const },
  { key: 'quantidadeRealizada', label: 'Quantidade Estatística Realizada', align: 'right' as const },
  { key: 'valorUnitarioRealizado', label: 'Valor Unitário Realizado (USD)', align: 'right' as const }
]

const montarLinhas = (itens: AditivoItem[]) => itens.map(item => ({
  planta: item.planta,
  numeroAC: item.numeroAC,
  procedencia: item.procedencia,
  numeroItem: item.numeroItem,
  insumo: item.insumo || '—',
  ncm: item.ncm,
  atualizarValor: item.atualizarValor,
  valorAprovado: moeda(item.valorAprovado),
  quantidadeAprovada: numero(item.quantidadeAprovada),
  valorUnitarioInicial: moeda(item.valorUnitarioInicial),
  valorRealizado: moeda(item.valorRealizado),
  quantidadeRealizada: numero(item.quantidadeRealizada),
  valorUnitarioRealizado: moeda(item.valorUnitarioRealizado)
}))

export default function ControleAditivosIsencao() {
  const [dados, setDados] = useState<ControleAditivosData | null>(null)
  const [numeroAC, setNumeroAC] = useState('')
  const [planta, setPlanta] = useState('')
  const [procedencia, setProcedencia] = useState('')
  const [insumoSuspensao, setInsumoSuspensao] = useState('')
  const [itemSuspensao, setItemSuspensao] = useState('')
  const [ncmSuspensao, setNcmSuspensao] = useState('')
  const [insumoIsencao, setInsumoIsencao] = useState('')
  const [itemIsencao, setItemIsencao] = useState('')
  const [ncmIsencao, setNcmIsencao] = useState('')

  useEffect(() => {
    buscarControleAditivosIsencao().then(setDados)
  }, [])

  const suspensao = useMemo(() => {
    if (!dados) return []
    return filtrarAditivos(dados.suspensao, {
      numeroAC, planta, procedencia,
      insumo: insumoSuspensao,
      numeroItem: itemSuspensao,
      ncm: ncmSuspensao
    })
  }, [dados, numeroAC, planta, procedencia, insumoSuspensao, itemSuspensao, ncmSuspensao])

  const isencao = useMemo(() => {
    if (!dados) return []
    return filtrarAditivos(dados.isencao, {
      numeroAC, planta, procedencia,
      insumo: insumoIsencao,
      numeroItem: itemIsencao,
      ncm: ncmIsencao
    })
  }, [dados, numeroAC, planta, procedencia, insumoIsencao, itemIsencao, ncmIsencao])

  if (!dados) {
    return <div className="p-6 text-sm text-slate-400">Carregando Controle de Aditivos...</div>
  }

  const filtrosTabela = (
    itens: AditivoItem[],
    insumo: string,
    setInsumo: (value: string) => void,
    item: string,
    setItem: (value: string) => void,
    ncm: string,
    setNcm: (value: string) => void
  ) => (
    <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-3">
      <FilterSelect label="Insumo" options={opcoes(itens.map(registro => registro.insumo))} value={insumo} onChange={setInsumo} />
      <FilterSelect label="Nº Item" options={opcoes(itens.map(registro => registro.numeroItem))} value={item} onChange={setItem} />
      <FilterSelect label="NCM" options={opcoes(itens.map(registro => registro.ncm))} value={ncm} onChange={setNcm} />
    </div>
  )

  return (
    <div className="flex flex-col gap-8 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Controle de Aditivos - Valor</h1>
          <p className="mt-1 text-sm text-slate-400">Drawback Isenção</p>
        </div>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-xs font-semibold text-amber-300">
          Dados demonstrativos
        </span>
      </header>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-white">Filtros gerais</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <FilterSelect label="Nº AC" options={opcoes([...dados.suspensao, ...dados.isencao].map(item => item.numeroAC))} value={numeroAC} onChange={setNumeroAC} />
          <FilterSelect label="Planta" options={opcoes([...dados.suspensao, ...dados.isencao].map(item => item.planta))} value={planta} onChange={setPlanta} />
          <FilterSelect label="Procedência" options={opcoes([...dados.suspensao, ...dados.isencao].map(item => item.procedencia))} value={procedencia} onChange={setProcedencia} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard
          title="Atos Concessórios Vigentes"
          value={String(dados.atosConcessoriosVigentes)}
          icon={FileCheck}
          description="Quantidade apresentada no relatório"
        />
        <KpiCard
          title="Necessidade de Atualizar Valor"
          value={String(dados.necessidadeAtualizarValor)}
          icon={RefreshCw}
          description="Quantidade apresentada no relatório"
        />
      </div>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Aditivo Atos Suspensão - Valor (USD)</h2>
          <p className="mt-1 text-sm text-slate-400">Acompanhamento dos valores e quantidades dos atos de suspensão</p>
        </div>

        {filtrosTabela(dados.suspensao, insumoSuspensao, setInsumoSuspensao, itemSuspensao, setItemSuspensao, ncmSuspensao, setNcmSuspensao)}
        <DataTable columns={colunas} rows={montarLinhas(suspensao)} />
        <span className="text-xs text-slate-500">{suspensao.length} registro(s) exibido(s) na amostra</span>
      </section>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Aditivo Atos Isenção - Valor (USD)</h2>
          <p className="mt-1 text-sm text-slate-400">Acompanhamento dos valores e quantidades dos atos de isenção</p>
        </div>

        {filtrosTabela(dados.isencao, insumoIsencao, setInsumoIsencao, itemIsencao, setItemIsencao, ncmIsencao, setNcmIsencao)}
        <DataTable columns={colunas} rows={montarLinhas(isencao)} />
        <span className="text-xs text-slate-500">{isencao.length} registro(s) exibido(s) na amostra</span>
      </section>

      <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-4 text-sm text-amber-200">
        <strong>Atenção:</strong> os indicadores e os registros visíveis foram transcritos da página 13 do relatório. As tabelas completas possuem mais registros. O filtro de período não foi implementado porque a página não apresenta uma coluna de data nos registros exibidos; precisamos confirmar qual data deve controlar esse filtro.
      </div>
    </div>
  )
}
