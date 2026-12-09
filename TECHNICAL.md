# Architecture technique — sahla.dz

> Ce document est un complément au [README.md](README.md). Il s'adresse aux devs qui veulent comprendre comment le projet fonctionne sous le capot, et à ceux qui veulent expliquer les choix techniques à un public non-technique.

---

## Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Structure du projet](#structure-du-projet)
3. [Base de données (Supabase / PostgreSQL)](#base-de-données)
4. [Pipeline de données : Excel → Supabase](#pipeline-de-données)
5. [Routing & rendu (App Router)](#routing--rendu)
6. [Hooks — la couche data côté client](#hooks--la-couche-data-côté-client)
7. [Composants métier clés](#composants-métier-clés)
8. [Recherche intelligente](#recherche-intelligente)
9. [SEO & Metadata](#seo--metadata)
10. [Design system](#design-system)
11. [Accessibilité](#accessibilité)
12. [Sécurité](#sécurité)
13. [Gestion des erreurs](#gestion-des-erreurs)
14. [Vérifier en local sans Supabase](#vérifier-en-local-sans-supabase)
15. [Décisions techniques notables](#décisions-techniques-notables)
16. [Dette technique connue](#dette-technique-connue)

---

## Vue d'ensemble

Sahla est une application Next.js 14 (App Router) qui sert un dictionnaire de darija algérienne en arabizi. Les données vivent dans une base Supabase (PostgreSQL) et sont importées depuis un fichier Excel via un script TypeScript maison.

```
┌─────────────┐      ┌──────────────┐      ┌────────────────┐
│  Excel XLSX │─────▶│ import-data   │─────▶│   Supabase     │
│  4 feuilles │  tsx │ (batch 500)   │      │   PostgreSQL   │
└─────────────┘      └──────────────┘      └───────┬────────┘
                                                    │
                                        ┌───────────┴───────────┐
                                        │                       │
                                   Server Components      Client Hooks
                                   (generateMetadata,     (useMots, useMotSearch,
                                    generateStaticParams)  useMotLookup...)
                                        │                       │
                                        └───────────┬───────────┘
                                                    │
                                              ┌─────▼─────┐
                                              │  Next.js   │
                                              │  App Router│
                                              │  (Vercel)  │
                                              └────────────┘
```

**En une phrase pour un non-dev :** Les données du dictionnaire sont stockées dans un fichier Excel, un script les envoie dans une base de données en ligne, et le site web les affiche de manière interactive.

---

## Structure du projet

```
app/
├── layout.tsx                       # Layout racine (Navbar + Footer + fonts Google)
├── page.tsx                         # Landing page — Server Component async, revalidate 3600
├── error.tsx                        # Boundary d'erreur (bouton Réessayer, digest)
├── not-found.tsx                    # 404 avec champ de recherche
├── robots.ts                        # Génère robots.txt
├── sitemap.ts                       # Génère sitemap.xml dynamiquement depuis la BDD
├── globals.css                      # Styles globaux + classes utilitaires
│
├── dictionnaire/
│   ├── page.tsx                     # Liste paginée + recherche + filtres catégorie
│   └── [slug]/
│       ├── page.tsx                 # Server Component — metadata, fetch, layout
│       └── MotDetailClient.tsx      # Client Component — InteractivePhrase, conjugaison
│
├── conjugaison/
│   ├── page.tsx                     # Grille de tous les verbes
│   └── [verbId]/page.tsx            # Tableau de conjugaison 3 temps × 8 pronoms
│
├── grammaire/
│   ├── page.tsx                     # Liste des thèmes grammaticaux
│   └── [theme]/page.tsx             # Règles par thème (collapsible)
│
├── dialogues/
│   ├── page.tsx                     # Liste des thèmes de dialogues
│   └── [theme]/
│       ├── page.tsx                 # Server Component
│       └── DialoguesThemeClient.tsx  # Client Component (InteractivePhrase)
│
└── guide-arabizi/page.tsx           # Table de correspondance chiffres → lettres arabes

components/
├── sahla/                           # Composants métier (domaine)
│   ├── InteractivePhrase.tsx        # ⭐ Tokenizer + popover mot cliquable
│   ├── ConjugaisonTable.tsx         # Onglets Passé/Présent/Impératif
│   ├── DialoguePhrase.tsx           # Ligne de dialogue interactive
│   ├── GrammaireRule.tsx            # Règle dépliable
│   ├── MotCard.tsx                  # Carte de mot (grille dictionnaire)
│   ├── MotDuJour.tsx                # Widget "Mot du jour"
│   ├── StatsBar.tsx                 # Compteurs animés (2327 mots, 69 verbes...)
│   └── ArabiziGuide.tsx             # Mini-table arabizi
├── ui/                              # Composants génériques
│   ├── SearchBar.tsx                # Input recherche (label sr-only, role=search)
│   ├── Badge.tsx                    # Badge catégorie coloré
│   ├── ErrorNotice.tsx              # Encart d'erreur (role=alert)
│   └── Breadcrumbs.tsx              # Fil d'Ariane
└── layout/
    ├── Navbar.tsx                   # Header sticky + menu mobile
    └── Footer.tsx                   # Footer dark

hooks/                               # Couche data côté client
lib/
├── env.ts                           # Validation des variables d'environnement
├── validation.ts                    # Normalisation des entrées externes (?q=, ?categorie=)
├── queries/                         # Accès aux données côté serveur
│   ├── stats.ts                     # Compteurs de contenu lus en base
│   └── unwrap.ts                    # Remontée des erreurs Supabase
├── supabase.ts                      # Client unique
├── types.ts                         # Types du domaine + pronoms
└── utils.ts                         # cn, slugs, tokens, couleurs de catégorie
scripts/                             # Import Excel + schéma SQL
```

> Il n'y a pas de dossier `public/` ni `constants/` : ils ne contenaient que des
> restes de templates et ont été supprimés. Le projet n'utilise aucune librairie
> de composants (ni Radix, ni heroicons) : tout est écrit à la main sur Tailwind.

---

## Base de données

### Schéma

5 tables, toutes en lecture publique (RLS `SELECT` avec `USING (true)`).

```sql
mots            verbes              conjugaisons
┌────────────┐  ┌──────────────┐   ┌───────────────┐
│ id (PK)    │  │ id (PK)      │   │ id (PK)       │
│ mot_arabizi│  │ verb_id (UQ) │◄──│ verb_id (FK)  │
│ slug (UQ)  │  │ verbe_arabizi│   │ temps         │
│ traduction │  │ sens_fr      │   │ ana, nta, nti │
│ categorie  │  └──────────────┘   │ howa, hiya    │
│ exemple    │                     │ hna, ntouma   │
│ verb_id ───┼──────────────────▶  │ houma         │
│ created_at │                     │ UQ(verb_id,   │
└────────────┘                     │    temps)     │
                                   └───────────────┘

dialogues                grammaire
┌──────────────┐         ┌──────────────┐
│ id (PK)      │         │ id (PK)      │
│ dial_id (UQ) │         │ theme        │
│ theme        │         │ theme_slug   │
│ theme_slug   │         │ regle        │
│ sous_theme   │         │ explication  │
│ phrase_arabizi│        │ exemple      │
│ traduction_fr│         │ notes        │
│ mot_a_mot    │         └──────────────┘
│ contexte     │
└──────────────┘
```

### Index

| Index | Table | Type | But |
|-------|-------|------|-----|
| `idx_mots_slug` | mots | B-tree | Lookup rapide par slug (pages détail) |
| `idx_mots_categorie` | mots | B-tree | Filtre par catégorie |
| `idx_mots_verb_id` | mots | B-tree | Jointure mot ↔ verbe |
| `idx_mots_search` | mots | **GIN** | Full-text sur `mot_arabizi \|\| traduction_fr` — **inutilisé** (voir ci-dessous) |
| `idx_conj_verb` | conjugaisons | B-tree | Lookup conjugaisons par verbe |
| `idx_dial_theme` | dialogues | B-tree | Filtrage par thème |
| `idx_gram_theme` | grammaire | B-tree | Filtrage par thème |

> `idx_mots_search` n'est pas utilisé par la recherche actuelle, qui fait des
> comparaisons de sous-chaîne (`strpos`) et non du `to_tsvector`. Sur 2 327
> lignes le parcours séquentiel reste sous la milliseconde. Si le lexique
> grossit beaucoup, passer à `pg_trgm` — avec un wrapper `IMMUTABLE` autour de
> `unaccent()`, sans quoi l'expression n'est pas indexable.

### Fonction `search_mots`

```sql
CREATE OR REPLACE FUNCTION search_mots(q text)
RETURNS SETOF mots
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public, pg_catalog
```

Elle est appelée en RPC par `useMotSearch`. Trois points de conception :

- `unaccent(lower(...))` des deux côtés de la comparaison → « cafe » trouve
  « café », « HOPITAL » trouve « hôpital » ;
- `strpos()` et non `LIKE '%…%'` → la recherche est **littérale** : un terme
  contenant `%` ou `_` n'élargit pas la requête ;
- `q` est un **paramètre**, jamais concaténé dans du SQL dynamique.

Le classement met en tête la correspondance exacte sur l'arabizi, puis le début
de mot, puis la traduction exacte, puis le reste. Limite : 60 résultats.

**Cette fonction doit être exécutée à la main dans le dashboard Supabase.** Sans
elle, l'appel RPC échoue et le hook retombe sur son repli.

### Sécurité (RLS)

Phase 1 : lecture seule publique. Toutes les tables ont `ENABLE ROW LEVEL SECURITY` avec une policy unique :

```sql
CREATE POLICY "Public read" ON mots FOR SELECT USING (true);
```

Pas de policy `INSERT/UPDATE/DELETE` → l'écriture passe uniquement via la `SUPABASE_SERVICE_ROLE_KEY` dans le script d'import.

**Pour un non-dev :** La base de données est configurée pour que tout le monde puisse lire les données, mais personne ne peut les modifier depuis le site. Seul un script d'administration peut écrire dedans.

---

## Pipeline de données

### Source : fichier Excel (4 feuilles)

| Feuille | Lignes | Table cible | Clé d'upsert |
|---------|--------|-------------|---------------|
| Dictionnaire | ~2 327 | `mots` | `slug` |
| Conjugaison | ~207 | `verbes` + `conjugaisons` | `verb_id` / `verb_id,temps` |
| Grammaire | ~41 | `grammaire` | aucune (truncate + insert) |
| Dialogues | ~137 | `dialogues` | `dial_id` |

### Script d'import (`scripts/import-data.ts`)

```
npm run import   # → tsx scripts/import-data.ts
```

**Flux :**

1. Charge `.env.local` manuellement (pas de dotenv — parsing custom)
2. Lit le fichier Excel avec `xlsx`
3. Pour chaque feuille :
   - Parse les colonnes par leur nom exact (ex: `Mot (Arabizi)`, `Traduction (FR)`)
   - Transforme : slugification, normalisation, filtrage des lignes vides
   - Envoie en base par batch de 500 lignes
4. Stratégie d'écriture :
   - **Upsert** pour `mots`, `verbes`, `conjugaisons`, `dialogues` (ON CONFLICT sur clé unique)
   - **Truncate + Insert** pour `grammaire` (pas de clé naturelle stable)

### Gestion des slugs dupliqués

```typescript
const slugCount = new Map<string, number>();
// ...
const n = (slugCount.get(slug) ?? 0) + 1;
slugCount.set(slug, n);
if (n > 1) slug = `${slug}-${n}`;
```

Si deux mots arabizi produisent le même slug (ex: homophones), le second reçoit un suffixe `-2`. Garantit l'unicité des URLs.

**Pour un non-dev :** On prend un fichier Excel avec tout le contenu du dictionnaire, et un script le convertit automatiquement pour le mettre dans la base de données. Si deux mots ont le même nom, le script les différencie automatiquement.

---

## Routing & rendu

### Modèle hybride Server / Client

Le projet utilise le pattern **Server Component pour le layout + Client Component pour l'interactivité** :

```
/dictionnaire/[slug]/page.tsx         ← Server Component
  ├── generateMetadata()              ← SEO (titre, description, schema.org)
  ├── generateStaticParams()          ← 2 327 chemins, pré-rendus au build
  ├── fetchMotData()                  ← Requêtes Supabase (mot, prev/next, catégorie, conjugaison)
  └── <MotDetailClient />             ← Client Component (interactive)
        ├── useMotLookup()            ← Cache singleton en mémoire
        └── <InteractivePhrase />     ← Mots cliquables + popovers
```

### Patterns de rendu par page

| Page | Rendu | Data fetching | Justification |
|------|-------|---------------|---------------|
| `/` (Home) | **Serveur + ISR** | `getSahlaStats()`, `revalidate = 3600` | Compteurs lus en base, rafraîchis chaque heure ; le mot du jour reste client |
| `/dictionnaire` | **Serveur** (dynamique : lit `searchParams`) | `fetchMotsPage()`, `fetchCategories()` | Liste, filtres et pagination en liens réels dans le HTML ; seule la recherche instantanée est un îlot client |
| `/dictionnaire/[slug]` | **SSG + ISR** (`revalidate = 86400`) | Server fetch + client lookup | metadata serveur + interactivité |
| `/conjugaison` | **Serveur** + `force-dynamic` | Fetch direct Supabase | — |
| `/conjugaison/[verbId]` | **Serveur** + `force-dynamic` | Fetch direct Supabase | — |
| `/grammaire/[theme]` | **Serveur** + `force-dynamic` | Fetch direct Supabase | — |
| `/dialogues/[theme]` | **Serveur** + `force-dynamic` | Server fetch + client lookup | metadata + mots interactifs |
| `/guide-arabizi` | Statique | Aucun (données en dur) | Contenu fixe |

> **Mesuré, pas supposé.** Un `next build` du 8 décembre 2026 écrit **2 332
> fichiers HTML** dans `.next/server/app`, dont **2 327 fiches de mots**. Le
> build n'émet plus l'avertissement « Entire page /dictionnaire deopted into
> client-side rendering ».
>
> Ce n'était pas le cas avant le 8 décembre 2026 : `/dictionnaire/[slug]`
> portait `force-dynamic`, qui **annule** `generateStaticParams()`, et le build
> ne produisait que quatre fichiers HTML — les fiches n'existaient qu'en `.rsc`.
> Le tableau récapitulatif du build était trompeur sur ce point : il marquait
> déjà la route d'un `●` (SSG) et listait ses 2 327 chemins, parce qu'il affiche
> ce que renvoie `generateStaticParams()` sans tenir compte du `force-dynamic`.
> C'est le contenu de `.next/server/app` qui dit la vérité, pas ce tableau.
>
> Depuis le 9 décembre 2026, **plus aucune route ne porte `force-dynamic`** et
> le build écrit **2 434 fichiers HTML** : 2 327 fiches de mots, 69 verbes,
> 15 thèmes de grammaire, 15 de dialogues, plus les pages fixes.
> `/conjugaison`, `/grammaire` et `/dialogues` portaient le même piège que le
> dictionnaire : leurs sous-pages énuméraient leurs chemins par
> `generateStaticParams()`, que `force-dynamic` annulait.

### Metadata : `generateMetadata` et son piège

Les pages qui affichent des compteurs sont passées de `metadata` statique à
`generateMetadata` async. Une leçon apprise en route :

> **Une exception levée dans `generateMetadata` n'est pas captée par
> `app/error.tsx`.** Elle produit un 500 au corps vide, sans page lisible.

D'où deux variantes dans `lib/queries/stats.ts` :

| Fonction | Comportement en cas d'échec | Usage |
|----------|------------------------------|-------|
| `getSahlaStats()` | **lève** une erreur | corps des pages → `error.tsx` s'affiche |
| `getSahlaStatsForMetadata()` | renvoie `null` et logue | `generateMetadata` → la description perd ses chiffres, la page reste lisible |

Le contenu échoue franchement, la metadata dégrade. C'est délibéré.

### Navigation entre mots (prev/next)

La page détail d'un mot récupère les mots adjacents par ID :

```typescript
// Mot précédent
supabase.from('mots').select('slug, mot_arabizi')
  .lt('id', mot.id).order('id', { ascending: false }).limit(1)

// Mot suivant
supabase.from('mots').select('slug, mot_arabizi')
  .gt('id', mot.id).order('id', { ascending: true }).limit(1)
```

**Pour un non-dev :** Chaque page du dictionnaire est pré-générée pour être rapide à charger et bien référencée par Google. Les parties interactives (mots cliquables, recherche) s'activent côté navigateur.

---

## Hooks — la couche data côté client

Tous les hooks sont dans `hooks/` et utilisent le client Supabase directement. Ils sont découplés des composants et réutilisables (pensés pour un éventuel portage React Native).

### `useMotSearch` — Recherche avec debounce

```
Utilisateur tape → parseSearchQuery() → 300ms pause → RPC search_mots(q)
                                                            │
                                                            ▼ (si la RPC manque)
                                          2 × .ilike() séparés, puis fusion
```

- Le terme passe par `parseSearchQuery()` : caractères de contrôle retirés,
  espaces coupés, longueur plafonnée à 60
- Debounce de 300 ms via `setTimeout` dans un `useEffect`
- Chemin normal : RPC `search_mots(q)`, le terme part en **paramètre**
- Repli : **deux filtres `.ilike()` distincts** (`mot_arabizi`, puis
  `traduction_fr`), résultats dédoublonnés par `id`
- Limite : 60 résultats

> **Pourquoi pas `.or()`.** Le repli utilisait
> `.or('mot_arabizi.ilike.%<q>%,traduction_fr.ilike.%<q>%')`, construit par
> concaténation du terme venu de l'URL. PostgREST sépare les filtres d'un `or=`
> par des virgules : une virgule dans le terme modifiait donc la **structure**
> du filtre. Deux `.ilike()` séparés suppriment ce vecteur, le client Supabase
> encodant la valeur de chaque filtre.

### `useMotLookup` — Cache singleton

C'est le hook le plus technique du projet. Il résout un problème classique : éviter que N composants `InteractivePhrase` sur la même page déclenchent N fetches identiques.

```
Module-level (hors React) :
  let lookupCache: Map<string, Mot> | null = null;
  let loadingPromise: Promise<void> | null = null;

Premier composant qui appelle useMotLookup() :
  → loadLookup() : fetch ALL mots → construit Map<normalizedToken, Mot>
  → stocke dans lookupCache

Composants suivants :
  → lookupCache existe déjà → retour immédiat, 0 requête
```

- **1 seul fetch** pour toute la durée de vie de l'application
- Le cache est une `Map<string, Mot>` indexée par token normalisé
- `normalizeToken("kta3,") → "kta3"` — insensible à la ponctuation
- Pattern : **singleton au niveau module** + hook React pour le state
- En cas d'échec, la promesse est **libérée** : un échec n'est pas mis en cache
  pour toute la session, un remontage réessaie

> Limite réelle : ce hook veut charger tout le lexique côté client, mais son
> `select` n'a pas de `limit`, donc PostgREST en renvoie 1 000 sur 2 327
> (152 ko). Les mots au-delà ne sont jamais reconnus. C'est ce qui rend
> les popovers instantanés, mais le coût croît linéairement avec le lexique.

### `useRandomMot` — Mot du jour déterministe

```typescript
function getDayIndex(total: number): number {
  const seed = year * 10000 + month * 100 + day;  // ex: 20260323
  return seed % total;                              // ex: 20260323 % 2327 = 1289
}
```

- Tous les utilisateurs voient le même mot chaque jour
- Change à minuit (basé sur `new Date()` locale)
- Filtre : seuls les mots avec un `exemple_arabizi` sont éligibles
- Technique : `COUNT` exact → calcul offset → `range(index, index)`

### Résumé des hooks

| Hook | Requête | Cache | Erreur exposée | Utilisé par |
|------|---------|-------|----------------|-------------|
| `useMots` | Paginé + filtre catégorie | Non | oui | `/dictionnaire` |
| `useMotSearch` | RPC + repli `ilike` | Non | oui | `/dictionnaire` |
| `useMotLookup` | Fetch ALL mots (1×) | **Singleton** | oui | fiches, dialogues, mot du jour |
| `useRandomMot` | Count + range | Non | oui | `MotDuJour` |
| `useCategories` | Distinct catégorie | Non | oui | `/dictionnaire` |
| `useMotBySlug` | Single par slug | Non | — | **personne** |
| `useConjugaisons` | All verbes | Non | — | **personne** |
| `useConjugaison` | Verbe + conjugaisons | Non | — | **personne** |
| `useDialogues` | Filtré par theme_slug | Non | — | **personne** |
| `useGrammaire` | Filtré par theme_slug | Non | — | **personne** |

> **Cinq hooks ne sont importés nulle part.** Les pages correspondantes
> interrogent Supabase côté serveur en direct. Ils sont conservés parce qu'ils
> sont la base de la future couche services, mais c'est du code mort en l'état :
> à utiliser ou à supprimer, pas à laisser indéfiniment.

**Pour un non-dev :** Les hooks sont des "robinets de données" réutilisables. Chaque hook sait comment aller chercher un type de données précis (un mot, une liste, un résultat de recherche). Le plus malin est le cache de lookup : au lieu de demander 100 fois "c'est quoi ce mot ?", il charge tout le dictionnaire une seule fois et répond instantanément ensuite.

---

## Composants métier clés

### `InteractivePhrase` — le coeur de l'app

C'est le composant qui rend chaque mot d'une phrase cliquable.

**Pipeline :**

```
"Ana n7eb el 9ahwa"
       │
       ▼ tokenize()
["Ana", " ", "n7eb", " ", "el", " ", "9ahwa"]
       │
       ▼ pour chaque token
       │
       ├── isWord("Ana") → true  → lookupMot("ana") → { mot_arabizi: "ana", ... } → <button>
       ├── isWord(" ")   → false → <span> (espace)
       ├── isWord("n7eb")→ true  → lookupMot("n7eb") → { ... } → <button>
       └── isWord("el")  → true  → lookupMot("el")   → null → <span> (mot inconnu)
```

**Tokenizer :**

```typescript
// Regex qui sépare : mots (avec accents) | ponctuation | espaces
phrase.match(/[a-zA-Z0-9éàèùâêîôûëïüæœ']+|[^\sa-zA-Z0-9éàèùâêîôûëïüæœ']+|\s+/g)
```

- Supporte les caractères accentués français dans les exemples
- Préserve les espaces et la ponctuation comme tokens séparés
- Les chiffres (3, 7, 9...) font partie des mots — essentiel pour l'arabizi

**Popover :** écrit à la main (aucune dépendance), positionné en absolu **sous le
mot cliqué** et ramené dans la fenêtre s'il dépasserait à droite
(`computePosition()` compare le rectangle du mot à celui du conteneur ; la
largeur du popover et la marge sont des constantes nommées). Il contient le mot
en arabizi, le badge de catégorie, les traductions FR/EN et le lien vers la
fiche.

**Fermeture :** clic extérieur (`mousedown` sur `document`) **ou** touche Échap,
qui rend le focus au mot déclencheur.

**Accessibilité :** chaque mot est un `<button>` portant `aria-haspopup`,
`aria-expanded` et `aria-controls` ; le popover est un `role="dialog"` nommé qui
reçoit le focus à l'ouverture. Un bouton de fermeture en `sr-only` sert les
lecteurs d'écran sans touche Échap.

> Le conteneur est un `<span>`, pas un `<div>` : le composant est rendu à
> l'intérieur de `<p>`, où un `<div>` serait du HTML invalide.

### `ConjugaisonTable` — Onglets de conjugaison

- Onglets Passé / Présent / Impératif gérés par un simple `useState` — **pas de
  Radix** ni d'autre librairie (une version antérieure de ce document
  l'affirmait à tort)
- Motif ARIA complet : `role="tablist"` / `tab` / `tabpanel`, `aria-selected`,
  et `tabIndex` sur le seul onglet actif
- Chaque onglet est coloré via `conj-passe`, `conj-present`, `conj-imperatif` ;
  les fonds d'en-tête à texte blanc utilisent les variantes foncées
  (`sahla-olive`, `sahla-blueDark`, `sahla-primaryDark`) pour le contraste
- 8 pronoms dans l'ordre : ana, nta, nti, howa, hiya, hna, ntouma, houma
- Labels trilingues : `أنا — ana (je)` (arabe + arabizi + français)
- Les pronoms sont des `<th scope="row">` et chaque tableau porte une légende
  `sr-only`

**Pour un non-dev :** Quand on lit une phrase d'exemple, chaque mot est comme un lien : on clique dessus et une bulle apparaît avec sa définition. C'est la fonctionnalité centrale de l'app — elle transforme chaque phrase en mini-leçon interactive.

---

## Recherche intelligente

### Côté PostgreSQL

La fonction `search_mots(q)` (voir [Base de données](#base-de-données)) applique
`unaccent(lower(...))` des deux côtés de la comparaison et utilise `strpos()`
pour une recherche littérale. Elle est dans `scripts/supabase-schema.sql` et
**doit être exécutée à la main** dans le dashboard Supabase.

### Côté client

```
[SearchBar]  (label sr-only, role="search")
    │ onChange
    ▼
[useMotSearch]
    │ parseSearchQuery() puis debounce 300 ms
    ▼
supabase.rpc('search_mots', { q })
    │
    ├── Succès → résultats affichés
    │
    └── Échec (RPC absente) → repli :
        .ilike('mot_arabizi', '%terme%')   ─┐
        .ilike('traduction_fr', '%terme%') ─┴→ fusion, dédoublonnage par id
```

Les deux chemins traitent le terme comme une **valeur**, jamais comme un
fragment de requête. Une erreur du repli est affichée à l'utilisateur
(`ErrorNotice`) au lieu d'être tue.

### Ce que la recherche ne fait pas

Pas de stemming, pas de tolérance aux fautes, pas de pondération par fréquence.
« achète » ne trouve pas « acheter ». La configuration `simple` est volontaire :
l'arabizi n'est pas du français, et un stemmer français ferait plus de dégâts
que de bien sur `9ahwa` ou `kta3`.

## SEO & Metadata

### Metadata dynamique par page

Chaque page `/dictionnaire/[slug]` génère :

```typescript
{
  title: "kta3 — couper",
  description: "Apprends le mot kta3 en darija algérienne. couper. Exemple : ...",
  openGraph: { title, description },
  // Schema.org DefinedTerm
  "script:ld+json": {
    "@type": "DefinedTerm",
    "name": "kta3",
    "description": "couper",
    "inDefinedTermSet": "https://sahla.app/dictionnaire"
  }
}
```

### Sitemap dynamique (`app/sitemap.ts`)

Génère un sitemap XML complet depuis la base :

```
Priority 1.0  → /
Priority 0.9  → /dictionnaire
Priority 0.8  → /conjugaison, /grammaire, /dialogues
Priority 0.7  → /dictionnaire/[slug], /guide-arabizi
Priority 0.6  → /conjugaison/[verbId], /grammaire/[theme], /dialogues/[theme]
```

Toutes les requêtes sont parallélisées via `Promise.all`, et chaque résultat
passe par `unwrap()` : si Supabase renvoie une erreur, la génération du sitemap
échoue bruyamment au lieu de publier un sitemap amputé.

`lastModified` vient de `mots.created_at` quand la colonne est renseignée,
sinon de la date du build.

### Metadata de la page d'accueil

`app/page.tsx` expose un `generateMetadata()` qui injecte les compteurs réels
dans le titre et la description. Ce code tourne **hors** du périmètre
d'`app/error.tsx` : une exception y produit un HTTP 500 au corps vide, pas la
page d'erreur. C'est pour ça qu'il appelle `getSahlaStatsForMetadata()`
(tolérante) et non `getSahlaStats()` (qui lève). Voir
[Gestion des erreurs](#gestion-des-erreurs).

### robots.txt

```
User-agent: *
Allow: /
Sitemap: https://sahla.app/sitemap.xml
```

**Pour un non-dev :** Chaque page du dictionnaire a un titre et une description uniques pour Google. Un fichier sitemap liste automatiquement toutes les pages du site (une par mot, une par verbe, une par thème) pour que les moteurs de recherche les trouvent. Le nombre de pages n'est pas écrit en dur : il suit la base.

---

## Design system

### Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `sahla-primary` | `#C17817` | Ambre — icônes, fonds, grands titres |
| `sahla-primaryDark` | `#A06412` | Ambre foncé — **texte courant et liens** |
| `sahla-bg` | `#FBF7F0` | Fond principal — beige chaud |
| `sahla-bgAlt` | `#F5EDE3` | Fond alternatif, bordures |
| `sahla-dark` | `#1A1A2E` | Texte principal, hero, footer |
| `sahla-text` | `#1A1A2E` | Alias sémantique de `dark` pour le texte |
| `sahla-textSecondary` | `#5F5F6E` | Texte secondaire (6,1:1 sur `bg`) |
| `sahla-olive` | `#2D6A4F` | Accent vert |
| `sahla-blue` | `#4A90B8` | Accent bleu méditerranéen (fonds, icônes) |
| `sahla-blueDark` | `#3C7A9E` | Bleu foncé — texte sur fond clair |
| `conj-passe` | `#E8F0E5` | Fond onglet Passé (vert clair) |
| `conj-present` | `#E5EEF5` | Fond onglet Présent (bleu clair) |
| `conj-imperatif` | `#F5EDE3` | Fond onglet Impératif (beige) |

`tailwind.config.ts` est la **source de vérité unique**. `app/globals.css` dérive
ses variables CSS de ces valeurs via `theme()`, et le JSX n'utilise que les
classes générées (`text-sahla-primaryDark`, `bg-sahla-bgAlt`…) — jamais de hex
en dur.

### La règle de contraste

`sahla-primary` (`#C17817`) sur `#FFFFFF` donne **3,52:1**. C'est sous le
minimum WCAG AA de 4,5:1 pour du texte normal. Conséquence pratique :

| Usage | Token à utiliser |
|-------|------------------|
| Texte courant, liens, labels | `sahla-primaryDark` (4,8:1) |
| Icônes, fonds, bordures | `sahla-primary` |
| Titres ≥ 24 px ou ≥ 19 px gras | `sahla-primary` accepté (seuil 3:1) |

Même logique pour `sahla-blue` → `sahla-blueDark` sur fond clair.

### Typographie

| Classe | Police | Usage |
|--------|--------|-------|
| `font-sans` | DM Sans | Corps de texte |
| `font-display` | Outfit | Titres, logo, headings |
| `font-mono` | JetBrains Mono | IDs de verbes, code |
| `font-arabizi` | JetBrains Mono | Mots en arabizi (alias sémantique) |

### Couleurs de badges par catégorie

La base compte **26 catégories**. `CATEGORY_COLORS` n'en connaît que 21, dont
plusieurs qui n'existent pas en base :

```
salutations → green    famille    → pink     nourriture → yellow
verbe(s)    → blue     adjectif(s)→ purple   corps      → red
transport   → cyan     chiffres   → orange   temps      → indigo
maison      → amber    travail    → slate    éducation  → teal
couleurs    → rose     animaux    → lime     santé      → red
religion    → emerald  expressions→ violet
```

Les variantes (`verbe`/`verbes`, `education`/`éducation`, `sante`/`santé`,
`chiffres`/`nombres`) pointent vers la même couleur, parce que les données
d'import ne sont pas normalisées. La map vit dans `lib/utils.ts`
(`getCategoryColor()`), pas dans un dossier `constants/`.

Catégorie inconnue → `gray-100`. Chaque couple est en `-100` / `-800`, ce qui
garantit le contraste AA sans vérification au cas par cas.

### Classes utilitaires custom

| Classe | Rôle |
|--------|------|
| `.max-container` | `max-width` + centrage horizontal |
| `.padding-container` | Padding horizontal responsive |
| `.word-interactive` | Style des mots cliquables (underline dotted) |

**Pour un non-dev :** Le site utilise une palette de couleurs chaudes inspirée du Maghreb (beige, ambre, vert olive). Chaque catégorie de mots a sa propre couleur pour la repérer visuellement. Trois polices de caractères sont utilisées : une pour les titres, une pour le texte courant, et une à chasse fixe pour les identifiants techniques.

---

## Accessibilité

Cible : **WCAG 2.1 niveau AA**. L'état de référence est **0 violation axe-core**
sur les six pages principales (`/`, `/dictionnaire`, `/dictionnaire/[slug]`,
`/conjugaison`, `/grammaire`, `/dialogues`).

### Ce qui a été corrigé

| Problème | Correction |
|----------|------------|
| Contraste ambre insuffisant | Tokens `primaryDark` / `blueDark` pour le texte |
| Champs de recherche sans nom | `<label class="sr-only">` + `role="search"` |
| Onglets de conjugaison non annoncés | Pattern ARIA `tablist` / `tab` / `tabpanel` |
| Mots cliquables sans état | `aria-haspopup="dialog"` + `aria-expanded` |
| Popover non fermable au clavier | `Escape` ferme et restaure le focus |
| Tableaux sans en-tête de ligne | `<th scope="row">` + `<caption class="sr-only">` |
| Filtres de catégorie muets | `aria-pressed` sur chaque bouton |
| Chargements silencieux | `role="status"` / `aria-live="polite"` |

### Vérifier

```bash
npm run build && npm start
# dans un autre terminal, axe-core installé hors du projet :
node /chemin/vers/axe-runner.js http://localhost:3000
```

axe-core n'est **pas** une dépendance du projet : l'installer dans
`package.json` ajouterait un paquet lourd pour un usage ponctuel. On l'installe
dans un dossier à part et on l'appelle via Playwright (pré-installé sur les
environnements de dev cloud).

### Ce qu'axe ne voit pas

axe détecte environ un tiers des critères WCAG. Restent à vérifier à la main :
l'ordre de tabulation réel, la pertinence des textes alternatifs, la cohérence
des titres, et le rendu sous lecteur d'écran. Aucune de ces vérifications n'a
été faite avec un lecteur d'écran réel (VoiceOver / NVDA) — c'est une dette
assumée, listée plus bas.

**Pour un non-dev :** le site est utilisable au clavier seul et lisible par les
logiciels qui lisent l'écran à voix haute. Un outil automatique ne trouve plus
aucun défaut, mais un test avec une vraie personne malvoyante reste à faire.

---

## Sécurité

L'app est **lecture seule et sans authentification** : pas de compte, pas de
formulaire qui écrit, pas de session, pas de cookie. Ça supprime d'office une
bonne partie de l'OWASP Top 10 (contrôle d'accès cassé, fixation de session,
CSRF). Ce qui reste :

### Entrées externes

Deux seulement : le terme de recherche et le paramètre `?categorie=`. Les deux
passent par `lib/validation.ts` :

```typescript
parseSearchQuery(raw)   // retire les caractères de contrôle, trim, max 60 car.
parseCategorie(raw)     // idem, max 40 car.
toLiteralIlikePattern() // retire % et _ pour une recherche littérale
```

La catégorie est ensuite **confrontée à la liste réelle** des catégories en
base : une valeur inconnue est écartée, pas renvoyée au client.

### Injection

| Vecteur | Statut |
|---------|--------|
| SQL | Pas de SQL concaténé. `search_mots($1)` est paramétrée, `.ilike()` passe la valeur hors requête |
| Filtres PostgREST | `.or()` **n'est plus utilisé** : sa syntaxe est une chaîne où une virgule injectée change le filtre |
| XSS | Aucun `dangerouslySetInnerHTML`. React échappe tout par défaut |
| Prototype pollution | Aucun merge d'objet venant de l'extérieur |

### Secrets

| Variable | Exposée au client | Pourquoi |
|----------|-------------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | oui | nécessaire au client navigateur |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | oui | clé **anon**, conçue pour ça |

Il n'y a **aucune `service_role` key** dans le code ni dans le bundle. La clé
anon ne donne accès qu'à ce que les politiques RLS autorisent : `SELECT USING
(true)` sur les tables publiques, aucune politique d'écriture. Le script
d'import, lui, lit `.env.local` en local et n'est jamais déployé.

`lib/env.ts` valide les variables au démarrage et échoue avec un message
actionnable plutôt que de laisser passer un `undefined` jusqu'au premier appel
réseau.

### En-têtes

`next.config.js` sert sur toutes les routes :

| En-tête | Valeur |
|---------|--------|
| `Content-Security-Policy` | `default-src 'self'`, `connect-src` limité à l'origine Supabase, `frame-ancestors 'none'`, `object-src 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | caméra, micro, géoloc désactivés |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` |

**Le compromis assumé :** `script-src` autorise `'unsafe-inline'`. Next injecte
des scripts inline pour l'hydratation ; une CSP à base de nonce demanderait un
middleware qui réécrit l'en-tête à chaque requête, donc du rendu dynamique sur
des pages aujourd'hui statiques. `'unsafe-eval'` n'est présent qu'en dev.
`connect-src` reste verrouillé sur Supabase, donc un script injecté ne peut pas
exfiltrer vers un domaine tiers.

**Resserré le 9 décembre 2026 :** `font-src` passe de `https://fonts.gstatic.com`
à `'self'`, et `style-src` perd `https://fonts.googleapis.com`. Les polices sont
désormais téléchargées au build par `next/font/google` et servies depuis le
site. Vérifié au navigateur : le seul hôte externe contacté lors d'une visite
est Supabase.

### Ce qui n'est pas fait

Pas de rate limiting général : il n'y a qu'un endpoint d'écriture,
`POST /api/erreurs`, qui ne touche aucune donnée — il écrit dans les journaux.
Il porte ses propres garde-fous (corps plafonné à 4 ko, champs tronqués,
20 signalements journalisés par minute et par instance) pour qu'un envoi en
boucle ne noie pas les journaux. Les lectures, elles,
passent par le CDN Vercel ou directement par Supabase, qui applique ses propres
quotas. À revoir le jour où une route d'écriture apparaît.

**Pour un non-dev :** le site ne fait que lire des données publiques. Il n'y a
pas de compte, donc rien à voler. Les clés présentes dans le code sont des clés
publiques prévues pour ça, et la base n'autorise que la lecture.

---

## Gestion des erreurs

### Le principe

Une requête qui échoue ne doit **jamais** se traduire par une page vide ou une
liste à zéro élément. Soit on affiche l'erreur, soit on la fait remonter.

### Côté serveur : `unwrap()`

```typescript
// lib/queries/unwrap.ts
export function unwrap<T>(operation: string, result: PostgrestResponse<T>): T {
  if (result.error) {
    throw new Error(`${operation} — échec de la requête : ${result.error.message}`);
  }
  return result.data;
}
```

Les 20 appels Supabase dans `app/` passent par là. L'exception remonte jusqu'à
`app/error.tsx`, qui affiche « Ma khdemtch — ça n'a pas marché » avec un bouton
pour réessayer.

### L'exception : `generateMetadata`

`app/error.tsx` **ne couvre pas** `generateMetadata()`. Une exception levée là
produit un HTTP 500 au corps vide — l'utilisateur voit une page blanche.

| Fonction | Comportement | Usage |
|----------|--------------|-------|
| `getSahlaStats()` | lève | corps de page |
| `getSahlaStatsForMetadata()` | renvoie `null`, log serveur | `generateMetadata` |

Les metadata tombent alors sur des valeurs par défaut sans compteurs, et le
corps de page lève à son tour — l'utilisateur obtient la vraie page d'erreur.

### Côté client : `error` exposé par les hooks

`useMotSearch` et les hooks de liste exposent un champ `error`. La page
l'affiche via `components/ui/ErrorNotice.tsx` (`role="alert"`), au lieu de
montrer « aucun résultat » alors que la requête a échoué.

### Les frontières

| Fichier | Rôle |
|---------|------|
| `app/error.tsx` | exception non rattrapée dans un segment |
| `app/not-found.tsx` | `notFound()` ou URL inconnue — « Makanch — introuvable » |
| `components/ui/ErrorNotice.tsx` | erreur partielle, en place dans la page |

**Pour un non-dev :** si la base de données ne répond pas, le site le dit
clairement en darija au lieu d'afficher une page vide qui ferait croire que le
dictionnaire est vide.

---

## Vérifier en local sans Supabase

Le build de production **interroge la base** (`generateStaticParams`,
`sitemap.ts`, compteurs de la page d'accueil). Sans `.env.local` valide,
`npm run build` échoue — c'est voulu, un build silencieusement vide serait pire.

Pour tester le comportement sans accès à la vraie base, deux approches ont
servi :

### 1. Serveur REST bouchon

Un petit serveur Node qui répond aux routes PostgREST utilisées
(`/rest/v1/mots`, `/rest/v1/verbes`, `/rest/v1/rpc/search_mots`…) avec des
fixtures JSON, puis :

```bash
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=fake npm run build
```

Utile pour vérifier qu'une erreur produit bien la page d'erreur : il suffit de
faire répondre le bouchon en 500.

### 2. PostgreSQL jetable

Pour tester `search_mots()` elle-même (accents, jokers `%`, ordre de
pertinence), un cluster PostgreSQL 16 local, la fonction chargée depuis
`scripts/supabase-schema.sql`, quelques lignes de fixtures. C'est comme ça que
le bug des jokers a été trouvé : `LIKE '%…%'` traitait `%` saisi par
l'utilisateur comme un joker et renvoyait tout le lexique. D'où le passage à
`strpos()`.

### Piège : le serveur fantôme

`npm start` qui échoue en `EADDRINUSE` laisse l'ancien build répondre sur le
port. On teste alors la version précédente sans le savoir. Avant chaque
relance :

```bash
pkill -f "next start"; pkill -f "next-server"
```

---

## Décisions techniques notables

### 1. Arabizi-friendly slugs

Le slugifier conserve les chiffres, essentiels en arabizi :

```
"kta3 9ahwa"  → "kta3-9ahwa"     ✅ (chiffres préservés)
"3omri"       → "3omri"           ✅ (le 3 = ع)
```

Un slugifier classique supprimerait les chiffres et casserait le sens.

### 2. Pas de ORM, pas d'abstraction — Supabase JS direct

Toutes les requêtes utilisent le client `@supabase/supabase-js` directement dans les hooks et les Server Components. Pas de couche d'abstraction, pas de repository pattern. Pour une app read-only avec des requêtes simples, c'est le bon choix.

### 3. Client Supabase unique

```typescript
// lib/supabase.ts
export const supabase = createClient(url, anonKey);
```

Un seul client instancié au niveau module, importé partout. Supabase JS gère le pooling en interne.

### 4. Grammaire : truncate + insert (pas d'upsert)

La table `grammaire` n'a pas de clé naturelle unique stable (un thème peut avoir plusieurs règles avec le même texte). Le script d'import fait un `DELETE WHERE id != 0` puis ré-insère tout. C'est safe car la table est petite (41 lignes).

### 5. Gestion d'env custom dans le script d'import

Le script d'import parse `.env.local` manuellement au lieu d'utiliser `dotenv` :

```typescript
function loadEnv() {
  const content = fs.readFileSync('.env.local', 'utf-8');
  for (const line of content.split('\n')) {
    const idx = line.indexOf('=');
    process.env[key] = val;
  }
}
```

Zéro dépendance supplémentaire pour un script CLI one-shot.

### 6. Pronoms darija avec labels trilingues

```typescript
export const PRONOM_LABELS: Record<Pronom, string> = {
  ana:    'أنا — ana (je)',
  nta:    'أنت — nta (tu masc.)',
  hna:    'حنا — 7na (nous)',
  // ...
};
```

Chaque pronom est affiché en arabe + arabizi + français. Le `7` dans `7na` (nous) est cohérent avec le système arabizi.

### 7. `force-dynamic` sur les fiches — corrigé le 8 décembre 2026

```typescript
// avant
export const dynamic = 'force-dynamic';
// après
export const revalidate = 86400;
export const dynamicParams = true;
```

`force-dynamic` était posé sur sept routes pour garantir des données fraîches.
**Mais `force-dynamic` et `generateStaticParams()` sont incompatibles** : le
second devenait du code mort, et aucune fiche n'était pré-rendue.

Une version antérieure de ce document affirmait que Next « pré-rend les pages au
build mais les revalide à chaque visite ». C'était faux.

Coût réel, à l'époque, par affichage d'une fiche : les 4 comptages de
`getSahlaStats()` pour les metadata du layout, plus le mot, le précédent, le
suivant, la catégorie, et deux requêtes de plus si le mot est un verbe. Soit
**une dizaine d'allers-retours Supabase et une invocation serverless par vue**,
sans cache, pour un contenu qui change une fois par import. Un passage complet
de Googlebot représentait ~23 000 requêtes à la base.

Les fiches sont désormais pré-rendues et revalidées une fois par jour ;
`dynamicParams` laisse servir un mot ajouté après le build. Les quatre routes
d'index (`/conjugaison`, `/grammaire`, `/dialogues`) portent encore
`force-dynamic` : même raisonnement à leur appliquer.

### 8. `unwrap()` plutôt que `data ?? []`

Supabase JS ne lève pas : il renvoie `{ data: null, error }`. Le réflexe
`const mots = data ?? []` transforme donc une panne de base en « dictionnaire
vide ». `unwrap(operation, result)` lève avec le nom de l'opération dans le
message, et la page d'erreur prend le relais. Voir
[Gestion des erreurs](#gestion-des-erreurs).

### 9. RPC d'abord, `ilike` en repli — jamais `.or()`

`useMotSearch` appelle `search_mots()` et, en cas d'échec (fonction non encore
créée dans le dashboard), retombe sur **deux** requêtes `.ilike()` fusionnées
par `Map<number, Mot>`. Le filtre `.or()` de PostgREST a été retiré : sa
syntaxe est une chaîne (`"col.ilike.%x%,col2.ilike.%x%"`) où une virgule dans
le terme saisi change le filtre. Deux requêtes coûtent un aller-retour de plus
et ferment le problème.

### 10. Les tokens Tailwind comme source de vérité unique

`tailwind.config.ts` définit la palette ; `globals.css` en dérive ses variables
via `theme()`. Aucun hex en dur dans le JSX. La conséquence utile : corriger un
contraste insuffisant se fait en un endroit.

### 11. Pas de librairie de composants

Ni Radix, ni shadcn, ni Headless UI. Les quatre composants d'UI
(`Badge`, `Breadcrumbs`, `ErrorNotice`, `SearchBar`) et le popover
d'`InteractivePhrase` sont écrits à la main. Le coût : implémenter les patterns
ARIA soi-même (`tablist`, `dialog`, gestion du focus). Le gain : aucune
dépendance d'UI, aucun style à surcharger. Pour une surface de cette taille le
calcul tient ; il ne tiendrait plus avec des menus, des combobox et des
modales empilées.

---

## Dette technique connue

Rien ici n'empêche l'app de tourner. C'est la liste de ce qu'un repreneur
découvrirait et qu'il valait mieux écrire que laisser trouver.

### Architecture

| Point | Détail |
|-------|--------|
| Pas de couche services | Les Server Components appellent Supabase directement. `lib/queries/` ne contient que `stats.ts` et `unwrap.ts`. Une couche `services/` deviendrait utile le jour où une même requête sert à deux pages |
| Pas de structure par feature | Organisation par type (`components/`, `hooks/`, `lib/`) et non par domaine (`features/dictionnaire/`…). Tenable à cette taille |
| Pas de DTO | Les lignes de base sont passées telles quelles aux composants. Sans écriture ni champ sensible, l'impact est nul aujourd'hui |

### Code mort

Cinq hooks ne sont importés nulle part : `useMotBySlug`, `useConjugaison`,
`useConjugaisons`, `useDialogues`, `useGrammaire`. Les pages correspondantes
sont des Server Components qui requêtent directement. À supprimer, ou à garder
si une version client de ces pages est prévue — mais alors le noter ici.

### Composants

| Point | Détail |
|-------|--------|
| `InteractivePhrase` | 201 lignes, au-dessus d'un budget raisonnable de ~150. Le calcul de position (`computePosition`) pourrait sortir dans un hook |

### Données

| Point | Détail |
|-------|--------|
| Catégories à deux taxonomies | La même colonne mélange la nature du mot (`Verbes`, `Adjectifs`, `Pronoms`) et le champ sémantique (`Nourriture`, `Corps`, `Religion`). Un adjectif de la santé ne peut être rangé que dans l'un des deux |
| `useMotLookup` tronqué à 1 000 lignes | Le `select` n'a pas de `limit`, donc PostgREST applique son plafond par défaut : **1 000 lignes sur 2 327** (152 ko). Les mots d'`id` au-delà ne sont jamais soulignés dans les phrases d'exemple |
| `idx_mots_search` inutilisé | Index GIN créé pour une recherche `to_tsvector` qui n'est plus celle utilisée. Il coûte de l'espace et du temps d'écriture pour rien |
| `useRandomMot` non déterministe | `.range(index, index)` sans `.order()` : PostgreSQL ne garantit alors aucun ordre, donc le « mot du jour » peut changer d'un appel à l'autre le même jour |
| Pas d'ESLint | `package.json` déclare `"lint": "next lint"` mais le dépôt n'a **ni dépendance `eslint` ni fichier de configuration** : la commande ouvre un assistant interactif au lieu de vérifier quoi que ce soit |
| Pas de cache client | Pas de TanStack Query ni de SWR : chaque navigation client refait ses requêtes. Perceptible seulement sur une connexion lente |

### Tests

Aucun test automatisé dans le dépôt : pas de Jest, pas de Vitest, pas de suite
Playwright versionnée. Les vérifications ont été faites à la main
(`tsc --noEmit`, `next build`, Playwright et axe-core lancés hors projet, un
PostgreSQL jetable pour `search_mots`). C'est la dette la plus coûteuse de la
liste : aucune régression n'est détectée automatiquement.

### Accessibilité

Aucun test avec un lecteur d'écran réel. axe-core est à 0 violation, ce qui
couvre environ un tiers des critères WCAG.

### Déploiement

Deux actions ne peuvent être faites que depuis les dashboards :

1. renseigner `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   dans l'environnement **Preview** de Vercel, pas seulement Production ;
2. épingler les fonctions sur une région européenne : elles tournent en `iad1`
   (Washington) alors que la base est en `eu-west-3` (Paris).

`search_mots()` **est** déployée en base et répond (vérifié le 8 décembre).
Le domaine servi est devenu la source unique via `lib/site.ts`, et `master` a
été remis à niveau puis déployé en production le 8 décembre : ces actions-là
sont faites.

---

## Pour aller plus loin

| Sujet | Fichier(s) |
|-------|-----------|
| Schéma SQL complet | `scripts/supabase-schema.sql` |
| Script d'import | `scripts/import-data.ts` |
| Types TypeScript | `lib/types.ts` |
| Client Supabase | `lib/supabase.ts` |
| Utilitaires (slug, tokens) | `lib/utils.ts` |
| Config Tailwind | `tailwind.config.ts` |
| Sitemap dynamique | `app/sitemap.ts` |

## Publicité (AdSense) — inerte par défaut

Tout le dispositif est piloté par une seule variable, `NEXT_PUBLIC_ADSENSE_CLIENT`,
validée par `/^ca-pub-\d{16}$/` dans `lib/pub.ts`. Tant qu'elle est absente ou mal
formée, `PUB_ACTIVE` est faux et il ne se passe **rien** : pas de bandeau, pas de
lecture du stockage local, pas de script Google, pas d'emplacement affiché, `/ads.txt`
répond 404, et la CSP reste fermée aux domaines publicitaires.

La règle de validation est écrite deux fois : dans `lib/pub.ts` et dans
`next.config.js`. Ce n'est pas un oubli — `next.config.js` est du CommonJS chargé
avant la compilation TypeScript et ne peut pas importer le module. Si la forme de
l'identifiant change, les deux doivent changer ensemble.

### Le consentement conditionne le chargement, pas seulement l'affichage

`ScriptsPub` ne rend le `<script>` AdSense que si l'état vaut `accepte`. Refuser
n'est donc pas une préférence enregistrée pendant que les traceurs partent quand
même : c'est l'absence de toute requête vers Google. C'est ce qui rend le bandeau
sincère, et c'est la seule lecture défendable du RGPD.

Les deux boutons du bandeau ont volontairement le même poids visuel : la CNIL
sanctionne les bandeaux où refuser est plus difficile qu'accepter.

### Mesuré le 9 décembre 2026

| État | Hôtes externes contactés | Bandeau | Emplacement |
|---|---|---|---|
| Inerte (build de production) | `uabzgxtsorqmfkbitqyv.supabase.co` seul | absent | absent |
| Actif, avant réponse | aucun domaine Google | présent | absent |
| Actif, après « Refuser » | aucun domaine Google | disparaît | absent |
| Actif, après « Accepter » | `googlesyndication.com` | disparaît | affiché |

`/ads.txt` : 404 en inerte, 200 avec la ligne `google.com, pub-…, DIRECT,
f08c47fec0942fa0` en actif.

### Ce qui reste à faire avant de diffuser réellement

Google exige un CMP **certifié par lui** pour le trafic européen. Le bandeau écrit
ici est juridiquement correct mais n'est pas certifié. À l'acceptation du compte,
activer « Privacy & messaging » dans la console AdSense ; le bandeau maison s'efface
alors de lui-même (il suffira de ne pas le monter).
