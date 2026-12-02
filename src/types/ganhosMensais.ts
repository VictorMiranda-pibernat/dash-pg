
export interface GanhoMensalRegistro {
  numeroAC: string
  fiscalYear: string
  aplicacaoCO: 'SIM' | 'NÃO'
  mes: string
  savingReal: number
  cashReal: number
  iiReal: number
  ipiReal: number
  pisReal: number
  cofinsReal: number
  afrmmReal: number
  icmsReal: number
}

export interface GanhosMensaisData {
  registros: GanhoMensalRegistro[]
}
