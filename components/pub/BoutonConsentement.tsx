'use client';

import { PUB_DIFFUSION } from '@/lib/pub';
import { useConsentementPub } from './ConsentementPub';

/**
 * Permet de revenir sur son choix depuis le pied de page.
 *
 * Le RGPD exige qu'un consentement soit aussi facile à retirer qu'à donner.
 * Un bandeau qu'on ne peut plus rouvrir une fois fermé ne remplit pas cette
 * condition : ce bouton est donc obligatoire, pas un confort.
 *
 * Invisible tant que la publicité n'est pas activée — il n'y aurait rien à
 * gérer.
 */
export default function BoutonConsentement({ className = '' }: { className?: string }) {
  const { rouvrir } = useConsentementPub();

  if (!PUB_DIFFUSION) return null;

  return (
    <button
      type="button"
      onClick={rouvrir}
      className={`underline underline-offset-2 transition-colors hover:text-sahla-primaryDark ${className}`}
    >
      Gérer mon choix sur la publicité
    </button>
  );
}
