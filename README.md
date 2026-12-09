# sahla.dz

> **La dardja, c'est sahla.** — Apprends l'arabe algérien comme on le parle vraiment.

Application web d'apprentissage de la dardja algérienne écrite en arabizi.

## Fonctionnalités

- **Dictionnaire** — 2 327 mots en arabizi avec traductions FR/EN, exemples interactifs et conjugaison intégrée
- **Conjugaison** — ~69 verbes × 3 temps (Passé / Présent / Impératif) × 8 pronoms
- **Grammaire** — ~41 règles organisées par thème
- **Dialogues** — ~137 phrases authentiques par thème (Salutations, Transport, Restaurant…)
- **Guide Arabizi** — Correspondance chiffres → lettres arabes (3=ع, 7=ح, 9=ق…)
- **InteractivePhrase** — Chaque mot d'un exemple est cliquable → définition en popover, utilisable au clavier
- **Recherche intelligente** — Insensible aux accents et à la casse, via la fonction Postgres `search_mots`

Les compteurs affichés dans l'application sont lus en base, pas écrits en dur :
les ordres de grandeur ci-dessus valent pour le dernier import.

## Stack

| Technologie | Rôle |
|-------------|------|
| Next.js 14 (App Router) | Framework |
| TypeScript (`strict`) | Langage |
| Tailwind CSS v3 | Styles |
| Supabase (PostgreSQL) | Base de données |
| Vercel | Déploiement |
| lucide-react | Icônes |

Dépendances applicatives : `@supabase/supabase-js`, `lucide-react`, `clsx`,
`tailwind-merge`. `xlsx` ne sert qu'au script d'import. Pas d'ORM, pas de
librairie de composants.

## Design

`tailwind.config.ts` est la **source de vérité unique** de la charte :
`app/globals.css` en dérive ses variables CSS via `theme()`, et le JSX n'utilise
que les classes générées (`text-sahla-primary`, `bg-sahla-bgAlt`…). Aucune
couleur n'est écrite en dur dans les composants.

| Token | Valeur | Usage |
|-------|--------|-------|
| `sahla-primary` | `#C17817` | Ambre — icônes, fonds, gros titres, texte sur fond sombre |
| `sahla-primaryDark` | `#A06412` | Ambre pour le **petit texte** sur fond clair (contraste AA) |
| `sahla-bg` | `#FBF7F0` | Fond chaud |
| `sahla-bgAlt` | `#F5EDE3` | Fond alternatif / bordures |
| `sahla-dark` | `#1A1A2E` | Texte principal / Hero |
| `sahla-olive` | `#2D6A4F` | Accent vert |
| `sahla-blue` | `#4A90B8` | Accent bleu méditerranéen |
| `sahla-blueDark` | `#3C7A9E` | Bleu sous texte blanc (contraste AA) |
| `sahla-textSecondary` | `#5F5F6E` | Texte secondaire |

Polices : **Outfit** (titres) · **DM Sans** (corps) · **JetBrains Mono** (arabizi, `font-arabizi`)

L'ambre `#C17817` ne donne que 3,52:1 sur blanc : il reste réservé aux icônes,
aux fonds, aux gros titres et au fond sombre. Pour du petit texte sur fond
clair, utiliser `primaryDark`. Voir [TECHNICAL.md](TECHNICAL.md#accessibilité).

## Accessibilité

L'interface vise **WCAG 2.1 niveau AA**. L'état de référence : `axe-core`
(règles `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) ne relève **aucune
violation** sur l'accueil, le dictionnaire, une fiche de mot, une page de verbe,
un thème de grammaire et le guide arabizi. Toute contribution doit conserver ce
résultat.

## Installation

```bash
npm install
```

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://ton-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=ta-clé-anon
SUPABASE_SERVICE_ROLE_KEY=ta-clé-service-role   # pour l'import uniquement
```

Les variables sont validées au démarrage (`lib/env.ts`) : si l'une manque, le
build s'arrête avec un message explicite plutôt que d'échouer plus loin.

## Commandes

```bash
npm run dev        # Serveur de développement
npm run build      # Build de production
npm run import     # Import Excel → Supabase
npm run inspect    # Inspecte les colonnes du fichier Excel
```

## Mise en place de la base

1. Exécute **tout** `scripts/supabase-schema.sql` dans l'éditeur SQL du
   dashboard Supabase : tables, index, RLS, **et la fonction `search_mots`**
   avec l'extension `unaccent`. Sans cette fonction, la recherche fonctionne
   mais retombe sur un repli `ilike`, sans l'insensibilité aux accents.
2. Place le fichier `dictionnaire_darija_arabizi.xlsx` à la racine.
3. Lance `npm run import`.

> Le build de production **interroge la base** : les compteurs de la page
> d'accueil et le sitemap sont lus en base. Si Supabase est injoignable, le
> build échoue au lieu d'afficher des chiffres faux.

## Structure

```
app/
├── page.tsx                    # Landing page (Server Component, revalidate 1 h)
├── error.tsx                   # Page d'erreur (boundary React)
├── not-found.tsx               # 404
├── dictionnaire/[slug]/        # Page détail mot
├── conjugaison/[verbId]/       # Tableau conjugaison
├── grammaire/[theme]/          # Règles par thème
├── dialogues/[theme]/          # Phrases par thème
├── guide-arabizi/              # Guide des chiffres arabizi
├── robots.ts · sitemap.ts      # Générés dynamiquement
└── globals.css

components/
├── sahla/                      # Composants métier
│   ├── InteractivePhrase.tsx   # Mots cliquables dans une phrase
│   ├── ConjugaisonTable.tsx    # Onglets 3 temps × 8 pronoms
│   └── ...
├── ui/                         # SearchBar, Badge, Breadcrumbs, ErrorNotice
└── layout/                     # Navbar, Footer, SectionHeader

hooks/                          # Couche data côté client
lib/
├── env.ts                      # Validation des variables d'environnement
├── validation.ts               # Normalisation des entrées externes
├── queries/                    # Accès aux données côté serveur
│   ├── mots.ts                 # Liste paginée et catégories du dictionnaire
│   ├── paginate.ts             # Contourne le plafond de 1 000 lignes PostgREST
│   ├── stats.ts                # Compteurs lus en base
│   └── unwrap.ts               # Remontée des erreurs Supabase
├── legal.ts                    # Données des pages légales (contact, hébergeur)
├── site.ts                     # Origine publique du site, source unique
├── supabase.ts · types.ts · utils.ts
scripts/                         # import-data.ts, inspect-excel.ts, supabase-schema.sql
```

## Déploiement Vercel

Renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` sur
**chaque** environnement utilisé (Production et Preview) : sans elles, le build
échoue. Les en-têtes de sécurité (CSP, HSTS, `X-Frame-Options`…) sont servis
depuis `next.config.js` ; `connect-src` se restreint automatiquement à l'origine
Supabase de l'environnement.

## Licence

Deux licences distinctes, et la distinction compte :

- **Le code** est sous [licence MIT](LICENSE).
- **Le contenu du dictionnaire** — lexique, traductions, exemples, grammaire,
  dialogues — est **tous droits réservés**. Voir [DATA-LICENSE.md](DATA-LICENSE.md).

Un dépôt ouvert ne rend pas ses données libres. Une partie des entrées provient
par ailleurs d'une méthode publiée : nous ne pouvons pas concéder sur elles des
droits que nous n'avons pas.
