/**
 * Configuration publicitaire, en un seul endroit.
 *
 * Tout le dispositif est **inerte par défaut**. Rien ne s'affiche, aucun script
 * tiers n'est chargé, aucune bannière de consentement n'apparaît et la CSP
 * reste fermée tant que `NEXT_PUBLIC_ADSENSE_CLIENT` n'est pas renseignée.
 *
 * Le jour où Google accepte le site, il suffit d'ajouter sur Vercel :
 *   NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-0000000000000000
 * et de redéployer. Aucune ligne de code à toucher.
 *
 * Pourquoi une variable et pas l'identifiant en dur : l'identifiant n'existe
 * pas encore (il est délivré à l'acceptation), et tant qu'il n'existe pas, un
 * site qui charge AdSense avec un identifiant vide affiche des cadres morts et
 * ouvre sa CSP pour rien.
 */

/** Identifiant éditeur AdSense, de la forme « ca-pub-0000000000000000 ». */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() ?? '';

/**
 * Un identifiant AdSense valide est « ca-pub- » suivi de 16 chiffres.
 * On vérifie la forme plutôt que la simple présence : une variable remplie à
 * moitié (« ca-pub- », une valeur de test) produirait des emplacements vides et
 * une CSP ouverte sans contrepartie.
 */
export const PUB_ACTIVE = /^ca-pub-\d{16}$/.test(ADSENSE_CLIENT);

/**
 * Identifiants des blocs publicitaires, créés dans la console AdSense.
 *
 * Chaque emplacement du site a son bloc, pour que les statistiques AdSense
 * disent lequel rapporte. Un emplacement dont le bloc n'est pas renseigné ne
 * s'affiche pas : mieux vaut pas de pub qu'un cadre vide.
 */
export const PUB_SLOTS = {
  /** Bas de fiche de mot — la page la plus nombreuse du site. */
  ficheMot: process.env.NEXT_PUBLIC_ADSENSE_SLOT_FICHE?.trim() ?? '',
  /** Bas de la liste du dictionnaire. */
  listeDictionnaire: process.env.NEXT_PUBLIC_ADSENSE_SLOT_LISTE?.trim() ?? '',
} as const;

export type PubSlotName = keyof typeof PUB_SLOTS;

/**
 * La diffusion d'annonces est un cran au-delà de l'identifiant éditeur.
 *
 * Deux étapes distinctes, et les confondre coûterait cher :
 *
 *  - `PUB_ACTIVE` suffit à **faire vérifier le site** par Google. Il émet la
 *    balise meta d'identification et sert /ads.txt. Ni l'une ni l'autre ne
 *    dépose quoi que ce soit chez le visiteur : aucun consentement n'est requis,
 *    donc aucune bannière n'est montrée.
 *  - `PUB_DIFFUSION` conditionne tout ce qui touche réellement le visiteur :
 *    la bannière de consentement, le script AdSense, les emplacements, et
 *    l'ouverture de la CSP. Il exige qu'au moins un bloc existe.
 *
 * Pourquoi : demander son consentement à quelqu'un alors qu'aucune annonce ne
 * peut s'afficher, c'est lui faire payer une gêne pour rien — et l'habituer à
 * refuser avant même qu'il y ait quelque chose à accepter.
 */
export const PUB_DIFFUSION =
  PUB_ACTIVE && Object.values(PUB_SLOTS).some((slot) => slot.length > 0);

/** Domaines que la CSP doit ouvrir pour qu'AdSense fonctionne. */
export const PUB_CSP_HOSTS = {
  script: [
    'https://pagead2.googlesyndication.com',
    'https://partner.googleadservices.com',
    'https://tpc.googlesyndication.com',
    'https://fundingchoicesmessages.google.com',
  ],
  frame: [
    'https://googleads.g.doubleclick.net',
    'https://tpc.googlesyndication.com',
    'https://www.google.com',
  ],
  img: [
    'https://pagead2.googlesyndication.com',
    'https://googleads.g.doubleclick.net',
    'https://tpc.googlesyndication.com',
    'https://www.google.com',
    'https://www.gstatic.com',
  ],
  connect: [
    'https://pagead2.googlesyndication.com',
    'https://googleads.g.doubleclick.net',
    'https://ep1.adtrafficquality.google',
    'https://ep2.adtrafficquality.google',
  ],
} as const;

/** Clé de stockage du choix de l'utilisateur, et durée de validité. */
export const CONSENT_STORAGE_KEY = 'sahla-consentement-pub';
/** La CNIL recommande de redemander au plus tard au bout de six mois. */
export const CONSENT_DUREE_MS = 1000 * 60 * 60 * 24 * 183;
