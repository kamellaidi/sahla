'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Mot } from '@/lib/types';
import { normalizeToken } from '@/lib/utils';

// Singleton cache en mémoire (partagé entre composants, chargé une seule fois)
let lookupCache: Map<string, Mot> | null = null;
let loadingPromise: Promise<Map<string, Mot>> | null = null;

async function loadLookup(): Promise<Map<string, Mot>> {
  if (lookupCache) return lookupCache;

  if (!loadingPromise) {
    loadingPromise = (async () => {
      const { data, error } = await supabase
        .from('mots')
        .select('id, mot_arabizi, slug, traduction_fr, categorie, traduction_en, verb_id');

      if (error) {
        // On libère la promesse pour qu'un remontage puisse réessayer,
        // au lieu de mettre en cache un échec pour toute la session.
        loadingPromise = null;
        throw new Error(`Chargement du lexique impossible : ${error.message}`);
      }

      const map = new Map<string, Mot>();
      for (const mot of data ?? []) {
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
