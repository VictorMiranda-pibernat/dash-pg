
import { useEffect, useMemo, useState } from 'react'
import { DollarSign, TrendingUp } from 'lucide-react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import FilterSelect from '../components/ui/FilterSelect'
import KpiCard from '../components/ui/KpiCard'
import ChartCard from '../components/ui/ChartCard'
import { buscarGanhosMensais } from '../services/ganhosMensaisService'
import type { GanhosMensaisData, GanhoMensalRegistro } from '../types/ganhosMensais'

type CampoIndicador = 'savingReal' | 'cashReal' | 'iiReal' | 'ipiReal' | 'pisReal' | 'cofinsReal' | 'afrmmReal' | 'icmsReal'

interface ConfiguracaoGrafico {
    id: string
    titulo: string
    campo: CampoIndicador
    mensal: string
    acumulado: string
    cor: string
    somenteCO?: boolean
}

const graficosConfig: ConfiguracaoGrafico[] = [
    { id: 'saving-todos', titulo: 'Saving Real Mensal e Acumulado (Todos os Casos)', campo: 'savingReal', mensal: 'Saving Real Mensal', acumulado: 'Saving Real Acumulado', cor: '#3B82F6' },
    { id: 'saving-co', titulo: 'Saving Real Mensal e Acumulado (Aplicação CO)', campo: 'savingReal', mensal: 'Saving Real Mensal (CO)', acumulado: 'Saving Real Acumulado (CO)', cor: '#06B6D4', somenteCO: true },
    { id: 'cash-todos', titulo: 'Cash Real Mensal e Acumulado (Todos os Casos)', campo: 'cashReal', mensal: 'Cash Real Mensal', acumulado: 'Cash Real Acumulado', cor: '#3B82F6' },
    { id: 'cash-co', titulo: 'Cash Real Mensal e Acumulado (Aplicação CO)', campo: 'cashReal', mensal: 'Cash Real Mensal (CO)', acumulado: 'Cash Real Acumulado (CO)', cor: '#06B6D4', somenteCO: true },
    { id: 'ii-todos', titulo: 'II Real Mensal e Acumulado (Todos os Casos)', campo: 'iiReal', mensal: 'II Real Mensal', acumulado: 'II Real Acumulado', cor: '#3B82F6' },
    { id: 'ii-co', titulo: 'II Real Mensal e Acumulado (Aplicação CO)', campo: 'iiReal', mensal: 'II Real (CO)', acumulado: 'II Real Acumulado (CO)', cor: '#06B6D4', somenteCO: true },
    { id: 'ipi', titulo: 'IPI Real Mensal e Acumulado', campo: 'ipiReal', mensal: 'IPI Real Mensal', acumulado: 'IPI Real Acumulado', cor: '#8B5CF6' },
    { id: 'pis', titulo: 'PIS Real Mensal e Acumulado', campo: 'pisReal', mensal: 'PIS Real Mensal', acumulado: 'PIS Real Acumulado', cor: '#10B981' },
    { id: 'cofins', titulo: 'COFINS Real Mensal e Acumulado', campo: 'cofinsReal', mensal: 'COFINS Real Mensal', acumulado: 'COFINS Real Acumulado', cor: '#F59E0B' },
    { id: 'afrmm', titulo: 'AFRMM Real Mensal e Acumulado', campo: 'afrmmReal', mensal: 'AFRMM Real Mensal', acumulado: 'AFRMM Real Acumulado', cor: '#EC4899' },
    { id: 'icms-todos', titulo: 'ICMS Real Mensal e Acumulado (Todos os Casos)', campo: 'icmsReal', mensal: 'ICMS Real Mensal', acumulado: 'ICMS Real Acumulado', cor: '#3B82F6' },
    { id: 'icms-co', titulo: 'ICMS Real Mensal e Acumulado (Aplicação CO)', campo: 'icmsReal', mensal: 'ICMS Real Mensal (CO)', acumulado: 'ICMS Real Acumulado (CO)', cor: '#06B6D4', somenteCO: true },
]

