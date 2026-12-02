
import { ganhosMensaisMock } from '../data/mocks/ganhosMensais.mock'
import type { GanhosMensaisData } from '../types/ganhosMensais'

export async function buscarGanhosMensais(): Promise<GanhosMensaisData> {
  // Futuramente, esta função buscará os dados pela API conectada ao BigQuery.
  return ganhosMensaisMock
}
