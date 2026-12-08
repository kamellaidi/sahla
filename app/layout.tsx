import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';
import { SITE_URL } from '@/lib/site';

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
    // Pas de `twitter.card: 'summary_large_image'` tant qu'aucune image Open
    // Graph n'existe : une carte « grande image » sans image sort en lien nu.
    // Pas de `site: '@sahladz'` non plus, ce compte n'existe pas.
    twitter: {
      card: 'summary',
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        <main className="min-h-screen">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
