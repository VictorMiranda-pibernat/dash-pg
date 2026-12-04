import { saldoImportacoesMock } from '../data/mocks/saldoImportacoes.mock'
import type { SaldoImportacoesData } from '../types/saldoImportacoes'

export async function buscarSaldoImportacoes(): Promise<SaldoImportacoesData> {
  // Futuramente, esta função buscará os dados pela API conectada ao BigQuery.
  return saldoImportacoesMock
}