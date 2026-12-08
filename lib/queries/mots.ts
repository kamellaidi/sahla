import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import { selectAllRows } from '@/lib/queries/paginate';
import type { Mot } from '@/lib/types';

/** Nombre de fiches par page du dictionnaire. */
export const MOTS_PAR_PAGE = 24;

/**
 * Liste des catégories réellement présentes en base, triées.
 *
 * Paginée volontairement : un `select` nu s'arrête à 1 000 lignes côté
 * PostgREST, et comme les mots ne sont pas rangés par catégorie, ces 1 000
 * premières lignes ne couvrent que 10 des 26 catégories. La barre de filtres
 * en cachait donc 16 — dont tout ce qui vient après « Lexique » dans la base.
 */
export async function fetchCategories(): Promise<string[]> {
  const rows = await selectAllRows<{ categorie: string | null }>(
    'Catégories du dictionnaire',
    () => supabase.from('mots').select('categorie').not('categorie', 'is', null).order('id')
  );

  const uniques = new Set<string>();
  for (const { categorie } of rows) {
    if (categorie) uniques.add(categorie);
  }
  return Array.from(uniques).sort((a, b) => a.localeCompare(b, 'fr'));
}

export interface MotsPage {
  mots: Mot[];
  total: number;
}

/**
 * Une page de mots, filtrée par catégorie si elle est fournie.
 *
 * Le tri par `mot_arabizi` rend la pagination déterministe : sans `order`,
 * PostgREST ne garantit pas que la page 2 ne répète pas une ligne de la page 1.
 */
export async function fetchMotsPage({
  categorie,
  page,
  pageSize = MOTS_PAR_PAGE,
}: {
  categorie?: string;
  page: number;
  pageSize?: number;
}): Promise<MotsPage> {
  const from = (page - 1) * pageSize;

  let query = supabase
    .from('mots')
    .select('*', { count: 'exact' })
    .order('mot_arabizi', { ascending: true })
    .range(from, from + pageSize - 1);

  if (categorie) query = query.eq('categorie', categorie);

  const result = await query;
  const mots = unwrap('Page du dictionnaire', result) ?? [];
  return { mots: mots as Mot[], total: result.count ?? 0 };
}
