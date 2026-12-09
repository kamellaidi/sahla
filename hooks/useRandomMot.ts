'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Mot } from '@/lib/types';
import { getDayIndex } from '@/lib/utils';

export function useRandomMot() {
  const [mot, setMot] = useState<Mot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchRandom() {
      // Récupère le count puis fetch par offset (seed = date)
      const { count, error: countError } = await supabase
        .from('mots')
        .select('*', { count: 'exact', head: true })
        .not('exemple_arabizi', 'is', null);

      if (countError) {
        setError(countError.message);
        setLoading(false);
        return;
      }

      if (!count) {
        setLoading(false);
        return;
      }

      const index = getDayIndex(count);

      const { data, error: motError } = await supabase
        .from('mots')
        .select('*')
        .not('exemple_arabizi', 'is', null)
        // `order` indispensable : sans ORDER BY, PostgreSQL ne garantit aucun
        // ordre de lignes, donc `range(i, i)` peut renvoyer un mot différent
        // à chaque appel — y compris le même jour.
        .order('id', { ascending: true })
        .range(index, index);

      if (motError) {
        setError(motError.message);
        setLoading(false);
        return;
      }

      setMot(data?.[0] ?? null);
      setLoading(false);
    }

    fetchRandom();
  }, []);

  return { mot, loading, error };
}
