import Link from 'next/link';
import Breadcrumbs from '@/components/ui/Breadcrumbs';

interface LegalLayoutProps {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}

/** Gabarit commun aux pages légales : largeur de lecture, titres, fil d'Ariane. */
export default function LegalLayout({ title, updatedAt, children }: LegalLayoutProps) {
  return (
    // Pas de <main> ici : app/layout.tsx en fournit déjà un, et deux repères
    // « main » dans la même page sont une violation WCAG.
    <div className="min-h-screen bg-sahla-bg">
      <div className="max-container padding-container py-10">
        <Breadcrumbs crumbs={[{ label: 'Accueil', href: '/' }, { label: title }]} />

        <h1 className="font-display text-3xl font-bold text-sahla-dark">{title}</h1>
        <p className="text-sm text-sahla-textSecondary mt-2">
          Dernière mise à jour : {updatedAt}
        </p>

        <div className="mt-8 max-w-2xl space-y-8 text-sahla-dark leading-relaxed">{children}</div>

        <p className="mt-12 text-sm">
          <Link href="/" className="text-sahla-primaryDark underline">
            Retour à l&apos;accueil
          </Link>
        </p>
      </div>
    </div>
  );
}
