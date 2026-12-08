import type { PostgrestError } from '@supabase/supabase-js';
import { unwrap } from './unwrap';

/**
 * Taille des tranches demandées à PostgREST.
 *
 * PostgREST plafonne toute requête sans `range` à 1 000 lignes, **sans erreur
 * ni avertissement** : on reçoit 1 000 lignes et rien ne dit qu'il en manque.
 * La table `mots` dépassant ce seuil, un `select` nu y perdait silencieusement
 * plus de la moitié du lexique — d'où ce découpage explicite.
 */
const PAGE_SIZE = 1000;

/** Garde-fou : évite une boucle infinie si le serveur répond toujours plein. */
const MAX_PAGES = 50;

/**
 * Le minimum qu'on attende d'un builder PostgREST ici : savoir se restreindre
 * à une tranche, et être attendable. Typer plus finement obligerait à importer
 * les génériques internes de postgrest-js, qui changent entre versions.
 */
interface RangeableQuery<T> {
  range(
    from: number,
    to: number
  ): PromiseLike<{ data: T[] | null; error: PostgrestError | null }>;
}

/**
 * Exécute une requête Supabase par tranches jusqu'à épuisement, et renvoie
 * toutes les lignes. `buildQuery` doit reconstruire la requête à chaque appel :
 * un builder PostgREST ne se rejoue pas.
 *
 * Toute erreur remonte via `unwrap()`, donc une panne de base ne se traduit
 * jamais par une liste tronquée qu'on prendrait pour complète.
 */
export async function selectAllRows<T>(
  operation: string,
  buildQuery: () => RangeableQuery<T>
): Promise<T[]> {
  const rows: T[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const batch = unwrap(
      `${operation} (lignes ${from}–${from + PAGE_SIZE - 1})`,
      await buildQuery().range(from, from + PAGE_SIZE - 1)
    );

    const received = batch ?? [];
    rows.push(...received);

    if (received.length < PAGE_SIZE) return rows;
  }

  throw new Error(
    `${operation} — plus de ${MAX_PAGES * PAGE_SIZE} lignes : pagination interrompue par sécurité.`
  );
}
