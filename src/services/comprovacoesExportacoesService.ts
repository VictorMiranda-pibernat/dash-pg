import { mockComprovacoesExportacoes } from '../data/mocks/comprovacoesExportacoes.mock'
import type { ComprovacaoExportacoesData } from '../types/comprovacoesExportacoes'

export async function buscarComprovacoesExportacoes(): Promise<ComprovacaoExportacoesData> {
  return Promise.resolve(mockComprovacoesExportacoes)
}