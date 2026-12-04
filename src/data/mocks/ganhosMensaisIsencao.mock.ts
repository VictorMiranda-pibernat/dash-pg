
import type { GanhosMensaisIsencaoData, GanhoMensalSerie } from '../../types/ganhosMensaisIsencao'

const meses = ['Mai/22', 'Jun/22', 'Jul/22', 'Ago/22', 'Set/22', 'Fev/23', 'Mar/23', 'Abr/23', 'Mai/23', 'Jun/23', 'Jul/23', 'Jan/24']

const criarSerie = (
  id: string,
  titulo: string,
  legendaMensal: string,
  legendaAcumulada: string,
  total: number,
  numeroAC: string,
  fiscalYear: string,
  aplicacaoCO: 'SIM' | 'NÃO',
  valores: number[]
): GanhoMensalSerie => ({
  id, titulo, legendaMensal, legendaAcumulada, total, numeroAC, fiscalYear, aplicacaoCO,
  meses: meses.map((mes, index) => ({ mes, valor: valores[index] ?? 0 }))
})

export const mockGanhosMensaisIsencao: GanhosMensaisIsencaoData = {
  totalSavingReal: 2639738.42,
  totalCashReal: 12991573.01,
  series: [
    criarSerie('saving-geral', 'Saving Real Mensal e Acumulado (Todos os Casos)', 'Saving Real Mensal', 'Saving Real Acumulado', 2639738.42, '20250052555', 'FY 26/27', 'NÃO', [321960.10, 215910.50, 38143.21, 14702.37, 52423.11, 8839.71, 24820.26, 9576.13, 0, 0, 9738.99, 21236.34]),
    criarSerie('saving-co', 'Saving Real Mensal e Acumulado (Aplicação CO)', 'Saving Real Mensal (CO)', 'Saving Real Acumulado (CO)', 3599428.08, '20230051839', 'FY 25/26', 'SIM', [270532.70, 303803.93, 321960.10, 330723.05, 372894.64, 8762.95, 0, 42171.58, 24817.90, 13325.31, 14702.37, 12452.42]),
    criarSerie('cash-geral', 'Cash Real Mensal e Acumulado (Todos os Casos)', 'Cash Real Mensal', 'Cash Real Acumulado', 12991573.01, '20250052555', 'FY 26/27', 'NÃO', [1170743.11, 314444.58, 128077.09, 29868.79, 127018.37, 104319.62, 53270.03, 107298.88, 0, 0, 27025.70, 62055.79]),
    criarSerie('cash-co', 'Cash Real Mensal e Acumulado (Aplicação CO)', 'Cash Real Mensal (CO)', 'Cash Real Acumulado (CO)', 12278398.34, '20230051839', 'FY 25/26', 'SIM', [981963.68, 314444.58, 128077.09, 29868.79, 127018.37, 104319.62, 53270.03, 107298.88, 0, 0, 27025.70, 62055.79]),
    criarSerie('ii-geral', 'II Real Mensal e Acumulado (Todos os Casos)', 'II Real Mensal', 'II Real Acumulado', 2205044.01, '20250052555', 'FY 26/27', 'NÃO', [349332.29, 201653.28, 385771.60, 13852.44, 48512.35, 8872.12, 25114.40, 9567.88, 0, 0, 9496.00, 19120.17]),
    criarSerie('ii-co', 'II Real Mensal e Acumulado (Aplicação CO)', 'II Real Mensal (CO)', 'II Real Acumulado (CO)', 1980000, '20230051839', 'FY 25/26', 'SIM', [270532.70, 303803.93, 321960.10, 330723.05, 372894.64, 8762.95, 0, 42171.58, 24817.90, 13325.31, 14702.37, 12452.42]),
    criarSerie('ipi', 'IPI Real Mensal e Acumulado', 'IPI Real Mensal', 'IPI Real Acumulado', 0, '20250052555', 'FY 26/27', 'NÃO', [18500, 8200, 4300, 2100, 6700, 1200, 2800, 900, 0, 0, 1100, 2400]),
    criarSerie('pis', 'PIS Real Mensal e Acumulado', 'PIS Real Mensal', 'PIS Real Acumulado', 702646.89, '20250052555', 'FY 26/27', 'NÃO', [63491.40, 16287.38, 5978.33, 1616.12, 6095.68, 5390.05, 2963.07, 5941.10, 0, 0, 1557.87, 2899.72]),
    criarSerie('cofins', 'COFINS Real Mensal e Acumulado', 'COFINS Real Mensal', 'COFINS Real Acumulado', 3262123.44, '20250052555', 'FY 26/27', 'NÃO', [292448.58, 82600.31, 27471.85, 8196.03, 28948.96, 24768.57, 14137.67, 27793.73, 0, 0, 7158.80, 13913.67]),
    criarSerie('afrmm', 'AFRMM Real Mensal e Acumulado', 'AFRMM Real Mensal', 'AFRMM Real Acumulado', 434694.41, '20250052555', 'FY 26/27', 'NÃO', [174281.09, 14257.22, 1703.90, 849.93, 3826.76, 921.86, 395.48, 702.77, 0, 0, 243.38, 500.33]),
    criarSerie('icms-geral', 'ICMS Real Mensal e Acumulado (Todos os Casos)', 'ICMS Real Mensal', 'ICMS Real Acumulado', 8129196.44, '20250052555', 'FY 26/27', 'NÃO', [805300.86, 215556.88, 74414.28, 20056.64, 77528.67, 61026.47, 36169.29, 65971.63, 0, 0, 18309.02, 36531.27]),
    criarSerie('icms-co', 'ICMS Real Mensal e Acumulado (Aplicação CO)', 'ICMS Real Mensal (CO)', 'ICMS Real Acumulado (CO)', 7416021.77, '20230051839', 'FY 25/26', 'SIM', [616521.43, 215556.88, 74414.28, 20056.64, 77528.67, 61026.47, 36169.29, 65971.63, 0, 0, 18309.02, 36531.27])
  ]
}
