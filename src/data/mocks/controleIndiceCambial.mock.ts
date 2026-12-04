import type { ControleIndiceCambialData } from '../../types/controleIndiceCambial'

export const mockControleIndiceCambial: ControleIndiceCambialData = {
  indiceCambialRealizado: 24.38,
  indiceCambialEstimado: null,

  processos: [
    {
      planta: 'LOUVEIRA',
      numeroAC: '250010216',
      modalidade: 'ISENÇÃO',
      tipo: 'COMUM',
      situacao: 'DEFERIDO',
      dataAbertura: '12/09/2025',
      dataVencimento: '07/03/2028',
      indiceCambialRealizado: 22.59,
      indiceCambialEstimado: null,
    },
    {
      planta: 'SEROPÉDICA',
      numeroAC: '260003646',
      modalidade: 'ISENÇÃO',
      tipo: 'COMUM',
      situacao: 'DEFERIDO',
      dataAbertura: null,
      dataVencimento: '25/05/2028',
      indiceCambialRealizado: 14.85,
      indiceCambialEstimado: null,
    },
    {
      planta: 'LOUVEIRA',
      numeroAC: '20250052555',
      modalidade: 'SUSPENSÃO',
      tipo: 'COMUM',
      situacao: 'DEFERIDO',
      dataAbertura: '09/12/2025',
      dataVencimento: '09/12/2027',
      indiceCambialRealizado: 9.46,
      indiceCambialEstimado: null,
    },
    {
      planta: 'SEROPÉDICA',
      numeroAC: '20260024716',
      modalidade: 'SUSPENSÃO',
      tipo: 'COMUM',
      situacao: 'DEFERIDO',
      dataAbertura: '02/07/2026',
      dataVencimento: '03/07/2028',
      indiceCambialRealizado: 0,
      indiceCambialEstimado: null,
    },
  ],
}