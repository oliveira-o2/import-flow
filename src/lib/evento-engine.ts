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
  frete_int_fornecedor_id: string | null;
  frete_nac_fornecedor_id: string | null;
  data_pedido: string | null;
  embarque_prev: string | null;
  eta_prev: string | null;
  bl_prev: string | null;
  desembaraco_prev: string | null;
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
    BL: imp.bl_prev,
    DESEMBARACO: imp.desembaraco_prev,
  };
  const d = map[momento];
  return d ? new Date(d) : null;
}

function gerarEventosRegra(
  imp: ImportacaoParaEventos,
  regra: RegraRow | null,
  valorBase: number,
  categoriaId: string,
  fornecedorId: string | null,
  prefixoKey: string
): EventoGerado[] {
  if (!regra || regra.parcelas.length === 0) {
    // Single event, no installments
    return [{
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|${prefixoKey}`,
      categoria_id: categoriaId,
      fornecedor_id: fornecedorId,
      competencia: imp.data_pedido,
      vencimento: imp.data_pedido,
      valor_brl: valorBase,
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

  // 1. Adiantamento
  if (imp.adiantamento_ativo && imp.adiantamento_percentual > 0) {
    const valorAdiant = valorProdutoBrl * imp.adiantamento_percentual / 100;
    eventos.push({
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|ADIANTAMENTO`,
      categoria_id: "ADIANTAMENTO",
      fornecedor_id: imp.fornecedor_id,
      competencia: imp.data_pedido,
      vencimento: imp.data_pedido,
      valor_brl: Math.round(valorAdiant * 100) / 100,
      descricao: `Adiantamento ${imp.adiantamento_percentual}% - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: null,
      pago: false,
    });
  }

  // 2. Saldo (FINIMP or similar)
  const saldoPerc = imp.adiantamento_ativo ? (100 - imp.adiantamento_percentual) : 100;
  const valorSaldo = valorProdutoBrl * saldoPerc / 100;
  const regraSaldo = Object.values(regras).find(r => r.regra_id === "SALDO" || r.regra_id === "FINIMP");
  eventos.push(...gerarEventosRegra(imp, regraSaldo ?? null, valorSaldo, "FINIMP", imp.fornecedor_id, "FINIMP"));

  // 3. Frete Internacional (FOB always, CIF only if separate payment)
  if (imp.tipo_frete === "FOB" || (imp.tipo_frete === "CIF" && imp.cif_pagamento_separado)) {
    const catFrete = imp.tipo_frete === "CIF" ? "FRETE_CIF" : "FRETE_INT";
    eventos.push({
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|${catFrete}`,
      categoria_id: catFrete,
      fornecedor_id: imp.frete_int_fornecedor_id,
      competencia: imp.embarque_prev,
      vencimento: imp.embarque_prev,
      valor_brl: Math.round(valorFreteBrl * 100) / 100,
      descricao: `Frete Internacional - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: null,
      pago: false,
    });
  }

  // 4. Frete Nacional
  if (imp.valor_frete_moeda > 0 || imp.frete_nac_fornecedor_id) {
    eventos.push({
      importacao_id: imp.importacao_id,
      evento_key: `${imp.importacao_id}|FRETE_NAC`,
      categoria_id: "FRETE_NAC",
      fornecedor_id: imp.frete_nac_fornecedor_id,
      competencia: imp.desembaraco_prev,
      vencimento: imp.desembaraco_prev,
      valor_brl: 0, // user fills manually or from rules
      descricao: `Frete Nacional - ${imp.importacao_id}`,
      numero_pedido: imp.numero_pedido,
      parcela_n: null,
      pago: false,
    });
  }

  return eventos;
}
