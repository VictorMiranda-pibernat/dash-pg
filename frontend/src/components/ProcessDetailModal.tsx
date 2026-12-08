import React, { useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import { fmtBRL, fmtNum, fmtPct, fmtUSD } from '../utils/format';

export type ModalKind = 'impo' | 'mi' | 'prov' | 'item' | 'nac' | 'due' | 'aditivo' | 'ac';

interface ProcessDetailModalProps {
  row: Record<string, unknown> | null;
  kind: ModalKind;
  linkedProcesses?: Record<string, unknown>[];
  onSelectProcess?: (proc: Record<string, unknown>, kind: ModalKind) => void;
  onClose: () => void;
}

export const ProcessDetailModal: React.FC<ProcessDetailModalProps> = ({
  row,
  kind,
  linkedProcesses = [],
  onSelectProcess,
  onClose,
}) => {
  useEffect(() => {
    if (!row) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [row, onClose]);

  if (!row) return null;

  const isItem = kind === 'item';
  const isImpo = kind === 'impo' || kind === 'prov' || Boolean(row.nro_declaracao);
  const n = (k: string) => Number(row[k] ?? 0);

  let docLabel = '';
  if (kind === 'ac') {
    docLabel = `Ato Concessório ${String(row.ac || '-')}`;
  } else if (kind === 'due' || row.nro_due) {
    docLabel = `DUE ${String(row.nro_due || '-')}${row.situacao_due ? ` • ${String(row.situacao_due)}` : ''}`;
  } else if (kind === 'nac') {
    docLabel = row.nro_declaracao
      ? `Nacionalização • DI/DUIMP ${String(row.nro_declaracao)}`
      : `Nacionalização • Item ${String(row.nro_item ?? '-')}`;
  } else if (kind === 'aditivo') {
    docLabel = row.documento
      ? `Aditivo • ${String(row.documento)}`
      : `Aditivo • Item ${String(row.nro_item ?? '-')}`;
  } else if (isItem) {
    docLabel = `Item ${String(row.nro_item ?? '-')} • Resumo Consolidado`;
  } else if (kind === 'prov') {
    docLabel = `Provisionamento • ${String(row.data_prov || row.nro_li || '-')}`;
  } else if (row.nro_declaracao) {
    docLabel = `DI / DUIMP ${String(row.nro_declaracao || '-')}${row.nro_adicao ? ` • Ad. ${String(row.nro_adicao)}` : ''}`;
  } else {
    docLabel = `NF ${String(row.numero_nf || '-')}`;
  }

  const fonte = String(
    row.fonte ||
      row.modalidade ||
      (kind === 'prov' ? 'Provisionado' : isItem ? 'Consolidado AC' : 'Sesiom (BQ)'),
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#071930] to-gerdau-blue text-white px-5 py-3.5 rounded-t-xl flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold">{docLabel}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-slate-100">
                {fonte}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              AC {String(row.ac || '-')} • {String(row.planta || '-')}
              {row.nro_item != null ? ` • Item ${String(row.nro_item)}` : ''}
              {row.ncm ? ` • NCM ${String(row.ncm)}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
          {/* Bloco Principal */}
          <div className="bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            {row.insumo != null && (
              <>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                  Insumo / Produto / Descrição
                </div>
                <div className="text-slate-900 dark:text-white font-medium leading-relaxed mb-2.5">
                  {String(row.insumo || '-')}
                </div>
              </>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-slate-200 dark:border-slate-700">
              {kind === 'ac' && (
                <>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Modalidade</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{String(row.modalidade || '-')}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Situação / Vigência</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      {String(row.situacao || '-')} ({String(row.vigencia || '-')})
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Abertura</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{String(row.data_abertura || '-')}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Vencimento</div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{String(row.data_vencimento || '-')}</div>
                  </div>
                  {row.indice_autorizado != null && (
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Índice Autorizado</div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{fmtPct(n('indice_autorizado'))}</div>
                    </div>
                  )}
                  {row.indice_realizado != null && (
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Índice Realizado</div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{fmtPct(n('indice_realizado'))}</div>
                    </div>
                  )}
                  {row.dias_para_vencimento != null && (
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Dias p/ Vencimento</div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{String(row.dias_para_vencimento)}</div>
                    </div>
                  )}
                  {row.tempo_uso_pct != null && (
                    <div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Tempo de Uso</div>
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{fmtPct(n('tempo_uso_pct'))}</div>
                    </div>
                  )}
                </>
              )}

              {kind !== 'ac' && !isItem && Boolean(row.data_desembaraco || row.data_emissao || row.data_embarque || row.data_registro) && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {row.data_embarque ? 'Embarque' : isImpo ? 'Desembaraço' : 'Emissão'}
                  </div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {String(row.data_embarque || row.data_desembaraco || row.data_emissao || row.data_registro || '-')}
                  </div>
                </div>
              )}

              {kind === 'mi' && row.emissor != null && (
                <div className="col-span-2">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Emissor</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 truncate" title={String(row.emissor || '-')}>
                    {String(row.emissor || '-')}
                  </div>
                </div>
              )}

              {row.qtd_realizada != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd ({String(row.unidade || 'KG')})</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_realizada'))}</div>
                </div>
              )}
              {row.qtd_aprovada != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd Aprovada</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_aprovada'))}</div>
                </div>
              )}
              {row.qtd_insumo != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd Insumo</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_insumo'))}</div>
                </div>
              )}
              {row.qtd_comprovada_exp != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd Comprovada</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_comprovada_exp'))}</div>
                </div>
              )}
              {row.qtd_estatistica != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd Estatística</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_estatistica'))}</div>
                </div>
              )}
              {row.qtd_comprovada != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd Comprovada</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_comprovada'))}</div>
                </div>
              )}
              {row.saldo_qtd != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Saldo (Qtd)</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('saldo_qtd'))}</div>
                </div>
              )}
              {row.saldo_exportar != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Saldo a Exportar</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('saldo_exportar'))}</div>
                </div>
              )}
              {row.adquirido_pct != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Adquirido %</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtPct(n('adquirido_pct'))}</div>
                </div>
              )}
              {row.unit_inicial != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Unit. Inicial (USD)</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtUSD(n('unit_inicial'))}</div>
                </div>
              )}
              {row.unit_realizado != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Unit. Realizado (USD)</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtUSD(n('unit_realizado'))}</div>
                </div>
              )}
              {(row.valor_usd != null || row.usd_realizado != null || row.usd_aprovado != null) && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Valor USD</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                    {fmtUSD(row.valor_usd != null ? n('valor_usd') : row.usd_realizado != null ? n('usd_realizado') : n('usd_aprovado'))}
                  </div>
                </div>
              )}
              {row.valor_comprovado != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">USD Comprovado</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtUSD(n('valor_comprovado'))}</div>
                </div>
              )}
              {(row.valor_aduaneiro != null || row.valor_rs != null) && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {row.valor_aduaneiro != null ? 'Valor Aduaneiro (R$)' : 'Valor NF (R$)'}
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {fmtBRL(row.valor_aduaneiro != null ? n('valor_aduaneiro') : n('valor_rs'))}
                  </div>
                </div>
              )}
              {row.qtd_nacionalizar != null && (
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Qtd a Nacionalizar</div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{fmtNum(n('qtd_nacionalizar'))}</div>
                </div>
              )}
            </div>
          </div>

          {/* Insights & Indicadores */}
          {(() => {
            const qtdAprov = n('qtd_aprovada');
            const qtdReal = n('qtd_realizada');
            const usdAprov = n('usd_aprovado');
            const usdReal = n('usd_realizado') || n('valor_usd');
            const vBase = n('valor_aduaneiro') || n('valor_rs');
            const totBenef = n('saving') + n('cash');
            const pctConsumo = row.adquirido_pct != null ? n('adquirido_pct') : qtdAprov > 0 ? (qtdReal / qtdAprov) * 100 : 0;
            const unitAprov = qtdAprov > 0 && usdAprov > 0 ? usdAprov / qtdAprov : 0;
            const unitReal = qtdReal > 0 && usdReal > 0 ? usdReal / qtdReal : 0;
            const efTrib = vBase > 0 && totBenef > 0 ? (totBenef / vBase) * 100 : 0;
            const estTotal = n('saving_estimado') + n('cash_estimado');
            const hasInsights = qtdAprov > 0 || efTrib > 0 || unitReal > 0 || estTotal > 0;
            if (!hasInsights) return null;

            const statusBadge =
              pctConsumo >= 100
                ? { label: 'Saldo Excedido (>= 100%)', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' }
                : pctConsumo >= 90
                  ? { label: 'Consumo Crítico (>= 90%)', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' }
                  : { label: 'Consumo Regular', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' };

            return (
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                    Insights & Indicadores
                  </span>
                  {qtdAprov > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${statusBadge.cls}`}>
                      {statusBadge.label}
                    </span>
                  )}
                </div>

                {qtdAprov > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span>Execução de Volume ({fmtNum(qtdReal)} / {fmtNum(qtdAprov)} {String(row.unidade || 'KG')})</span>
                      <span className="font-bold tabular-nums">{fmtPct(pctConsumo)}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${pctConsumo >= 100 ? 'bg-rose-500' : pctConsumo >= 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, Math.max(0, pctConsumo))}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {unitReal > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Preço Médio Realizado</div>
                      <div className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {fmtUSD(unitReal)} / {String(row.unidade || 'KG')}
                      </div>
                      {unitAprov > 0 && (
                        <div className="text-[10px] text-slate-400">Aprovado: {fmtUSD(unitAprov)}</div>
                      )}
                    </div>
                  )}
                  {efTrib > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Economia Tributária Efetiva</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{fmtPct(efTrib)}</div>
                      <div className="text-[10px] text-slate-400">s/ Valor da Operação</div>
                    </div>
                  )}
                  {estTotal > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Ganho Estimado Total</div>
                      <div className="font-bold text-blue-600 dark:text-blue-400 tabular-nums">{fmtBRL(estTotal)}</div>
                      <div className="text-[10px] text-slate-400">
                        Realizado: {fmtPct((totBenef / estTotal) * 100)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Bloco Nacionalização */}
          {kind === 'nac' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2">
                <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase">Benefício</div>
                <div className="text-sm font-bold text-amber-900 dark:text-amber-100 tabular-nums">{fmtBRL(n('beneficio'))}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Juros</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{fmtBRL(n('juros'))}</div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2">
                <div className="text-[10px] font-semibold text-slate-500 uppercase">Multa</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{fmtBRL(n('multa'))}</div>
              </div>
              <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2">
                <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 uppercase">Total a Nacionalizar</div>
                <div className="text-sm font-bold text-rose-900 dark:text-rose-100 tabular-nums">{fmtBRL(n('total_nacionalizar'))}</div>
              </div>
            </div>
          )}

          {/* Memória de Cálculo Tributária */}
          {(row.cash != null || row.icms != null || row.saving != null) && (
            <div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
                Memória de Cálculo Tributária
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-1.5 text-left font-semibold">Tributo / Base</th>
                      <th className="px-3 py-1.5 text-right font-semibold">Alíquota / Info</th>
                      <th className="px-3 py-1.5 text-right font-semibold">Valor (R$)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {!isImpo && n('base_pis_cofins') > 0 && (
                      <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                        <td className="px-3 py-1.5 font-medium">Base PIS / COFINS (sem ICMS contido)</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">Valor NF - ICMS NF</td>
                        <td className="px-3 py-1.5 text-right font-medium">{fmtBRL(n('base_pis_cofins'))}</td>
                      </tr>
                    )}
                    {(n('ii') > 0 || row.aliq_ii != null) && (
                      <tr>
                        <td className="px-3 py-1.5 font-medium">II (Imposto de Importação)</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                          {row.aliq_ii != null ? fmtPct(n('aliq_ii')) : '-'}
                        </td>
                        <td className="px-3 py-1.5 text-right">{fmtBRL(n('ii'))}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="px-3 py-1.5 font-medium">IPI</td>
                      <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                        {row.aliq_ipi != null ? fmtPct(n('aliq_ipi')) : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right">{fmtBRL(n('ipi'))}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-medium">PIS</td>
                      <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                        {row.aliq_pis != null ? fmtPct(n('aliq_pis')) : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right">{fmtBRL(n('pis'))}</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-medium">COFINS</td>
                      <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                        {row.aliq_cofins != null ? fmtPct(n('aliq_cofins')) : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right">{fmtBRL(n('cofins'))}</td>
                    </tr>
                    {(n('afrmm') > 0 || row.frete != null) && (
                      <tr>
                        <td className="px-3 py-1.5 font-medium">AFRMM</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                          {row.frete != null ? `Frete ${fmtBRL(n('frete'))}` : 's/ Frete'}
                        </td>
                        <td className="px-3 py-1.5 text-right">{fmtBRL(n('afrmm'))}</td>
                      </tr>
                    )}
                    {n('icms_sem_db') > 0 && (
                      <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                        <td className="px-3 py-1.5">ICMS sem Drawback</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                          Base {fmtBRL(n('base_icms_sem_db'))} ({fmtPct(n('aliq_icms'))})
                        </td>
                        <td className="px-3 py-1.5 text-right">{fmtBRL(n('icms_sem_db'))}</td>
                      </tr>
                    )}
                    {n('icms_com_db') > 0 && (
                      <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                        <td className="px-3 py-1.5">ICMS com Drawback</td>
                        <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                          Base {fmtBRL(n('base_icms_com_db'))} ({fmtPct(n('aliq_icms'))})
                        </td>
                        <td className="px-3 py-1.5 text-right">{fmtBRL(n('icms_com_db'))}</td>
                      </tr>
                    )}
                    <tr className="bg-rose-50/70 dark:bg-rose-950/40 font-semibold text-rose-900 dark:text-rose-200">
                      <td className="px-3 py-1.5">Diferença ICMS (Demonstrativo)</td>
                      <td className="px-3 py-1.5 text-right text-rose-700 dark:text-rose-300">ICMS s/ DB - ICMS c/ DB</td>
                      <td className="px-3 py-1.5 text-right">{fmtBRL(n('icms'))}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(row.cash != null || row.saving != null) && (
            <div className="grid grid-cols-2 gap-3">
              {(n('saving') > 0 || isImpo) && row.saving != null && (
                <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3.5 py-2.5">
                  <div className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 uppercase">Saving (II + AFRMM)</div>
                  <div className="text-base font-bold text-blue-900 dark:text-blue-100 tabular-nums">{fmtBRL(n('saving'))}</div>
                </div>
              )}
              {row.cash != null && (
                <div
                  className={`rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 ${
                    (n('saving') > 0 || isImpo) && row.saving != null ? '' : 'col-span-2'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase">
                    Cash (IPI + PIS + COFINS)
                  </div>
                  <div className="text-base font-bold text-emerald-900 dark:text-emerald-100 tabular-nums">{fmtBRL(n('cash'))}</div>
                </div>
              )}
            </div>
          )}

          {linkedProcesses.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Documentos Vinculados ({linkedProcesses.length})
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden max-h-52 overflow-y-auto">
                <table className="w-full text-[11px]">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 sticky top-0">
                    <tr>
                      <th className="px-2.5 py-1.5 text-left">Documento</th>
                      <th className="px-2.5 py-1.5 text-left">Data</th>
                      <th className="px-2.5 py-1.5 text-right">Qtd</th>
                      <th className="px-2.5 py-1.5 text-right">Valor</th>
                      <th className="px-2.5 py-1.5 text-left">Info</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                    {linkedProcesses.map((lp, idx) => {
                      const nextKind: ModalKind = lp.nro_due
                        ? 'due'
                        : lp.total_nacionalizar != null
                          ? 'nac'
                          : lp.documento
                            ? 'aditivo'
                            : lp.nro_declaracao
                              ? 'impo'
                              : 'mi';
                      const docTxt = String(lp.nro_declaracao || lp.numero_nf || lp.nro_due || lp.documento || '-');
                      const dateTxt = String(lp.data_desembaraco || lp.data_emissao || lp.data_embarque || lp.data_registro || '-');
                      const qtyVal = Number(lp.qtd_realizada ?? lp.qtd_insumo ?? lp.qtd_comprovada ?? lp.qtd_nacionalizar ?? 0);
                      const moneyVal =
                        lp.total_nacionalizar != null
                          ? fmtBRL(Number(lp.total_nacionalizar))
                          : lp.valor_aduaneiro != null
                            ? fmtBRL(Number(lp.valor_aduaneiro))
                            : lp.valor_rs != null
                              ? fmtBRL(Number(lp.valor_rs))
                              : fmtUSD(Number(lp.valor_comprovado ?? lp.usd_realizado ?? lp.valor_usd ?? 0));
                      return (
                        <tr
                          key={idx}
                          onClick={() => onSelectProcess?.(lp, nextKind)}
                          className={onSelectProcess ? 'cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800' : ''}
                        >
                          <td className="px-2.5 py-1.5 font-medium text-gerdau-blue dark:text-blue-300">{docTxt}</td>
                          <td className="px-2.5 py-1.5 text-slate-600 dark:text-slate-400">{dateTxt}</td>
                          <td className="px-2.5 py-1.5 text-right">{fmtNum(qtyVal)}</td>
                          <td className="px-2.5 py-1.5 text-right">{moneyVal}</td>
                          <td className="px-2.5 py-1.5 text-slate-500 dark:text-slate-400">
                            {String(lp.situacao_due || lp.fonte || lp.atualizar || 'Sesiom (BQ)')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
