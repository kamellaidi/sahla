'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Mot } from '@/lib/types';
import { parseSearchQuery, toLiteralIlikePattern } from '@/lib/validation';

const RESULT_LIMIT = 60;
const DEBOUNCE_MS = 300;

/**
 * Recherche de mots, avec repli si la fonction Postgres n'est pas déployée.
 *
 * Le terme n'est jamais interpolé dans une chaîne de filtre PostgREST : il part
 * soit en paramètre de la RPC, soit comme valeur d'un filtre `ilike` construit
 * par le client Supabase. Une virgule ou une parenthèse dans le terme ne peut
 * donc plus modifier la structure de la requête.
 */
export function useMotSearch(initialQuery = '') {
  const [query, setQuery] = useState(parseSearchQuery(initialQuery));
  const [results, setResults] = useState<Mot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (raw: string) => {
    const term = parseSearchQuery(raw);

    if (!term) {
      setResults([]);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    // Chemin normal : fonction Postgres search_mots(q), insensible aux accents.
    const { data, error: rpcError } = await supabase.rpc('search_mots', { q: term });

    if (!rpcError) {
      setResults((data as Mot[]) ?? []);
      setLoading(false);
      return;
    }

    console.warn('search_mots indisponible, repli sur ilike :', rpcError.message);

    const { data: fallback, error: fallbackError } = await searchWithIlike(term);

    if (fallbackError) {
      setError(fallbackError);
      setResults([]);
    } else {
      setResults(fallback);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => search(query), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, search]);

  const updateQuery = useCallback((raw: string) => {
    setQuery(parseSearchQuery(raw));
  }, []);

  return { query, setQuery: updateQuery, results, loading, error };
}

/**
 * Repli : deux filtres `ilike` séparés plutôt qu'un `.or()` dont la chaîne
 * était construite par concaténation du terme saisi.
 */
async function searchWithIlike(term: string): Promise<{ data: Mot[]; error: string | null }> {
  const pattern = `%${toLiteralIlikePattern(term)}%`;

  const [arabizi, francais] = await Promise.all([
    supabase.from('mots').select('*').ilike('mot_arabizi', pattern).order('mot_arabizi').limit(RESULT_LIMIT),
    supabase.from('mots').select('*').ilike('traduction_fr', pattern).order('mot_arabizi').limit(RESULT_LIMIT),
  ]);

  const failure = arabizi.error ?? francais.error;
  if (failure) return { data: [], error: failure.message };

  const byId = new Map<number, Mot>();
  for (const mot of [...(arabizi.data ?? []), ...(francais.data ?? [])]) {
    byId.set(mot.id, mot as Mot);
  }

  return { data: Array.from(byId.values()).slice(0, RESULT_LIMIT), error: null };
}
