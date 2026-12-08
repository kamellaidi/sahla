'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Mot } from '@/lib/types';
import { normalizeToken } from '@/lib/utils';
import { selectAllRows } from '@/lib/queries/paginate';

/**
 * Colonnes réellement demandées : le hook n'a besoin que de quoi reconnaître un
 * mot et renvoyer vers sa fiche, pas de l'entrée complète.
 */
type LookupRow = Pick<
  Mot,
  'id' | 'mot_arabizi' | 'slug' | 'traduction_fr' | 'categorie' | 'traduction_en' | 'verb_id'
>;

// Singleton cache en mémoire (partagé entre composants, chargé une seule fois)
let lookupCache: Map<string, Mot> | null = null;
let loadingPromise: Promise<Map<string, Mot>> | null = null;

async function loadLookup(): Promise<Map<string, Mot>> {
  if (lookupCache) return lookupCache;

  if (!loadingPromise) {
    loadingPromise = (async () => {
      let data: LookupRow[];
      try {
        // Paginé : sans ça, PostgREST s'arrête à 1 000 mots sur 2 300 et les
        // mots suivants ne sont jamais reconnus dans les phrases d'exemple.
        data = await selectAllRows<LookupRow>('Chargement du lexique', () =>
          supabase
            .from('mots')
            .select('id, mot_arabizi, slug, traduction_fr, categorie, traduction_en, verb_id')
            .order('id')
        );
      } catch (error) {
        // On libère la promesse pour qu'un remontage puisse réessayer,
        // au lieu de mettre en cache un échec pour toute la session.
        loadingPromise = null;
        throw error;
      }

      const map = new Map<string, Mot>();
      for (const mot of data) {
        map.set(normalizeToken(mot.mot_arabizi), mot as Mot);
      }
      lookupCache = map;
      return map;
    })();
  }

  return loadingPromise;
}

export function useMotLookup() {
  const [lookup, setLookup] = useState<Map<string, Mot> | null>(lookupCache);
  const [loading, setLoading] = useState(!lookupCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lookupCache) {
      setLookup(lookupCache);
      setLoading(false);
      return;
    }

    let active = true;

    loadLookup()
      .then((map) => {
        if (!active) return;
        setLookup(map);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (!active) return;
        console.error(err);
        setError(err.message);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const lookupMot = useCallback(
    (token: string): Mot | null => {
      if (!lookup) return null;
      return lookup.get(normalizeToken(token)) ?? null;
    },
    [lookup]
  );

  return { lookup, lookupMot, loading, error };
}
