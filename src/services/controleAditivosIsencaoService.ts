
import { mockControleAditivosIsencao } from '../data/mocks/controleAditivosIsencao.mock'
import type { ControleAditivosData } from '../types/controleAditivosIsencao'

export async function buscarControleAditivosIsencao(): Promise<ControleAditivosData> {
  return Promise.resolve(mockControleAditivosIsencao)
}
