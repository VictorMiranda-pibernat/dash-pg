
import type { GanhosMensaisData } from '../../types/ganhosMensais'

const meses = [
  'Mai/2022',
  'Jun/2022',
  'Jul/2022',
  'Ago/2022',
  'Set/2022',
  'Fev/2023',
  'Mar/2023',
  'Abr/2023',
  'Mai/2023',
  'Jun/2023',
  'Jul/2023',
  'Jan/2024',
]

const processos = [
  {
    numeroAC: '20250052555',
    fiscalYear: 'FY 26/27',
    aplicacaoCO: 'NÃO' as const,
    fator: 1,
  },
  {
    numeroAC: '20230051839',
    fiscalYear: 'FY 25/26',
    aplicacaoCO: 'SIM' as const,
    fator: 0.75,
  },
  {
    numeroAC: '20220041230',
    fiscalYear: 'FY 24/25',
    aplicacaoCO: 'SIM' as const,
    fator: 0.55,
  },
]

const valoresBase = [
  {
    savingReal: 321960,
    cashReal: 1170743,
    iiReal: 201653,
    ipiReal: 85000,
    pisReal: 63491,
    cofinsReal: 292448,
    afrmmReal: 174281,
    icmsReal: 805300,
  },
  {
    savingReal: 215910,
    cashReal: 314444,
    iiReal: 148000,
    ipiReal: 72000,
    pisReal: 16287,
    cofinsReal: 82600,
    afrmmReal: 14257,
    icmsReal: 215556,
  },
  {
    savingReal: 38143,
    cashReal: 128077,
    iiReal: 35000,
    ipiReal: 18000,
    pisReal: 5978,
    cofinsReal: 27471,
    afrmmReal: 1703,
    icmsReal: 74414,
  },
  {
    savingReal: 14702,
    cashReal: 29868,
    iiReal: 12000,
    ipiReal: 9000,
    pisReal: 1616,
    cofinsReal: 8196,
    afrmmReal: 849,
    icmsReal: 20056,
  },
  {
    savingReal: 52423,
    cashReal: 127018,
    iiReal: 42000,
    ipiReal: 21000,
    pisReal: 6095,
    cofinsReal: 28948,
    afrmmReal: 3826,
    icmsReal: 77528,
  },
  {
    savingReal: 8839,
    cashReal: 104319,
    iiReal: 8000,
    ipiReal: 5000,
    pisReal: 5390,
    cofinsReal: 24768,
    afrmmReal: 921,
    icmsReal: 61026,
  },
  {
    savingReal: 24820,
    cashReal: 53270,
    iiReal: 18000,
    ipiReal: 11000,
    pisReal: 2963,
    cofinsReal: 14137,
    afrmmReal: 395,
    icmsReal: 36169,
  },
  {
    savingReal: 9576,
    cashReal: 107298,
    iiReal: 9000,
    ipiReal: 6000,
    pisReal: 5941,
    cofinsReal: 27793,
    afrmmReal: 702,
    icmsReal: 65971,
  },
  {
    savingReal: 9738,
    cashReal: 27025,
    iiReal: 7000,
    ipiReal: 4000,
    pisReal: 1557,
    cofinsReal: 7158,
    afrmmReal: 243,
    icmsReal: 18309,
  },
  {
    savingReal: 21236,
    cashReal: 62055,
    iiReal: 15000,
    ipiReal: 8000,
    pisReal: 2899,
    cofinsReal: 13913,
    afrmmReal: 500,
    icmsReal: 36531,
  },
  {
    savingReal: 8645,
    cashReal: 33374,
    iiReal: 6500,
    ipiReal: 3500,
    pisReal: 1222,
    cofinsReal: 5618,
    afrmmReal: 261,
    icmsReal: 16542,
  },
  {
    savingReal: 104351,
    cashReal: 628296,
    iiReal: 95000,
    ipiReal: 45000,
    pisReal: 33616,
    cofinsReal: 154476,
    afrmmReal: 7107,
    icmsReal: 385016,
  },
]

export const ganhosMensaisMock: GanhosMensaisData = {
  registros: processos.flatMap((processo, processoIndex) =>
    meses.map((mes, mesIndex) => {
      const base = valoresBase[mesIndex]
      const variacao = processoIndex === 0 ? 1 : processo.fator

      return {
        numeroAC: processo.numeroAC,
        fiscalYear: processo.fiscalYear,
        aplicacaoCO: processo.aplicacaoCO,
        mes,
        savingReal: Math.round(base.savingReal * variacao),
        cashReal: Math.round(base.cashReal * variacao),
        iiReal: Math.round(base.iiReal * variacao),
        ipiReal: Math.round(base.ipiReal * variacao),
        pisReal: Math.round(base.pisReal * variacao),
        cofinsReal: Math.round(base.cofinsReal * variacao),
        afrmmReal: Math.round(base.afrmmReal * variacao),
        icmsReal: Math.round(base.icmsReal * variacao),
      }
    }),
  ),
}

