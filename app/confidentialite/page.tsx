import type { Metadata } from 'next';
import Link from 'next/link';
import LegalLayout from '@/components/legal/LegalLayout';
import LegalSection from '@/components/legal/LegalSection';
import ContactLine from '@/components/legal/ContactLine';
import { PROCESSORS } from '@/lib/legal';
import { PUB_DIFFUSION } from '@/lib/pub';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Politique de confidentialité — Sahla',
  description: PUB_DIFFUSION
    ? "Sahla ne demande aucun compte. Aucun traceur publicitaire n'est déposé sans votre accord. Ce que le site traite, pourquoi, et qui le reçoit."
    : 'Sahla ne demande aucun compte et ne dépose aucun cookie. Ce que le site traite, pourquoi, et qui le reçoit.',
  alternates: { canonical: absoluteUrl('/confidentialite') },
  robots: { index: true, follow: true },
};

export default function ConfidentialitePage() {
  return (
    <LegalLayout title="Politique de confidentialité" updatedAt="9 décembre 2026">
      <LegalSection title="En résumé">
        <ul className="list-disc space-y-1 pl-5">
          <li>Aucun compte, aucune inscription, aucun mot de passe.</li>
          {PUB_DIFFUSION ? (
            <>
              <li>
                <strong>Aucun traceur tant que vous n&apos;avez pas accepté</strong> : si vous
                refusez, ou si vous ne répondez pas, aucun script publicitaire n&apos;est chargé et
                rien n&apos;est écrit sur votre appareil. Le dictionnaire fonctionne à
                l&apos;identique.
              </li>
              <li>
                Si vous acceptez, le site affiche de la publicité Google, qui dépose des traceurs
                et peut servir à du ciblage. Vous pouvez revenir sur ce choix à tout moment depuis
                le pied de page.
              </li>
              <li>Aucun profilage effectué par l&apos;éditeur lui-même.</li>
            </>
          ) : (
            <>
              <li>
                <strong>Aucun cookie et aucun traceur</strong> : le site ne lit ni n&apos;écrit rien
                sur votre appareil. C&apos;est pourquoi aucune bannière de consentement ne vous est
                présentée.
              </li>
              <li>Aucune mesure d&apos;audience, aucune publicité, aucun profilage.</li>
            </>
          )}
          <li>Aucune donnée n&apos;est vendue ni cédée à des tiers.</li>
          <li>Aucun formulaire : le site ne vous demande jamais d&apos;écrire quoi que ce soit.</li>
        </ul>
        <p>
          Reste ce que toute consultation d&apos;un site implique techniquement, décrit ci-dessous
          sans rien omettre.
        </p>
      </LegalSection>

      <LegalSection title="Ce qui est traité">
        <p>
          Consulter le site fait transiter votre <strong>adresse IP</strong> et des données
          techniques de connexion (date et heure, page demandée, type de navigateur) dans les
          journaux des prestataires qui servent le site.
        </p>
        <p>
          Un point mérite d&apos;être signalé parce qu&apos;il n&apos;est pas évident : la recherche
          dans le dictionnaire est effectuée <strong>directement par votre navigateur</strong>
          auprès de la base de données. Votre adresse IP et les termes que vous recherchez sont donc
          reçus par l&apos;hébergeur de cette base, et pas seulement par l&apos;hébergeur du site.
          Ces requêtes ne sont associées à aucun identifiant qui permettrait de vous reconnaître
          d&apos;une visite à l&apos;autre.
        </p>
      </LegalSection>

      <LegalSection title="Pourquoi, et sur quelle base">
        <p>
          Ces données servent uniquement à faire fonctionner le site et à en assurer la sécurité
          (détecter un abus, diagnostiquer une panne). La base légale est l&apos;
          <strong>intérêt légitime</strong> de l&apos;éditeur à fournir un service en ligne qui
          fonctionne, au sens de l&apos;article 6.1.f du RGPD.
        </p>
        <p>
          Ces données ne sont jamais utilisées par l&apos;éditeur pour vous suivre, vous cibler ou
          vous identifier.
          {PUB_DIFFUSION
            ? " La publicité, qui relève d'une base légale différente — votre consentement —, fait l'objet d'une section distincte ci-dessous."
            : ''}
        </p>
      </LegalSection>

      <LegalSection title="Qui les reçoit">
        <div className="space-y-4">
          {PROCESSORS.map((p) => (
            <div key={p.name} className="rounded-lg border border-sahla-bgAlt bg-white p-4">
              <p className="font-semibold">{p.name}</p>
              <p className="text-sm">{p.role}</p>
              <p className="mt-1 text-sm text-sahla-textSecondary">{p.location}</p>
            </div>
          ))}
        </div>
        <p>
          L&apos;hébergeur est établi aux <strong>États-Unis</strong>, et les fonctions qui
          rendent les pages y sont exécutées. Des données techniques sont donc transférées hors
          de l&apos;Union européenne, sur la base des garanties contractuelles et des mécanismes
          d&apos;adéquation dont il se prévaut. La base de données, elle, est hébergée dans
          l&apos;Union européenne.
        </p>
        <p className="text-sm text-sahla-textSecondary">
          Les polices de caractères étaient chargées depuis les serveurs de Google, ce qui lui
          transmettait votre adresse IP. Elles sont servies par ce site depuis le 9 décembre 2026 :
          aucune requête n&apos;est plus adressée à Google lors de votre visite.
        </p>
      </LegalSection>

      {PUB_DIFFUSION && (
        <LegalSection title="Publicité">
          <p>
            Le site affiche de la publicité fournie par <strong>Google AdSense</strong>. Elle finance
            l&apos;hébergement et permet que Sahla reste gratuit et sans compte.
          </p>
          <p>
            Cette publicité repose sur des <strong>traceurs</strong> déposés sur votre appareil, qui
            permettent à Google de mesurer l&apos;affichage des annonces et, le cas échéant, de les
            personnaliser. La base légale n&apos;est plus l&apos;intérêt légitime mais votre{' '}
            <strong>consentement</strong>, au sens de l&apos;article 6.1.a du RGPD.
          </p>
          <p>
            Concrètement : tant que vous n&apos;avez pas cliqué sur « Accepter », le script
            publicitaire de Google <strong>n&apos;est pas chargé du tout</strong>. Refuser n&apos;est
            pas une préférence enregistrée pendant que les traceurs partent quand même — c&apos;est
            l&apos;absence de toute requête vers Google. Refuser ne retire aucune fonctionnalité.
          </p>
          <p>
            Vous pouvez changer d&apos;avis à tout moment : le lien{' '}
            <strong>« Gérer mon choix sur la publicité »</strong> en bas de chaque page rouvre la
            question.
          </p>
        </LegalSection>
      )}

      <LegalSection title="Combien de temps">
        <p>
          L&apos;éditeur ne conserve aucune donnée de son côté : il n&apos;a pas de base
          d&apos;utilisateurs. Les journaux techniques sont conservés par les prestataires
          ci-dessus, selon leurs propres durées, qui figurent dans leurs politiques respectives.
        </p>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>
          Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement,
          d&apos;opposition et de limitation sur les données qui vous concernent. Pour les exercer,
          écrivez à l&apos;éditeur.
        </p>
        <ContactLine />
        <p>
          Une limite honnête : en l&apos;absence de compte, l&apos;éditeur ne dispose
          d&apos;<strong>aucun moyen de relier une adresse IP à une personne</strong>, et donc
          d&apos;aucun moyen de retrouver vos données à partir d&apos;une demande. Une demande
          d&apos;accès ou d&apos;effacement doit donc être adressée aux prestataires qui détiennent
          les journaux.
        </p>
        <p>
          Vous pouvez également introduire une réclamation auprès de la{' '}
          <a
            href="https://www.cnil.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sahla-primaryDark underline"
          >
            CNIL
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Mineurs">
        <p>
          Le site est consultable par tous. Comme il ne collecte aucune donnée saisie et ne crée
          aucun compte, il ne traite pas de données d&apos;enfants d&apos;une manière qui
          nécessiterait un consentement parental.
        </p>
      </LegalSection>

      <LegalSection title="Modifications">
        <p>
          Cette page sera mise à jour si le site change — notamment s&apos;il adopte un jour une
          mesure d&apos;audience ou un formulaire de contribution. La date de dernière mise à jour
          figure en haut de page.
        </p>
        <p>
          Voir aussi les{' '}
          <Link href="/mentions-legales" className="text-sahla-primaryDark underline">
            mentions légales
          </Link>
          .
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
