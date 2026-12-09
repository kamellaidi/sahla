# Textes de diffusion — Sahla

Ecrits pour etre postes tels quels, par toi. Rien n'est publie automatiquement.

Faits verifies au 9 decembre 2026, a reverifier avant de poster si du temps passe :
- 2 327 mots, 26 categories
- 2 434 pages, gratuit, sans publicite, sans compte, sans traceur publicitaire
- https://sahla-dz.vercel.app/

Regle commune : un lien, une phrase sur ce que c'est, et dire que c'est toi qui l'as
fait. Ne pas ecrire comme une annonce. Les communautes reperent la promotion en une
ligne et la sanctionnent plus durement que la maladresse.

---

## 1. Reddit — r/algeria (en anglais, la langue dominante du sub)

Titre :
  I built a free darija dictionary that works with the way we actually type (3, 7, 9)

Corps :
  I got tired of not finding words because everyone spells them differently — sba7 or
  sbah, qahwa or 9ahwa. So I built a dictionary that treats those as the same word.
  2 327 entries, French and English translations, 26 categories.

  It's free, no ads, no account, no tracking. I'm not selling anything.

  https://sahla-dz.vercel.app/

  Two things I know are imperfect and would rather hear about now: some entries lean
  Algiers-side, and a few translations probably deserve a better equivalent. If you
  spot one, tell me and I'll fix it.

Note : poster en journee heure algerienne. Repondre a tous les commentaires, y compris
les critiques — c'est ce qui fait tenir le post.

---

## 2. Reddit — r/learnarabic ou r/arabs (angle apprenant)

Titre :
  Free Algerian darija dictionary — searchable with arabizi (3afak / afak both work)

Corps :
  Most Arabic resources cover MSA or Levantine. Algerian darija is poorly served, and
  what exists usually assumes one transcription convention, which breaks as soon as you
  type the word the way you'd text it.

  I built this: 2 327 entries, French and English, search that normalises 3 / 7 / 9 / 5 / 8
  so you find the word whichever way you spell it.

  https://sahla-dz.vercel.app/

  Free, no account, no ads.

---

## 3. Facebook — groupes de darija / d'Algeriens a l'etranger (en francais)

  Bonjour tout le monde,

  J'ai fait un dictionnaire de darija algerienne en ligne, gratuit. 2 327 mots, avec la
  traduction en francais et en anglais.

  La raison : je ne trouvais jamais les mots, parce que chacun ecrit a sa facon. Sur
  Sahla, « sbah » et « sba7 » donnent le meme resultat, « 9ahwa » et « qahwa » aussi.

  https://sahla-dz.vercel.app/

  Pas de pub, pas de compte a creer. Si vous voyez un mot mal traduit ou qui manque,
  dites-le moi, je corrige.

Note : les groupes Facebook sont souvent le meilleur rendement pour ce projet, parce que
le public est exactement le bon. Mais lire les regles du groupe avant : beaucoup
interdisent les liens au premier post.

---

## 4. LinkedIn (angle fabrication, pas angle produit)

  J'ai mis en ligne Sahla, un dictionnaire de darija algerienne : 2 327 mots, gratuit.

  Le probleme que je voulais resoudre n'est pas le manque de mots, c'est la recherche.
  La darija s'ecrit en caracteres latins avec des chiffres pour les sons que le latin
  n'a pas — 3 pour ع, 7 pour ح, 9 pour ق — et personne n'ecrit pareil. Un dictionnaire
  classique ne trouve rien.

  La solution : ramener chaque graphie a une forme commune avant de comparer. « sba7 »,
  « sbah », « s7ab » tombent sur la meme entree. Teste sur 20 cas : 19 trouvent le bon
  mot.

  https://sahla-dz.vercel.app/

  Next.js, Supabase, heberge sur Vercel.

---

## 5. Hacker News — Show HN

A ne faire que si tu es pret a repondre pendant deux heures. Un Show HN sans reponses
de l'auteur tombe.

Titre :
  Show HN: Sahla – a darija dictionary with transcription-tolerant search

Corps :
  Algerian darija is written in Latin script with digits standing in for Arabic
  consonants (3 = ع, 7 = ح, 9 = ق), and there is no agreed convention. The same word
  gets spelled four ways, so exact-match search is useless.

  Sahla normalises each spelling to a skeleton before comparing: digits map to their
  letter equivalents, doubled letters collapse, diacritics are stripped. The skeleton is
  a stored generated column in Postgres, indexed, so it costs nothing at query time.
  Ranking is explicit: exact match, then alternate spelling of the same word, then
  prefix, then the rest. 19/20 on the test set.

  The one case it deliberately fails: kahwa does not find qahwa. Merging k and q would
  conflate two distinct Arabic consonants and pollute other searches.

  2 327 entries, free, no ads, no account.
  https://sahla-dz.vercel.app/

---

## Ce qu'il ne faut pas faire

- Poster les cinq le meme jour. Un par jour, en commencant par Facebook ou Reddit.
- Gonfler les chiffres. 2 327 est verifiable en trois clics ; un chiffre faux coute la
  credibilite de tout le reste.
- Promettre l'exhaustivite. Le dictionnaire penche vers une region et il manque des mots.
  Le dire d'avance desarme la critique et fait venir les corrections.
