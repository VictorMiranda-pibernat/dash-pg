
import { mockGanhosMensaisIsencao } from '../data/mocks/ganhosMensaisIsencao.mock'
import type { GanhosMensaisIsencaoData } from '../types/ganhosMensaisIsencao'

export async function buscarGanhosMensaisIsencao(): Promise<GanhosMensaisIsencaoData> {
  return Promise.resolve(mockGanhosMensaisIsencao)
}

