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

/**
 * Variante tolérante, réservée aux generateMetadata.
 *
 * Une exception levée dans generateMetadata n'est pas captée par app/error.tsx
 * et produit un 500 sans page lisible. Les compteurs n'étant qu'un détail de
 * description, on dégrade le titre plutôt que la page : le corps de la page,
 * lui, continue d'échouer franchement et d'afficher la page d'erreur.
 */
export async function getSahlaStatsForMetadata(): Promise<SahlaStats | null> {
  try {
    return await getSahlaStats();
  } catch (error) {
    console.error('Compteurs indisponibles pour les metadata :', error);
    return null;
  }
}
