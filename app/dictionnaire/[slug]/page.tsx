import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import { absoluteUrl } from '@/lib/site';
import { selectAllRows } from '@/lib/queries/paginate';
import type { Mot, Conjugaison, Verbe } from '@/lib/types';
import Badge from '@/components/ui/Badge';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import MotDetailClient from './MotDetailClient';

import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import EmplacementPub from '@/components/pub/EmplacementPub';

/**
 * Les fiches sont pré-rendues au build et revalidées une fois par jour.
 *
 * Elles portaient `force-dynamic`, qui **annule** `generateStaticParams()` :
 * les 2 327 chemins étaient bien calculés, puis jetés. Chaque consultation
 * coûtait donc une invocation serveur et une dizaine d'allers-retours vers
 * Supabase, pour un contenu qui ne change qu'à l'import. Un passage complet de
 * Googlebot, c'était ~23 000 requêtes à la base.
 *
 * `dynamicParams` laisse servir un mot ajouté après le build : il est rendu à
 * la demande la première fois, puis mis en cache comme les autres.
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
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const mot = unwrap(
    `Mot "${slug}"`,
    await supabase
      .from('mots')
      .select('mot_arabizi, traduction_fr, exemple_arabizi')
      .eq('slug', slug)
      .maybeSingle()
  );

  if (!mot) return { title: 'Mot introuvable' };

  const title = `${mot.mot_arabizi} — ${mot.traduction_fr}`;
  const description = `Apprends le mot ${mot.mot_arabizi} en darija algérienne. ${mot.traduction_fr}.${mot.exemple_arabizi ? ` Exemple : ${mot.exemple_arabizi}.` : ''} Conjugaison et définition sur Sahla.`;

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/dictionnaire/${slug}`) },
    openGraph: { title, description },
  };
}

/**
 * Données structurées de la fiche, pour les moteurs.
 *
 * Elles passaient par `other: { 'script:ld+json': … }` dans `generateMetadata`.
 * L'API Metadata de Next n'en faisait qu'une balise
 * `<meta name="script:ld+json" content="…">` : aucun moteur ne lit ça. Le
 * balisage était donc écrit, servi, et totalement inerte. Next documente le
 * JSON-LD comme un `<script>` rendu dans la page, pas comme une metadata.
 */
function jsonLd(mot: Mot) {
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    name: mot.mot_arabizi,
    description: mot.traduction_fr,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'Sahla — dictionnaire de darija algérienne',
      url: absoluteUrl('/dictionnaire'),
    },
    inLanguage: 'ar-DZ',
    url: absoluteUrl(`/dictionnaire/${mot.slug}`),
    ...(mot.traduction_en ? { alternateName: mot.traduction_en } : {}),
  };
}

export async function generateStaticParams() {
  // Paginé : un `select` nu s'arrêterait à 1 000 slugs sur les 2 300 du lexique.
  const data = await selectAllRows<{ slug: string }>('Slugs du dictionnaire', () =>
    supabase.from('mots').select('slug').order('id')
  );
  return data.map(({ slug }) => ({ slug }));
}

async function fetchMotData(slug: string) {
  const mot = unwrap(
    `Mot "${slug}"`,
    await supabase.from('mots').select('*').eq('slug', slug).maybeSingle()
  );
  if (!mot) return null;

  // Verbes adjacents (prev/next par ID)
  const [prevResult, nextResult] = await Promise.all([
    supabase.from('mots').select('slug, mot_arabizi').lt('id', mot.id).order('id', { ascending: false }).limit(1),
    supabase.from('mots').select('slug, mot_arabizi').gt('id', mot.id).order('id', { ascending: true }).limit(1),
  ]);

  const prevMots = unwrap('Mot précédent', prevResult);
  const nextMots = unwrap('Mot suivant', nextResult);

  // Mots de la même catégorie
  let categoryMots: Pick<Mot, 'id' | 'mot_arabizi' | 'slug' | 'traduction_fr' | 'categorie' | 'traduction_en' | 'verb_id'>[] = [];
  if (mot.categorie) {
    categoryMots =
      unwrap(
        `Mots de la catégorie "${mot.categorie}"`,
        await supabase
          .from('mots')
          .select('id, mot_arabizi, slug, traduction_fr, categorie, traduction_en, verb_id')
          .eq('categorie', mot.categorie)
          .neq('id', mot.id)
          .limit(6)
      ) ?? [];
  }

  // Conjugaison si VERB_ID
  let conjugaisons: Conjugaison[] = [];
  let verbe: Verbe | null = null;
  if (mot.verb_id) {
    const [conjResult, verbeResult] = await Promise.all([
      supabase.from('conjugaisons').select('*').eq('verb_id', mot.verb_id),
      supabase.from('verbes').select('*').eq('verb_id', mot.verb_id).maybeSingle(),
    ]);
    conjugaisons = unwrap(`Conjugaisons du verbe "${mot.verb_id}"`, conjResult) ?? [];
    verbe = unwrap(`Verbe "${mot.verb_id}"`, verbeResult) ?? null;
  }

  return {
    mot: mot as Mot,
    prev: prevMots?.[0] ?? null,
    next: nextMots?.[0] ?? null,
    categoryMots: categoryMots as Mot[],
    conjugaisons,
    verbe,
  };
}

