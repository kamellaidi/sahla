import { NextResponse } from 'next/server';

/**
 * Réception des erreurs survenues dans le navigateur.
 *
 * Il n'y avait aucune remontée : une page qui cassait en production ne laissait
 * de trace nulle part. Les erreurs serveur apparaissent déjà dans les journaux
 * Vercel ; celles du navigateur, non — c'est ce trou que cette route comble.
 *
 * Pas de service tiers, délibérément. La CSP du site interdit les scripts
 * extérieurs (`script-src 'self'`), donc un Sentry ou équivalent demanderait de
 * l'assouplir et d'ajouter un destinataire à la politique de confidentialité.
 * Ici on écrit dans la sortie standard, que Vercel collecte déjà.
 *
 * Cette route est publique, donc traitée comme telle : tout ce qui arrive est
 * tronqué, et le débit est plafonné pour qu'un envoi en boucle ne noie pas les
 * journaux.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Au-delà, le corps est ignoré sans être lu. */
const TAILLE_MAX_OCTETS = 4096;
/** Longueur conservée par champ texte. */
const LONGUEUR_MAX = 1000;
/** Plafond de signalements journalisés, par instance et par fenêtre. */
const MAX_PAR_FENETRE = 20;
const FENETRE_MS = 60_000;

let fenetreDebut = 0;
let compteur = 0;

function debitDepasse(): boolean {
  const maintenant = Date.now();
  if (maintenant - fenetreDebut > FENETRE_MS) {
    fenetreDebut = maintenant;
    compteur = 0;
  }
  compteur += 1;
  return compteur > MAX_PAR_FENETRE;
}

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur.slice(0, LONGUEUR_MAX) : '';
}

export async function POST(request: Request) {
  // Réponse volontairement identique dans tous les cas : cette route ne dit
  // rien à qui la sonde, et le navigateur n'a rien à faire du résultat.
  const ok = new NextResponse(null, { status: 204 });

  const taille = Number(request.headers.get('content-length') ?? '0');
  if (taille > TAILLE_MAX_OCTETS) return ok;
  if (debitDepasse()) return ok;

  let charge: unknown;
  try {
    charge = await request.json();
  } catch {
    return ok;
  }

  if (typeof charge !== 'object' || charge === null) return ok;
  const donnees = charge as Record<string, unknown>;

  console.error(
    '[erreur-navigateur]',
    JSON.stringify({
      message: texte(donnees.message) || '(sans message)',
      digest: texte(donnees.digest),
      chemin: texte(donnees.chemin),
      pile: texte(donnees.pile),
      navigateur: texte(request.headers.get('user-agent')),
      date: new Date().toISOString(),
    })
  );

  return ok;
}
