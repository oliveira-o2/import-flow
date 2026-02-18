import { addDays, format } from "date-fns";

interface ImportacaoParaEventos {
  importacao_id: string;
  numero_pedido: string | null;
  fornecedor_id: string | null;
  valor_pedido_moeda: number;
  valor_frete_moeda: number;
  tipo_frete: string;
  cif_pagamento_separado: boolean;
  adiantamento_ativo: boolean;
  adiantamento_percentual: number;
  adiantamento_regra_id: string | null;
  saldo_regra_id: string | null;
  frete_regra_id: string | null;
  frete_fornecedor_id: string | null;
  desembaraco_regra_id: string | null;
  desembaraco_fornecedor_id: string | null;
  transporte_regra_id: string | null;
  transporte_fornecedor_id: string | null;
  valor_frete_nac_brl: number;
  valor_desembaraco_brl: number;
  data_pedido: string | null;
  embarque_prev: string | null;
  eta_prev: string | null;
  desembaraco_prev: string | null;
  liberado_prev: string | null;
  recebido_prev: string | null;
}

interface RegraParcelaRow {
  parcela_n: number;
  percentual: number | null;
  valor_fixo_brl: number | null;
  dias_apos: number;
}

interface RegraRow {
  regra_id: string;
  momento_base: string;
  parcelas: RegraParcelaRow[];
}

export interface EventoGerado {
  importacao_id: string;
  evento_key: string;
  categoria_id: string;
  fornecedor_id: string | null;
  competencia: string | null;
  vencimento: string | null;
  valor_brl: number;
  descricao: string;
  numero_pedido: string | null;
  parcela_n: number | null;
  pago: boolean;
}

function getDataBase(imp: ImportacaoParaEventos, momento: string): Date | null {
  const map: Record<string, string | null> = {
    PEDIDO: imp.data_pedido,
    EMBARQUE: imp.embarque_prev,
    ETA: imp.eta_prev,
    DESEMBARACO: imp.desembaraco_prev,
    LIBERADO: imp.liberado_prev,
    RECEBIDO: imp.recebido_prev,
  };
  const d = map[momento];
  return d ? new Date(d + "T12:00:00") : null;
}

function gerarEventosRegra(
  imp: ImportacaoParaEventos,
  regraId: string | null,
  regras: Record<string, RegraRow>,
  valorBase: number,
  categoriaId: string,
  fornecedorId: string | null,
  prefixoKey: string,
  dataFallback: string | null
): EventoGerado[] {
  // CASH = pagamento à vista na data do evento
  if (!regraId || regraId === "CASH") {
    return [{
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|${prefixoKey}`,
      categoria_id: categoriaId,
      fornecedor_id: fornecedorId,
      competencia: dataFallback,
      vencimento: dataFallback,
      valor_brl: Math.round(valorBase * 100) / 100,
      descricao: `${categoriaId} - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: null,
      pago: false,
    }];
  }

  const regra = regras[regraId];
  if (!regra || regra.parcelas.length === 0) {
    return [{
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|${prefixoKey}`,
      categoria_id: categoriaId,
      fornecedor_id: fornecedorId,
      competencia: dataFallback,
      vencimento: dataFallback,
      valor_brl: Math.round(valorBase * 100) / 100,
      descricao: `${categoriaId} - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: null,
      pago: false,
    }];
  }

  const dataBase = getDataBase(imp, regra.momento_base);

  return regra.parcelas.map((p) => {
    const venc = dataBase ? format(addDays(dataBase, p.dias_apos), "yyyy-MM-dd") : null;
    const valor = p.valor_fixo_brl ?? (valorBase * (p.percentual ?? 0) / 100);
    return {
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|${prefixoKey}|P${p.parcela_n}|${regra.momento_base}+${p.dias_apos}`,
      categoria_id: categoriaId,
      fornecedor_id: fornecedorId,
      competencia: venc,
      vencimento: venc,
      valor_brl: Math.round(valor * 100) / 100,
      descricao: `${categoriaId} P${p.parcela_n} - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: p.parcela_n,
      pago: false,
    };
  });
}

export function gerarEventosImportacao(
  imp: ImportacaoParaEventos,
  regras: Record<string, RegraRow>,
  ptaxBrl: number
): EventoGerado[] {
  const eventos: EventoGerado[] = [];
  const valorProdutoBrl = imp.valor_pedido_moeda * ptaxBrl;
  const valorFreteBrl = imp.valor_frete_moeda * ptaxBrl;

  // 1. Adiantamento + Saldo
  if (imp.adiantamento_ativo && imp.adiantamento_percentual > 0) {
    const valorAdiant = valorProdutoBrl * imp.adiantamento_percentual / 100;
    eventos.push(...gerarEventosRegra(imp, imp.adiantamento_regra_id, regras, valorAdiant, "ADIANTAMENTO", imp.fornecedor_id, "ADIANTAMENTO", imp.data_pedido));

    const valorSaldo = valorProdutoBrl * (100 - imp.adiantamento_percentual) / 100;
    eventos.push(...gerarEventosRegra(imp, imp.saldo_regra_id, regras, valorSaldo, "FINIMP", imp.fornecedor_id, "FINIMP", imp.data_pedido));
  } else {
    eventos.push(...gerarEventosRegra(imp, imp.saldo_regra_id, regras, valorProdutoBrl, "FINIMP", imp.fornecedor_id, "FINIMP", imp.data_pedido));
  }

  // 2. Frete Internacional
  if (imp.tipo_frete === "FOB" || (imp.tipo_frete === "CIF" && imp.cif_pagamento_separado)) {
    const catFrete = imp.tipo_frete === "CIF" ? "FRETE_CIF" : "FRETE_INT";
    eventos.push(...gerarEventosRegra(imp, imp.frete_regra_id, regras, valorFreteBrl, catFrete, imp.frete_fornecedor_id, catFrete, imp.embarque_prev));
  }

  // 3. Desembaraço
  if (imp.valor_desembaraco_brl > 0) {
    eventos.push(...gerarEventosRegra(imp, imp.desembaraco_regra_id, regras, imp.valor_desembaraco_brl, "DESEMBARACO", imp.desembaraco_fornecedor_id, "DESEMBARACO", imp.desembaraco_prev));
  }

  // 4. Transporte Nacional
  if (imp.valor_frete_nac_brl > 0) {
    eventos.push(...gerarEventosRegra(imp, imp.transporte_regra_id, regras, imp.valor_frete_nac_brl, "FRETE_NAC", imp.transporte_fornecedor_id, "FRETE_NAC", imp.liberado_prev));
  }

  return eventos;
}
