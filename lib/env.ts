/**
 * Validation des variables d'environnement au démarrage.
 * Mieux vaut échouer tout de suite avec un message clair qu'avec un
 * `undefined` silencieux au premier appel réseau.
 */
function requireEnv(name: string, value: string | undefined): string {
  if (!value || value.trim() === '') {
    throw new Error(
      `Variable d'environnement manquante : ${name}. ` +
        'Copie .env.local.example vers .env.local et renseigne-la.'
    );
  }
  return value.trim();
}

function requireUrl(name: string, value: string | undefined): string {
  const raw = requireEnv(name, value);
  try {
    new URL(raw);
  } catch {
    throw new Error(`Variable d'environnement invalide : ${name} doit être une URL absolue (reçu "${raw}").`);
  }
  return raw;
}

export const env = {
  supabaseUrl: requireUrl('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
};
