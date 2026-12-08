import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';
import { SITE_URL } from '@/lib/site';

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
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Footer />
        {/* Mesure d'audience Vercel : servie depuis /_vercel/insights, donc
            même origine — elle passe la CSP `script-src 'self'` sans
            l'assouplir, là où un script tiers (GA, Plausible) serait bloqué.
            Elle ne dépose aucun cookie, d'où l'absence de bannière. */}
        <Analytics />
      </body>
    </html>
  );
}
