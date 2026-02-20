
-- Cadastro de Produtos (Catálogo)
CREATE TABLE public.produtos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  codigo_item text UNIQUE NOT NULL,
  descricao text NOT NULL,
  ncm text,
  preco_compra_padrao numeric(15,2) DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público produtos"
  ON public.produtos
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Itens de uma Importação Específica
CREATE TABLE public.importacao_itens (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  importacao_id text REFERENCES public.importacoes(importacao_id),
  produto_id uuid REFERENCES public.produtos(id),
  quantidade numeric(15,4) NOT NULL,
  preco_unitario_moeda numeric(15,4) NOT NULL,
  margem_estimada_percentual numeric(5,2),
  preco_venda_estimado_brl numeric(15,2),
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.importacao_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso público importacao_itens"
  ON public.importacao_itens
  FOR ALL
  USING (true)
  WITH CHECK (true);
