-- Jeu de test de la recherche tolérante aux graphies (mission 18).
--
-- Vingt couples « ce qu'un visiteur taperait » → « ce qu'il doit trouver dans
-- les cinq premiers résultats ». Écrits à la main avant toute mesure, à partir
-- des deux conventions réellement présentes en base.
--
-- Usage : psql -f scripts/test-recherche.sql, ou coller dans l'éditeur SQL
-- Supabase. La dernière ligne donne le score.

WITH cas(saisie, attendu) AS (VALUES
  -- Chiffre ↔ lettre, dans les deux sens
  ('sbah',    'sba7'),
  ('sba7',    'sbah'),
  ('9ahwa',   'qahwa'),
  ('qahwa',   'qahwa'),
  ('kahwa',   'qahwa'),
  ('afak',    '3afak'),
  ('3afak',   '3afak'),
  ('7bel',    '7bel'),
  ('hbel',    '7bel'),
  ('za3fane', 'za3fane'),
  ('zaafane', 'za3fane'),
  ('m7ayyer', 'm7ayyer'),
  ('mhayyer', 'm7ayyer'),
  ('khobz',   'khobz'),
  ('5obz',    'khobz'),
  -- Côté français, avec et sans accent
  ('café',    'qahwa'),
  ('cafe',    'qahwa'),
  ('affamé',  'ji3an'),
  -- Troncature et pluriel
  ('acheter', 'nchri'),
  ('scorpion','3a9rab')
)
SELECT
  c.saisie,
  c.attendu,
  COALESCE(r.position::text, 'absent') AS position_dans_les_resultats,
  CASE WHEN r.position IS NOT NULL AND r.position <= 5 THEN 'ok' ELSE 'KO' END AS verdict
FROM cas c
LEFT JOIN LATERAL (
  SELECT position FROM (
    SELECT mot_arabizi, row_number() OVER () AS position
    FROM search_mots(c.saisie)
  ) s
  WHERE s.mot_arabizi = c.attendu
) r ON true
ORDER BY verdict, c.saisie;

-- Résultat du 9 décembre 2026 : 19 / 20, au-dessus du seuil fixé (18 / 20).
--
-- Le seul échec est « kahwa » → `qahwa`. Il est assumé : le squelette
-- rapproche les chiffres de leurs lettres, pas les lettres entre elles. Fondre
-- k et q reviendrait à confondre ك et ق, deux consonnes distinctes en arabe,
-- et ferait remonter des mots sans rapport (`kbir` pour `qbir`). Le jour où ce
-- cas devient gênant, la bonne réponse est une liste de variantes connues par
-- entrée, pas un assouplissement du squelette.
