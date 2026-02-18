
-- Add new stage columns and real date counterparts to importacoes
ALTER TABLE public.importacoes
  ADD COLUMN IF NOT EXISTS desembaraco_saida_dias integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS desembaraco_saida_prev date,
  ADD COLUMN IF NOT EXISTS desembaraco_saida_real date,
  ADD COLUMN IF NOT EXISTS preparacao_prev date,
  ADD COLUMN IF NOT EXISTS preparacao_real date,
  ADD COLUMN IF NOT EXISTS embarque_real date,
  ADD COLUMN IF NOT EXISTS eta_real date,
  ADD COLUMN IF NOT EXISTS desembaraco_real date,
  ADD COLUMN IF NOT EXISTS liberado_prev date,
  ADD COLUMN IF NOT EXISTS liberado_real date,
  ADD COLUMN IF NOT EXISTS recebido_prev date,
  ADD COLUMN IF NOT EXISTS recebido_real date,
  ADD COLUMN IF NOT EXISTS data_pedido_real date,
  ADD COLUMN IF NOT EXISTS adiantamento_regra_id text,
  ADD COLUMN IF NOT EXISTS saldo_regra_id text,
  ADD COLUMN IF NOT EXISTS frete_regra_id text,
  ADD COLUMN IF NOT EXISTS desembaraco_regra_id text,
  ADD COLUMN IF NOT EXISTS transporte_regra_id text,
  ADD COLUMN IF NOT EXISTS frete_fornecedor_id text,
  ADD COLUMN IF NOT EXISTS desembaraco_fornecedor_id text,
  ADD COLUMN IF NOT EXISTS transporte_fornecedor_id text,
  ADD COLUMN IF NOT EXISTS valor_frete_nac_brl numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS valor_desembaraco_brl numeric NOT NULL DEFAULT 0;

-- Create etapas_modelo table for predefined stage templates
CREATE TABLE IF NOT EXISTS public.etapas_modelo (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  dias_preparacao integer NOT NULL DEFAULT 30,
  desembaraco_saida_dias integer NOT NULL DEFAULT 5,
  ett_dias integer NOT NULL DEFAULT 30,
  dias_desembaraco integer NOT NULL DEFAULT 15,
  transporte_nacional_dias integer NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.etapas_modelo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso público etapas_modelo" ON public.etapas_modelo FOR ALL USING (true) WITH CHECK (true);
