import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import type { Conjugaison, Verbe } from '@/lib/types';
import { PRONOMS, PRONOM_LABELS } from '@/lib/types';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { ChevronLeft } from 'lucide-react';

/**
 * Pré-rendu au build, revalidé une fois par jour.
 *
 * Cette route portait `force-dynamic`, qui **annule** `generateStaticParams()`
 * juste en dessous : les 69 verbes conjugués étaient énumérés puis jetés, et chaque
 * consultation repartait interroger Supabase. Le tableau récapitulatif du
 * build était trompeur, il les marquait quand même `●` (SSG).
 */
export const revalidate = 86400;
export const dynamicParams = true;

/**
 * Next 15 : `params` et `searchParams` sont des promesses.
 *
 * Le routeur ne peut plus les livrer de façon synchrone, parce qu'il ne connaît
 * pas toujours l'URL complète au moment où il commence à rendre la page. Il
 * faut donc les attendre avant de s'en servir, dans `generateMetadata` comme
 * dans le composant.
 */
interface Props {
  params: Promise<{ verbId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { verbId } = await params;
  const data = unwrap(
    `Verbe "${verbId}"`,
    await supabase
      .from('verbes')
      .select('verbe_arabizi, sens_fr')
      .eq('verb_id', verbId)
      .maybeSingle()
  );
  if (!data) return { title: 'Verbe introuvable' };
  return {
    title: `${data.verbe_arabizi} — Conjugaison complète`,
    description: `Conjugaison complète du verbe ${data.verbe_arabizi} (${data.sens_fr}) en darija algérienne. Passé, présent et impératif.`,
  };
}

export async function generateStaticParams() {
  const data = unwrap('Identifiants des verbes', await supabase.from('verbes').select('verb_id'));
  return (data ?? []).map(({ verb_id }) => ({ verbId: verb_id }));
}

const TEMPS_CONFIG = {
  Passé: { bg: 'bg-conj-passe', header: 'bg-sahla-olive text-white', border: 'border-sahla-olive/20' },
  Présent: { bg: 'bg-conj-present', header: 'bg-sahla-blueDark text-white', border: 'border-sahla-blue/20' },
  Impératif: { bg: 'bg-sahla-bgAlt', header: 'bg-sahla-primaryDark text-white', border: 'border-sahla-primary/20' },
} as const;

type Temps = keyof typeof TEMPS_CONFIG;

export default async function ConjugaisonVerbePage({ params }: Props) {
  const { verbId } = await params;
  const [verbeResult, conjResult] = await Promise.all([
    supabase.from('verbes').select('*').eq('verb_id', verbId).maybeSingle(),
    supabase.from('conjugaisons').select('*').eq('verb_id', verbId),
  ]);

  const verbe = unwrap(`Verbe "${verbId}"`, verbeResult);
  const conjData = unwrap(`Conjugaisons du verbe "${verbId}"`, conjResult);

  if (!verbe) notFound();

  const conjugaisons = (conjData ?? []) as Conjugaison[];

  // Mots liés à ce verbe
  const motLies = unwrap(
    `Mots liés au verbe "${verbId}"`,
    await supabase
      .from('mots')
      .select('id, mot_arabizi, slug, traduction_fr')
      .eq('verb_id', verbId)
      .limit(5)
  );

  return (
    <div className="max-container padding-container py-8">
      <Breadcrumbs
        crumbs={[
          { label: 'Accueil', href: '/' },
          { label: 'Conjugaison', href: '/conjugaison' },
          { label: verbe.verbe_arabizi },
        ]}
      />

      <div className="mb-8">
        <h1 className="font-display font-arabizi text-4xl font-black text-sahla-dark mb-1">{verbe.verbe_arabizi}</h1>
        <p className="text-xl text-sahla-textSecondary">{verbe.sens_fr}</p>
        <p className="text-sahla-textSecondary text-sm mt-1 font-mono">{verbe.verb_id}</p>
      </div>

      {/* Tableaux de conjugaison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {(Object.keys(TEMPS_CONFIG) as Temps[]).map((temps) => {
          const conj = conjugaisons.find((c) => c.temps === temps);
          const cfg = TEMPS_CONFIG[temps];
          return (
            <div
              key={temps}
              className={`rounded-2xl border ${cfg.border} overflow-hidden`}
            >
              <div className={`px-5 py-3 ${cfg.header}`}>
                <h2 className="font-display font-bold text-base">{temps}</h2>
              </div>
              <table className={`w-full text-sm ${cfg.bg}`}>
                <caption className="sr-only">{`Conjugaison de ${verbe.verbe_arabizi} au ${temps}`}</caption>
                <tbody>
                  {PRONOMS.map((pronom) => (
                    <tr key={pronom} className="border-b border-white/60 last:border-0">
                      <th scope="row" className="px-4 py-2.5 text-left text-xs font-medium text-sahla-textSecondary">
                        {PRONOM_LABELS[pronom]}
                      </th>
                      <td className="px-4 py-2.5 font-bold text-sahla-dark text-right font-arabizi">
                        {conj?.[pronom] ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      {/* Mots du dictionnaire liés à ce verbe */}
      {motLies && motLies.length > 0 && (
        <div className="bg-white rounded-2xl border border-sahla-bgAlt p-6">
          <h2 className="font-display font-bold text-sahla-dark mb-4">Dans le dictionnaire</h2>
          <div className="flex flex-wrap gap-2">
            {motLies.map((m) => (
              <Link
                key={m.id}
                href={`/dictionnaire/${m.slug}`}
                className="inline-flex items-center gap-2 bg-sahla-bg hover:bg-sahla-bgAlt border border-sahla-bgAlt rounded-lg px-3 py-2 text-sm transition-colors"
              >
                <span className="font-arabizi font-semibold text-sahla-dark">{m.mot_arabizi}</span>
                <span className="text-sahla-textSecondary text-xs">— {m.traduction_fr}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8">
        <Link
          href="/conjugaison"
          className="inline-flex items-center gap-1 text-sm text-sahla-textSecondary hover:text-sahla-primaryDark transition-colors"
        >
          <ChevronLeft size={16} />
          Retour à tous les verbes
        </Link>
      </div>
    </div>
  );
}
