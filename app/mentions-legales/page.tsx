import type { Metadata } from 'next';
import Link from 'next/link';
import LegalLayout from '@/components/legal/LegalLayout';
import LegalSection from '@/components/legal/LegalSection';
import ContactLine from '@/components/legal/ContactLine';
import { HOST } from '@/lib/legal';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Mentions légales — Sahla',
  description:
    "Identification de l'éditeur et de l'hébergeur du site Sahla, dictionnaire de darija algérienne en arabizi.",
  alternates: { canonical: absoluteUrl('/mentions-legales') },
  robots: { index: true, follow: true },
};

export default function MentionsLegalesPage() {
  return (
    <LegalLayout title="Mentions légales" updatedAt="8 décembre 2026">
      <LegalSection title="Le site">
        <p>
          <strong>Sahla</strong> est un dictionnaire et un outil d&apos;apprentissage de la darija
          algérienne écrite en arabizi, accessible à l&apos;adresse{' '}
          <span className="font-arabizi">sahla-dz.vercel.app</span>.
        </p>
        <p>
          Il est <strong>gratuit</strong>, ne comporte ni publicité, ni boutique, ni don, et ne
          demande aucune inscription.
        </p>
      </LegalSection>

      <LegalSection title="Éditeur">
        <p>
          Le site est édité par une personne physique, à titre <strong>non professionnel</strong> et
          sans but lucratif.
        </p>
        <p>
          À ce titre, et conformément au second alinéa du 2° du III de l&apos;article 6 de la loi
          n° 2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie numérique, l&apos;éditeur
          a choisi de ne pas rendre publics son nom et son adresse, afin de préserver son anonymat.
          Ces éléments d&apos;identification ont été communiqués à l&apos;hébergeur du site, désigné
          ci-dessous, qui est tenu de les conserver.
        </p>
        <ContactLine />
      </LegalSection>

      <LegalSection title="Hébergeur">
        <p>Le site est hébergé par :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>{HOST.name}</strong>
          </li>
          <li>{HOST.address}</li>
          <li>
            Notifications légales :{' '}
            <a href={`mailto:${HOST.legalEmail}`} className="text-sahla-primaryDark underline">
              {HOST.legalEmail}
            </a>
          </li>
          <li>
            <a
              href={HOST.site}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sahla-primaryDark underline"
            >
              {HOST.site}
            </a>
          </li>
        </ul>
        <p className="text-sm text-sahla-textSecondary">
          Coordonnées relevées le 8 décembre 2026 dans les conditions de service publiées par
          l&apos;hébergeur. Celui-ci ne publie pas de numéro de téléphone de contact général.
        </p>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          Le code source du site est publié sur un dépôt public. Le contenu du dictionnaire — choix
          des entrées, traductions, phrases d&apos;exemple, règles de grammaire et dialogues —
          constitue une base de données dont la reproduction, même partielle, n&apos;est pas libre.
        </p>
        <p>
          Une partie des entrées du lexique provient d&apos;une méthode d&apos;apprentissage publiée
          et n&apos;est donc pas une création originale de l&apos;éditeur. Toute demande relative à
          ces contenus peut être adressée à l&apos;éditeur, qui y donnera suite.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Le site n&apos;utilise ni compte, ni cookie, ni traceur. Les traitements de données
          limités qu&apos;implique sa consultation sont décrits dans la{' '}
          <Link href="/confidentialite" className="text-sahla-primaryDark underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Exactitude du contenu">
        <p>
          Sahla décrit un usage oral et vivant, dont la transcription en caractères latins
          n&apos;est pas normalisée et dont les formes varient d&apos;une région d&apos;Algérie à
          l&apos;autre. Le contenu est fourni en l&apos;état, sans garantie
          d&apos;exhaustivité ni d&apos;exactitude, et ne saurait se substituer à un enseignement
          ou à une traduction professionnelle.
        </p>
        <p>
          Une erreur, une traduction contestable ou un contenu jugé inapproprié peuvent être
          signalés à l&apos;éditeur, qui corrigera ou retirera l&apos;entrée concernée.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
