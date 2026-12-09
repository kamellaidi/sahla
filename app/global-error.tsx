'use client';

import { useEffect } from 'react';
import { reportBrowserError } from '@/lib/report-error';

/**
 * Dernier filet : les erreurs survenues dans le layout racine lui-même.
 *
 * `app/error.tsx` ne les attrape pas, puisqu'il vit *dans* ce layout. Ce
 * composant remplace donc tout le document — d'où les balises `html` et `body`,
 * que Next impose ici — et ne peut compter ni sur la navigation, ni sur le
 * pied de page, ni sur les styles du site. Le style est donc écrit sur place :
 * c'est le seul endroit du projet où c'est justifié.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportBrowserError(error);
  }, [error]);

  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          fontFamily: 'system-ui, sans-serif',
          backgroundColor: '#FBF7F0',
          color: '#1A1A2E',
        }}
      >
        <div style={{ maxWidth: '28rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            Ma khdemtch — ça n&apos;a pas marché
          </h1>
          <p style={{ color: '#5F5F6E', marginBottom: '1.5rem' }}>
            Le site n&apos;a pas pu s&apos;afficher. C&apos;est de notre côté, pas du tien.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              backgroundColor: '#C17817',
              color: '#FFFFFF',
              padding: '0.75rem 1.25rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Réessayer
          </button>
          {error.digest && (
            <p style={{ marginTop: '2rem', fontSize: '0.75rem', color: '#5F5F6E' }}>
              Référence : {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
