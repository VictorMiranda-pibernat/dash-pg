
import { mockControleVencimentos } from '../data/mocks/controleVencimentos.mock'
import type { ControleVencimentosData } from '../types/controleVencimentos'

export async function buscarControleVencimentos(): Promise<ControleVencimentosData> {
  return mockControleVencimentos
}
