
-- Add tipo and limite_credito columns to fornecedores
ALTER TABLE public.fornecedores
ADD COLUMN tipo text NOT NULL DEFAULT 'Fornecedor',
ADD COLUMN limite_credito numeric(15,2) NOT NULL DEFAULT 0;
