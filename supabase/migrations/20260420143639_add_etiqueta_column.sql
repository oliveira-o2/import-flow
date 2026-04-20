-- Add etiqueta (label) column to eventos_financeiros
ALTER TABLE public.eventos_financeiros
ADD COLUMN IF NOT EXISTS etiqueta TEXT;

-- Create index for filtering
CREATE INDEX IF NOT EXISTS idx_eventos_financeiros_etiqueta
ON public.eventos_financeiros(etiqueta);
