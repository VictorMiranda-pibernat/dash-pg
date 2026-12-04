
import { useEffect, useMemo, useState } from 'react'
import { DollarSign, Package, RefreshCw } from 'lucide-react'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import DataTable from '../components/ui/DataTable'
import BarChartComponent from '../components/ui/charts/BarChartComponent'
import LineChartComponent from '../components/ui/charts/LineChartComponent'
import { buscarSaldoImportacoes } from '../services/saldoImportacoesService'
import type { SaldoImportacoesData } from '../types/saldoImportacoes'

const formatarNumero = (valor: number) =>
    new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(valor)

const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'USD',
    }).format(valor)

const formatarPercentual = (valor: number) =>
    `${formatarNumero(valor)}%`

const ControleSaldoImportacoes = () => {
    const [dados, setDados] = useState<SaldoImportacoesData | null>(null)
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState(false)

    const [numeroAC, setNumeroAC] = useState('')
    const [planta, setPlanta] = useState('')
    const [procedencia, setProcedencia] = useState('')
    const [insumo, setInsumo] = useState('')
    const [numeroItem, setNumeroItem] = useState('')
    const [ncm, setNcm] = useState('')
    const [periodo, setPeriodo] = useState('')

    useEffect(() => {
        let ativo = true

        buscarSaldoImportacoes()
            .then((resultado) => {
                if (ativo) setDados(resultado)
            })
            .catch(() => {
                if (ativo) setErro(true)
            })
            .finally(() => {
                if (ativo) setCarregando(false)
            })

        return () => {
            ativo = false
        }
    }, [])

    const saldosFiltrados = useMemo(() => {
        if (!dados) return []

        return dados.saldos.filter((item) => {
            return (
                (!numeroAC || item.numeroAC === numeroAC) &&
                (!planta || item.planta === planta) &&
                (!insumo || item.insumo === insumo) &&
                (!numeroItem || String(item.numeroItem) === numeroItem) &&
                (!procedencia || item.procedencia === procedencia) &&
                (!ncm || item.ncm === ncm)
            )
        })
    }, [dados, numeroAC, planta, insumo, numeroItem, procedencia, ncm])

    const processosFiltrados = useMemo(() => {
        if (!dados) return []

        return dados.processos.filter((item) => {
            return (
                (!numeroAC || item.numeroAC === numeroAC) &&
                (!planta || item.planta === planta) &&
                (!insumo || item.insumo === insumo) &&
                (!numeroItem || String(item.numeroItem) === numeroItem) &&
                (!procedencia || item.procedencia === procedencia) &&
                (!ncm || item.ncm === ncm)
            )
        })
    }, [dados, numeroAC, planta, insumo, numeroItem, procedencia, ncm])

    const opcoesAC = useMemo(() => {
        if (!dados) return []

        return [...new Set(dados.saldos.map((item) => item.numeroAC))]
            .map((valor) => ({ label: valor, value: valor }))
    }, [dados])

    const opcoesPlanta = useMemo(() => {
        if (!dados) return []

        return [...new Set(dados.saldos.map((item) => item.planta))]
            .map((valor) => ({ label: valor, value: valor }))
    }, [dados])

    const opcoesProcedencia = useMemo(() => {
        if (!dados) return []

        return [...new Set(dados.saldos.map((item) => item.procedencia))]
            .map((valor) => ({ label: valor, value: valor }))
    }, [dados])

      const opcoesInsumo = useMemo(() => {
    if (!dados) return []

    return [...new Set(dados.saldos.map((item) => item.insumo))]
      .map((valor) => ({ label: valor, value: valor }))
  }, [dados])
  
    const opcoesItem = useMemo(() => {
        if (!dados) return []
        return [...new Set(dados.saldos.map((item) => String(item.numeroItem)))]
            .map((valor) => ({ label: valor, value: valor }))
    }, [dados])

    const opcoesNCM = useMemo(() => {
        if (!dados) return []
        return [...new Set(dados.saldos.map((item) => item.ncm))]
            .map((valor) => ({ label: valor, value: valor }))
    }, [dados])

    const totalQuantidadeAprovada = saldosFiltrados.reduce(
        (total, item) => total + item.quantidadeAprovada,
        0,
    )

    const totalValorAprovado = saldosFiltrados.reduce(
        (total, item) => total + item.valorAprovado,
        0,
    )

    const dadosQuantidade = saldosFiltrados.map((item) => ({
        item: `${item.insumo}-${item.numeroItem}`,
        aprovada: item.quantidadeAprovada,
        realizada: item.quantidadeRealizada,
        saldo: item.saldoQuantidade,
    }))

    const dadosValor = saldosFiltrados.map((item) => ({
        item: `${item.insumo}-${item.numeroItem}`,
        aprovado: item.valorAprovado,
        realizado: item.valorRealizado,
        saldo: item.saldoValor,
    }))

    const dadosEvolucaoMensal = useMemo(() => {
        if (!dados) return []

        return dados.evolucaoMensal
            .filter((item) => !periodo || item.mes === periodo)
            .map((item) => ({
                mes: item.mes,
                realizada: item.quantidadeRealizada,
                acumulada: item.quantidadeAcumulada,
            }))
    }, [dados, periodo])

    const dadosEvolucaoInsumo = useMemo(() => {
        if (!dados) return []

        const registros = dados.evolucaoPorInsumo.filter((item) => {
            return (
                (!insumo || item.insumo === insumo) &&
                (!periodo || item.mes === periodo)
            )
        })

        const meses = [...new Set(registros.map((item) => item.mes))]
        const insumos = [...new Set(registros.map((item) => item.insumo))]

        return meses.map((mes) => {
            const linha: Record<string, string | number> = { mes }

            insumos.forEach((codigo) => {
                linha[codigo] = registros.find(
                    (item) => item.mes === mes && item.insumo === codigo,
                )?.quantidade ?? 0
            })

            return linha
        })
    }, [dados, insumo, periodo])

    const seriesInsumos = useMemo(() => {
        if (!dados) return []

        const codigos = [...new Set(
            dados.evolucaoPorInsumo
                .filter((item) => !insumo || item.insumo === insumo)
                .map((item) => item.insumo),
        )]

        const cores = ['#3B82F6', '#06B6D4', '#8B5CF6', '#10B981', '#F59E0B']

        return codigos.map((codigo, index) => ({
            key: codigo,
            label: codigo,
            color: cores[index % cores.length],
        }))
    }, [dados, insumo])

    const limparFiltros = () => {
        setNumeroAC('')
        setPlanta('')
        setProcedencia('')
        setInsumo('')
        setNumeroItem('')
        setNcm('')
        setPeriodo('')
    }

    const colunasSaldo = [
        { key: 'planta', label: 'Planta' },
        { key: 'numeroAC', label: 'N° AC' },
        { key: 'numeroItem', label: 'N° Item' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'unidade', label: 'Unidade Estatística' },
        { key: 'quantidadeAprovada', label: 'Quantidade Aprovada', align: 'right' as const },
        { key: 'quantidadeRealizada', label: 'Quantidade Realizada', align: 'right' as const },
        { key: 'saldoQuantidade', label: 'Saldo Quantidade', align: 'right' as const },
        { key: 'valorAprovado', label: 'Valor Aprovado (USD)', align: 'right' as const },
        { key: 'valorRealizado', label: 'Valor Realizado (USD)', align: 'right' as const },
        { key: 'saldoValor', label: 'Saldo Valor (USD)', align: 'right' as const },
        { key: 'importado', label: 'Importado (%)', align: 'right' as const },
    ]

    const linhasSaldo = saldosFiltrados.map((item) => ({
        planta: item.planta,
        numeroAC: item.numeroAC,
        numeroItem: item.numeroItem,
        insumo: item.insumo,
        ncm: item.ncm,
        unidade: item.unidadeEstatistica,
        quantidadeAprovada: formatarNumero(item.quantidadeAprovada),
        quantidadeRealizada: formatarNumero(item.quantidadeRealizada),
        saldoQuantidade: formatarNumero(item.saldoQuantidade),
        valorAprovado: formatarMoeda(item.valorAprovado),
        valorRealizado: formatarMoeda(item.valorRealizado),
        saldoValor: formatarMoeda(item.saldoValor),
        importado: formatarPercentual(item.importadoPercentual),
    }))

    const colunasProcessos = [
        { key: 'planta', label: 'Planta' },
        { key: 'numeroAC', label: 'N° AC' },
        { key: 'numeroDI', label: 'N° DI/DUIMP' },
        { key: 'data', label: 'Data Desembaraço' },
        { key: 'numeroItem', label: 'N° Item' },
        { key: 'insumo', label: 'Insumo' },
        { key: 'ncm', label: 'NCM' },
        { key: 'quantidadeAprovada', label: 'Quantidade Aprovada', align: 'right' as const },
        { key: 'quantidadeRealizada', label: 'Quantidade Realizada', align: 'right' as const },
        { key: 'saldoQuantidade', label: 'Saldo Quantidade', align: 'right' as const },
        { key: 'valorAprovado', label: 'Valor Aprovado (USD)', align: 'right' as const },
        { key: 'valorMLE', label: 'ITEM_V MLE_US', align: 'right' as const },
        { key: 'valorRealizado', label: 'Valor Realizado (USD)', align: 'right' as const },
        { key: 'saldoValor', label: 'Saldo Valor (USD)', align: 'right' as const },
        { key: 'importado', label: 'Importado (%)', align: 'right' as const },
    ]

    const linhasProcessos = processosFiltrados.map((item) => ({
        planta: item.planta,
        numeroAC: item.numeroAC,
        numeroDI: item.numeroDI,
        data: item.dataDesembaraco,
        numeroItem: item.numeroItem,
        insumo: item.insumo,
        ncm: item.ncm,
        quantidadeAprovada: formatarNumero(item.quantidadeAprovada),
        quantidadeRealizada: formatarNumero(item.quantidadeRealizada),
        saldoQuantidade: formatarNumero(item.saldoQuantidade),
        valorAprovado: formatarMoeda(item.valorAprovado),
        valorMLE: formatarMoeda(item.valorMLE),
        valorRealizado: formatarMoeda(item.valorRealizado),
        saldoValor: formatarMoeda(item.saldoValor),
        importado: formatarPercentual(item.importadoPercentual),
    }))

    if (carregando) {
        return (
            <div className="flex min-h-96 items-center justify-center text-sm text-slate-400">
                Carregando dados de saldo de importações...
            </div>
        )
    }

    if (erro || !dados) {
        return (
            <div className="rounded-xl border border-red-900/50 bg-red-950/30 p-6 text-sm text-red-300">
                Não foi possível carregar os dados de saldo de importações. Verifique o serviço de dados e tente novamente.
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-6 text-slate-100">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <span className="text-[11px] font-bold tracking-[1.5px] text-blue-400">
                        P&G | DRAWBACK
                    </span>
                    <h1 className="mt-1 text-2xl font-bold text-white">
                        Controle de Saldo Importações
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Acompanhamento dos saldos de quantidade e valores das importações.
                    </p>
                </div>
                <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300">
                    Dados demonstrativos (mock)
                </span>
            </header>

            <section className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="w-full sm:max-w-48">
                    <FilterSelect label="N° AC" options={opcoesAC} value={numeroAC} onChange={setNumeroAC} placeholder="Todas as ACs" />
                </div>
                <div className="w-full sm:max-w-48">
                    <FilterSelect label="Planta" options={opcoesPlanta} value={planta} onChange={setPlanta} placeholder="Todas" />
                </div>
                <div className="w-full sm:max-w-48">
                    <FilterSelect
                        label="Procedência"
                        options={opcoesProcedencia} value={procedencia}
                        onChange={setProcedencia}
                        placeholder="Todas"
                    />
                </div>
                <button
                    type="button"
                    onClick={limparFiltros}
                    className="flex h-10 items-center gap-2 rounded-lg border border-slate-700 px-4 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:bg-slate-800 hover:text-white"
                >
                    <RefreshCw size={14} />
                    Limpar filtros
                </button>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <KpiCard
                    title="Quantidade Estatística Total Aprovada (KG)"
                    value={formatarNumero(totalQuantidadeAprovada)}
                    description="Quantidade aprovada conforme os filtros selecionados"
                    icon={Package}
                />
                <KpiCard
                    title="Valor Total Aprovado (USD)"
                    value={formatarMoeda(totalValorAprovado)}
                    description="Valor aprovado conforme os filtros selecionados"
                    icon={DollarSign}
                />
            </section>

            <section className="flex flex-col gap-5">
                <div>
                    <h2 className="text-base font-semibold text-white">Controle de Saldo - Item</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Consulte quantidades e valores aprovados, realizados e disponíveis.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <FilterSelect label="Insumo" options={opcoesInsumo} value={insumo} onChange={setInsumo} placeholder="Todos" />
                    <FilterSelect label="N° Item" options={opcoesItem} value={numeroItem} onChange={setNumeroItem} placeholder="Todos" />
                    <FilterSelect label="NCM" options={opcoesNCM} value={ncm} onChange={setNcm} placeholder="Todos" />
                </div>

                <DataTable columns={colunasSaldo} rows={linhasSaldo} emptyMessage="Nenhum saldo encontrado para os filtros selecionados." />
            </section>

            <section className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                <ChartCard title="Controle de Saldo - Quantidade Estatística" description="Comparação entre quantidade aprovada, realizada e saldo por item.">
                    <BarChartComponent
                        data={dadosQuantidade}
                        xKey="item"
                        series={[
                            { key: 'aprovada', label: 'Quantidade Aprovada', color: '#2563EB' },
                            { key: 'realizada', label: 'Quantidade Realizada', color: '#06B6D4' },
                            { key: 'saldo', label: 'Saldo Quantidade', color: '#F59E0B' },
                        ]}
                        height={320}
                    />
                </ChartCard>

                <ChartCard title="Controle de Saldo - Valor (USD)" description="Comparação entre valor aprovado, realizado e saldo por item.">
                    <BarChartComponent
                        data={dadosValor}
                        xKey="item"
                        series={[
                            { key: 'aprovado', label: 'Valor Aprovado', color: '#2563EB' },
                            { key: 'realizado', label: 'Valor Realizado', color: '#06B6D4' },
                            { key: 'saldo', label: 'Saldo Valor (USD)', color: '#F59E0B' },
                        ]}
                        height={320}
                        formatter={formatarMoeda}
                    />
                </ChartCard>
            </section>

            <section className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                <ChartCard title="Evolução Mensal da Quantidade Importada" description="Quantidade realizada e quantidade acumulada ao longo dos meses.">
                    <div className="mb-4 max-w-56">
                        <FilterSelect
                            label="Período"
                            options={dados.evolucaoMensal.map((item) => ({ label: item.mes, value: item.mes }))}
                            value={periodo}
                            onChange={setPeriodo}
                            placeholder="Todos os meses"
                        />
                    </div>
                    <LineChartComponent
                        data={dadosEvolucaoMensal}
                        xKey="mes"
                        series={[
                            { key: 'realizada', label: 'Quantidade Realizada', color: '#3B82F6' },
                            { key: 'acumulada', label: 'Quantidade Acumulada', color: '#EF4444' },
                        ]}
                        height={320}
                    />
                </ChartCard>

                <ChartCard title="Evolução Mensal da Quantidade Importada por Insumo" description="Acompanhamento mensal da quantidade importada por código de insumo.">
                    <LineChartComponent
                        data={dadosEvolucaoInsumo}
                        xKey="mes"
                        series={seriesInsumos}
                        height={320}
                    />
                </ChartCard>
            </section>

            <section className="flex flex-col gap-5">
                <div>
                    <h2 className="text-base font-semibold text-white">Controle de Saldo por Processo</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Detalhamento dos saldos por declaração de importação e item.
                    </p>
                </div>
                <DataTable
                    columns={colunasProcessos}
                    rows={linhasProcessos}
                    emptyMessage="Nenhum processo encontrado para os filtros selecionados."
                />
            </section>

            <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-500">
                <span>{saldosFiltrados.length} itens encontrados</span>
                <span>{processosFiltrados.length} processos encontrados</span>
            </div>
        </div>
    )
}

export default ControleSaldoImportacoes
