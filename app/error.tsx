'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { reportBrowserError } from '@/lib/report-error';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('Erreur de rendu :', error);
    // Sans ça, une page qui casse chez un visiteur ne laisse aucune trace.
    reportBrowserError(error);
  }, [error]);

  return (
    <div className="max-container padding-container py-20">
      <div className="max-w-md mx-auto text-center">
        <div className="w-14 h-14 rounded-2xl bg-sahla-bgAlt flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="text-sahla-primary" size={26} aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-black text-sahla-dark mb-2">
          Ma khdemtch — ça n&apos;a pas marché
        </h1>
        <p className="text-sahla-textSecondary mb-8">
          Le contenu n&apos;a pas pu être chargé. C&apos;est de notre côté, pas du tien.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-sahla-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sahla-primaryDark focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Réessayer
          </button>
          <Link
            href="/"
            className="rounded-xl border border-sahla-bgAlt px-5 py-3 text-sm font-semibold text-sahla-dark transition-colors hover:bg-sahla-bgAlt focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-2"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
        {error.digest && (
          <p className="mt-8 font-mono text-xs text-sahla-textSecondary">
            Référence : {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
