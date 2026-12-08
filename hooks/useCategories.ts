'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useCategories() {
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('mots')
      .select('categorie')
      .not('categorie', 'is', null)
      .then(({ data, error: err }) => {
        if (err) {
          setError(err.message);
          setLoading(false);
          return;
        }
        const unique = Array.from(new Set((data ?? []).map((r) => r.categorie as string))).sort();
        setCategories(unique);
        setLoading(false);
      });
  }, []);

  return { categories, loading, error };
}
