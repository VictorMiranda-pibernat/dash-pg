
export interface VencimentoItem {
  planta: string
  numeroAC: string
  modalidade: string
  tipo: string
  dataAbertura: string | null
  dataVencimento: string
  tempoVigencia: number | null
  diasParaVencimento: number
  tempoUsoAC: number | null
  statusAC: string
}

export interface ControleVencimentosData {
  diasParaVencimento: number
  tempoUsoAC: number
  processos: VencimentoItem[]
}
