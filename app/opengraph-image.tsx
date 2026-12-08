import { ImageResponse } from 'next/og';
import tailwindConfig from '@/tailwind.config';

/**
 * Image de partage du site (Open Graph / Twitter Card).
 *
 * Next détecte ce fichier à la racine de `app/` et ajoute automatiquement
 * `og:image` et `twitter:image` sur toutes les pages qui n'en déclarent pas
 * d'autre. Sans elle, un lien Sahla collé dans WhatsApp, Reddit ou Instagram
 * sortait en texte nu.
 *
 * Contraintes volontaires :
 * - Aucun caractère arabe. `ImageResponse` n'embarque qu'une police latine par
 *   défaut ; un glyphe non couvert sortirait en carré vide. Les exemples sont
 *   donc en arabizi, ce qui est de toute façon le sujet du site.
 * - Aucun chiffre du corpus (nombre de mots, de verbes…). Ils bougent à chaque
 *   import, et une image mise en cache par les réseaux sociaux ne se corrige
 *   pas. Le texte reste donc vrai dans le temps.
 * - Les trois exemples sont des entrées réelles de la table `mots`, vérifiées
 *   en base, et portent toutes un chiffre : c'est le point d'accroche du sujet
 *   (« le 3 et le 7 sont des lettres »), et ce que les gens cherchent.
 */

export const runtime = 'edge';
export const alt =
  'Sahla — dictionnaire et apprentissage de la darija algérienne écrite en arabizi';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Les couleurs viennent de la charte, pas de hex écrits ici : `ImageResponse`
// ne connaît pas Tailwind, mais la source de vérité reste la même.
const palette = (
  tailwindConfig.theme!.extend!.colors as { sahla: Record<string, string> }
).sahla;

/** Entrées réelles de la table `mots`, choisies pour leurs chiffres. */
const EXAMPLES = [
  { arabizi: 'za3fane', fr: 'en colère' },
  { arabizi: 'ji3an', fr: 'affamé' },
  { arabizi: 'm7ayyer', fr: 'perplexe' },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: palette.bg,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: '56px 80px 0',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 100,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: palette.dark,
            }}
          >
            <span>sahla</span>
            <span style={{ color: palette.primary }}>.dz</span>
          </div>

          <div
            style={{
              fontSize: 40,
              lineHeight: 1.25,
              color: palette.textSecondary,
              marginTop: 14,
              maxWidth: 860,
            }}
          >
            Apprends l&apos;arabe algérien comme on le parle vraiment.
          </div>

          <div style={{ display: 'flex', gap: 18, marginTop: 34 }}>
            {EXAMPLES.map(({ arabizi, fr }) => (
              <div
                key={arabizi}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  backgroundColor: palette.bgAlt,
                  border: `2px solid ${palette.primary}`,
                  borderRadius: 18,
                  padding: '16px 26px',
                }}
              >
                <span style={{ fontSize: 38, color: palette.primaryDark }}>{arabizi}</span>
                <span style={{ fontSize: 26, color: palette.textSecondary }}>{fr}</span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 28, color: palette.textSecondary, marginTop: 18 }}>
            Le 3 et le 7 sont des lettres, pas des chiffres.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: palette.dark,
            color: '#FFFFFF',
            padding: '28px 80px',
            fontSize: 30,
          }}
        >
          <span>Dictionnaire · Conjugaison · Grammaire · Dialogues</span>
          <span style={{ color: palette.primary }}>Gratuit, sans compte</span>
        </div>
      </div>
    ),
    size
  );
}
