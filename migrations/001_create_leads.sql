CREATE SEQUENCE IF NOT EXISTS lead_ref_seq START 1;

CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  reference_id TEXT NOT NULL UNIQUE DEFAULT (
    'APJ-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' || LPAD(nextval('lead_ref_seq')::TEXT, 4, '0')
  ),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  practice_area TEXT NOT NULL,
  message TEXT NOT NULL,
  consent_accepted BOOLEAN NOT NULL DEFAULT FALSE CHECK (consent_accepted = TRUE),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'retained')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  contacted_at TIMESTAMPTZ,
  retained_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_leads_status_created_at ON leads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_practice_area ON leads (practice_area);
CREATE INDEX IF NOT EXISTS idx_leads_jurisdiction ON leads (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_leads_created_at_desc ON leads (created_at DESC);
