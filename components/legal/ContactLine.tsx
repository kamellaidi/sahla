import { CONTACT_EMAIL } from '@/lib/legal';

/**
 * Affiche l'adresse de contact, ou dit franchement qu'elle manque.
 *
 * Mieux vaut un manque visible qu'une adresse inventée : la LCEN demande un
 * moyen de contact réel, et une adresse qui ne répond pas ne vaut rien.
 */
export default function ContactLine() {
  if (!CONTACT_EMAIL) {
    return (
      <p className="rounded-lg border border-sahla-primary bg-sahla-bgAlt p-3 text-sm">
        L&apos;adresse de contact n&apos;est pas encore renseignée. En attendant, vous pouvez
        écrire à l&apos;hébergeur, dont les coordonnées figurent ci-dessous.
      </p>
    );
  }

  return (
    <p>
      Contact :{' '}
      <a href={`mailto:${CONTACT_EMAIL}`} className="text-sahla-primaryDark underline">
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}
