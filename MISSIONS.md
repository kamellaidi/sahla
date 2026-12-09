# Dernières missions avant la mise en production

> Établi le 8 décembre 2026 par un panel de six experts (plateforme/SRE, SEO
> technique, droit du numérique, linguistique maghrébine, design produit
> mobile, acquisition/social), chacun ayant inspecté le dépôt. Les chiffres de
> ce document ont été relevés sur la base Supabase réelle et sur un `next build`
> du jour. Aucun n'est estimé.
>
> Trois utilisateurs tests (débutante francophone, locuteur passif de la
> diaspora, professeure de darija) ont commencé leur session sur l'application
> réellement lancée avec ses données ; elle a été interrompue par une limite
> d'usage et reste à terminer. **La partie « utilisateurs » de ce plan est donc
> incomplète** — voir la dernière section.

## État des lieux chiffré

| | |
|---|---|
| Mots | **2 327** |
| Verbes / conjugaisons | 69 / **203** (donc tous les verbes ne sont pas complets sur 3 temps) |
| Règles de grammaire | 41 |
| Lignes de dialogues | 137 |
| Catégories | 26 |
| Déploiements en production | deux, de mars 2026, depuis `master` ; la production est restée figée 11 commits en arrière |
| Domaine attaché | `sahla-dz.vercel.app` ; le code écrit `https://sahla.app` |
| Pages HTML pré-rendues au build | **1** (l'accueil) |
| Tests automatisés | aucun |
| Analytics, monitoring, pages légales | aucun |

---

## P0 — bloque la mise en ligne

### 1. Régler la provenance des 597 entrées marquées « Assimil »
**Qui** : le propriétaire. **Effort** : S si la réponse est simple, L s'il faut nettoyer.

La colonne `source` de la table `mots` donne : **1 730 entrées `Manuel`** et
**597 entrées `Assimil`** — et ces 597 sont exactement la catégorie `Lexique`.
Assimil est un éditeur commercial.

Un mot et sa traduction n'appartiennent à personne. Mais une **compilation** est
protégée deux fois : par le droit d'auteur sur les choix de sélection et sur les
phrases d'exemple, et par le **droit sui generis du producteur de base de
données** (art. L.341-1 CPI), qui interdit l'extraction d'une partie
substantielle d'une base, *même sans originalité*. 597 entrées sur 2 327, c'est
substantiel.

Aucune page légale ne rattrape ça. Il faut choisir : retirer ces entrées,
les réécrire intégralement à partir de zéro, ou obtenir une autorisation écrite.
C'est la seule mission du plan qui peut obliger à retirer le site après coup.

### 2. Faire pointer le site vers le domaine qui le sert
**Qui** : le dev ; le choix du domaine au propriétaire. **Effort** : S.

`https://sahla.app` est écrit en dur dans `app/sitemap.ts:5`, `app/robots.ts:9`,
`app/layout.tsx:22` (`metadataBase`) et `app/dictionnaire/[slug]/page.tsx:43`
(JSON-LD). Ce domaine n'est pas acheté. Le seul hôte servi est
`sahla-dz.vercel.app`.

Conséquence : `robots.txt` annoncerait un sitemap sur un domaine qui ne répond
pas, et le sitemap listerait 2 327 URL non résolvables — Google rejette le
sitemap en bloc, zéro page indexée. Si le domaine appartient à un tiers, le
JSON-LD désigne *son* site comme source canonique du contenu.

Une seule source d'origine (`lib/site.ts` alimenté par une variable
d'environnement). Critère : `grep -rn "sahla.app" app lib components` ne renvoie
rien.

### 3. Publier les mentions légales et la politique de confidentialité
**Qui** : le propriétaire rédige, le dev intègre. **Effort** : S.

Obligatoire (LCEN art. 6-III) pour tout site accessible au public, même gratuit
et non commercial. Aujourd'hui : aucune page légale, aucun moyen de contact dans
tout le code, et un pied de page qui affiche « © Sahla. Tous droits réservés. »
sans dire qui est Sahla.

Le point utile : en tant que personne physique éditant à titre non
professionnel, tu n'es **pas** obligé de publier ton nom et ton adresse. Tu peux
ne publier que l'identité et l'adresse de l'hébergeur (Vercel), à condition
d'avoir communiqué tes éléments à cet hébergeur — ce qui est le cas dès que ton
compte est à ton nom. Il faut en revanche un e-mail de contact actif.

Pour la confidentialité : il n'y a ni compte, ni cookie, ni traceur (vérifié :
aucune occurrence de `document.cookie`, `localStorage`, `gtag`, `analytics` dans
tout le dépôt). **Donc pas de bannière cookies.** Mais il y a bien des IP
traitées, et par **trois** destinataires, pas un : Vercel, Supabase — que le
navigateur appelle directement depuis les hooks client — et Google pour les
polices. Un modèle copié sur internet serait faux dans les deux sens.

