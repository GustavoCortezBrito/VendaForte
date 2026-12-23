-- Histórico do gerador de propostas do painel (23/12/2026).
-- Rodar uma vez no Supabase: SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem estragar nada.

CREATE TABLE IF NOT EXISTS propostas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  numero TEXT NOT NULL DEFAULT '',
  cliente TEXT NOT NULL,
  modalidade TEXT NOT NULL CHECK (modalidade IN ('venda', 'locacao')),
  total BIGINT NOT NULL DEFAULT 0,       -- em centavos, calculado pelo servidor
  dados JSONB NOT NULL,                  -- a proposta inteira (lib/proposal.ts)
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Duas propostas não podem ter o mesmo número. As sem número ficam de fora da regra.
CREATE UNIQUE INDEX IF NOT EXISTS idx_propostas_numero ON propostas(numero) WHERE numero <> '';
CREATE INDEX IF NOT EXISTS idx_propostas_updated ON propostas(updated_at DESC);

-- Tem preço e dados de cliente: só o servidor do painel (chave de serviço) lê e grava.
ALTER TABLE propostas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON propostas FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON propostas TO service_role;
