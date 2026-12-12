import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import type { GrammaireRegle } from '@/lib/types';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import GrammaireRule from '@/components/sahla/GrammaireRule';
import { ChevronLeft } from 'lucide-react';

/**
 * Pré-rendu au build, revalidé une fois par jour.
 *
 * Cette route portait `force-dynamic`, qui **annule** `generateStaticParams()`
 * juste en dessous : les 15 thèmes de grammaire étaient énumérés puis jetés, et chaque
 * consultation repartait interroger Supabase. Le tableau récapitulatif du
 * build était trompeur, il les marquait quand même `●` (SSG).
 */
export const revalidate = 86400;
export const dynamicParams = true;

/**
 * Next 15 : `params` et `searchParams` sont des promesses.
 *
 * Le routeur ne peut plus les livrer de façon synchrone, parce qu'il ne connaît
 * pas toujours l'URL complète au moment où il commence à rendre la page. Il
 * faut donc les attendre avant de s'en servir, dans `generateMetadata` comme
 * dans le composant.
 */
interface Props {
  params: Promise<{ theme: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { theme: themeSlug } = await params;
  const data = unwrap(
    `Thème de grammaire "${themeSlug}"`,
    await supabase
      .from('grammaire')
      .select('theme')
      .eq('theme_slug', themeSlug)
      .limit(1)
      .maybeSingle()
  );
  if (!data) return { title: 'Thème introuvable' };
  return {
    title: `Grammaire : ${data.theme}`,
    description: `Règles de grammaire darija pour le thème : ${data.theme}. Apprends la structure de l'arabe algérien sur Sahla.`,
  };
}

export async function generateStaticParams() {
  const data = unwrap(
    'Slugs des thèmes de grammaire',
    await supabase.from('grammaire').select('theme_slug')
  );
  const slugs = Array.from(new Set((data ?? []).map((r) => r.theme_slug)));
  return slugs.map((slug) => ({ theme: slug }));
}

export default async function GrammaireThemePage({ params }: Props) {
  const { theme: themeSlug } = await params;
  const data = unwrap(
    `Règles de grammaire du thème "${themeSlug}"`,
    await supabase
      .from('grammaire')
      .select('*')
      .eq('theme_slug', themeSlug)
      .order('id')
  );

  if (!data || data.length === 0) notFound();

  const regles = data as GrammaireRegle[];
  const theme = regles[0].theme;

  return (
    <div className="max-container padding-container py-8">
      <Breadcrumbs
        crumbs={[
          { label: 'Accueil', href: '/' },
          { label: 'Grammaire', href: '/grammaire' },
          { label: theme },
        ]}
      />

      <div className="mb-8">
        <h1 className="font-display text-3xl font-black text-sahla-dark">{theme}</h1>
        <p className="text-sahla-textSecondary mt-1">
          {regles.length} règle{regles.length > 1 ? 's' : ''}
        </p>
      </div>

      <div className="space-y-3 max-w-2xl">
        {regles.map((regle) => (
          <GrammaireRule key={regle.id} regle={regle} />
        ))}
      </div>

      <div className="mt-10">
        <Link
          href="/grammaire"
          className="inline-flex items-center gap-1 text-sm text-sahla-textSecondary hover:text-sahla-primaryDark transition-colors"
        >
          <ChevronLeft size={16} />
          Retour à tous les thèmes
        </Link>
      </div>
    </div>
  );
}
