-- PostgreSQL Production Schema for Multilingual AI Communication Companion
-- Raw prompt/response text is NEVER stored in the database (privacy-by-design).

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  thinking_language TEXT NOT NULL DEFAULT 'hi-Latn',
  default_output_language TEXT NOT NULL DEFAULT 'en-IN',
  additional_languages JSONB NOT NULL DEFAULT '["hi","mr","es"]'::jsonb,
  regional_variety TEXT NOT NULL DEFAULT 'en-IN',
  preserve_mixed_language BOOLEAN NOT NULL DEFAULT TRUE,
  theme TEXT NOT NULL DEFAULT 'light',
  style_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  style_notes TEXT NOT NULL DEFAULT '',
  context_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_permissions (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('allowed', 'blocked')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, domain)
);

CREATE TABLE IF NOT EXISTS usage_counters (
  subject_key TEXT NOT NULL,
  day_iso DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (subject_key, day_iso)
);
