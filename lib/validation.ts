/** Longueur maximale acceptée pour un terme de recherche. */
export const SEARCH_QUERY_MAX_LENGTH = 60;

/**
 * Normalise un terme de recherche venant de l'extérieur (champ de saisie,
 * paramètre ?q= de l'URL) avant tout usage.
 *
 * Retire les caractères de contrôle, coupe les espaces et plafonne la longueur.
 * Le terme reste du texte libre : il n'est jamais concaténé dans du SQL, il est
 * passé en paramètre à la fonction Postgres search_mots().
 */
export function parseSearchQuery(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, SEARCH_QUERY_MAX_LENGTH);
}

/**
 * Prépare un terme pour un filtre `ilike` PostgREST.
 *
 * Les jokers `%` et `_` sont retirés plutôt qu'échappés : la recherche est
 * littérale, comme search_mots() côté SQL, et un terme contenant `%` ne peut
 * pas élargir la requête à tout le lexique.
 */
export function toLiteralIlikePattern(term: string): string {
  return term.replace(/[%_]/g, '');
}

/** Longueur maximale acceptée pour un nom de catégorie venant de l'URL. */
export const CATEGORIE_MAX_LENGTH = 40;

/**
 * Normalise le paramètre ?categorie= de l'URL. La valeur est ensuite confrontée
 * aux catégories réellement présentes en base par la page, qui écarte ce qui ne
 * correspond à rien.
 */
export function parseCategorie(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, CATEGORIE_MAX_LENGTH);
}
