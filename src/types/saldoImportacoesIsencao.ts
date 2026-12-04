
export interface SaldoImportacaoItem {
  planta: string
  numeroAC: string
  numeroItem: string
  insumo: string
  ncm: string
  unidade: string
  quantidadeAprovada: number
  quantidadeRealizada: number
  saldoQuantidade: number
  valorAprovado: number
  valorRealizado: number
  saldoValor: number
  importadoPercentual: number
}

export interface SaldoImportacaoProcesso {
  planta: string
  numeroAC: string
  numeroDI: string
  dataDesembaraco: string
  numeroItem: string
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

export interface SaldoImportacoesIsencaoData {
  quantidadeTotalAprovada: number
  valorTotalAprovado: number
  percentualImportado: number
  itens: SaldoImportacaoItem[]
  processos: SaldoImportacaoProcesso[]
  saldoQuantidade: Record<string, string | number>[]
  saldoValor: Record<string, string | number>[]
  evolucaoMensal: Record<string, string | number>[]
  evolucaoPorInsumo: Record<string, string | number>[]
}
