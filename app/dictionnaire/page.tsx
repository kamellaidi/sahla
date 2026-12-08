'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMots } from '@/hooks/useMots';
import { useMotSearch } from '@/hooks/useMotSearch';
import { useCategories } from '@/hooks/useCategories';
import MotCard from '@/components/sahla/MotCard';
import SearchBar from '@/components/ui/SearchBar';
import ErrorNotice from '@/components/ui/ErrorNotice';
import { parseCategorie, parseSearchQuery } from '@/lib/validation';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE = 24;

export default function DictionnairePage() {
  const searchParams = useSearchParams();
  const initialQ = parseSearchQuery(searchParams.get('q'));
  const initialCategorie = parseCategorie(searchParams.get('categorie'));

  const [page, setPage] = useState(1);
  const [categorieActive, setCategorieActive] = useState<string>(initialCategorie);

  const { categories } = useCategories();
  const {
    query,
    setQuery,
    results: searchResults,
    loading: searchLoading,
    error: searchError,
  } = useMotSearch(initialQ);
  const { mots, total, loading: motLoading, error: motError } = useMots({
    categorie: categorieActive || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const isSearching = query.trim().length > 0;
  const displayed = isSearching ? searchResults : mots;
  const loading = isSearching ? searchLoading : motLoading;
  const displayError = isSearching ? searchError : motError;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  // Reset page when changing filter
  useEffect(() => { setPage(1); }, [categorieActive]);

  // Une catégorie venue de l'URL qui n'existe pas en base est écartée, pour ne
  // pas afficher un filtre actif qui ne correspond à rien.
  useEffect(() => {
    if (!categorieActive || categories.length === 0) return;
    if (!categories.includes(categorieActive)) setCategorieActive('');
  }, [categories, categorieActive]);

  return (
    <div className="max-container padding-container py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <BookOpen className="text-sahla-primary" size={28} />
          <h1 className="font-display text-3xl font-black text-sahla-dark">Dictionnaire</h1>
        </div>
        <p className="text-sahla-textSecondary">
          {total.toLocaleString('fr')} mots en arabizi algérien avec traductions et exemples
        </p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <SearchBar
          placeholder="Cherche un mot en dardja ou en français..."
          defaultValue={initialQ}
          onSearch={setQuery}
        />
        {isSearching && (
          <p className="text-sm text-sahla-textSecondary mt-2" role="status" aria-live="polite">
            {searchLoading
              ? 'Recherche...'
              : `${searchResults.length} résultat${searchResults.length !== 1 ? 's' : ''} pour « ${query} »`}
          </p>
        )}
      </div>

      {/* Filtres catégories */}
      {!isSearching && (
        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrer par catégorie">
          <button
            type="button"
            aria-pressed={categorieActive === ''}
            onClick={() => setCategorieActive('')}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2 ${
              categorieActive === ''
                ? 'bg-sahla-dark text-white'
                : 'bg-sahla-bgAlt text-sahla-textSecondary hover:bg-sahla-bgAlt/80'
            }`}
          >
            Tous
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={categorieActive === cat}
              onClick={() => setCategorieActive(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2 ${
                categorieActive === cat
                  ? 'bg-sahla-dark text-white'
                  : 'bg-sahla-bgAlt text-sahla-textSecondary hover:bg-sahla-bgAlt/80'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      {displayError ? (
        <ErrorNotice
          message={
            isSearching
              ? "La recherche n'a pas abouti. Réessaie dans un instant."
              : "Le dictionnaire n'a pas pu être chargé. Réessaie dans un instant."
          }
          detail={displayError}
        />
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-sahla-bgAlt p-4 animate-pulse">
              <div className="h-5 bg-sahla-bgAlt rounded w-24 mb-2" />
              <div className="h-4 bg-sahla-bgAlt rounded w-40" />
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16 text-sahla-textSecondary">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">Aucun mot trouvé</p>
          {isSearching && (
            <p className="text-sm mt-1">Essaie avec un autre terme ou vérifie l&apos;orthographe arabizi.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {displayed.map((mot) => (
            <MotCard key={mot.id} mot={mot} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isSearching && totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination du dictionnaire">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            aria-label="Page précédente"
            className="rounded-lg border border-sahla-bgAlt p-2 transition-colors hover:bg-sahla-bgAlt focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary disabled:opacity-40"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span className="text-sm text-sahla-textSecondary" role="status" aria-live="polite">
            Page {page} sur {totalPages}
          </span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Page suivante"
            className="rounded-lg border border-sahla-bgAlt p-2 transition-colors hover:bg-sahla-bgAlt focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary disabled:opacity-40"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
