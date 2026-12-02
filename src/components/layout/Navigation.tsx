
import { useState } from 'react'
import {
  menusOperacionais,
  menusIsencao,
  paginasOperacionais,
  paginasIsencao,
  outrasPaginas,
} from '../../config/navigation'

interface NavigationProps {
  paginaAtiva: string
  selecionarPagina: (pagina: string) => void
}

function Navigation({ paginaAtiva, selecionarPagina }: NavigationProps) {
  const [dropdownAberto, setDropdownAberto] = useState<'operacional' | 'isencao' | null>(null)
  const [submenuAberto, setSubmenuAberto] = useState<string | null>(null)

  const controleAtivo = paginasOperacionais.includes(paginaAtiva)
  const isencaoAtiva = paginasIsencao.includes(paginaAtiva)

  const alternarDropdown = (dropdown: 'operacional' | 'isencao') => {
    setDropdownAberto((atual) => atual === dropdown ? null : dropdown)
    setSubmenuAberto(null)
  }

  const alternarSubmenu = (submenu: string) => {
    setSubmenuAberto((atual) => atual === submenu ? null : submenu)
  }

  const selecionar = (pagina: string) => {
    selecionarPagina(pagina)
    setDropdownAberto(null)
    setSubmenuAberto(null)
  }

  const renderizarMenu = (
    menus: typeof menusOperacionais | typeof menusIsencao,
    prefixo: string,
  ) => (
    <div className="nav-dropdown-menu">
      {menus.map((item) => {
        if (item.tipo === 'pagina') {
          return (
            <button
              key={item.pagina}
              className={`nav-dropdown-item ${paginaAtiva === item.pagina ? 'active' : ''}`}
              onClick={() => selecionar(item.pagina)}
            >
              {item.titulo}
            </button>
          )
        }

        const submenuId = `${prefixo}-${item.titulo}`
        const aberto = submenuAberto === submenuId
        const ativo = item.paginas.some((pagina) => pagina === paginaAtiva)

        return (
          <div className="nav-subdropdown" key={submenuId}>
            <button
              className={`nav-dropdown-item nav-subdropdown-trigger ${ativo ? 'active' : ''}`}
              onClick={() => alternarSubmenu(submenuId)}
              aria-expanded={aberto}
            >
              {item.titulo}
              <span className={`dropdown-arrow ${aberto ? 'open' : ''}`}>⌄</span>
            </button>

            {aberto && (
              <div className="nav-subdropdown-menu">
                {item.paginas.map((pagina) => (
                  <button
                    key={pagina}
                    className={`nav-dropdown-item ${paginaAtiva === pagina ? 'active' : ''}`}
                    onClick={() => selecionar(pagina)}
                  >
                    {pagina}
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <nav className="navigation">
      <button
        className={`nav-item ${paginaAtiva === 'Home' ? 'active' : ''}`}
        onClick={() => selecionar('Home')}
      >
        <span className="nav-icon">⌂</span>
        Home
      </button>

      <div className="nav-dropdown">
        <button
          className={`nav-item ${controleAtivo ? 'active' : ''}`}
          onClick={() => alternarDropdown('operacional')}
          aria-expanded={dropdownAberto === 'operacional'}
        >
          <span className="nav-icon">▥</span>
          Controle Operacional
          <span className={`dropdown-arrow ${dropdownAberto === 'operacional' ? 'open' : ''}`}>⌄</span>
        </button>

        {dropdownAberto === 'operacional' &&
          renderizarMenu(menusOperacionais, 'operacional')}
      </div>

      <div className="nav-dropdown">
        <button
          className={`nav-item ${isencaoAtiva ? 'active' : ''}`}
          onClick={() => alternarDropdown('isencao')}
          aria-expanded={dropdownAberto === 'isencao'}
        >
          <span className="nav-icon">◉</span>
          Drawback Isenção
          <span className={`dropdown-arrow ${dropdownAberto === 'isencao' ? 'open' : ''}`}>⌄</span>
        </button>

        {dropdownAberto === 'isencao' &&
          renderizarMenu(menusIsencao, 'isencao')}
      </div>

      {outrasPaginas.map((pagina, index) => (
        <button
          key={pagina}
          className={`nav-item ${paginaAtiva === pagina ? 'active' : ''}`}
          onClick={() => selecionar(pagina)}
        >
          <span className="nav-icon">{['⇄', '⇄', '◔'][index]}</span>
          {pagina}
        </button>
      ))}
    </nav>
  )
}

export default Navigation
