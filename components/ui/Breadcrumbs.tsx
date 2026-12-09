import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/lib/site';

interface Crumb {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  crumbs: Crumb[];
}

/**
 * Fil d'Ariane, avec ses données structurées.
 *
 * Le `BreadcrumbList` est émis ici plutôt que dans chaque page : les quatre
 * sections qui affichent un fil d'Ariane le déclarent ainsi toutes, sans
 * risque qu'une l'oublie ou que les deux versions divergent. Google s'en sert
 * pour remplacer l'URL par le chemin de navigation dans ses résultats.
 *
 * Seuls les éléments qui portent un lien reçoivent une `item` : le dernier
 * maillon est la page courante, et schema.org n'attend pas d'URL pour lui.
 */
function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: absoluteUrl(crumb.href) } : {}),
    })),
  };
}

export default function Breadcrumbs({ crumbs }: BreadcrumbsProps) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd(crumbs)),
        }}
      />
      <nav
        aria-label="Fil d'ariane"
        className="flex items-center gap-1 text-sm text-sahla-textSecondary mb-4 flex-wrap"
      >
        {crumbs.map((crumb, index) => (
          <span key={index} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight size={14} className="text-sahla-textSecondary" />
            )}
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="hover:text-sahla-primaryDark transition-colors"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="text-sahla-dark font-medium">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
    </>
  );
}
