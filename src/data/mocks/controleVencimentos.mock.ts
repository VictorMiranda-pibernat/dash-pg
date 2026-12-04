
import type { ControleVencimentosData } from '../../types/controleVencimentos'

export const mockControleVencimentos: ControleVencimentosData = {
  diasParaVencimento: 380,
  tempoUsoAC: 48.29,

  processos: [
    {
      planta: 'LOUVEIRA',
      numeroAC: '250010216',
      modalidade: 'ISENÇÃO',
      tipo: 'COMUM',
      dataAbertura: '12/09/2025',
      dataVencimento: '07/03/2028',
      tempoVigencia: 907,
      diasParaVencimento: 469,
      tempoUsoAC: 48.29,
      statusAC: 'DEFERIDO',
    },
    {
      planta: 'LOUVEIRA',
      numeroAC: '20250052555',
      modalidade: 'SUSPENSÃO',
      tipo: 'COMUM',
      dataAbertura: '09/12/2025',
      dataVencimento: '09/12/2027',
      tempoVigencia: 730,
      diasParaVencimento: 380,
      tempoUsoAC: 47.95,
      statusAC: 'DEFERIDO',
    },
    {
      planta: 'SEROPÉDICA',
      numeroAC: '20260024716',
      modalidade: 'SUSPENSÃO',
      tipo: 'COMUM',
      dataAbertura: '02/07/2026',
      dataVencimento: '03/07/2028',
      tempoVigencia: 732,
      diasParaVencimento: 587,
      tempoUsoAC: 19.81,
      statusAC: 'DEFERIDO',
    },
    {
      planta: 'SEROPÉDICA',
      numeroAC: '260003646',
      modalidade: 'ISENÇÃO',
      tipo: 'COMUM',
      dataAbertura: null,
      dataVencimento: '25/05/2028',
      tempoVigencia: null,
      diasParaVencimento: 548,
      tempoUsoAC: null,
      statusAC: 'DEFERIDO',
    },
  ],
}
