
-- =============================================
-- FORNECEDORES
-- =============================================
CREATE TABLE public.fornecedores (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  fornecedor_id TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público fornecedores" ON public.fornecedores FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- CATEGORIAS
-- =============================================
CREATE TABLE public.categorias (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  categoria_id TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  depara_csv TEXT,
  tipo_evento TEXT NOT NULL DEFAULT 'PAGAMENTO',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público categorias" ON public.categorias FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- FORMAS DE PAGAMENTO
-- =============================================
CREATE TABLE public.formas_pagamento (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  forma_id TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  descricao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.formas_pagamento ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público formas_pagamento" ON public.formas_pagamento FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- REGRAS DE PAGAMENTO
-- =============================================
CREATE TABLE public.regras_pagamento (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  regra_id TEXT NOT NULL UNIQUE,
  forma_id TEXT NOT NULL REFERENCES public.formas_pagamento(forma_id),
  momento_base TEXT NOT NULL DEFAULT 'PEDIDO',
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.regras_pagamento ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público regras_pagamento" ON public.regras_pagamento FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- REGRAS DE PAGAMENTO - PARCELAS
-- =============================================
CREATE TABLE public.regras_pagamento_parcelas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  regra_id TEXT NOT NULL REFERENCES public.regras_pagamento(regra_id),
  parcela_n INT NOT NULL,
  percentual NUMERIC,
  valor_fixo_brl NUMERIC,
  dias_apos INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(regra_id, parcela_n)
);
ALTER TABLE public.regras_pagamento_parcelas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público regras_pagamento_parcelas" ON public.regras_pagamento_parcelas FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- CÂMBIO
-- =============================================
CREATE TABLE public.cambio (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  data DATE NOT NULL,
  moeda TEXT NOT NULL DEFAULT 'USD',
  ptax_realizada NUMERIC,
  ptax_estimada NUMERIC,
  fonte TEXT,
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(data, moeda)
);
ALTER TABLE public.cambio ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público cambio" ON public.cambio FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- GRUPO DESEMBARAÇO
-- =============================================
CREATE TABLE public.grupo_desembaraco (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  grupo_id TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  base_calculo TEXT NOT NULL DEFAULT 'PRODUTO',
  aliquota_ii NUMERIC NOT NULL DEFAULT 0,
  aliquota_ipi NUMERIC NOT NULL DEFAULT 0,
  aliquota_pis NUMERIC NOT NULL DEFAULT 0,
  aliquota_cofins NUMERIC NOT NULL DEFAULT 0,
  aliquota_icms NUMERIC NOT NULL DEFAULT 0,
  aliquota_afrmm NUMERIC NOT NULL DEFAULT 0,
  valor_siscomex NUMERIC NOT NULL DEFAULT 0,
  aliquota_armazenagem NUMERIC NOT NULL DEFAULT 0,
  valor_capatazia NUMERIC NOT NULL DEFAULT 0,
  valor_despachante NUMERIC NOT NULL DEFAULT 0,
  valor_outros NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.grupo_desembaraco ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público grupo_desembaraco" ON public.grupo_desembaraco FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- IMPORTAÇÕES
-- =============================================
CREATE TABLE public.importacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  importacao_id TEXT NOT NULL UNIQUE,
  numero_pedido TEXT,
  data_pedido DATE,
  fornecedor_id TEXT REFERENCES public.fornecedores(fornecedor_id),
  detalhamento TEXT,
  moeda TEXT NOT NULL DEFAULT 'USD',
  valor_pedido_moeda NUMERIC NOT NULL DEFAULT 0,
  valor_frete_moeda NUMERIC NOT NULL DEFAULT 0,
  tipo_frete TEXT NOT NULL DEFAULT 'FOB',
  cif_pagamento_separado BOOLEAN NOT NULL DEFAULT false,
  -- prazos
  dias_preparacao INT NOT NULL DEFAULT 30,
  ett_dias INT NOT NULL DEFAULT 30,
  bl_pre_pos TEXT NOT NULL DEFAULT 'POS',
  dias_desembaraco INT NOT NULL DEFAULT 15,
  transporte_nacional_dias INT NOT NULL DEFAULT 5,
  -- datas calculadas
  embarque_prev DATE,
  eta_prev DATE,
  bl_prev DATE,
  desembaraco_prev DATE,
  inicio_vendas_prev DATE,
  -- pagamento adiantamento
  adiantamento_ativo BOOLEAN NOT NULL DEFAULT false,
  adiantamento_percentual NUMERIC NOT NULL DEFAULT 0,
  adiantamento_forma_id TEXT,
  -- pagamento saldo
  saldo_forma_id TEXT,
  -- desembolso desembaraço
  desembaraco_forma_id TEXT,
  grupo_desembaraco_id TEXT,
  -- frete internacional
  frete_int_fornecedor_id TEXT,
  frete_int_forma_id TEXT,
  -- frete nacional
  frete_nac_fornecedor_id TEXT,
  frete_nac_forma_id TEXT,
  --
  status TEXT NOT NULL DEFAULT 'PEDIDO',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.importacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público importacoes" ON public.importacoes FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- EVENTOS FINANCEIROS
-- =============================================
CREATE TABLE public.eventos_financeiros (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  importacao_id TEXT NOT NULL,
  evento_key TEXT NOT NULL,
  categoria_id TEXT,
  fornecedor_id TEXT,
  competencia DATE,
  vencimento DATE,
  valor_brl NUMERIC NOT NULL DEFAULT 0,
  pago BOOLEAN NOT NULL DEFAULT false,
  data_liquidacao DATE,
  descricao TEXT,
  numero_pedido TEXT,
  parcela_n INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(evento_key)
);
ALTER TABLE public.eventos_financeiros ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público eventos_financeiros" ON public.eventos_financeiros FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- VENDAS PREVISÃO
-- =============================================
CREATE TABLE public.vendas_previsao (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  importacao_id TEXT NOT NULL UNIQUE,
  markup_percentual NUMERIC NOT NULL DEFAULT 0,
  distrib_m0 NUMERIC NOT NULL DEFAULT 0,
  distrib_m1 NUMERIC NOT NULL DEFAULT 0,
  distrib_m2 NUMERIC NOT NULL DEFAULT 0,
  distrib_m3 NUMERIC NOT NULL DEFAULT 0,
  distrib_m4 NUMERIC NOT NULL DEFAULT 0,
  distrib_m5 NUMERIC NOT NULL DEFAULT 0,
  perc_avista NUMERIC NOT NULL DEFAULT 0,
  perc_30d NUMERIC NOT NULL DEFAULT 0,
  perc_60d NUMERIC NOT NULL DEFAULT 0,
  perc_90d NUMERIC NOT NULL DEFAULT 0,
  perc_120d NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.vendas_previsao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público vendas_previsao" ON public.vendas_previsao FOR ALL USING (true) WITH CHECK (true);

-- =============================================
-- RECEBÍVEIS
-- =============================================
CREATE TABLE public.recebiveis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  importacao_id TEXT NOT NULL,
  competencia DATE,
  vencimento DATE,
  valor_brl NUMERIC NOT NULL DEFAULT 0,
  descricao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.recebiveis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público recebiveis" ON public.recebiveis FOR ALL USING (true) WITH CHECK (true);
