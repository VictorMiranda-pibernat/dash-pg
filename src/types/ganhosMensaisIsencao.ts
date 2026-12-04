
export interface GanhoMensalSerie {
  id: string
  titulo: string
  legendaMensal: string
  legendaAcumulada: string
  total: number
  numeroAC: string
  fiscalYear: string
  aplicacaoCO: 'SIM' | 'NÃO'
  meses: { mes: string; valor: number }[]
}

export interface GanhosMensaisIsencaoData {
  totalSavingReal: number
  totalCashReal: number
  series: GanhoMensalSerie[]
}
