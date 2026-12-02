

import { useState } from 'react'
import Header from '../src/components/layout/Header'
import Footer from '../src/components/layout/Footer'
import Home from '../src/pages/Home'
import pibernatLogo from '../src/assets/piber_logo.png'
import pgLogo from '../src/assets/P&G_logo.png'

function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('Home')

  return (
    <div className="app">
      <Header paginaAtiva={paginaAtiva} selecionarPagina={setPaginaAtiva} />

      <main className="main-content">
        {paginaAtiva === 'Home' ? (
          <Home pgLogo={pgLogo} pibernatLogo={pibernatLogo} />
        ) : (
          <section className="page-placeholder">
            <span className="page-label">P&G | DRAWBACK</span>
            <h1>{paginaAtiva}</h1>
            <p>Área preparada para construção dos indicadores, filtros, gráficos e tabelas deste módulo.</p>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App
