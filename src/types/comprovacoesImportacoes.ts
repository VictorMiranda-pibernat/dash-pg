
export interface ComprovacaoItem {
  planta: string
  numeroAC: string
  numeroItem: string
  insumo: string
  ncm: string
  unidadeEstatistica: string
  quantidadeRealizada: number
  quantidadeComprovada: number
  saldoAComprovar: number
  percentualComprovacao: number
}

export interface ComprovacaoProcesso {
  planta: string
  numeroAC: string
  numeroDI: string
  dataDesembaraco: string
  numeroItem: string
  insumo: string
  ncm: string
  unidadeEstatistica: string
  quantidadeRealizada: number
  quantidadeComprovada: number
  saldoAComprovar: number
  percentualComprovacao: number
}

export interface ComprovacaoMensal {
  mes: string
  quantidadeRealizada: number
  quantidadeComprovada: number
}

export interface ComprovacaoInsumoMensal {
  mes: string
  insumo: string
  quantidadeRealizada: number
  quantidadeComprovada: number
  saldoAComprovar: number
}

export interface ComprovacaoImportacoesData {
  quantidadeTotalRealizada: number
  quantidadeTotalComprovada: number
  percentualComprovacaoTotal: number
  tempoUsoAC: number
  itens: ComprovacaoItem[]
  processos: ComprovacaoProcesso[]
  evolucaoMensal: ComprovacaoMensal[]
  evolucaoPorInsumo: ComprovacaoInsumoMensal[]
}