### 4. Remettre la production à jour, et vérifier le retour arrière
**Qui** : le propriétaire (action dashboard) + le dev. **Effort** : S.

**Fait le 8 décembre** : `master` a été remis à niveau (11 commits) et Vercel a
déployé en production.

Correction d'une erreur d'une version antérieure de ce document, qui affirmait
qu'aucun déploiement n'avait jamais ciblé la production : il y en avait deux,
datant de mars 2026, également depuis `master`. La production existait donc,
mais elle était restée 11 commits en arrière, et `e0eaadd` reste un candidat
valable au retour arrière.

Ce qui reste : il n'y a pas de `vercel.json`, donc toute la configuration vit
dans l'UI et n'est pas reproductible. Et **les fonctions tournent en `iad1`
(Washington) alors que la base Supabase est en `eu-west-3` (Paris)** : chaque
requête de rendu traverse l'Atlantique deux fois, ce qui pèse directement sur
le TTFB des sept routes en `force-dynamic`. À épingler sur une région
européenne.

Critère restant : un `rollback` a été exécuté pour de vrai puis re-promu, et la
région des fonctions est choisie explicitement.

### 5. Traiter la base comme une dépendance de build
**Qui** : le propriétaire (plan Supabase) + le dev. **Effort** : M.

L'accueil, `/dictionnaire`, `/robots.txt` et `/sitemap.xml` sont générés au
build, et toutes leurs requêtes passent par `unwrap()`, qui **lève**.
Conséquence : si le projet Supabase est en pause — et le plan gratuit met en
pause après inactivité, ce qu'un site sans trafic est par définition — le
`next build` échoue et **on ne peut plus déployer du tout**, pas même un
correctif.

Décider le mécanisme anti-pause (plan payant, ou ping programmé) et l'écrire.

### 6. Réconcilier les deux conventions de transcription
**Qui** : le dev, sur arbitrage du propriétaire. **Effort** : S à M.

C'est le défaut qui ruine le plus vite la crédibilité d'un dictionnaire, et il
est visible sur un seul écran. Vérifié en base :

- Le lexique contient **`sbah` et `sba7` comme deux entrées distinctes**.
- Le dictionnaire écrit `sbah el khir`, `sbah el nour`, `tsbah 3la khir` ;
  les dialogues écrivent `sba7 el khir`, `sba7 en-nour`, `tsba7 3la khir`.
  Les mêmes expressions, deux orthographes, deux tables.
- **29 % des mots** (682 / 2 327) emploient des chiffres, contre **66 % des
  lignes de dialogue** (91 / 137) : les deux tables ne suivent pas la même
  convention.
- **53 paires d'entrées** sont le même mot sous deux graphies.
- La page `/guide-arabizi` se contredit elle-même : `ALPHABET_TABLE` donne
  `h → ه / ح` quand `ARABIZI_TABLE` donne `7 → ح`. Elle écrit `2ana` quand
  `PRONOM_LABELS` écrit `ana`.
- Elle fusionne aussi `t → ت / ط`, `d → د / ض`, `s → س / ص` sans le signaler :
  quatre paires de phonèmes distincts réduites à un caractère, sous un titre
  « Alphabet complet ». Le système n'est pas bijectif et la page laisse croire
  le contraire.

Effet de bord technique : `InteractivePhrase` ne lie les mots que par
correspondance exacte après normalisation, donc `sba7` dans un dialogue ne
pointera jamais vers `sbah el khir` du lexique.

### 7. Déclarer de quelle darija on parle
**Qui** : le propriétaire (contenu), le dev (page). **Effort** : M.

