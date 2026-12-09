import type { Metadata } from 'next';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import type { Verbe } from '@/lib/types';
import { GitBranch } from 'lucide-react';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';

/**
 * Pré-rendue au build, revalidée une fois par jour : la liste des verbes ne change
 * qu'à l'import des données, il n'y a rien à recalculer à chaque visite.
 */
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getSahlaStatsForMetadata();
  const verbes = stats ? `${stats.verbes} ` : '';

  return {
    title: `Conjugaison — ${verbes}verbes en darija algérienne`,
    description: `Conjugaison de ${verbes}verbes en darija algérienne (arabizi). Passé, présent et impératif pour chaque verbe.`,
  };
}

async function getVerbes(): Promise<Verbe[]> {
  return unwrap('Liste des verbes', await supabase.from('verbes').select('*').order('verb_id')) ?? [];
}

export default async function ConjugaisonPage() {
  const verbes = await getVerbes();

  return (
    <div className="max-container padding-container py-8">
      <div className="flex items-center gap-3 mb-2">
        <GitBranch className="text-sahla-primary" size={28} />
        <h1 className="font-display text-3xl font-black text-sahla-dark">Conjugaison</h1>
      </div>
      <p className="text-sahla-textSecondary mb-8">
        {verbes.length} verbes conjugués en dardja — passé, présent et impératif
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {verbes.map((verbe) => (
          <Link
            key={verbe.verb_id}
            href={`/conjugaison/${verbe.verb_id}`}
            className="bg-white rounded-xl border border-sahla-bgAlt border-l-4 border-l-transparent hover:border-l-sahla-primary transition-all p-4 group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-arabizi font-bold text-sahla-dark group-hover:text-sahla-primaryDark transition-colors text-base">
                {verbe.verbe_arabizi}
              </span>
              <span className="text-xs text-sahla-textSecondary font-mono">{verbe.verb_id}</span>
            </div>
            <p className="text-sahla-textSecondary text-sm">{verbe.sens_fr}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
