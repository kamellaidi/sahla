import type { Metadata } from 'next';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import { BookText } from 'lucide-react';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';

/**
 * Pré-rendue au build, revalidée une fois par jour : la liste des règles ne change
 * qu'à l'import des données, il n'y a rien à recalculer à chaque visite.
 */
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getSahlaStatsForMetadata();
  const regles = stats ? `${stats.regles} ` : '';

  return {
    title: 'Grammaire — Règles de la darija algérienne',
    description: `${regles}règles de grammaire pour comprendre la darija algérienne : articles, pluriels, possessifs, négation, verbes et prépositions.`,
  };
}

async function getThemes() {
  const data = unwrap(
    'Thèmes de grammaire',
    await supabase.from('grammaire').select('theme, theme_slug')
  );
  const map = new Map<string, { theme: string; theme_slug: string; count: number }>();
  for (const row of data ?? []) {
    const key = row.theme_slug;
    if (!map.has(key)) map.set(key, { theme: row.theme, theme_slug: row.theme_slug, count: 0 });
    map.get(key)!.count++;
  }
  return Array.from(map.values());
}

export default async function GrammairePage() {
  const themes = await getThemes();
  const totalRegles = themes.reduce((sum, theme) => sum + theme.count, 0);

  return (
    <div className="max-container padding-container py-8">
      <div className="flex items-center gap-3 mb-2">
        <BookText className="text-sahla-primary" size={28} />
        <h1 className="font-display text-3xl font-black text-sahla-dark">Grammaire</h1>
      </div>
      <p className="text-sahla-textSecondary mb-8">
        {totalRegles} règles essentielles pour maîtriser la structure de la dardja
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {themes.map((theme) => (
          <Link
            key={theme.theme_slug}
            href={`/grammaire/${theme.theme_slug}`}
            className="bg-white rounded-2xl border border-sahla-bgAlt border-l-4 border-l-transparent hover:border-l-sahla-primary transition-all p-6 group"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 bg-sahla-bgAlt rounded-lg flex items-center justify-center">
                <BookText size={18} className="text-sahla-primary" />
              </div>
              <h2 className="font-display font-bold text-sahla-dark group-hover:text-sahla-primaryDark transition-colors">
                {theme.theme}
              </h2>
            </div>
            <p className="text-sahla-textSecondary text-sm">
              {theme.count} règle{theme.count > 1 ? 's' : ''}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