Aucune colonne de région ou de variété n'existe sur aucune des cinq tables.
L'accueil promet pourtant « comme on le parle vraiment » et les dialogues des
« phrases authentiques ». Or `ki rak` / `wach rak`, le traitement du ق et du ج
varient d'une ville à l'autre, et le lexique mélange visiblement les graphies
(`qahwa` et `9ehwa` coexistent comme deux entrées pour « café »).

Une page « À propos / méthodologie » qui nomme la variété de référence, dit que
les variantes régionales ne sont pas couvertes, et énonce le périmètre réel :
3 temps en conjugaison (passé, présent, impératif), pas de futur, pas de
négation, pas de participe.

### 8. Fabriquer l'aperçu de partage, et régler les comptes sociaux fantômes
**Qui** : le dev pour l'image, le propriétaire pour les comptes. **Effort** : M.

Il n'y a pas de dossier `public/`, aucun fichier `opengraph-image`, et aucune
clé `images` dans les metadata — alors que `app/layout.tsx:28` déclare
`twitter: { card: 'summary_large_image' }`. Une carte « grande image » sans
image. Tout partage sur WhatsApp, Messenger, X ou Discord sort en lien nu, et le
lien partagé est le premier canal d'acquisition réaliste de ce produit.

Pire : `components/layout/Footer.tsx:43` lie `https://instagram.com/sahladz` et
`app/layout.tsx:30` attribue les cartes à `@sahladz`, deux comptes qui
n'existent pas. Soit un lien mort sur les 2 327 pages, soit — si les pseudos
sont déjà pris — le site envoie son audience à un homonyme et lui crédite ses
cartes. **Les pseudos sont à réserver avant la mise en ligne, pas après.**

### 9. Émettre le JSON-LD dans une vraie balise `<script>`
**Qui** : le dev. **Effort** : S.

`app/dictionnaire/[slug]/page.tsx:38` place le balisage dans
`other: { 'script:ld+json': … }`. Le champ `other` de l'API Metadata de Next ne
produit que des `<meta name="…">`. Vérifié sur le HTML servi : **zéro**
occurrence de `application/ld+json`, et une balise `<meta name="script:ld+json">`
à la place. C'est le seul balisage structuré du dépôt, et il est intégralement
inopérant.

`DefinedTerm` est le bon type, mais incomplet (pas de `DefinedTermSet`, pas
d'`inLanguage`, pas d'`url`), et le `BreadcrumbList` manque alors que le fil
d'Ariane est déjà affiché.

**Fait le 9 décembre.** Le JSON-LD est rendu dans la page, dans un vrai
`<script type="application/ld+json">`, et complété : `DefinedTermSet` nommé,
`inLanguage: ar-DZ`, `url` canonique, `alternateName` quand la traduction
anglaise existe. Vérifié dans le HTML servi. Le `BreadcrumbList` reste à
faire.

---

## P1 — bloque la diffusion à un public

### 10. Rendre `/dictionnaire` indexable et sortir les fiches de `force-dynamic`
**Qui** : le dev. **Effort** : M.

Deux faits mesurés sur le build du jour :

- `.next/server/app` ne contient que **quatre fichiers HTML** (accueil,
  `/dictionnaire`, `/guide-arabizi`, 404). Les 2 327 fiches ne produisent que
  des `.rsc`, **aucun HTML** — et le tableau du build est trompeur sur ce point :
  il les marque `●` (SSG) parce qu'il liste ce que renvoie
  `generateStaticParams()` sans tenir compte du `force-dynamic` qui l'annule.
  `force-dynamic` est
  posé sur sept routes et **annule** `generateStaticParams()`, qui est donc du
  code mort. Chaque affichage de fiche coûte une dizaine d'allers-retours
  Supabase et une invocation serverless, sans cache. Un crawl complet de
  Googlebot, c'est ~23 000 requêtes à la base pour un contenu qui change une
  fois par import.
- Le build avertit : « Entire page /dictionnaire deopted into client-side
  rendering ». `app/dictionnaire/page.tsx` est `'use client'`, donc (a) elle ne
  peut pas exporter de `metadata` et hérite du titre de l'accueil — titre et
  description dupliqués entre les deux pages les plus importantes du site ; (b)
  `curl` sur `/dictionnaire` renvoie **0 lien** vers les fiches. La seule porte
  d'entrée vers les 2 327 pages est le sitemap.

