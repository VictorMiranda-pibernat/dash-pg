
import { mockProvisionamentoImportacoesIsencao } from '../data/mocks/provisionamentoImportacoesIsencao.mock'
import type { ProvisionamentoImportacoesData } from '../types/provisionamentoImportacoesIsencao'

export async function buscarProvisionamentoImportacoesIsencao(): Promise<ProvisionamentoImportacoesData> {
  return Promise.resolve(mockProvisionamentoImportacoesIsencao)
}
