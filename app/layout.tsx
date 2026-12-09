import type { Metadata } from 'next';
import { DM_Sans, Outfit, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';
import { SITE_URL } from '@/lib/site';
import { ADSENSE_CLIENT, PUB_ACTIVE } from '@/lib/pub';
import FournisseurConsentement from '@/components/pub/ConsentementPub';
import BandeauConsentement from '@/components/pub/BandeauConsentement';
import ScriptsPub from '@/components/pub/ScriptsPub';

/**
 * Polices servies depuis notre propre domaine.
 *
 * Elles venaient d'un `@import` vers fonts.googleapis.com dans globals.css.
 * Trois conséquences : une requête bloquante vers un tiers avant le premier
 * texte affiché, l'adresse IP de chaque visiteur envoyée à Google — qu'il
 * fallait déclarer dans la politique de confidentialité — et une CSP obligée
 * d'ouvrir `font-src` vers gstatic.
 *
 * `next/font/google` télécharge les fichiers **au build** et les sert depuis
 * le site. Aucune requête vers Google à l'exécution. `display: 'swap'` évite
 * le texte invisible pendant le chargement.
 */
const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-outfit',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ?? '';

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getSahlaStatsForMetadata();
  const n = (value: number) => value.toLocaleString('fr');
  const counts = stats
    ? ` ${n(stats.mots)} mots, ${n(stats.verbes)} verbes conjugués, ${n(stats.regles)} règles de grammaire.`
    : '';

  return {
    title: {
      default: 'Sahla — Apprendre la darija algérienne en arabizi',
      template: '%s | Sahla',
    },
    description:
      "Sahla, c'est l'app pour apprendre l'arabe algérien (darija) comme on le parle vraiment." +
      counts,
    metadataBase: new URL(SITE_URL),
    openGraph: {
      siteName: 'Sahla',
      locale: 'fr_FR',
      type: 'website',
    },
    // `app/opengraph-image.tsx` fournit désormais l'image : Next l'ajoute
    // automatiquement en `og:image` et `twitter:image` sur toutes les pages,
    // la carte « grande image » a donc de quoi s'afficher.
    // Pas de `site: '@sahladz'` : ce compte n'existe pas.
    twitter: {
      card: 'summary_large_image',
    },
    // Vérification de propriété pour Google Search Console. Se renseigne par
    // variable d'environnement (NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION), pour que
    // le code n'ait pas à changer quand on (re)vérifie le site. Omise si vide :
    // une balise de vérification vide ferait échouer la vérification.
    ...(GOOGLE_SITE_VERIFICATION
      ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
      : {}),
    // Vérification de propriété AdSense par balise meta plutôt que par le
    // script que Google propose de coller dans le <head>.
    //
    // Le script, lui, partirait chez tous les visiteurs dès le chargement,
    // donc avant tout consentement : il contournerait la bannière et viderait
    // de son sens le reste du dispositif. La balise meta fait le même travail
    // de vérification, ne charge rien et ne dépose rien.
    ...(PUB_ACTIVE
      ? { other: { 'google-adsense-account': ADSENSE_CLIENT } }
      : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${dmSans.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        {/* Le fournisseur de consentement enveloppe tout, mais reste inerte
            tant que NEXT_PUBLIC_ADSENSE_CLIENT n'est pas renseignée : pas de
            bandeau, pas de lecture du stockage, pas de script tiers. Le site
            se comporte alors exactement comme avant son ajout. */}
        <FournisseurConsentement>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <BandeauConsentement />
          <ScriptsPub />
          {/* Mesure d'audience Vercel : servie depuis /_vercel/insights, donc
              même origine — elle passe la CSP `script-src 'self'` sans
              l'assouplir, là où un script tiers (GA, Plausible) serait bloqué.
              Elle ne dépose aucun cookie, d'où l'absence de bannière. */}
          <Analytics />
        </FournisseurConsentement>
      </body>
    </html>
  );
}
