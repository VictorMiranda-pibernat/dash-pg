
export interface AditivoItem {
  planta: string
  numeroAC: string
  procedencia: string
  numeroItem: string
  insumo: string
  ncm: string
  atualizarValor: string
  valorAprovado: number
  quantidadeAprovada: number
  valorUnitarioInicial: number
  valorRealizado: number
  quantidadeRealizada: number
  valorUnitarioRealizado: number
}

export interface ControleAditivosData {
  atosConcessoriosVigentes: number
  necessidadeAtualizarValor: number
  suspensao: AditivoItem[]
  isencao: AditivoItem[]
}
