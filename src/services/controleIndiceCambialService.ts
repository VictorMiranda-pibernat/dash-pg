import { mockControleIndiceCambial } from '../data/mocks/controleIndiceCambial.mock'
import type { ControleIndiceCambialData } from '../types/controleIndiceCambial'

export async function buscarControleIndiceCambial(): Promise<ControleIndiceCambialData> {
  return mockControleIndiceCambial
}