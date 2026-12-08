'use client';

import { useMotSearch } from '@/hooks/useMotSearch';
import MotCard from '@/components/sahla/MotCard';
import SearchBar from '@/components/ui/SearchBar';
import ErrorNotice from '@/components/ui/ErrorNotice';
import { BookOpen } from 'lucide-react';

interface Props {
  /** Terme venu de ?q=, déjà normalisé par la page serveur. */
  initialQuery: string;
  /**
   * La liste paginée rendue par le serveur. Elle reste affichée tant que
   * personne ne cherche — c'est elle qui contient les liens vers les fiches
   * dans le HTML, donc ce que voient les moteurs.
   */
  children: React.ReactNode;
}

/**
 * Îlot client de la page dictionnaire.
 *
 * La recherche instantanée a besoin du navigateur : elle interroge Supabase à
 * chaque frappe. Mais elle n'a pas besoin que *toute* la page soit cliente.
 * Ce composant n'emporte donc que le champ de saisie et l'affichage des
 * résultats ; le reste de la page (liste, filtres, pagination) est rendu par le
 * serveur et passé en `children`.
 *
 * Tant que le champ est vide, on affiche `children` tel quel.
 */
export default function DictionnaireSearch({ initialQuery, children }: Props) {
  // Le hook porte l'état du terme, son debounce et son repli `ilike`.
  const { query, setQuery, results, loading, error } = useMotSearch(initialQuery);

  const isSearching = query.trim().length > 0;

  return (
    <>
      <div className="mb-6">
        <SearchBar
          placeholder="Cherche un mot en dardja ou en français..."
          defaultValue={initialQuery}
          onSearch={setQuery}
          label="Rechercher un mot dans le dictionnaire"
        />
        {isSearching && (
          <p className="text-sm text-sahla-textSecondary mt-2" role="status" aria-live="polite">
            {loading
              ? 'Recherche...'
              : `${results.length} résultat${results.length !== 1 ? 's' : ''} pour « ${query.trim()} »`}
          </p>
        )}
      </div>

      {!isSearching ? (
        children
      ) : error ? (
        <ErrorNotice
          message="La recherche n'a pas abouti. Réessaie dans un instant."
          detail={error}
        />
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-sahla-bgAlt p-4 animate-pulse">
              <div className="h-5 bg-sahla-bgAlt rounded w-24 mb-2" />
              <div className="h-4 bg-sahla-bgAlt rounded w-40" />
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 text-sahla-textSecondary">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30" aria-hidden="true" />
          <p className="text-lg font-medium">Aucun mot trouvé</p>
          <p className="text-sm mt-1">
            Essaie avec une autre graphie : le même mot s&apos;écrit souvent avec un chiffre ou
            avec une lettre (7 ou h, 3 ou aa).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {results.map((mot) => (
            <MotCard key={mot.id} mot={mot} />
          ))}
        </div>
      )}
    </>
  );
}
