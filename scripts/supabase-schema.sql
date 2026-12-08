-- ============================================================
-- SAHLA — Script SQL Supabase
-- Colle ce script dans : Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE mots (
  id          SERIAL PRIMARY KEY,
  mot_arabizi TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  traduction_fr TEXT NOT NULL,
  traduction_en TEXT,
  categorie   TEXT,
  exemple_arabizi TEXT,
  exemple_fr  TEXT,
  notes       TEXT,
  source      TEXT DEFAULT 'Manuel',
  verb_id     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE verbes (
  id           SERIAL PRIMARY KEY,
  verb_id      TEXT UNIQUE NOT NULL,
  verbe_arabizi TEXT NOT NULL,
  sens_fr      TEXT NOT NULL
);

CREATE TABLE conjugaisons (
  id      SERIAL PRIMARY KEY,
  verb_id TEXT REFERENCES verbes(verb_id) ON DELETE CASCADE,
  temps   TEXT NOT NULL CHECK (temps IN ('Passé', 'Présent', 'Impératif')),
  ana     TEXT,
  nta     TEXT,
  nti     TEXT,
  howa    TEXT,
  hiya    TEXT,
  hna     TEXT,
  ntouma  TEXT,
  houma   TEXT,
  UNIQUE (verb_id, temps)
);

CREATE TABLE dialogues (
  id             SERIAL PRIMARY KEY,
  dial_id        TEXT UNIQUE NOT NULL,
  theme          TEXT NOT NULL,
  theme_slug     TEXT NOT NULL,
  sous_theme     TEXT,
  phrase_arabizi TEXT NOT NULL,
  traduction_fr  TEXT NOT NULL,
  mot_a_mot      TEXT,
  contexte       TEXT
);

CREATE TABLE grammaire (
  id              SERIAL PRIMARY KEY,
  theme           TEXT NOT NULL,
  theme_slug      TEXT NOT NULL,
  regle           TEXT NOT NULL,
  explication     TEXT,
  exemple_arabizi TEXT,
  exemple_fr      TEXT,
  notes           TEXT
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_mots_slug       ON mots(slug);
CREATE INDEX idx_mots_categorie  ON mots(categorie);
CREATE INDEX idx_mots_verb_id    ON mots(verb_id);
CREATE INDEX idx_mots_search     ON mots USING gin(
  to_tsvector('simple', mot_arabizi || ' ' || traduction_fr)
);
CREATE INDEX idx_conj_verb       ON conjugaisons(verb_id);
CREATE INDEX idx_dial_theme      ON dialogues(theme_slug);
CREATE INDEX idx_gram_theme      ON grammaire(theme_slug);

-- ============================================================
-- RLS — Lecture publique (Phase 1, pas d'auth)
-- ============================================================

ALTER TABLE mots         ENABLE ROW LEVEL SECURITY;
ALTER TABLE verbes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE conjugaisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE dialogues    ENABLE ROW LEVEL SECURITY;
ALTER TABLE grammaire    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read" ON mots         FOR SELECT USING (true);
CREATE POLICY "Public read" ON verbes       FOR SELECT USING (true);
CREATE POLICY "Public read" ON conjugaisons FOR SELECT USING (true);
CREATE POLICY "Public read" ON dialogues    FOR SELECT USING (true);
CREATE POLICY "Public read" ON grammaire    FOR SELECT USING (true);

-- ============================================================
-- Recherche intelligente
-- ============================================================
-- Cette fonction était appelée par le code (hooks/useMotSearch.ts) sans jamais
-- avoir été écrite ici : la recherche tournait donc en permanence sur son
-- fallback ILIKE, sans l'insensibilité aux accents annoncée.

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION search_mots(q text)
RETURNS SETOF mots
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $$
  WITH terme AS (
    SELECT unaccent(lower(btrim(q))) AS t
  )
  SELECT m.*
  FROM mots m, terme
  WHERE terme.t <> ''
    AND (
      strpos(unaccent(lower(m.mot_arabizi)), terme.t) > 0
      OR strpos(unaccent(lower(m.traduction_fr)), terme.t) > 0
      OR strpos(unaccent(lower(coalesce(m.traduction_en, ''))), terme.t) > 0
    )
  ORDER BY
    -- Correspondance exacte, puis début de mot, puis le reste
    CASE
      WHEN unaccent(lower(m.mot_arabizi)) = terme.t THEN 0
      WHEN strpos(unaccent(lower(m.mot_arabizi)), terme.t) = 1 THEN 1
      WHEN unaccent(lower(m.traduction_fr)) = terme.t THEN 2
      ELSE 3
    END,
    m.mot_arabizi
  LIMIT 60;
$$;

-- Le paramètre q est passé en argument, jamais concaténé dans du SQL
-- dynamique : aucune injection possible, et plus besoin d'échapper côté client.
-- strpos() plutôt que LIKE '%...%' : la recherche est littérale, donc un terme
-- contenant % ou _ (ex. "100%") n'est plus interprété comme un joker.
--
-- Note d'index : idx_mots_search (GIN sur to_tsvector) ne sert PAS cette
-- fonction, qui fait des LIKE '%...%'. Sur 2 300 lignes le parcours séquentiel
-- reste sous la milliseconde. Si le lexique grossit beaucoup, passer à pg_trgm
-- avec un wrapper IMMUTABLE autour de unaccent() pour pouvoir indexer
-- l'expression.
