import type { ComprovacaoExportacoesData } from '../../types/comprovacoesExportacoes'

const itens = [
  { cliente: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '004', referencia: 'PRODUTO A', ncm: '21091600', unidadeEstatistica: 'KG', quantidadeExportada: 125000, quantidadeComprovacao: 125000, quantidadeComprovada: 98000, saldoAComprovar: 27000, percentualComprovacao: 78.4, valor: 450000, valorComprovado: 352800 },
  { cliente: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '005', referencia: 'PRODUTO B', ncm: '56031130', unidadeEstatistica: 'KG', quantidadeExportada: 95000, quantidadeComprovacao: 95000, quantidadeComprovada: 76000, saldoAComprovar: 19000, percentualComprovacao: 80, valor: 380000, valorComprovado: 304000 },
  { cliente: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '006', referencia: 'PRODUTO C', ncm: '47032190', unidadeEstatistica: 'KG', quantidadeExportada: 78000, quantidadeComprovacao: 78000, quantidadeComprovada: 58500, saldoAComprovar: 19500, percentualComprovacao: 75, valor: 290000, valorComprovado: 217500 },
  { cliente: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '011', referencia: 'PRODUTO D', ncm: '35069190', unidadeEstatistica: 'KG', quantidadeExportada: 64000, quantidadeComprovacao: 64000, quantidadeComprovada: 51200, saldoAComprovar: 12800, percentualComprovacao: 80, valor: 210000, valorComprovado: 168000 },
  { cliente: 'LOUVEIRA', numeroAC: '20250052555', numeroItem: '021', referencia: 'PRODUTO E', ncm: '35069190', unidadeEstatistica: 'KG', quantidadeExportada: 48000, quantidadeComprovacao: 48000, quantidadeComprovada: 36000, saldoAComprovar: 12000, percentualComprovacao: 75, valor: 160000, valorComprovado: 120000 },
]

const processos = [
  { numeroAC: '20250052555', numeroDUE: '25BR0001234567', dataRegistro: '05/01/2026', dataEmbarque: '12/01/2026', situacaoDUE: 'Averbada', numeroItem: '004', referencia: 'PRODUTO A', ncm: '21091600', unidadeEstatistica: 'KG', quantidadeExportada: 50000, quantidadeComprovada: 40000, saldoAComprovar: 10000, valor: 180000, valorComprovado: 144000 },
  { numeroAC: '20250052555', numeroDUE: '25BR0001234568', dataRegistro: '15/01/2026', dataEmbarque: '22/01/2026', situacaoDUE: 'Averbada', numeroItem: '005', referencia: 'PRODUTO B', ncm: '56031130', unidadeEstatistica: 'KG', quantidadeExportada: 35000, quantidadeComprovada: 28000, saldoAComprovar: 7000, valor: 140000, valorComprovado: 112000 },
  { numeroAC: '20250052555', numeroDUE: '25BR0001234569', dataRegistro: '03/02/2026', dataEmbarque: '10/02/2026', situacaoDUE: 'Registrada', numeroItem: '006', referencia: 'PRODUTO C', ncm: '47032190', unidadeEstatistica: 'KG', quantidadeExportada: 28000, quantidadeComprovada: 21000, saldoAComprovar: 7000, valor: 105000, valorComprovado: 78750 },
  { numeroAC: '20250052555', numeroDUE: '25BR0001234570', dataRegistro: '18/02/2026', dataEmbarque: '25/02/2026', situacaoDUE: 'Averbada', numeroItem: '011', referencia: 'PRODUTO D', ncm: '35069190', unidadeEstatistica: 'KG', quantidadeExportada: 32000, quantidadeComprovada: 25600, saldoAComprovar: 6400, valor: 105000, valorComprovado: 84000 },
  { numeroAC: '20250052555', numeroDUE: '25BR0001234571', dataRegistro: '08/03/2026', dataEmbarque: '16/03/2026', situacaoDUE: 'Registrada', numeroItem: '021', referencia: 'PRODUTO E', ncm: '35069190', unidadeEstatistica: 'KG', quantidadeExportada: 24000, quantidadeComprovada: 18000, saldoAComprovar: 6000, valor: 80000, valorComprovado: 60000 },
]

const evolucaoMensal = [
  { mes: 'Jan/26', quantidadeExportada: 85000, quantidadeComprovada: 68000 },
  { mes: 'Fev/26', quantidadeExportada: 95000, quantidadeComprovada: 74600 },
  { mes: 'Mar/26', quantidadeExportada: 70000, quantidadeComprovada: 56000 },
  { mes: 'Abr/26', quantidadeExportada: 60000, quantidadeComprovada: 48000 },
  { mes: 'Mai/26', quantidadeExportada: 55000, quantidadeComprovada: 44000 },
  { mes: 'Jun/26', quantidadeExportada: 45000, quantidadeComprovada: 35000 },
  { mes: 'Jul/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
  { mes: 'Ago/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
  { mes: 'Set/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
  { mes: 'Out/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
  { mes: 'Nov/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
  { mes: 'Dez/26', quantidadeExportada: 0, quantidadeComprovada: 0 },
]

export const mockComprovacoesExportacoes: ComprovacaoExportacoesData = {
  quantidadeTotalExportada: itens.reduce((total, item) => total + item.quantidadeExportada, 0),
  quantidadeTotalComprovada: itens.reduce((total, item) => total + item.quantidadeComprovada, 0),
  percentualComprovacaoTotal: itens.reduce((total, item) => total + item.quantidadeComprovada, 0) / itens.reduce((total, item) => total + item.quantidadeExportada, 0) * 100,
  valorTotal: itens.reduce((total, item) => total + item.valor, 0),
  valorTotalComprovado: itens.reduce((total, item) => total + item.valorComprovado, 0),
  itens,
  processos,
  evolucaoMensal,
}