export type PageId =
  | 'home'
  | 'ganhos-impo'
  | 'ganhos-mi'
  | 'ganhos-estimados'
  | 'mensal-impo'
  | 'mensal-mi'
  | 'saldos-impo'
  | 'saldos-mi'
  | 'saldos-expo'
  | 'comprovacao'
  | 'nacionalizacao'
  | 'aditivo'
  | 'indice-cambial'
  | 'vencimentos';

export interface Filters {
  ac: string;
  planta: string;
  modalidade: string;
  vigencia: string;
  insumo: string;
  ncm: string;
  nro_item: string;
  doc: string;
  date_from: string;
  date_to: string;
}

export interface MetaData {
  acs: string[];
  plantas: string[];
  modalidades?: string[];
  insumos: string[];
  ncms: string[];
  last_updated?: string;
  ttl_seconds?: number;
}
