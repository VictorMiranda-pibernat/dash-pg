
export interface ProvisionamentoImportacao {
  planta: string
  numeroAC: string
  numeroLIPO: string
  numeroItem: string
  insumo: string
  ncm: string
  dataETA: string
  quantidadeProvisionada: number
  valorProvisionado: number
}

export interface ProvisionamentoImportacoesData {
  quantidadeTotalProvisionada: number
  valorTotalProvisionado: number
  processos: ProvisionamentoImportacao[]
}
