
import type { SaldoImportacoesIsencaoData } from '../../types/saldoImportacoesIsencao'

export const mockSaldoImportacoesIsencao: SaldoImportacoesIsencaoData = {
  quantidadeTotalAprovada: 2685793.9,
  valorTotalAprovado: 3628556.91,
  percentualImportado: 18.19,

  itens: [
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '2', insumo: '20258132', ncm: '39211900', unidade: 'KG', quantidadeAprovada: 17772.68, quantidadeRealizada: 0, saldoQuantidade: 17772.68, valorAprovado: 38594.02, valorRealizado: 0, saldoValor: 38594.02, importadoPercentual: 0 },
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '15', insumo: '91629108', ncm: '56031130', unidade: 'KG', quantidadeAprovada: 35460.47, quantidadeRealizada: 0, saldoQuantidade: 35460.47, valorAprovado: 67197.66, valorRealizado: 0, saldoValor: 67197.66, importadoPercentual: 0 },
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '17', insumo: '91868665', ncm: '35069190', unidade: 'KG', quantidadeAprovada: 25533.75, quantidadeRealizada: 0, saldoQuantidade: 25533.75, valorAprovado: 79328.23, valorRealizado: 0, saldoValor: 79328.23, importadoPercentual: 0 },
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '20', insumo: '95344437', ncm: '35069190', unidade: 'KG', quantidadeAprovada: 20661.81, quantidadeRealizada: 0, saldoQuantidade: 20661.81, valorAprovado: 97495.87, valorRealizado: 0, saldoValor: 97495.87, importadoPercentual: 0 },
    { planta: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '8', insumo: '90104650', ncm: '56031130', unidade: 'KG', quantidadeAprovada: 12570.5, quantidadeRealizada: 0, saldoQuantidade: 12570.5, valorAprovado: 22785.71, valorRealizado: 0, saldoValor: 22785.71, importadoPercentual: 0 }
  ],

  processos: [
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroDI: '2303360080', dataDesembaraco: '23/02/2023', numeroItem: '20', insumo: '91372651', ncm: '33029091', quantidadeAprovada: 19099.93, quantidadeRealizada: 5604.98, saldoQuantidade: 13494.95, valorAprovado: 121564.01, valorMLE: 121564.01, valorRealizado: 35673.63, saldoValor: 85890.38, importadoPercentual: 29.35 },
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroDI: '2303739747', dataDesembaraco: '27/02/2023', numeroItem: '1', insumo: '91104363', ncm: '39191010', quantidadeAprovada: 5145.59, quantidadeRealizada: 1096.16, saldoQuantidade: 4049.43, valorAprovado: 54929.31, valorMLE: 54929.31, valorRealizado: 11794.23, saldoValor: 43135.08, importadoPercentual: 21.30 },
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroDI: '2314356917', dataDesembaraco: '25/07/2023', numeroItem: '1', insumo: '91104363', ncm: '39191010', quantidadeAprovada: 5145.59, quantidadeRealizada: 1370.20, saldoQuantidade: 3775.39, valorAprovado: 54929.31, valorMLE: 54929.31, valorRealizado: 16026.90, saldoValor: 38902.41, importadoPercentual: 26.63 },
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroDI: '2400125669', dataDesembaraco: '03/01/2024', numeroItem: '1', insumo: '91104363', ncm: '39191010', quantidadeAprovada: 5145.59, quantidadeRealizada: 1035, saldoQuantidade: 4110.59, valorAprovado: 54929.31, valorMLE: 54929.31, valorRealizado: 11271.86, saldoValor: 43657.45, importadoPercentual: 20.11 },
    { planta: 'LOUVEIRA', numeroAC: '20220014620', numeroDI: '2216982066', dataDesembaraco: '01/09/2022', numeroItem: '3', insumo: '95694836', ncm: '47032100', quantidadeAprovada: 59954.65, quantidadeRealizada: 17092, saldoQuantidade: 42862.65, valorAprovado: 102236.67, valorMLE: 102236.67, valorRealizado: 29177.08, saldoValor: 73059.59, importadoPercentual: 28.51 }
  ],

  saldoQuantidade: [
    { item: '91701758', aprovado: 1600000, realizado: 900000, saldo: 700000 },
    { item: '90042592', aprovado: 180000, realizado: 90000, saldo: 90000 },
    { item: '91629108', aprovado: 90000, realizado: 30000, saldo: 60000 },
    { item: '91868665', aprovado: 80000, realizado: 25000, saldo: 55000 },
    { item: '90277466', aprovado: 65000, realizado: 20000, saldo: 45000 },
    { item: '95344437', aprovado: 50000, realizado: 18000, saldo: 32000 }
  ],

  saldoValor: [
    { item: '90277466', aprovado: 560000, realizado: 350000, saldo: 210000 },
    { item: '90042592', aprovado: 520000, realizado: 310000, saldo: 210000 },
    { item: '91867833', aprovado: 250000, realizado: 150000, saldo: 100000 },
    { item: '91701758', aprovado: 220000, realizado: 130000, saldo: 90000 },
    { item: '97428387', aprovado: 180000, realizado: 90000, saldo: 90000 },
    { item: '90122867', aprovado: 150000, realizado: 75000, saldo: 75000 }
  ],

  evolucaoMensal: [
    { mes: 'Janeiro', realizada: 100000, acumulada: 150000 },
    { mes: 'Fevereiro', realizada: 180000, acumulada: 330000 },
    { mes: 'Março', realizada: 420000, acumulada: 750000 },
    { mes: 'Abril', realizada: 500000, acumulada: 1250000 },
    { mes: 'Maio', realizada: 200000, acumulada: 1450000 },
    { mes: 'Junho', realizada: 90000, acumulada: 1540000 },
    { mes: 'Julho', realizada: 70000, acumulada: 1610000 },
    { mes: 'Agosto', realizada: 40000, acumulada: 1650000 },
    { mes: 'Setembro', realizada: 30000, acumulada: 1680000 },
    { mes: 'Outubro', realizada: 25000, acumulada: 1705000 },
    { mes: 'Novembro', realizada: 20000, acumulada: 1725000 },
    { mes: 'Dezembro', realizada: 15000, acumulada: 1740000 }
  ],

  evolucaoPorInsumo: [
    { mes: 'Janeiro', insumoA: 0, insumoB: 0, insumoC: 0 },
    { mes: 'Fevereiro', insumoA: 15, insumoB: 0, insumoC: 0 },
    { mes: 'Março', insumoA: 30, insumoB: 20, insumoC: 0 },
    { mes: 'Abril', insumoA: 41.42, insumoB: 30, insumoC: 20.11 },
    { mes: 'Maio', insumoA: 60, insumoB: 41.42, insumoC: 30 },
    { mes: 'Junho', insumoA: 68.05, insumoB: 60, insumoC: 41.42 },
    { mes: 'Julho', insumoA: 89.96, insumoB: 68.05, insumoC: 60 },
    { mes: 'Agosto', insumoA: 100, insumoB: 89.96, insumoC: 68.05 },
    { mes: 'Setembro', insumoA: 112.6, insumoB: 100, insumoC: 89.96 },
    { mes: 'Outubro', insumoA: 114.95, insumoB: 100, insumoC: 100 },
    { mes: 'Novembro', insumoA: 174.95, insumoB: 112.6, insumoC: 100 },
    { mes: 'Dezembro', insumoA: 199.95, insumoB: 114.95, insumoC: 100 }
  ]
}
