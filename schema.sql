-- Run once in the Neon SQL Editor before using the web app.
CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_sessions_expires_idx ON app_sessions(expires_at);

CREATE TABLE IF NOT EXISTS ledger_state (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  people JSONB NOT NULL,
  revision BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO ledger_state (id, people, revision)
VALUES (1, '["Bạn 1","Bạn 2","Bạn 3"]'::jsonb, 0)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS expense_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  amount BIGINT NOT NULL CHECK (amount > 0),
  description TEXT NOT NULL CHECK (length(description) <= 100),
  payer SMALLINT NOT NULL CHECK (payer BETWEEN 0 AND 2),
  responsible TEXT NOT NULL CHECK (responsible IN ('all','payer','0','1','2')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
