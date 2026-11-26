-- Cópia de segurança dos contatos enviados pelos formulários do site (26/11/2026).
-- Rodar uma vez no Supabase: SQL Editor > New query > colar tudo > Run. Pode rodar de novo sem estragar nada.

CREATE TABLE IF NOT EXISTS leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  telefone TEXT NOT NULL,
  empresa TEXT,
  cidade TEXT,
  equipamento TEXT,
  mensagem TEXT NOT NULL,
  origem TEXT,               -- vazio = formulário da página inicial
  email_enviado BOOLEAN,     -- vazio = o resultado do envio não chegou a ser anotado
  erro_envio TEXT
);

CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);

-- São dados pessoais: só o servidor do site (chave de serviço) lê e grava. Sem política de acesso,
-- visitantes e usuários cadastrados ficam de fora.
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON leads FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON leads TO service_role;
