import { addDays, format } from "date-fns";

export interface ImportacaoDatas {
  data_pedido: string | null;
  dias_preparacao: number;
  desembaraco_saida_dias: number;
  ett_dias: number;
  dias_desembaraco: number;
  transporte_nacional_dias: number;
}

export interface DatasCalculadas {
  preparacao_prev: string | null;
  desembaraco_saida_prev: string | null;
  embarque_prev: string | null;
  eta_prev: string | null;
  desembaraco_prev: string | null;
  liberado_prev: string | null;
  recebido_prev: string | null;
}

/**
 * Nova sequência de etapas:
 * 1. Planejamento = data_pedido
 * 2. Produção e Carregamento = pedido + dias_preparacao → preparacao_prev
 * 3. Embarque = preparacao + desembaraco_saida_dias → embarque_prev (desembaraço saída)
 * 4. Viagem = embarque + ett_dias → eta_prev (ETA)
 * 5. Desembaraço Chegada = eta + dias_desembaraco → desembaraco_prev
 * 6. Liberado = desembaraco_prev (mesmo dia)
 * 7. Deslocamento = liberado + transporte_nacional_dias → recebido_prev
 */
export function calcularDatas(imp: ImportacaoDatas): DatasCalculadas {
  const empty: DatasCalculadas = {
    preparacao_prev: null,
    desembaraco_saida_prev: null,
    embarque_prev: null,
    eta_prev: null,
    desembaraco_prev: null,
    liberado_prev: null,
    recebido_prev: null,
  };

  if (!imp.data_pedido) return empty;

  const pedido = new Date(imp.data_pedido + "T12:00:00");
  const preparacao = addDays(pedido, imp.dias_preparacao);
  const desembaracoSaida = addDays(preparacao, imp.desembaraco_saida_dias);
  const embarque = desembaracoSaida; // embarque = após desembaraço saída
  const eta = addDays(embarque, imp.ett_dias);
  const desembaraco = addDays(eta, imp.dias_desembaraco);
  const liberado = desembaraco;
  const recebido = addDays(liberado, imp.transporte_nacional_dias);

  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  return {
    preparacao_prev: fmt(preparacao),
    desembaraco_saida_prev: fmt(desembaracoSaida),
    embarque_prev: fmt(embarque),
    eta_prev: fmt(eta),
    desembaraco_prev: fmt(desembaraco),
    liberado_prev: fmt(liberado),
    recebido_prev: fmt(recebido),
  };
}

/**
 * Calcula datas usando datas reais quando disponíveis, caindo para previstas.
 * A data real de uma etapa sobrescreve a previsão para etapas seguintes.
 */
export function calcularDatasComReais(imp: ImportacaoDatas & {
  data_pedido_real?: string | null;
  preparacao_real?: string | null;
  desembaraco_saida_real?: string | null;
  embarque_real?: string | null;
  eta_real?: string | null;
  desembaraco_real?: string | null;
  liberado_real?: string | null;
  recebido_real?: string | null;
}): DatasCalculadas {
  const dataPedido = imp.data_pedido_real || imp.data_pedido;
  if (!dataPedido) {
    return {
      preparacao_prev: null, desembaraco_saida_prev: null, embarque_prev: null,
      eta_prev: null, desembaraco_prev: null, liberado_prev: null, recebido_prev: null,
    };
  }

  const pedido = new Date(dataPedido + "T12:00:00");
  const preparacao = imp.preparacao_real
    ? new Date(imp.preparacao_real + "T12:00:00")
    : addDays(pedido, imp.dias_preparacao);

  const desembaracoSaida = imp.desembaraco_saida_real
    ? new Date(imp.desembaraco_saida_real + "T12:00:00")
    : addDays(preparacao, imp.desembaraco_saida_dias);

  const embarque = imp.embarque_real
    ? new Date(imp.embarque_real + "T12:00:00")
    : desembaracoSaida;

  const eta = imp.eta_real
    ? new Date(imp.eta_real + "T12:00:00")
    : addDays(embarque, imp.ett_dias);

  const desembaraco = imp.desembaraco_real
    ? new Date(imp.desembaraco_real + "T12:00:00")
    : addDays(eta, imp.dias_desembaraco);

  const liberado = imp.liberado_real
    ? new Date(imp.liberado_real + "T12:00:00")
    : desembaraco;

  const recebido = imp.recebido_real
    ? new Date(imp.recebido_real + "T12:00:00")
    : addDays(liberado, imp.transporte_nacional_dias);

  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  return {
    preparacao_prev: fmt(preparacao),
    desembaraco_saida_prev: fmt(desembaracoSaida),
    embarque_prev: fmt(embarque),
    eta_prev: fmt(eta),
    desembaraco_prev: fmt(desembaraco),
    liberado_prev: fmt(liberado),
    recebido_prev: fmt(recebido),
  };
}
