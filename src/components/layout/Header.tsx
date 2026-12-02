
import Navigation from './Navigation'

interface HeaderProps {
  paginaAtiva: string
  selecionarPagina: (pagina: string) => void
}

function Header({ paginaAtiva, selecionarPagina }: HeaderProps) {
  return (
    <header className="topbar">
      <Navigation
        paginaAtiva={paginaAtiva}
        selecionarPagina={selecionarPagina}
      />

      <div className="system-status">
        <span className="status-dot" />
        <span>Modo Mock</span>
      </div>
    </header>
  )
}

export default Header
