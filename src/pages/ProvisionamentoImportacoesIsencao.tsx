
import { useEffect, useMemo, useState } from 'react'
import { PackageCheck, DollarSign } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import DataTable from '../components/ui/DataTable'
import { buscarProvisionamentoImportacoesIsencao } from '../services/provisionamentoImportacoesIsencaoService'
import type { ProvisionamentoImportacoesData } from '../types/provisionamentoImportacoesIsencao'

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const moeda = (valor: number) => valor.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

export default function ProvisionamentoImportacoesIsencao() {
  const [dados, setDados] = useState<ProvisionamentoImportacoesData | null>(null)
  const [numeroAC, setNumeroAC] = useState('')
  const [planta, setPlanta] = useState('')
  const [ncm, setNcm] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [numeroLIPO, setNumeroLIPO] = useState('')
  const [insumo, setInsumo] = useState('')
  const [numeroItem, setNumeroItem] = useState('')

  useEffect(() => {
    buscarProvisionamentoImportacoesIsencao().then(setDados)
  }, [])

  const opcoes = (valores: string[]) =>
    [...new Set(valores)].map(value => ({ label: value, value }))

  const processosFiltrados = useMemo(() => {
    if (!dados) return []

    return dados.processos.filter(processo =>
      (!numeroAC || processo.numeroAC === numeroAC) &&
      (!planta || processo.planta === planta) &&
      (!ncm || processo.ncm === ncm) &&
      (!periodo || processo.dataETA.endsWith(periodo)) &&
      (!numeroLIPO || processo.numeroLIPO.includes(numeroLIPO)) &&
      (!insumo || processo.insumo === insumo) &&
      (!numeroItem || processo.numeroItem === numeroItem)
    )
  }, [dados, numeroAC, planta, ncm, periodo, numeroLIPO, insumo, numeroItem])

  const quantidadeTotal = processosFiltrados.reduce(
    (total, processo) => total + processo.quantidadeProvisionada, 0
  )

  const valorTotal = processosFiltrados.reduce(
    (total, processo) => total + processo.valorProvisionado, 0
  )

  if (!dados) {
    return <div className="p-6 text-sm text-slate-400">Carregando Provisionamentos de Importação...</div>
  }

  const colunas = [
    { key: 'planta', label: 'Planta' },
    { key: 'numeroAC', label: 'Nº AC' },
    { key: 'numeroLIPO', label: 'Nº LI / PO' },
    { key: 'numeroItem', label: 'Nº Item' },
    { key: 'insumo', label: 'Insumo' },
    { key: 'ncm', label: 'NCM' },
    { key: 'dataETA', label: 'Data ETA' },
    { key: 'quantidadeProvisionada', label: 'Quantidade Estatística Provisionada' },
    { key: 'valorProvisionado', label: 'Valor (USD) Provisionado' }
  ]

  const linhas = processosFiltrados.map(processo => ({
    planta: processo.planta,
    numeroAC: processo.numeroAC,
    numeroLIPO: processo.numeroLIPO,
    numeroItem: processo.numeroItem,
    insumo: processo.insumo,
    ncm: processo.ncm,
    dataETA: processo.dataETA,
    quantidadeProvisionada: numero(processo.quantidadeProvisionada),
    valorProvisionado: moeda(processo.valorProvisionado)
  }))

  const periodos = opcoes(dados.processos.map(processo => {
    const [dia, mes, ano] = processo.dataETA.split('/')
    return `${mes}/${ano}`
  })).map(opcao => ({
    label: `${opcao.value.slice(0, 2)}/${opcao.value.slice(3)}`,
    value: opcao.value
  }))

  return (
    <div className="flex flex-col gap-8 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Provisionamentos - Importações</h1>
          <p className="mt-1 text-sm text-slate-400">Drawback Isenção</p>
        </div>
        <span className="rounded-full bg-amber-900/40 px-3 py-1 text-xs font-semibold text-amber-300">
          Dados demonstrativos
        </span>
      </header>

      <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-white">Filtros</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          <FilterSelect
            label="Nº AC"
            options={opcoes(dados.processos.map(processo => processo.numeroAC))}
            value={numeroAC}
            onChange={setNumeroAC}
          />
          <FilterSelect
            label="Planta"
            options={opcoes(dados.processos.map(processo => processo.planta))}
            value={planta}
            onChange={setPlanta}
          />
          <FilterSelect
            label="NCM"
            options={opcoes(dados.processos.map(processo => processo.ncm))}
            value={ncm}
            onChange={setNcm}
          />
          <FilterSelect
            label="Período"
            options={periodos}
            value={periodo}
            onChange={setPeriodo}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KpiCard
          title="Quantidade Estatística Total Provisionada"
          value={`${numero(quantidadeTotal)} KG`}
          icon={PackageCheck}
          description="Quantidade provisionada conforme os processos filtrados"
        />
        <KpiCard
          title="Valor Total Provisionado"
          value={moeda(valorTotal)}
          icon={DollarSign}
          description="Valor provisionado conforme os processos filtrados"
        />
      </div>

      <section className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Controle de Provisionamentos por Processo</h2>
          <p className="mt-1 text-sm text-slate-400">
            Consulte os provisionamentos vinculados a cada LI/PO
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">Nº LI / PO</label>
            <input
              value={numeroLIPO}
              onChange={event => setNumeroLIPO(event.target.value)}
              placeholder="Insira um valor"
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-sm text-slate-200 outline-none focus:border-blue-500"
            />
          </div>
          <FilterSelect
            label="Insumo"
            options={opcoes(dados.processos.map(processo => processo.insumo))}
            value={insumo}
            onChange={setInsumo}
          />
          <FilterSelect
            label="Nº Item"
            options={opcoes(dados.processos.map(processo => processo.numeroItem))}
            value={numeroItem}
            onChange={setNumeroItem}
          />
        </div>

        <DataTable columns={colunas} rows={linhas} />

        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
          <span>{processosFiltrados.length} processo(s) encontrado(s)</span>
          <span>Total: {numero(quantidadeTotal)} KG · {moeda(valorTotal)}</span>
        </div>
      </section>

      <div className="rounded-xl border border-amber-800/50 bg-amber-950/30 p-4 text-sm text-amber-200">
        <strong>Atenção:</strong> os dois processos e os indicadores desta versão reproduzem os valores exibidos na página 5 do relatório. A tabela completa e a conexão com o BigQuery ainda precisam ser implementadas e validadas.
      </div>
    </div>
  )
}
