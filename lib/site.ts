/**
 * Origine publique du site, source de vérité unique.
 *
 * Priorité :
 *  1. NEXT_PUBLIC_SITE_URL — à renseigner le jour où un nom de domaine propre
 *     est acheté, sans toucher au code.
 *  2. VERCEL_PROJECT_PRODUCTION_URL — l'hôte de production que Vercel injecte
 *     au build, ce qui évite qu'une preview annonce l'URL de la production.
 *  3. Le domaine servi aujourd'hui.
 *
 * Ne jamais écrire d'URL absolue ailleurs dans le code : le sitemap, robots.txt,
 * metadataBase et le JSON-LD doivent tous désigner le même hôte que celui qui
 * répond, sinon Google rejette le sitemap en bloc.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelHost) return `https://${vercelHost.replace(/\/+$/, '')}`;

  return 'https://sahla-dz.vercel.app';
}

export const SITE_URL = resolveSiteUrl();

/** Construit une URL absolue à partir d'un chemin commençant par « / ». */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
