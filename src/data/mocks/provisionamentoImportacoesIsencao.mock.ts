
import type { ProvisionamentoImportacoesData } from '../../types/provisionamentoImportacoesIsencao'

export const mockProvisionamentoImportacoesIsencao: ProvisionamentoImportacoesData = {
  quantidadeTotalProvisionada: 21937,
  valorTotalProvisionado: 38333.73,
  processos: [
    {
      planta: 'LOUVEIRA',
      numeroAC: '20250052555',
      numeroLIPO: '2629946861',
      numeroItem: '6',
      insumo: '90042592',
      ncm: '47032190',
      dataETA: '11/11/2026',
      quantidadeProvisionada: 5624,
      valorProvisionado: 9790.02
    },
    {
      planta: 'LOUVEIRA',
      numeroAC: '20250052555',
      numeroLIPO: '2630411003',
      numeroItem: '6',
      insumo: '90042592',
      ncm: '47032190',
      dataETA: '19/11/2026',
      quantidadeProvisionada: 16313,
      valorProvisionado: 28543.71
    }
  ]
}
