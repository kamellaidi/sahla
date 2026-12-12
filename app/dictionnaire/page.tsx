import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import MotCard from '@/components/sahla/MotCard';
import { fetchCategories, fetchMotsPage, MOTS_PAR_PAGE } from '@/lib/queries/mots';
import { parseCategorie, parseSearchQuery } from '@/lib/validation';
import { absoluteUrl } from '@/lib/site';
import DictionnaireSearch from './DictionnaireSearch';

/**
 * Page dictionnaire — rendue par le serveur.
 *
 * Avant, toute la page était `'use client'`. Deux conséquences mesurées :
 * elle ne pouvait pas exporter de `metadata` (elle héritait donc du titre de
 * l'accueil), et son HTML ne contenait **aucun lien** vers les 2 327 fiches.
 * La seule porte d'entrée vers le contenu du site était le sitemap.
 *
 * Désormais la liste, les filtres et la pagination sont des liens réels dans
 * le HTML. Seule la recherche instantanée reste cliente, dans un îlot.
 */

interface SearchParams {
  page?: string;
  categorie?: string;
  q?: string;
}

/** Numéro de page lu dans l'URL : un entier ≥ 1, sinon la première page. */
function parsePage(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

/** Construit une URL de la page courante en ne gardant que ce qui est utile. */
function buildHref({ categorie, page }: { categorie?: string; page?: number }): string {
  const params = new URLSearchParams();
  if (categorie) params.set('categorie', categorie);
  if (page && page > 1) params.set('page', String(page));
  const qs = params.toString();
  return qs ? `/dictionnaire?${qs}` : '/dictionnaire';
}

/**
 * Next 15 : `searchParams` est une promesse.
 *
 * Le routeur ne peut plus la livrer de façon synchrone, parce qu'il ne connaît
 * pas toujours l'URL complète au moment où il commence à rendre la page. Il
 * faut donc l'attendre avant de s'en servir, ici comme dans le composant.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const categorie = parseCategorie(params.categorie);
  const page = parsePage(params.page);
  const isSearch = parseSearchQuery(params.q).length > 0;

  const title = categorie
    ? `Dictionnaire — ${categorie}${page > 1 ? ` (page ${page})` : ''}`
    : `Dictionnaire darija algérienne en arabizi${page > 1 ? ` (page ${page})` : ''}`;

  return {
    title,
    description: categorie
      ? `Les mots de darija algérienne de la catégorie « ${categorie} », écrits en arabizi, avec leur traduction française et un exemple.`
      : "Tous les mots de darija algérienne du dictionnaire Sahla, écrits en arabizi, avec leur traduction française et un exemple d'usage.",
    // Une page de résultats de recherche n'a pas à être indexée : son contenu
    // dépend d'un terme saisi, et Google déconseille d'indexer ces URL.
    // Les pages de catégorie et les pages 2, 3… le sont, elles : c'est par
    // elles qu'on atteint les fiches.
    robots: isSearch ? { index: false, follow: true } : undefined,
    alternates: { canonical: absoluteUrl(buildHref({ categorie, page })) },
  };
}

export default async function DictionnairePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const demande = parseCategorie(params.categorie);
  const page = parsePage(params.page);
  const initialQuery = parseSearchQuery(params.q);

  const categories = await fetchCategories();
  // Une catégorie venue de l'URL qui n'existe pas en base est ignorée, plutôt
  // que d'afficher une liste vide sous un filtre actif qui ne veut rien dire.
  const categorie = categories.includes(demande) ? demande : '';

  const { mots, total } = await fetchMotsPage({ categorie: categorie || undefined, page });
  const totalPages = Math.max(1, Math.ceil(total / MOTS_PAR_PAGE));

  return (
    <div className="max-container padding-container py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="text-sahla-primary" size={28} aria-hidden="true" />
          <h1 className="font-display text-3xl font-black text-sahla-dark">Dictionnaire</h1>
        </div>
        <p className="text-sahla-textSecondary">
          {total.toLocaleString('fr')} mot{total > 1 ? 's' : ''} en arabizi algérien
          {categorie ? ` dans la catégorie « ${categorie} »` : ''}, avec traductions et exemples
        </p>
      </div>

      <DictionnaireSearch initialQuery={initialQuery}>
        <>
          {/* Filtres : de vrais liens, donc des chemins que Google peut suivre
              et que le visiteur peut mettre en favori ou partager. */}
          <nav className="flex flex-wrap gap-2 mb-6" aria-label="Filtrer par catégorie">
            <CategorieLien href={buildHref({})} actif={categorie === ''} libelle="Tous" />
            {categories.map((cat) => (
              <CategorieLien
                key={cat}
                href={buildHref({ categorie: cat })}
                actif={categorie === cat}
                libelle={cat}
              />
            ))}
          </nav>

          {mots.length === 0 ? (
            <div className="text-center py-16 text-sahla-textSecondary">
              <BookOpen size={40} className="mx-auto mb-3 opacity-30" aria-hidden="true" />
              <p className="text-lg font-medium">Aucun mot sur cette page</p>
              <p className="text-sm mt-1">
                <Link href={buildHref({ categorie })} className="text-sahla-primaryDark underline">
                  Revenir à la première page
                </Link>
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {mots.map((mot) => (
                <MotCard key={mot.id} mot={mot} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              className="mt-10 flex items-center justify-center gap-3"
              aria-label="Pagination du dictionnaire"
            >
              <PageLien
                href={buildHref({ categorie, page: page - 1 })}
                disponible={page > 1}
                libelle="Page précédente"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </PageLien>
              <span className="text-sm text-sahla-textSecondary">
                Page {page} sur {totalPages}
              </span>
              <PageLien
                href={buildHref({ categorie, page: page + 1 })}
                disponible={page < totalPages}
                libelle="Page suivante"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </PageLien>
            </nav>
          )}
        </>
      </DictionnaireSearch>
    </div>
  );
}

function CategorieLien({
  href,
  actif,
  libelle,
}: {
  href: string;
  actif: boolean;
  libelle: string;
}) {
  return (
    <Link
      href={href}
      aria-current={actif ? 'page' : undefined}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2 ${
        actif
          ? 'bg-sahla-dark text-white'
          : 'bg-sahla-bgAlt text-sahla-textSecondary hover:bg-sahla-bgAlt/80'
      }`}
    >
      {libelle}
    </Link>
  );
}

/**
 * Flèche de pagination. En bout de liste, on rend un `<span>` inerte plutôt
 * qu'un lien désactivé : un lien qui ne mène nulle part se prend quand même
 * au clavier et s'annonce comme un lien.
 */
function PageLien({
  href,
  disponible,
  libelle,
  children,
}: {
  href: string;
  disponible: boolean;
  libelle: string;
  children: React.ReactNode;
}) {
  const classes =
    'rounded-lg border border-sahla-bgAlt p-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary';

  if (!disponible) {
    return (
      <span className={`${classes} opacity-40`} aria-hidden="true">
        {children}
      </span>
    );
  }

  return (
    <Link href={href} aria-label={libelle} className={`${classes} hover:bg-sahla-bgAlt`}>
      {children}
    </Link>
  );
}