Scinder en page serveur (liste, pagination en vraies URL, liens dans le HTML)
plus un îlot client pour la seule recherche.

**Fait le 8 décembre.** `/dictionnaire` est un Server Component ; la liste, les
26 filtres de catégorie et la pagination sont des `<Link>` dans le HTML. Seule
la recherche instantanée reste cliente, dans `DictionnaireSearch`. Les fiches
sont passées de `force-dynamic` à `revalidate = 86400` + `dynamicParams`.
Mesuré sur le build : **2 332 fichiers HTML** contre 4 auparavant, dont les
2 327 fiches ; `/dictionnaire` sert 24 liens de fiches et 26 liens de catégorie
là où il en servait 0 ; l'avertissement « deopted into client-side rendering »
a disparu ; la page a enfin son propre titre. Un bug trouvé en chemin : la
barre de filtres n'affichait que **10 catégories sur 26**, le `select` des
catégories butant lui aussi sur le plafond PostgREST de 1 000 lignes.

### 11. Déclarer les canonicals
**Qui** : le dev. **Effort** : S.

Aucune page ne déclarait d'URL canonique (`grep` sur `canonical|alternates` :
zéro). Or chacune des 2 327 fiches génère des liens
`/dictionnaire?categorie=…` depuis le fil d'Ariane et la sidebar, et
`robots.ts` autorise tout. On fabriquait des dizaines d'URL paramétrées servant
le même HTML et le même titre, sans rien pour les regrouper.

**Partiellement fait le 8 décembre** : les fiches, `/dictionnaire` et ses URL
paramétrées déclarent leur canonique, et `?q=` passe en `noindex, follow` —
une page de résultats de recherche n'a pas à être indexée. Restent les pages
légales (déjà canoniques), l'accueil, `/conjugaison`, `/grammaire`,
`/dialogues` et leurs sous-pages.

### 12. Corriger les trois défauts de données vérifiés
**Qui** : le dev. **Effort** : S chacun.

- `hooks/useMotLookup.ts` fait un `select` **sans `limit`** : PostgREST applique
  son plafond et renvoie **1 000 lignes sur 2 327** (152 ko). Les mots au-delà
  ne sont **jamais** soulignés dans les phrases d'exemple. Le hook est par
  ailleurs appelé inconditionnellement, donc le lexique part aussi sur les
  fiches sans exemple.
- `hooks/useRandomMot.ts` fait `.range(index, index)` **sans `.order()`** :
  sans `ORDER BY`, PostgreSQL ne garantit aucun ordre, donc le « mot du jour »
  peut changer d'un appel à l'autre le même jour. Et `getDayIndex` calcule
  `YYYYMMDD % total`, donc les jours consécutifs tirent des lignes
  consécutives : c'est un balayage, pas un tirage.
- `CATEGORY_COLORS` (`lib/utils.ts`) ne connaît que 21 clés et en manque 10 des
  26 réelles : `Lexique` (597 mots), `Argot` (139), `Lieux` (63), `Émotions`
  (49), `Sport` (47), `Nature` (44), `Vêtements` (36), `Pronoms` (30),
  `Proverbes` (30), `Utilitaire` (29). Soit **1 064 mots sur 2 327 (46 %) avec
  un badge gris** au lieu de leur couleur.

**Fait le 9 décembre.** Les trois sont corrigés — et deux étaient plus graves
que décrit ici :

- `useMotLookup` paginé (fait le 8 décembre, mission 2).
- `useRandomMot` : `.order('id')` ajouté, et `getDayIndex` passe la date dans
  un mélangeur entier avant le modulo. Les jours consécutifs ne piochent plus
  des lignes voisines : 341 mots distincts sur 365 jours simulés.
- Couleurs de badge : **le constat « 46 % de badges gris » était faux, et
  optimiste.** Aucune couleur ne fonctionnait, nulle part. Deux causes
  cumulées. `lib/` ne figurait pas dans le `content` de Tailwind, donc aucune
  des classes construites dans `CATEGORY_COLORS` n'était générée — vérifié
  dans le CSS compilé : zéro occurrence. Et `Badge.tsx`, qui rend la pastille
  partout, n'appelait même pas `getCategoryColor()`. Les trois sont corrigés,
  les 26 catégories ont leur couleur, contraste AA vérifié par axe.

