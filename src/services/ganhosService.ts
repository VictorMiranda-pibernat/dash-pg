
import { ganhosGeraisMock } from '../data/mocks/ganhosGerais.mock'
import type { GanhosGeraisData } from '../types/ganhos'

export async function buscarGanhosGerais(): Promise<GanhosGeraisData> {
  // Futuramente, esta função buscará os dados pela API conectada ao BigQuery.
  return ganhosGeraisMock
}
