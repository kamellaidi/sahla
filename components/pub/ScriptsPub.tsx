'use client';

import Script from 'next/script';
import { ADSENSE_CLIENT, PUB_DIFFUSION } from '@/lib/pub';
import { useConsentementPub } from './ConsentementPub';

/**
 * Charge le script AdSense — et seulement après un accord explicite.
 *
 * Le composant ne rend rien tant que l'état n'est pas « accepte ». Ce n'est pas
 * une précaution de confort : c'est ce qui rend le bandeau sincère. Un bandeau
 * affiché pendant que le script est déjà parti n'a aucune valeur juridique.
 *
 * `strategy="afterInteractive"` : le script part une fois la page utilisable,
 * donc il ne retarde pas l'affichage du dictionnaire.
 */
export default function ScriptsPub() {
  const { etat } = useConsentementPub();

  if (!PUB_DIFFUSION || etat !== 'accepte') return null;

  return (
    <Script
      id="adsense"
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
    />
  );
}
