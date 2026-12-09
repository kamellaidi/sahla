import { ADSENSE_CLIENT, PUB_ACTIVE } from '@/lib/pub';

/**
 * ads.txt — déclaration des vendeurs autorisés à vendre l'inventaire du site.
 *
 * Sans ce fichier, Google considère l'inventaire comme non authentifié et une
 * partie des annonceurs n'enchérit pas : le site affiche de la publicité qui
 * rapporte moins. C'est une ligne de texte, mais elle a un effet direct sur le
 * revenu.
 *
 * `f08c47fec0942fa0` est l'identifiant Google dans ce format, public et
 * identique pour tous les éditeurs AdSense ; seul `pub-...` est propre au site.
 *
 * Tant que la publicité n'est pas activée, la route répond 404 : publier un
 * ads.txt qui ne déclare personne n'apporte rien.
 */
export const dynamic = 'force-static';

export function GET() {
  if (!PUB_ACTIVE) {
    return new Response('Not found', { status: 404 });
  }

  const identifiantEditeur = ADSENSE_CLIENT.replace(/^ca-/, '');
  const corps = `google.com, ${identifiantEditeur}, DIRECT, f08c47fec0942fa0\n`;

  return new Response(corps, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
