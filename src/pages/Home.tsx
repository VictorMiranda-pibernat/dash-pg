
interface HomeProps {
  pgLogo: string
  pibernatLogo: string
}

function Home({ pgLogo, pibernatLogo }: HomeProps) {
  return (
    <section className="home-hero">
      <div className="hero-blue">
        <div className="hero-title">
          <h1>Dashboard <span>Drawback</span></h1>
          <p>BI de Gerenciamento | Drawback P&G</p>
        </div>
      </div>

      <div className="hero-brand">
        <div className="brand-content" />
        <img src={pgLogo} alt="Logo P&G" className="brand-logo" />
        <img src={pibernatLogo} alt="Logo Pibernat" className="brand-logo" />
        <span className="brand-caption">Inteligência e gestão de Drawback</span>
      </div>
    </section>
  )
}

export default Home
