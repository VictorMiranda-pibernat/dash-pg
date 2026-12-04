
export interface SaldoInsumo {
  planta: string
  numeroAC: string
  procedencia: string
  numeroItem: number
  insumo: string
  ncm: string
  unidadeEstatistica: string
  quantidadeAprovada: number
  quantidadeRealizada: number
  saldoQuantidade: number
  valorAprovado: number
  valorRealizado: number
  saldoValor: number
  importadoPercentual: number
}

export interface SaldoProcesso {
  planta: string
  numeroAC: string
  procedencia: string
  numeroDI: string
  dataDesembaraco: string
  numeroItem: number
  insumo: string
  ncm: string
  quantidadeAprovada: number
  quantidadeRealizada: number
  saldoQuantidade: number
  valorAprovado: number
  valorMLE: number
  valorRealizado: number
  saldoValor: number
  importadoPercentual: number
}

export interface SaldoMensal {
  mes: string
  quantidadeRealizada: number
  quantidadeAcumulada: number
}

export interface SaldoMensalInsumo {
  mes: string
  insumo: string
  quantidade: number
  procedencia: string
}

export interface SaldoImportacoesData {
  quantidadeTotalAprovada: number
  valorTotalAprovado: number
  saldos: SaldoInsumo[]
  processos: SaldoProcesso[]
  evolucaoMensal: SaldoMensal[]
  evolucaoPorInsumo: SaldoMensalInsumo[]
}
