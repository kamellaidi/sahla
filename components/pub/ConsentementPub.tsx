'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CONSENT_DUREE_MS, CONSENT_STORAGE_KEY, PUB_DIFFUSION } from '@/lib/pub';

/**
 * État du consentement publicitaire.
 *
 * Trois états, pas deux : tant qu'on ne sait pas (« inconnu »), aucun script
 * tiers ne doit partir. Le silence n'est pas un accord — c'est la règle du
 * RGPD, et c'est aussi la raison pour laquelle on ne peut pas charger AdSense
 * « en attendant » que l'utilisateur réponde.
 */
export type EtatConsentement = 'inconnu' | 'accepte' | 'refuse';

interface ValeurContexte {
  etat: EtatConsentement;
  accepter: () => void;
  refuser: () => void;
  /** Rouvre le choix, depuis le pied de page. Le RGPD exige qu'on puisse revenir dessus. */
  rouvrir: () => void;
}

const Contexte = createContext<ValeurContexte>({
  etat: 'inconnu',
  accepter: () => {},
  refuser: () => {},
  rouvrir: () => {},
});

export function useConsentementPub() {
  return useContext(Contexte);
}

interface Enregistrement {
  etat: 'accepte' | 'refuse';
  date: number;
}

function lireChoixStocke(): EtatConsentement {
  try {
    const brut = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!brut) return 'inconnu';
    const enregistrement = JSON.parse(brut) as Partial<Enregistrement>;
    if (enregistrement.etat !== 'accepte' && enregistrement.etat !== 'refuse') {
      return 'inconnu';
    }
    if (typeof enregistrement.date !== 'number') return 'inconnu';
    // Choix périmé : on redemande plutôt que de prolonger indéfiniment.
    if (Date.now() - enregistrement.date > CONSENT_DUREE_MS) return 'inconnu';
    return enregistrement.etat;
  } catch {
    // localStorage indisponible (navigation privée stricte, stockage plein) :
    // on reste sur « inconnu », donc aucun script tiers.
    return 'inconnu';
  }
}

function ecrireChoix(etat: 'accepte' | 'refuse') {
  try {
    const enregistrement: Enregistrement = { etat, date: Date.now() };
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(enregistrement));
  } catch {
    // Le choix vaudra pour la session en cours seulement. Préférable à une
    // erreur affichée à l'utilisateur.
  }
}

/**
 * Fournit l'état du consentement à toute l'application.
 *
 * Quand la publicité n'est pas activée (`PUB_DIFFUSION` faux, l'état par défaut
 * aujourd'hui), le composant ne lit rien, n'écrit rien et laisse l'état à
 * « inconnu » : le site se comporte exactement comme avant, sans bannière.
 */
export default function FournisseurConsentement({
  children,
}: {
  children: React.ReactNode;
}) {
  const [etat, setEtat] = useState<EtatConsentement>('inconnu');

  useEffect(() => {
    if (!PUB_DIFFUSION) return;
    setEtat(lireChoixStocke());
  }, []);

  const accepter = useCallback(() => {
    ecrireChoix('accepte');
    setEtat('accepte');
  }, []);

  const refuser = useCallback(() => {
    ecrireChoix('refuse');
    setEtat('refuse');
  }, []);

  const rouvrir = useCallback(() => {
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      /* sans effet si le stockage est indisponible */
    }
    setEtat('inconnu');
  }, []);

  return (
    <Contexte.Provider value={{ etat, accepter, refuser, rouvrir }}>
      {children}
    </Contexte.Provider>
  );
}