### 13. Installer une remontée d'erreurs et une surveillance
**Qui** : le dev + le propriétaire (comptes tiers). **Effort** : M.

La seule trace d'une panne est un `console.error`. Personne n'est prévenu, les
logs runtime ne sont pas conservés durablement sur le plan gratuit, et il n'y a
aucune route de santé à sonder. Or `unwrap()` transforme toute indisponibilité
de la base en page d'erreur sur **toutes** les pages dynamiques : le jour où
Supabase ne répond plus, le propriétaire l'apprendra par un utilisateur.

Critère : une erreur provoquée volontairement arrive dans l'outil de suivi avec
sa stack et déclenche une notification en moins de 10 minutes.

**Partiellement fait le 9 décembre.** Les erreurs du navigateur étaient le trou
réel : celles du serveur figuraient déjà dans les journaux Vercel, les autres
nulle part. `app/error.tsx` et un nouveau `app/global-error.tsx` les envoient à
`POST /api/erreurs`, qui les journalise côté serveur — donc dans Vercel, où
elles sont interrogeables. Vérifié de bout en bout.

Pas de service tiers, et c'est délibéré : la CSP interdit les scripts
extérieurs (`script-src 'self'`), donc Sentry ou équivalent demanderait de
l'assouplir **et** d'ajouter un destinataire à la politique de confidentialité
publiée la veille.

**Ce qui manque encore, et qui demande un compte** : la notification. Personne
n'est prévenu ; il faut aller lire les journaux. Le plan gratuit de Vercel ne
les conserve pas durablement. Reste aussi à faire : une route de santé à
sonder.

### 14. Brancher une mesure avant le premier post
**Qui** : le dev. **Effort** : S.

Sans analytics ni Search Console, le premier post ne produit aucune information
et toutes les décisions de canal se prendront à l'intuition.

Contrainte du code à connaître : la CSP fixe `script-src 'self' 'unsafe-inline'`,
ce qui **bloque tout script d'analytics tiers** (Plausible, GA, Umami) sans
modifier l'en-tête. Vercel Web Analytics se sert depuis `/_vercel/insights/`,
même origine, et passe telle quelle.

Côté droit, le choix de l'outil décide à lui seul de la bannière : GA4 n'entre
pas dans l'exemption CNIL et **imposerait** une bannière sur tout le site ; une
solution sans cookie s'en passe. C'est donc un arbitrage juridique autant que
technique.

### 15. Rapatrier les polices Google en local
**Qui** : le dev. **Effort** : S.

`app/globals.css:1` charge trois familles par `@import url('https://fonts.googleapis.com/…')`.
Trois effets cumulés : chaque visiteur envoie son IP à Google aux États-Unis
sans l'avoir voulu (c'est ce qui a valu une condamnation à un éditeur allemand
en 2022) ; cela ajoute un sous-traitant entier à la politique de
confidentialité ; et cela sérialise DNS + connexion + CSS tiers avant tout
rendu de texte. Les trois polices sont sous licence libre, l'auto-hébergement
est expressément autorisé.

