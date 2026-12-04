export interface IndiceCambialItem {
  planta: string
  numeroAC: string
  modalidade: string
  tipo: string
  situacao: string
  dataAbertura: string | null
  dataVencimento: string
  indiceCambialRealizado: number
  indiceCambialEstimado: number | null
}

export interface ControleIndiceCambialData {
  indiceCambialRealizado: number
  indiceCambialEstimado: number | null
  processos: IndiceCambialItem[]
}