/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== 'production';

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
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // Les polices sont servies depuis notre domaine depuis le 9 décembre 2026
  // (next/font/google les télécharge au build). Plus aucune ouverture vers
  // fonts.googleapis.com ni fonts.gstatic.com n'est nécessaire.
  "font-src 'self'",
  "img-src 'self' data:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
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