Passer par `next/font/google`, puis resserrer `style-src` et `font-src` (qui,
au passage, ne contient pas `'self'` aujourd'hui).

**Fait le 9 décembre.** Les trois familles passent par `next/font/google` :
12 fichiers `.woff2` servis depuis le site, plus aucune URL Google dans le CSS
compilé. `font-src` passe à `'self'`, `style-src` perd googleapis. Google est
retiré de la liste des sous-traitants de la politique de confidentialité, qui
dit désormais ce qui est vrai. Vérifié au navigateur : le seul hôte externe
contacté pendant une visite est Supabase.

### 16. Mettre une CI minimale et épingler Node
**Qui** : le dev. **Effort** : M.

Le seul garde-fou est le build Vercel, et il est plus faible qu'il n'y paraît :
`package.json` déclare `"lint": "next lint"` mais le dépôt n'a **ni dépendance
`eslint` ni fichier de configuration** — vérifié, la commande ouvre un
assistant interactif au lieu de vérifier quoi que ce soit. Il ne reste que
`tsc`. Il n'y a par ailleurs ni `engines` ni `packageManager` : la version de
Node du build est celle que Vercel choisit, et elle change sans prévenir, sur
un `next@14.0.1` de novembre 2023. GitHub signale 61 vulnérabilités Dependabot
sur la branche par défaut.

### 17. Mettre l'état de la liste dans l'URL
**Qui** : le dev. **Effort** : S.

Dans `app/dictionnaire/page.tsx`, `page`, `categorieActive` et `query` sont du
`useState` pur ; `?q=` et `?categorie=` sont lus une fois au montage et jamais
réécrits. Un visiteur qui parcourt la page 7, ouvre un mot et fait « retour »
retombe sur la page 1 sans filtre, et une recherche ne peut pas être partagée —
alors que le partage est le seul canal d'acquisition prévu.

### 18. Rendre la recherche tolérante aux graphies
**Qui** : le dev. **Effort** : L.

`search_mots()` **est** déployée et répond (vérifié), mais c'est une
correspondance de sous-chaîne littérale. Constaté en base : « café » existe sous
`qahwa` et `9ehwa`, et `search_mots('9ahwa')` — une voyelle de différence —
renvoie **zéro résultat**. `search_mots('kahwa')` aussi. Le repli `ilike` ne
cherche même pas `traduction_en`.

L'état vide dit « vérifie l'orthographe arabizi » : c'est renvoyer l'utilisateur
à une norme qui n'existe pas. C'est, pour un dictionnaire arabizi, le problème
central et pas un détail.

Méthode : écrire **à la main, avant de coder**, une liste de 20 couples
(graphie qu'un utilisateur taperait → mot attendu), et viser 18 sur 20 dans les
cinq premiers résultats. Puis proposer des mots proches quand il n'y a aucun
résultat exact.

**Fait le 9 décembre : 19 / 20.** Le jeu de test est versionné dans
`scripts/test-recherche.sql`, rejouable.

Principe retenu : ne pas toucher aux données. Une fonction `arabizi_squelette()`
ramène les deux conventions à une forme commune (7→h, 9→q, 3 et 2→a, 5→kh,
8→gh, lettres doublées réduites, liaisons supprimées), et `search_mots()`
compare aussi ces squelettes. Le squelette de chaque mot est une colonne
calculée par la base et indexée, pour ne pas le recalculer à chaque frappe.
L'ordre des résultats est explicite : mot exact, puis autre graphie du même
mot, puis début de mot, puis le reste.

`search_mots('9ahwa')` renvoie bien `qahwa`, et `sbah` trouve `sba7` comme
l'inverse. Le seul échec restant est `kahwa` → `qahwa` : le squelette
rapproche les chiffres de leurs lettres, pas les lettres entre elles, et
fondre k et q confondrait ك et ق. C'est un choix, pas un oubli.

Deux choses restent : la suggestion de mots proches quand il n'y a aucun
résultat, et la latence — ~145 ms par appel, dominés non par le squelette mais
par les `ILIKE '%…%'` sur `unaccent()`. Le levier est `pg_trgm`, disponible
mais non installée sur le projet.

### 19. Donner une issue à la fiche mot sur un téléphone
**Qui** : le dev. **Effort** : M.

`Navbar.tsx` masque les cinq liens de section **et** le champ de recherche sous
1024 px. Un visiteur arrivé de WhatsApp sur une fiche voit donc : le logo, un
hamburger, le mot, sa traduction. Si le mot n'a pas de catégorie, la sidebar
disparaît aussi et la page se réduit à un fil d'Ariane, un titre et un
prev/next — lui-même ordonné par `id`, c'est-à-dire par ordre des lignes du
fichier Excel : « Suivant » renvoie un mot sans rapport.

Aucun lien vers `/grammaire`, `/dialogues` ou `/guide-arabizi` dans le corps de
page, alors qu'un mot contenant `3`, `7` ou `9` appelle précisément le guide.

### 20. Corriger le popover sur 360 px
**Qui** : le dev. **Effort** : M.

La fonction phare de la fiche est celle qui tient le moins sur petit écran.
`computePosition` recadre horizontalement mais **jamais verticalement** : `top`
vaut toujours `triggerBox.bottom`, donc un mot cliqué en bas d'écran ouvre une
carte de 256 px hors du champ visible. Le déclencheur est un `<button>` inline
sans padding ni hauteur minimale : la cible tactile d'un mot de deux caractères
est très en dessous des 44 px recommandés. Et le seul bouton de fermeture est
en `sr-only` — aucune affordance visible au doigt.

---

## P2 — ensuite

### 21. Toucher un public : le plan, et pourquoi pas de bot Grok maintenant

**La position du panel sur les bots Grok autonomes est négative à ce stade, et
argumentée.** Trois raisons tirées du dépôt, pas de principe :

1. **Le modèle n'apporte rien au contenu.** Ce qu'un bot publierait utilement —
   le mot, sa traduction, son exemple — est déjà écrit en base. Un gabarit de
   dix lignes produit le même post. Tout ce que Grok ajouterait, c'est du texte
   qu'aucun humain n'a relu, sur le seul actif du projet.
2. **Rien ne permet de filtrer ce qui est publiable.** La table `mots` n'a
   aucune colonne de registre, de niveau de langue ni de validation. Un bot qui
   tire une ligne au hasard dans 2 327 entrées **publiera tôt ou tard une
   insulte sans contexte ou une traduction approximative, sous l'autorité d'un
   dictionnaire**. Sur la darija, les corrections arrivent en commentaire en
   quelques minutes et ne s'oublient pas. Le coût d'un faux post n'est pas en
   tokens, il est en crédibilité, et il ne se récupère pas.
3. **Le prérequis n'est pas là.** Pas de mot du jour stable, pas de route API,
   pas d'image de partage, pas de domaine, pas de compte. Le bot n'aurait ni
   quoi poster ni où pointer.

Sur les **coûts** : l'API xAI est facturée au token et l'écriture sur l'API X
exige un palier développeur. Aucun chiffre n'est donné ici volontairement : ces
tarifs ont changé plusieurs fois et tout montant cité serait faux ou périmé —
à relever sur `developer.x.com` et sur la console xAI le jour de la décision.
Le coût dominant n'est de toute façon pas l'API, c'est la surveillance humaine
quotidienne qu'un bot impose à une personne seule.

Sur les **règles de X** : automatiser depuis un compte qu'on possède est
autorisé, mais la politique interdit le contenu dupliqué ou quasi-dupliqué et la
répartition d'une même publication sur plusieurs comptes, et exige que les
comptes automatisés soient **étiquetés comme tels et rattachés à un humain
responsable**. Un post par jour, non dupliqué et étiqueté, est dans les clous —
à condition de relire le texte en vigueur à la date de mise en service.

**Place raisonnable de Grok à terme : assistant hors ligne**, pour rédiger des
brouillons de légendes ou repérer des incohérences dans le lexique, avec
validation humaine avant publication. Jamais publieur.

**Ce qu'il faut faire à la place**, dans l'ordre :

1. **Douze visuels depuis les données existantes**, en une séance : 6 mots avec
   leur exemple, 3 règles de grammaire, 2 échanges de dialogue, 1 table
   arabizi. Le format le plus fort du lot est le **mot-à-mot** des dialogues
   (colonne `mot_a_mot`), parce que personne d'autre ne le publie. Et le post
   d'ouverture est la table des chiffres : « c'est quoi le 3 et le 7 » est
   exactement ce que les gens cherchent.
2. **Ce qui n'existe pas, et qu'il faut dire** : aucun audio, aucune
   prononciation, aucune vidéo en base ni dans le dépôt. **TikTok et YouTube
   Shorts demandent donc de produire du contenu qui n'existe pas** — tournage
   ou voix off à chaque post. Ce n'est pas tenable pour une personne seule au
   lancement, d'où leur absence du départ malgré leur portée.
3. **Un test de trafic mesuré avant tout calendrier.** D'abord Reddit et les
   groupes de diaspora : un seul post y produit des clics mesurables dans
   l'heure, pour zéro production de contenu — on partage le site, pas une image.
   Attention aux règles d'auto-promotion : on poste en participant, pas en
   diffusant. Puis Instagram comme canal durable. X en troisième : c'est le plus
   facile à automatiser, et aussi celui où un compte neuf sur ce sujet porte le
   moins — automatiser ce qui ne porte pas ne sert à rien.
4. **Trois posts par semaine, sur un seul réseau, produits par lots d'un mois
   et programmés.** Le quotidien n'est pas tenable sans automatisation, et
   l'automatisation est écartée. C'est la cadence qui évite le vrai risque : un
   compte abandonné au bout de trois semaines.
5. Une convention UTM écrite et appliquée à tous les liens postés.

### 22. Le reste
- **Licences** — **fait le 9 décembre.** `LICENSE` (MIT) couvre le code et dit
  explicitement ce qu'il ne couvre pas ; `DATA-LICENSE.md` place le contenu du
  dictionnaire en tous droits réservés, en s'appuyant sur le droit *sui
  generis* du producteur de base de données, et en disant franchement la vraie
  raison : une partie des entrées venant d'une méthode publiée, nous ne pouvons
  pas concéder des droits que nous n'avons pas. Ce qui reste permis (consulter,
  citer, apprendre) est écrit noir sur blanc.
- **Marquage de registre** : aucun champ. `Argot` (139 mots) et `Proverbes`
  (30) existent comme catégories, donc le registre est partiellement marqué,
  mais par la catégorie seulement. Un lexique de darija sans marque d'usage est
  un piège concret pour un apprenant de la diaspora.
- **Orthographe arabe** : absente de toutes les tables (elle n'existe que dans
  `PRONOM_LABELS` et les tables statiques du guide). C'est ce qui ferme la porte
  à toute vérification externe du contenu, puisque l'arabizi n'est pas bijectif.
- **Deux taxonomies dans une colonne** : `categorie` mélange la nature du mot
  (`Verbes`, `Adjectifs`, `Pronoms`) et le champ sémantique (`Nourriture`,
  `Corps`). Un adjectif de la santé ne peut être rangé que dans l'un des deux.
- **« dardja » ou « darija »** : les deux graphies cohabitent — « dardja » dans
  tout le texte visible, « darija » dans toutes les metadata. Une app dont la
  proposition de valeur est une convention de transcription ne peut pas écrire
  son objet de deux façons.
- **Mémorisation** : aucun `localStorage`, aucun favori, aucune révision,
  aucune progression. Le `<h1>` dit « Apprends l'arabe algérien » : en l'état
  c'est un dictionnaire consultable, pas un outil d'apprentissage, et le seul
  motif de revenir est le mot du jour — que le visiteur venu d'un lien partagé
  ne voit jamais.
- **Marque** : une recherche d'antériorité « Sahla » sur les bases INPI et
  EUIPO prend vingt minutes et se fait avant de graver le nom dans des mentions
  légales.
- **Contributions** : rien à faire tant que le site est en lecture seule, mais
  quatre obligations apparaissent **le jour même** où un formulaire arrive —
  données personnelles, cession de droits sur le texte envoyé, statut
  d'hébergeur avec moyen de signalement, et consentement si des mineurs
  contribuent. Cela s'écrit avant la fusion, pas après.

---

## Ce qui va déjà bien

Noté par les experts, à ne pas défaire :

- Les états vides et d'erreur sont soignés et le ton darija est juste
  (« Makanch », « Ma khdemtch — c'est de notre côté, pas du tien »).
  `not-found.tsx` offre un champ de recherche, `error.tsx` offre « Réessayer »
  et la référence `digest`.
- Les liens profonds existent déjà : une URL par mot, `?q=` et `?categorie=`
  lus et normalisés. Il n'y a rien à construire pour que chaque post ait une
  destination précise.
- Aucune dépendance ne pose de problème de licence, et les trois polices sont
  sous licence libre.
- Aucun cookie, aucun traceur : pas de bannière à poser.
- `exemple_arabizi` est renseigné sur les 2 327 entrées — il n'y a pas de
  problème de « fiche vide ».
- Accessibilité : axe-core ne trouve plus aucune violation sur six pages.

---

## Ce qui manque à ce plan

Les trois sessions d'utilisateurs tests ont été interrompues par une limite
d'usage avant leur conclusion. Elles sont reprenables et doivent l'être : ce
sont elles qui diront si le produit est **utile**, là où les six experts ont dit
s'il est **publiable**. En particulier :

- la débutante francophone, sur le moment où l'arabizi devient compréhensible
  (combien de clics pour comprendre que `3` n'est pas un chiffre) ;
- le locuteur passif de la diaspora, sur le test le plus important du lot :
  chercher les mots comme on les écrit soi-même, pas comme la base les stocke ;
- la professeure de darija, sur la justesse des traductions et des exemples sur
  un échantillon réel, et sur la question qui décide de tout : recommanderait-
  elle le site à un élève aujourd'hui ?
