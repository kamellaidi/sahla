'use client';

import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, PUB_DIFFUSION, PUB_SLOTS, type PubSlotName } from '@/lib/pub';
import { useConsentementPub } from './ConsentementPub';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface Props {
  /** Lequel des emplacements déclarés dans lib/pub.ts. */
  nom: PubSlotName;
  className?: string;
}

/**
 * Un emplacement publicitaire.
 *
 * Ne rend **rien du tout** — pas même un cadre réservé — dans tous les cas où
 * la publicité ne peut pas s'afficher : identifiant éditeur absent, bloc non
 * créé dans la console AdSense, ou accord non donné. Un cadre vide sur une
 * fiche de mot est pire qu'une absence de publicité : il décale la mise en
 * page et donne l'impression d'un site cassé.
 *
 * La mention « Publicité » est obligatoire : l'article L.122-1 du code de la
 * consommation interdit de présenter une publicité de façon à la confondre
 * avec le contenu.
 */
export default function EmplacementPub({ nom, className = '' }: Props) {
  const { etat } = useConsentementPub();
  const slot = PUB_SLOTS[nom];
  const pousse = useRef(false);
  const affichable = PUB_DIFFUSION && Boolean(slot) && etat === 'accepte';

  useEffect(() => {
    if (!affichable || pousse.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
      // Une seule poussée par emplacement : AdSense lève une erreur si on
      // redemande un remplissage pour un bloc déjà servi (ce qui arriverait à
      // chaque re-rendu React sans ce garde-fou).
      pousse.current = true;
    } catch {
      // Bloqueur de publicité, script non chargé : l'emplacement reste vide,
      // ce qui est sans conséquence pour le reste de la page.
    }
  }, [affichable]);

  if (!affichable) return null;

  return (
    <aside className={`my-8 ${className}`} aria-label="Publicité">
      <p className="mb-1 text-center text-xs uppercase tracking-wide text-sahla-textSecondary">
        Publicité
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
