import { addDays, subDays, format } from "date-fns";

export interface ImportacaoDatas {
  data_pedido: string | null;
  dias_preparacao: number;
  ett_dias: number;
  bl_pre_pos: string;
  dias_desembaraco: number;
  transporte_nacional_dias: number;
}

export interface DatasCalculadas {
  embarque_prev: string | null;
  eta_prev: string | null;
  bl_prev: string | null;
  desembaraco_prev: string | null;
  inicio_vendas_prev: string | null;
}

export function calcularDatas(imp: ImportacaoDatas): DatasCalculadas {
  if (!imp.data_pedido) {
    return { embarque_prev: null, eta_prev: null, bl_prev: null, desembaraco_prev: null, inicio_vendas_prev: null };
  }

  const pedido = new Date(imp.data_pedido);
  const embarque = addDays(pedido, imp.dias_preparacao);
  const eta = addDays(embarque, imp.ett_dias);
  const bl = imp.bl_pre_pos === "PRE" ? subDays(embarque, 1) : eta;
  const desembaraco = addDays(eta, imp.dias_desembaraco);
  const inicioVendas = addDays(desembaraco, imp.transporte_nacional_dias);

  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  return {
    embarque_prev: fmt(embarque),
    eta_prev: fmt(eta),
    bl_prev: fmt(bl),
    desembaraco_prev: fmt(desembaraco),
    inicio_vendas_prev: fmt(inicioVendas),
  };
}
