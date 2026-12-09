'use client';

import Link from 'next/link';
import { PUB_DIFFUSION } from '@/lib/pub';
import { useConsentementPub } from './ConsentementPub';

/**
 * Bandeau de consentement publicitaire.
 *
 * Deux règles de la CNIL dictent sa forme, et elles ne sont pas décoratives :
 *
 *  1. **Refuser doit être aussi simple qu'accepter.** Les deux boutons ont donc
 *     la même taille, le même niveau de lisibilité et la même position. Un
 *     « Tout accepter » bien visible à côté d'un « paramétrer » en gris clair
 *     est précisément ce que la CNIL sanctionne.
 *  2. **Pas de dépôt avant le choix.** Le bandeau n'est pas une formalité
 *     affichée pendant que les scripts partent : aucun script publicitaire
 *     n'est monté tant que l'état n'est pas « accepte ».
 *
 * Il ne bloque pas la page (pas de `aria-modal`) : on peut lire le
 * dictionnaire sans répondre. C'est volontaire — un dictionnaire doit rester
 * consultable, et rien n'oblige à forcer la réponse tant que rien n'est déposé.
 */
export default function BandeauConsentement() {
  const { etat, accepter, refuser } = useConsentementPub();

  // Publicité non activée, ou choix déjà fait : rien à afficher.
  if (!PUB_DIFFUSION || etat !== 'inconnu') return null;

  return (
    <div
      role="region"
      aria-label="Consentement à la publicité"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-sahla-bgAlt bg-white p-4 shadow-lg sm:p-5"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-sahla-text">
          Sahla est gratuit. Pour le rester, le site peut afficher de la
          publicité, qui dépose des traceurs sur votre appareil.{' '}
          <strong className="font-semibold">
            Sans votre accord, aucun traceur n&apos;est déposé
          </strong>{' '}
          et le dictionnaire fonctionne à l&apos;identique.{' '}
          <Link
            href="/confidentialite"
            className="underline underline-offset-2 hover:text-sahla-primaryDark"
          >
            En savoir plus
          </Link>
          .
        </p>

        <div className="flex flex-shrink-0 gap-3">
          <button
            type="button"
            onClick={refuser}
            className="flex-1 rounded-xl border border-sahla-dark px-5 py-2.5 text-sm font-semibold text-sahla-dark transition-colors hover:bg-sahla-bgAlt sm:flex-none"
          >
            Refuser
          </button>
          <button
            type="button"
            onClick={accepter}
            className="flex-1 rounded-xl border border-sahla-dark bg-sahla-dark px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black sm:flex-none"
          >
            Accepter
          </button>
        </div>
      </div>
    </div>
  );
}