export default async function MotPage({ params }: Props) {
  const { slug } = await params;
  const data = await fetchMotData(slug);
  if (!data) notFound();

  const { mot, prev, next, categoryMots, conjugaisons, verbe } = data;

  const crumbs = [
    { label: 'Accueil', href: '/' },
    { label: 'Dictionnaire', href: '/dictionnaire' },
    ...(mot.categorie ? [{ label: mot.categorie, href: `/dictionnaire?categorie=${mot.categorie}` }] : []),
    { label: mot.mot_arabizi },
  ];

  return (
    <div className="max-container padding-container py-8">
      {/* Rendu dans la page, pas via l'API Metadata : c'est la seule façon
          d'obtenir un vrai <script type="application/ld+json">. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(mot)) }}
      />
      <Breadcrumbs crumbs={crumbs} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2">
          {/* En-tête */}
          <div className="bg-white rounded-2xl border border-sahla-bgAlt p-6 mb-6">
            <div className="flex items-start gap-3 flex-wrap mb-3">
              <h1 className="font-display font-arabizi text-4xl font-black text-sahla-dark">{mot.mot_arabizi}</h1>
              <Badge label={mot.categorie} className="mt-2" />
            </div>
            <p className="text-2xl font-semibold text-sahla-dark mb-1">{mot.traduction_fr}</p>
            {mot.traduction_en && (
              <p className="text-sahla-textSecondary text-base">{mot.traduction_en}</p>
            )}
            {mot.notes && (
              <p className="text-sahla-textSecondary text-sm mt-3 bg-sahla-bg rounded-lg px-4 py-2 italic flex items-start gap-2">
                <Info size={14} className="text-sahla-primary mt-0.5 flex-shrink-0" />
                {mot.notes}
              </p>
            )}
          </div>

          {/* Phrase d'exemple interactive + conjugaison */}
          <MotDetailClient
            mot={mot}
            conjugaisons={conjugaisons}
            verbe={verbe}
          />
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Mots de la même catégorie */}
          {categoryMots.length > 0 && (
            <div className="bg-white rounded-2xl border border-sahla-bgAlt p-5">
              <h2 className="font-display font-bold text-sahla-dark mb-4">
                Autres mots en &quot;{mot.categorie}&quot;
              </h2>
              <div className="space-y-2">
                {categoryMots.map((m) => (
                  <Link
                    key={m.id}
                    href={`/dictionnaire/${m.slug}`}
                    className="flex items-center justify-between py-2 border-b border-sahla-bgAlt last:border-0 hover:text-sahla-primaryDark transition-colors group"
                  >
                    <span className="font-arabizi font-semibold text-sm group-hover:text-sahla-primaryDark transition-colors">
                      {m.mot_arabizi}
                    </span>
                    <span className="text-sahla-textSecondary text-xs">{m.traduction_fr}</span>
                  </Link>
                ))}
              </div>
              <Link
                href={`/dictionnaire?categorie=${mot.categorie}`}
                className="text-xs text-sahla-primaryDark font-medium mt-3 inline-block hover:underline"
              >
                Voir tous les mots en &quot;{mot.categorie}&quot; →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Navigation prev/next */}

      {/* Emplacement publicitaire : après la fiche, jamais avant. Le mot et
          sa traduction doivent être lus sans rien enjamber. Ne s'affiche que
          si la publicité est activée ET que le visiteur a donné son accord. */}
      <EmplacementPub nom="ficheMot" />
      <div className="flex items-center justify-between mt-10 pt-6 border-t border-sahla-bgAlt">
        {prev ? (
          <Link
            href={`/dictionnaire/${prev.slug}`}
            className="flex items-center gap-2 text-sm text-sahla-textSecondary hover:text-sahla-primaryDark transition-colors group"
          >
            <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>
              <span className="text-sahla-textSecondary block text-xs">Précédent</span>
              <span className="font-semibold">{prev.mot_arabizi}</span>
            </span>
          </Link>
        ) : (
          <div />
        )}
        {next && (
          <Link
            href={`/dictionnaire/${next.slug}`}
            className="flex items-center gap-2 text-sm text-sahla-textSecondary hover:text-sahla-primaryDark transition-colors group text-right"
          >
            <span>
              <span className="text-sahla-textSecondary block text-xs">Suivant</span>
              <span className="font-semibold">{next.mot_arabizi}</span>
            </span>
            <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </div>
    </div>
  );
}
