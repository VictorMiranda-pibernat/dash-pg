
import { comprovacoesImportacoesMock } from '../data/mocks/comprovacoesImportacoes.mock'
import type { ComprovacaoImportacoesData } from '../types/comprovacoesImportacoes'

export async function buscarComprovacoesImportacoes(): Promise<ComprovacaoImportacoesData> {
  return Promise.resolve(comprovacoesImportacoesMock)
}

