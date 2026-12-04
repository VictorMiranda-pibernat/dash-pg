
import { mockGanhosGeraisIsencao } from '../data/mocks/ganhosGeraisIsencao.mock'
import type { GanhosGeraisData } from '../types/ganhosGeraisIsencao'

export async function buscarGanhosGeraisIsencao(): Promise<GanhosGeraisData> {
  return Promise.resolve(mockGanhosGeraisIsencao)
}
