/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== 'production';

// Publicité : la CSP ne s'ouvre aux domaines Google que si un identifiant
// éditeur AdSense valide est renseigné. Tant qu'il ne l'est pas, les en-têtes
// restent exactement ce qu'ils étaient — on ne paie pas le prix d'une
// protection affaiblie pour une publicité qui ne tourne pas.
//
// La règle est dupliquée depuis lib/pub.ts : next.config.js est du CommonJS
// chargé avant la compilation TypeScript, il ne peut pas importer ce module.
// Même valeur de repli que lib/pub.ts, qui explique pourquoi elle est en clair.
const adsenseClient = (
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT || 'ca-pub-8252710585208804'
).trim();
const adsenseSlots = [
  process.env.NEXT_PUBLIC_ADSENSE_SLOT_FICHE,
  process.env.NEXT_PUBLIC_ADSENSE_SLOT_LISTE,
].filter((slot) => (slot || '').trim().length > 0);

// La CSP ne s'ouvre que si des annonces peuvent réellement être servies :
// identifiant éditeur valide ET au moins un bloc créé. Un identifiant seul
// sert à faire vérifier le site par Google (balise meta, ads.txt), ce qui ne
// charge aucun script et ne justifie donc aucun assouplissement.
const pubActive =
  /^ca-pub-\d{16}$/.test(adsenseClient) && adsenseSlots.length > 0;

const pubHosts = {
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
};

/** Ajoute les domaines publicitaires d'une directive, si la publicité est active. */
const avecPub = (categorie) =>
  pubActive ? ` ${pubHosts[categorie].join(' ')}` : '';

// Origine Supabase, pour n'autoriser que celle-là en connect-src.
const supabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
  } catch {
    return '';
  }
})();

// Next injecte des scripts inline pour l'hydratation. Une CSP stricte à base de
// nonce demanderait un middleware qui réécrit l'en-tête à chaque requête ; ici
// on reste sur 'unsafe-inline' pour les scripts, ce qui ferme déjà le
// chargement de scripts tiers. 'unsafe-eval' n'est nécessaire qu'en dev.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${avecPub('script')}`,
  "style-src 'self' 'unsafe-inline'",
  // Les polices sont servies depuis notre domaine depuis le 9 décembre 2026
  // (next/font/google les télécharge au build). Plus aucune ouverture vers
  // fonts.googleapis.com ni fonts.gstatic.com n'est nécessaire.
  "font-src 'self'",
  `img-src 'self' data:${avecPub('img')}`,
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ''}${avecPub('connect')}`,
  // Les annonces sont servies dans des iframes Google : sans frame-src, la CSP
  // les bloque et les emplacements restent vides.
  `frame-src 'self'${avecPub('frame')}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig = {
  images: {
    remotePatterns: [],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
