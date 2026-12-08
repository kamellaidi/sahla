import type { PostgrestError } from '@supabase/supabase-js';

interface SupabaseResult<T> {
  data: T;
  error: PostgrestError | null;
}

/**
 * Remonte le résultat d'une requête Supabase, ou lève une erreur décrivant
 * l'opération qui a échoué.
 *
 * Sans ça, une erreur d'accès aux données se traduit par `data: null`, donc par
 * une page vide ou un 404 indiscernable d'un contenu réellement absent.
 * Côté Server Component, l'exception est captée par app/error.tsx.
 */
export function unwrap<T>(operation: string, result: SupabaseResult<T>): T {
  if (result.error) {
    throw new Error(`${operation} — échec de la requête : ${result.error.message}`);
  }
  return result.data;
}
