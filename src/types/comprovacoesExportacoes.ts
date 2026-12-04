export interface ComprovacaoExportacaoItem {
  cliente: string
  numeroAC: string
  numeroItem: string
  referencia: string
  ncm: string
  unidadeEstatistica: string
  quantidadeExportada: number
  quantidadeComprovacao: number
  quantidadeComprovada: number
  saldoAComprovar: number
  percentualComprovacao: number
  valor: number
  valorComprovado: number
}

export interface ComprovacaoExportacaoMensal {
  mes: string
  quantidadeExportada: number
  quantidadeComprovada: number
}

export interface ComprovacaoExportacaoProcesso {
  numeroAC: string
  numeroDUE: string
  dataRegistro: string
  dataEmbarque: string
  situacaoDUE: string
  numeroItem: string
  referencia: string
  ncm: string
  unidadeEstatistica: string
  quantidadeExportada: number
  quantidadeComprovada: number
  saldoAComprovar: number
  valor: number
  valorComprovado: number
}

export interface ComprovacaoExportacoesData {
  quantidadeTotalExportada: number
  quantidadeTotalComprovada: number
  percentualComprovacaoTotal: number
  valorTotal: number
  valorTotalComprovado: number
  itens: ComprovacaoExportacaoItem[]
  processos: ComprovacaoExportacaoProcesso[]
  evolucaoMensal: ComprovacaoExportacaoMensal[]
}