
export interface GanhoPorItem {
  planta: string
  numeroAC: string
  numeroItem: number
  insumo: string
  ncm: string
  ii: number
  iiCO: number
  ipi: number
  ipiEmissaoCO: number
  pis: number
  cofins: number
  afrmm: number
  icms: number
  icmsCO: number
}

export interface GanhoPorProcesso {
  numeroAC: string
  numeroDI: string
  numeroAdicao: string
  dataDesembaraco: string
  paisOrigem: string
  numeroItem: number
  insumo: string
  ncm: string
  ii: number
  iiCO: number
}

export interface GanhoPorAC {
  numeroAC: string
  savingReal: number
  savingRealCO: number
  cashReal: number
  cashRealCO: number
}

export interface GanhoMensal {
  mes: string
  savingReal: number
  cashReal: number
}

export interface GanhoPorInsumo {
  insumo: string
  savingReal: number
  cashReal: number
}

export interface GanhosGeraisData {
  totalSavingReal: number
  totalCashReal: number
  ganhosPorItem: GanhoPorItem[]
  ganhosPorAC: GanhoPorAC[]
  evolucaoMensal: GanhoMensal[]
  ganhosPorInsumo: GanhoPorInsumo[]
  ganhosPorProcesso: GanhoPorProcesso[]
}
