import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Génère un slug arabizi : conserve les chiffres (3,7,9...) qui font partie de l'arabizi */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-]/g, '');
}

/** Normalise un token pour la lookup Map (lowercase, retire ponctuation) */
export function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Génère un slug à partir d'un thème (pour grammaire/dialogues) */
export function themeSlugify(theme: string): string {
  return theme
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-]/g, '');
}

/** Couleur de badge par catégorie */
/**
 * Couleur de badge par catégorie.
 *
 * Les clés couvrent les **26 catégories réellement présentes en base** (relevé
 * du 9 décembre 2026). Il en manquait 10, dont `Lexique`, la plus grosse avec
 * 597 mots.
 *
 * Deux pièges à connaître avant de toucher à cette table :
 *
 * 1. Ces classes ne sont écrites nulle part en JSX, elles sont construites
 *    ici. Tailwind ne génère que les classes qu'il trouve dans les fichiers
 *    listés dans `content` : `lib/` doit y figurer, sinon **aucune** de ces
 *    couleurs n'existe dans le CSS et tous les badges sortent sans couleur.
 *    C'était le cas jusqu'au 9 décembre 2026.
 * 2. Tailwind ne compte que 22 familles de couleurs pour 26 catégories. Les
 *    quatre plus petites réutilisent donc une famille déjà prise, dans une
 *    nuance plus soutenue, pour rester distinguables.
 *
 * Les paires `-100` / `-800` (et `-200` / `-900`) tiennent le contraste AA.
 */
const CATEGORY_COLORS: Record<string, string> = {
  lexique: 'bg-stone-100 text-stone-800',
  verbes: 'bg-blue-100 text-blue-800',
  expressions: 'bg-violet-100 text-violet-800',
  nourriture: 'bg-yellow-100 text-yellow-800',
  argot: 'bg-fuchsia-100 text-fuchsia-800',
  adjectifs: 'bg-purple-100 text-purple-800',
  travail: 'bg-slate-100 text-slate-800',
  lieux: 'bg-sky-100 text-sky-800',
  maison: 'bg-amber-100 text-amber-800',
  religion: 'bg-emerald-100 text-emerald-800',
  famille: 'bg-pink-100 text-pink-800',
  corps: 'bg-red-100 text-red-800',
  éducation: 'bg-teal-100 text-teal-800',
  émotions: 'bg-rose-100 text-rose-800',
  sport: 'bg-lime-100 text-lime-800',
  nature: 'bg-green-100 text-green-800',
  salutations: 'bg-cyan-100 text-cyan-800',
  animaux: 'bg-orange-100 text-orange-800',
  vêtements: 'bg-indigo-100 text-indigo-800',
  temps: 'bg-zinc-100 text-zinc-800',
  transport: 'bg-neutral-100 text-neutral-800',
  nombres: 'bg-gray-100 text-gray-800',
  // Les quatre dernières réutilisent une famille, en nuance plus soutenue.
  pronoms: 'bg-blue-200 text-blue-900',
  proverbes: 'bg-violet-200 text-violet-900',
  utilitaire: 'bg-stone-200 text-stone-900',
  couleurs: 'bg-rose-200 text-rose-900',
};

export function getCategoryColor(categorie: string | null): string {
  if (!categorie) return 'bg-gray-100 text-gray-700';
  const key = categorie.toLowerCase().trim();
  return CATEGORY_COLORS[key] ?? 'bg-gray-100 text-gray-700';
}

/** Sélectionne un mot aléatoire selon la date (seed = date du jour) */
/**
 * Indice du « mot du jour » : stable sur une journée, dispersé d'un jour à
 * l'autre.
 *
 * L'ancienne version renvoyait `YYYYMMDD % total`. Deux jours de suite ne
 * diffèrent que de 1, donc le mot du jour avançait d'une ligne par jour : un
 * balayage de la table dans l'ordre, pas un tirage. Et comme la requête n'était
 * pas triée, deux lectures le même jour pouvaient tomber sur deux mots
 * différents.
 *
 * On passe la date dans un mélangeur entier (variante de xorshift) avant le
 * modulo. La fonction reste pure et déterministe : même jour, même mot.
 */
export function getDayIndex(total: number): number {
  if (total <= 0) return 0;

  const today = new Date();
  const seed =
    today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();

  // Mélange entier 32 bits : des entrées voisines donnent des sorties éloignées.
  let x = seed | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;

  return Math.abs(x) % total;
}
