
import { useState } from 'react'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import Home from './pages/Home'
import ControleGanhosGerais from './pages/ControleGanhosGerais'
import ControleGanhosMensais from './pages/ControleGanhosMensais'
import ControleSaldoImportacoes from './pages/ControleSaldoImportacoes'
import ComprovacoesImportacoes from './pages/ComprovacoesImportacoes'
import ComprovacoesExportacoes from './pages/ComprovacoesExportacoes'
import GanhosGeraisIsencao from './pages/GanhosGeraisIsencao'
import GanhosMensaisIsencao from './pages/GanhosMensaisIsencao'
import SaldoImportacoesIsencao from './pages/SaldoImportacoesIsencao'
import ProvisionamentoImportacoesIsencao from './pages/ProvisionamentoImportacoesIsencao'
import ControleAditivosIsencao from './pages/ControleAditivosIsencao'
import ControleIndiceCambial from './pages/ControleIndiceCambial'
import ControleVencimentos from './pages/ControleVencimentos'
import pibernatLogo from './assets/piber_logo.png'
import pgLogo from './assets/P&G_logo.png'

function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('Home')

  const renderizarPagina = () => {
    if (paginaAtiva === 'Home') return <Home pgLogo={pgLogo} pibernatLogo={pibernatLogo} />
    if (paginaAtiva === 'Controle de Ganhos Gerais') return <ControleGanhosGerais />
    if (paginaAtiva === 'Controle de Ganhos Mensais') return <ControleGanhosMensais />
    if (paginaAtiva === 'Controle de Saldo Importações') return <ControleSaldoImportacoes />
    if (paginaAtiva === 'Comprovação de Importações') return <ComprovacoesImportacoes />
    if (paginaAtiva === 'Comprovação de Exportações') return <ComprovacoesExportacoes />
    if (paginaAtiva === 'Ganhos Gerais') return <GanhosGeraisIsencao />
    if (paginaAtiva === 'Ganhos Mensais') return <GanhosMensaisIsencao />
    if (paginaAtiva === 'Saldo Importações') return <SaldoImportacoesIsencao />
    if (paginaAtiva === 'Provisionamento de Importação') return <ProvisionamentoImportacoesIsencao />
    if (paginaAtiva === 'Controle de Aditivos') return <ControleAditivosIsencao />
    if (paginaAtiva === 'Controle de Índice Cambial') return <ControleIndiceCambial />
    if (paginaAtiva === 'Controle de Vencimentos') return <ControleVencimentos />
    
    return (
      <section className="min-h-[520px] rounded-xl bg-white p-10 shadow-sm">
        <span className="text-xs font-bold tracking-widest text-amber-700">P&G | DRAWBACK</span>
        <h1 className="mt-4 text-3xl font-bold text-[#174d79]">{paginaAtiva}</h1>
        <p className="mt-3 text-sm text-slate-500">
          Área preparada para construção dos indicadores, filtros, gráficos e tabelas deste módulo.
        </p>
      </section>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header paginaAtiva={paginaAtiva} selecionarPagina={setPaginaAtiva} />
      <main className="main-content flex-1 bg-slate-950 p-6">
        {renderizarPagina()}
      </main>
      <Footer />
    </div>
  )
}

export default App
