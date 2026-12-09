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

-- ------------------------------------------------------------
-- Tolérance aux deux conventions de transcription arabizi
-- ------------------------------------------------------------
-- « sbah » et « sba7 » sont le même mot. 29 % des entrées du dictionnaire
-- utilisent des chiffres contre 66 % des dialogues, et 53 paires du même mot
-- coexistent sous les deux graphies : qui cherchait l'une ne trouvait pas
-- l'autre. On ne touche pas aux données, on compare une forme commune.

CREATE OR REPLACE FUNCTION arabizi_squelette(txt text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = public, pg_temp
AS $$
  SELECT regexp_replace(
           regexp_replace(
             translate(
               replace(replace(lower(coalesce(txt, '')), '5', 'kh'), '8', 'gh'),
               -- 7→h (ح), 9→q (ق), 3 et 2→a ; liaisons supprimées.
               '7932''`-_ ',
               'hqaa'
             ),
             '(.)\1+', '\1', 'g'   -- lettres doublées ramenées à une seule
           ),
           '[^a-z]', '', 'g'
         );
$$;

-- Colonne calculée par la base, jamais écrite à la main. Elle évite de
-- recalculer le squelette de 2 327 lignes à chaque frappe.
ALTER TABLE mots
  ADD COLUMN IF NOT EXISTS squelette text
  GENERATED ALWAYS AS (arabizi_squelette(mot_arabizi)) STORED;

CREATE INDEX IF NOT EXISTS mots_squelette_idx ON mots (squelette text_pattern_ops);

CREATE OR REPLACE FUNCTION search_mots(q text)
RETURNS SETOF mots
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH n AS (
    SELECT
      unaccent(lower(coalesce(q, ''))) AS nq,
      arabizi_squelette(q)             AS sq
  ),
  candidats AS (
    SELECT
      m.*,
      CASE
        WHEN unaccent(lower(m.mot_arabizi)) = n.nq THEN 0   -- le mot, tel quel
        WHEN n.sq <> '' AND m.squelette = n.sq THEN 1       -- l'autre graphie
        WHEN unaccent(lower(m.mot_arabizi)) LIKE n.nq || '%' THEN 2
        ELSE 3                                              -- partiel, ou traduction
      END AS rang
    FROM mots m, n
    WHERE
      unaccent(lower(m.mot_arabizi)) ILIKE '%' || n.nq || '%'
      OR unaccent(lower(m.traduction_fr)) ILIKE '%' || n.nq || '%'
      OR unaccent(lower(coalesce(m.traduction_en, ''))) ILIKE '%' || n.nq || '%'
      OR (n.sq <> '' AND m.squelette = n.sq)
      OR (length(n.sq) >= 4 AND m.squelette LIKE '%' || n.sq || '%')
      -- Troncature : « acheter » retrouve « achète », « achetez », « acheté ».
      OR (length(n.nq) >= 5 AND unaccent(lower(m.traduction_fr)) ILIKE '%' || left(n.nq, length(n.nq) - 2) || '%')
      OR (length(n.nq) >= 5 AND unaccent(lower(m.mot_arabizi)) ILIKE '%' || left(n.nq, length(n.nq) - 2) || '%')
  ),
  meilleurs AS (
    SELECT DISTINCT ON (id) * FROM candidats ORDER BY id, rang
  )
  SELECT id, mot_arabizi, slug, traduction_fr, traduction_en, categorie,
         exemple_arabizi, exemple_fr, notes, source, verb_id, created_at, squelette
  FROM meilleurs
  ORDER BY rang, mot_arabizi
  LIMIT 60;
$$;

-- Le paramètre q est passé en argument, jamais concaténé dans du SQL
-- dynamique : aucune injection possible, et rien à échapper côté client.
--
-- Coût mesuré le 9 décembre 2026 : ~145 ms par appel sur 2 327 lignes. Ce
-- n'est pas le squelette qui coûte (il est stocké) mais les ILIKE '%…%' sur
-- unaccent(), à ~23 ms le parcours, répétés sur trois colonnes et leurs
-- variantes tronquées. idx_mots_search (GIN sur to_tsvector) ne sert PAS
-- cette fonction.
--
-- Pour descendre nettement : installer pg_trgm, envelopper unaccent() dans une
-- fonction déclarée IMMUTABLE, et poser des index GIN trigrammes sur les
-- expressions. Le wrapper est un mensonge assumé — unaccent dépend d'un
-- dictionnaire, en principe modifiable — donc à ne faire que si la latence
-- devient un vrai problème.