const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

const formatarMoeda = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)

function ordenarMeses(valores: string[]) {
    return [...valores].sort((a, b) => meses.findIndex((mes) => a.toLowerCase().startsWith(mes)) - meses.findIndex((mes) => b.toLowerCase().startsWith(mes)))
}

function agruparPorMes(registros: GanhoMensalRegistro[], campo: CampoIndicador) {
    const totais = new Map<string, number>()

    registros.forEach((item) => totais.set(item.mes, (totais.get(item.mes) ?? 0) + (Number(item[campo]) || 0)))

    let acumulado = 0
    return ordenarMeses([...totais.keys()]).map((mes) => {
        const mensal = totais.get(mes) ?? 0
        acumulado += mensal
        return { mes, mensal, acumulado }
    })
}

function ControleGanhosMensais() {
    const [dados, setDados] = useState<GanhosMensaisData | null>(null)
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState(false)
    const [numeroAC, setNumeroAC] = useState('')
    const [fiscalYear, setFiscalYear] = useState('')
    const [aplicacaoCO, setAplicacaoCO] = useState('')
    const [periodo, setPeriodo] = useState('')

    useEffect(() => {
        let ativo = true
        buscarGanhosMensais()
            .then((resultado) => { if (ativo) setDados(resultado) })
            .catch(() => { if (ativo) setErro(true) })
            .finally(() => { if (ativo) setCarregando(false) })
        return () => { ativo = false }
    }, [])

    const registros = dados?.registros ?? []

    const opcoesAC = useMemo(() => [...new Set(registros.map((item) => item.numeroAC))].sort().map((valor) => ({ label: valor, value: valor })), [registros])
    const opcoesFiscalYear = useMemo(() => [...new Set(registros.map((item) => item.fiscalYear))].sort().map((valor) => ({ label: valor, value: valor })), [registros])
    const opcoesPeriodo = useMemo(() => ordenarMeses([...new Set(registros.map((item) => item.mes))]).map((valor) => ({ label: valor, value: valor })), [registros])

    const registrosFiltrados = useMemo(() => registros.filter((item) =>
        (!numeroAC || item.numeroAC === numeroAC) &&
        (!fiscalYear || item.fiscalYear === fiscalYear) &&
        (!aplicacaoCO || item.aplicacaoCO === aplicacaoCO) &&
        (!periodo || item.mes === periodo)
    ), [registros, numeroAC, fiscalYear, aplicacaoCO, periodo])

    const totalSavingReal = registrosFiltrados.reduce((total, item) => total + item.savingReal, 0)
    const totalCashReal = registrosFiltrados.reduce((total, item) => total + item.cashReal, 0)

    const graficos = graficosConfig.map((config) => {
        const dadosGrafico = config.somenteCO
            ? registrosFiltrados.filter((item) => item.aplicacaoCO === 'SIM')
            : registrosFiltrados

        return { ...config, dados: agruparPorMes(dadosGrafico, config.campo) }
    })

    const limparFiltros = () => {
        setNumeroAC('')
        setFiscalYear('')
        setAplicacaoCO('')
        setPeriodo('')
    }

    if (carregando) return <div className="flex min-h-96 items-center justify-center text-sm text-slate-400">Carregando dados de ganhos mensais...</div>
    if (erro || !dados) return <div className="rounded-xl border border-red-900/50 bg-red-950/30 p-6 text-sm text-red-300">Não foi possível carregar os dados de ganhos mensais. Verifique o serviço de dados e tente novamente.</div>

    return (
        <div className="flex flex-col gap-6 text-slate-100">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <span className="text-[11px] font-bold tracking-[1.5px] text-blue-400">P&G | DRAWBACK</span>
                    <h1 className="mt-1 text-2xl font-bold text-white">Controle de Ganhos - Mensais</h1>
                    <p className="mt-1 text-sm text-slate-400">Acompanhamento mensal e acumulado dos ganhos do Drawback.</p>
                </div>
            </header>

            <section className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="w-full sm:max-w-52">
                    <FilterSelect label="N° AC" options={opcoesAC} value={numeroAC} onChange={setNumeroAC} placeholder="Todas as ACs" />
                </div>
                <div className="w-full sm:max-w-52">
                    <FilterSelect label="Fiscal Year" options={opcoesFiscalYear} value={fiscalYear} onChange={setFiscalYear} placeholder="Todos os períodos fiscais" />
                </div>
                <div className="w-full sm:max-w-52">
                    <FilterSelect label="Aplicação CO?" options={[{ label: 'SIM', value: 'SIM' }, { label: 'NÃO', value: 'NÃO' }]} value={aplicacaoCO} onChange={setAplicacaoCO} placeholder="Todas" />
                </div>
                <div className="w-full sm:max-w-52">
                    <FilterSelect label="Período" options={opcoesPeriodo} value={periodo} onChange={setPeriodo} placeholder="Todos os meses" />
                </div>
                <button type="button" onClick={limparFiltros} className="h-10 rounded-lg border border-slate-700 px-4 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:bg-slate-800 hover:text-white">Limpar filtros</button>
            </section>

            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <KpiCard title="Total Saving Real (R$)" value={formatarMoeda(totalSavingReal)} description="Total conforme os filtros selecionados" icon={TrendingUp} />
                <KpiCard title="Total Cash Real (R$)" value={formatarMoeda(totalCashReal)} description="Total conforme os filtros selecionados" icon={DollarSign} />
            </section>

            <section className="flex flex-col gap-5">
                <div>
                    <h2 className="text-base font-semibold text-white">Evolução dos Ganhos</h2>
                    <p className="mt-1 text-xs text-slate-500">Valores mensais e acumulados por indicador.</p>
                </div>

                <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                    {graficos.map((grafico) => (
                        <ChartCard key={grafico.id} title={grafico.titulo} description="Barras representam os valores mensais; linha representa o acumulado demonstrativo.">
                            <div className="h-[320px] w-full min-w-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <ComposedChart data={grafico.dados} margin={{ top: 10, right: 12, left: 12, bottom: 5 }}>
                                        <CartesianGrid stroke="#334155" strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="mes" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={{ stroke: '#475569' }} tickLine={false} />
                                        <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(valor) => new Intl.NumberFormat('pt-BR', { notation: 'compact' }).format(Number(valor))} width={75} />
                                        <Tooltip contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: '8px', color: '#F8FAFC' }} formatter={(valor) => formatarMoeda(Number(valor))} />
                                        <Legend wrapperStyle={{ color: '#CBD5E1', fontSize: '12px', paddingTop: '12px' }} />
                                        <Bar dataKey="mensal" name={grafico.mensal} fill={grafico.cor} radius={[4, 4, 0, 0]} maxBarSize={38} />
                                        <Line type="monotone" dataKey="acumulado" name={grafico.acumulado} stroke="#EF4444" strokeWidth={2.5} dot={{ r: 3, fill: '#EF4444' }} activeDot={{ r: 5 }} />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="mt-3 flex justify-end border-t border-slate-800 pt-3">
                                <span className="text-xs text-slate-500">Total demonstrativo: <strong className="text-slate-300">{formatarMoeda(grafico.dados.reduce((total, item) => total + item.mensal, 0))}</strong></span>
                            </div>
                        </ChartCard>
                    ))}
                </div>
            </section>

            {registrosFiltrados.length === 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
                    <p className="text-sm text-slate-400">Nenhum registro encontrado para os filtros selecionados.</p>
                </div>
            )}
        </div>
    )
}

export default ControleGanhosMensais
