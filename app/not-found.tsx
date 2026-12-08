import Link from 'next/link';
import { SearchX } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';

export default function NotFound() {
  return (
    <div className="max-container padding-container py-20">
      <div className="max-w-md mx-auto text-center">
        <div className="w-14 h-14 rounded-2xl bg-sahla-bgAlt flex items-center justify-center mx-auto mb-5">
          <SearchX className="text-sahla-primary" size={26} aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-black text-sahla-dark mb-2">
          Makanch — introuvable
        </h1>
        <p className="text-sahla-textSecondary mb-8">
          Cette page n&apos;existe pas. Essaie une recherche dans le dictionnaire.
        </p>
        <SearchBar compact className="mb-6" />
        <Link
          href="/dictionnaire"
          className="text-sm font-semibold text-sahla-primaryDark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2 rounded"
        >
          Parcourir le dictionnaire →
        </Link>
      </div>
    </div>
  );
}
