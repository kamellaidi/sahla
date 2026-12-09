import { PUB_DIFFUSION } from './pub';

/**
 * Données des pages légales, rassemblées ici pour qu'elles ne soient écrites
 * qu'une fois et restent vérifiables.
 */

/**
 * Adresse de contact publiée dans les mentions légales.
 *
 * La LCEN impose un moyen de joindre l'éditeur. Elle se renseigne par variable
 * d'environnement sur Vercel (Production et Preview), sans toucher au code :
 * NEXT_PUBLIC_CONTACT_EMAIL=contact@exemple.fr
 *
 * Valeur par défaut : l'adresse publiée par l'éditeur. La variable d'environnement
 * permet d'en changer sans redéploiement de code.
 */
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'sahla-app-dz@gmail.com';

/**
 * Identité de l'hébergeur.
 *
 * Relevée le 8 décembre 2026 sur https://vercel.com/legal/terms (version datée
 * du 19 octobre 2026) : la dénomination au préambule, l'adresse postale au
 * § 23.3.4, l'adresse de notification légale au § 23.3.9. Vercel ne publie pas
 * de numéro de téléphone sur cette page — le 800.352.5267 qui y figure est
 * celui de JAMS, son organisme d'arbitrage, et n'a pas à être cité ici.
 *
 * À revérifier à la source avant toute republication : ces mentions changent.
 */
export const HOST = {
  name: 'Vercel Inc.',
  address: '440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
  legalEmail: 'legalnotices@vercel.com',
  site: 'https://vercel.com',
} as const;

/**
 * Sous-traitants qui reçoivent des données techniques des visiteurs.
 *
 * Google LLC y figurait au titre des polices de caractères, chargées depuis
 * ses serveurs. Depuis le 9 décembre 2026 elles sont servies par le site
 * lui-même : plus aucune requête vers Google, donc plus de destinataire à
 * déclarer de ce chef.
 */
const PROCESSORS_BASE = [
  {
    name: 'Vercel Inc.',
    role: "Hébergement du site et journaux d'accès",
    location: 'États-Unis — les fonctions de rendu tournent dans la région iad1 (Washington)',
  },
  {
    name: 'Supabase',
    role: 'Base de données du dictionnaire, interrogée directement par le navigateur',
    location: 'Union européenne — projet hébergé dans la région eu-west-3 (Paris)',
  },
] as const;

/**
 * Google revient dans la liste des destinataires — mais seulement si la
 * publicité est réellement activée.
 *
 * La politique de confidentialité doit décrire ce que le site fait, pas ce
 * qu'il pourrait faire : annoncer un destinataire publicitaire alors qu'aucune
 * publicité ne tourne serait aussi faux que de l'omettre quand elle tourne.
 * D'où le branchement sur PUB_DIFFUSION — l'identifiant seul, qui sert à faire
 * vérifier le site, ne transmet rien à Google et n'a donc rien à déclarer.
 */
const PROCESSOR_PUB = {
  name: 'Google Ireland Ltd. (Google AdSense)',
  role: "Affichage des annonces publicitaires, uniquement après votre accord explicite",
  location:
    'Irlande, avec des transferts vers les États-Unis — aucune donnée ne lui est transmise tant que vous n\'avez pas accepté',
} as const;

export const PROCESSORS = PUB_DIFFUSION
  ? ([...PROCESSORS_BASE, PROCESSOR_PUB] as const)
  : PROCESSORS_BASE;
