
import { mockSaldoImportacoesIsencao } from '../data/mocks/saldoImportacoesIsencao.mock'
import type { SaldoImportacoesIsencaoData } from '../types/saldoImportacoesIsencao'

export async function buscarSaldoImportacoesIsencao(): Promise<SaldoImportacoesIsencaoData> {
  return Promise.resolve(mockSaldoImportacoesIsencao)
}
