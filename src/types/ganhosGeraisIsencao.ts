
export interface GanhoGeralItem {
  planta: string
  numeroAC: string
  numeroItem: string
  insumo: string
  ncm: string
  ii: number
  iiCO: number | null
  ipi: number
  ipiCO: number | null
  pis: number
  cofins: number
  afrmm: number
  icms: number
  icmsCO: number | null
  savingReal: number | null
  savingCO: number | null
  cashReal: number | null
  cashCO: number | null
  tempoUsoAC: number | null
}

export interface GanhoGeralProcesso {
  numeroAC: string
  numeroDI: string
  numeroAdicao: string
  dataDesembaraco: string
  paisOrigem: string
  numeroItem: string
  insumo: string
  ncm: string
  ii: number
  iiCO: number | null
  ipi: number
  pis: number
  cofins: number
  afrmm: number
  icms: number
}

export interface GanhoGeralMensal {
  mes: string
  savingReal: number
  cashReal: number
}

export interface GanhoGeralAC {
  numeroAC: string
  savingReal: number
  savingCO: number
  cashReal: number
  cashCO: number
}

export interface GanhosGeraisData {
  totalSavingReal: number | null
  totalCashReal: number | null
  itens: GanhoGeralItem[]
  processos: GanhoGeralProcesso[]
  evolucaoMensal: GanhoGeralMensal[]
  ganhosPorAC: GanhoGeralAC[]
}
