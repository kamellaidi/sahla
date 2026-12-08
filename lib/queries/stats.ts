import { cache } from 'react';
import { supabase } from '@/lib/supabase';
import type { SahlaStats } from '@/lib/types';

/**
 * Compte réel du contenu, lu depuis la base.
 * Remplace les chiffres qui étaient écrits en dur dans l'UI et les metadata.
 *
 * `cache()` dédoublonne les appels au sein d'une même requête : la page
 * d'accueil et son generateMetadata ne déclenchent qu'une seule série de COUNT.
 */
export const getSahlaStats = cache(async (): Promise<SahlaStats> => {
  const [mots, verbes, regles, phrases] = await Promise.all([
    countRows('mots'),
    countRows('verbes'),
    countRows('grammaire'),
    countRows('dialogues'),
  ]);

  return { mots, verbes, regles, phrases };
});

async function countRows(table: string): Promise<number> {
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    throw new Error(`Comptage de la table "${table}" impossible : ${error.message}`);
  }

  return count ?? 0;
}
