
import type { GanhosGeraisData } from '../../types/ganhos'

export const ganhosGeraisMock: GanhosGeraisData = {
  totalSavingReal: 2484637.70,
  totalCashReal: 8782782.22,

  ganhosPorItem: [
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroItem: 1, insumo: '91104363', ncm: '39191010', ii: 37887.45, iiCO: 37887.45, ipi: 35340.95, ipiEmissaoCO: 35340.95, pis: 6063.08, cofins: 27861.31, afrmm: 1893.09, icms: 78621.18, icmsCO: 78621.18 },
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroItem: 2, insumo: '91959093', ncm: '39069044', ii: 97244.13, iiCO: 97244.13, ipi: 48309.53, ipiEmissaoCO: 48309.53, pis: 29173.26, cofins: 134058.07, afrmm: 6525.14, icms: 336814.83, icmsCO: 336814.83 },
    { planta: 'LOUVEIRA', numeroAC: '20230051839', numeroItem: 3, insumo: '95694836', ncm: '47032100', ii: 97008.79, iiCO: 97008.79, ipi: 0, ipiEmissaoCO: 0, pis: 56588.48, cofins: 260037.52, afrmm: 173523.91, icms: 720532.18, icmsCO: 531752.75 },
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: 5, insumo: '97218089', ncm: '35069190', ii: 42132.25, iiCO: 42132.25, ipi: 0, ipiEmissaoCO: 0, pis: 6912.33, cofins: 31763.79, afrmm: 1162.22, icms: 81255.30, icmsCO: 81255.30 }
  ],

  ganhosPorAC: [
    { numeroAC: '20260024716', savingReal: 890000, savingRealCO: 820000, cashReal: 3200000, cashRealCO: 2950000 },
    { numeroAC: '20250052555', savingReal: 720000, savingRealCO: 680000, cashReal: 2600000, cashRealCO: 2400000 },
    { numeroAC: '20230051839', savingReal: 540000, savingRealCO: 500000, cashReal: 1800000, cashRealCO: 1650000 },
    { numeroAC: '20220014620', savingReal: 334637.70, savingRealCO: 300000, cashReal: 1182782.22, cashRealCO: 1050000 }
  ],

  evolucaoMensal: [
    { mes: 'Jan', savingReal: 176134, cashReal: 366336 },
    { mes: 'Fev', savingReal: 108001, cashReal: 496588 },
    { mes: 'Mar', savingReal: 93430, cashReal: 47891 },
    { mes: 'Abr', savingReal: 174766, cashReal: 891086 },
    { mes: 'Mai', savingReal: 634507, cashReal: 619811 },
    { mes: 'Jun', savingReal: 890461, cashReal: 2338047 },
    { mes: 'Jul', savingReal: 203415, cashReal: 1921411 },
    { mes: 'Ago', savingReal: 99761, cashReal: 506168 },
    { mes: 'Set', savingReal: 132173, cashReal: 281648 },
    { mes: 'Out', savingReal: 58337, cashReal: 184189 },
    { mes: 'Nov', savingReal: 80781, cashReal: 739595 },
    { mes: 'Dez', savingReal: 199671, cashReal: 506168 }
  ],

  ganhosPorInsumo: [
    { insumo: '95694836', savingReal: 850000, cashReal: 2100000 },
    { insumo: '91959093', savingReal: 620000, cashReal: 1500000 },
    { insumo: '90122867', savingReal: 480000, cashReal: 1200000 },
    { insumo: '90277466', savingReal: 350000, cashReal: 950000 },
    { insumo: '90042592', savingReal: 184637, cashReal: 780000 }
  ],

  ganhosPorProcesso: [
    { numeroAC: '20250052555', numeroDI: '2609542800', numeroAdicao: '001', dataDesembaraco: '16/11/2026', paisOrigem: 'ESTADOS UNIDOS', numeroItem: 6, insumo: '90042592', ncm: '47032190', ii: 2097.56, iiCO: 2097.56 },
    { numeroAC: '20250052555', numeroDI: '26BR00022679775', numeroAdicao: '003', dataDesembaraco: '12/11/2026', paisOrigem: 'MÉXICO', numeroItem: 21, insumo: '97218089', ncm: '35069190', ii: 3183.27, iiCO: 3183.27 },
    { numeroAC: '20250052555', numeroDI: '2609445848', numeroAdicao: '002', dataDesembaraco: '10/11/2026', paisOrigem: 'ESTADOS UNIDOS', numeroItem: 6, insumo: '90042592', ncm: '47032190', ii: 4289.55, iiCO: 4289.55 },
    { numeroAC: '20250052555', numeroDI: '2609431154', numeroAdicao: '001', dataDesembaraco: '09/11/2026', paisOrigem: 'CHINA', numeroItem: 5, insumo: '21309554', ncm: '56031130', ii: 34587.50, iiCO: 34587.50 }
  ]
}
