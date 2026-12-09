/**
 * Signale au serveur une erreur survenue dans le navigateur.
 *
 * Volontairement silencieuse : si le signalement échoue, on n'ajoute pas une
 * erreur à l'erreur. `keepalive` laisse la requête partir même si la page est
 * en train d'être quittée, ce qui est fréquent après un plantage.
 */
export function reportBrowserError(error: Error & { digest?: string }): void {
  if (typeof window === 'undefined') return;

  try {
    void fetch('/api/erreurs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        chemin: window.location.pathname + window.location.search,
        pile: error.stack,
      }),
    }).catch(() => {});
  } catch {
    // Rien à faire : un signalement perdu ne doit jamais casser la page.
  }
}
