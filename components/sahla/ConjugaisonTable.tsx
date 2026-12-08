'use client';

import { useState, useId } from 'react';
import type { Conjugaison } from '@/lib/types';
import { PRONOMS, PRONOM_LABELS } from '@/lib/types';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface ConjugaisonTableProps {
  conjugaisons: Conjugaison[];
  verbId: string;
  verbeArabizi?: string;
  showLink?: boolean;
}

const TEMPS_CONFIG = {
  Passé: {
    label: 'Passé',
    bg: 'bg-conj-passe',
    activeBg: 'bg-sahla-olive',
    border: 'border-sahla-olive/20',
  },
  Présent: {
    label: 'Présent',
    bg: 'bg-conj-present',
    activeBg: 'bg-sahla-blueDark',
    border: 'border-sahla-blue/20',
  },
  Impératif: {
    label: 'Impératif',
    bg: 'bg-conj-imperatif',
    activeBg: 'bg-sahla-primaryDark',
    border: 'border-sahla-primary/20',
  },
} as const;

type Temps = keyof typeof TEMPS_CONFIG;

export default function ConjugaisonTable({
  conjugaisons,
  verbId,
  verbeArabizi,
  showLink = true,
}: ConjugaisonTableProps) {
  const [activeTemps, setActiveTemps] = useState<Temps>('Passé');
  const baseId = useId();

  const conj = conjugaisons.find((c) => c.temps === activeTemps);
  const config = TEMPS_CONFIG[activeTemps];

  return (
    <div className="rounded-xl border border-sahla-bgAlt overflow-hidden">
      {/* Tabs */}
      <div role="tablist" aria-label="Temps de conjugaison" className="flex border-b border-sahla-bgAlt">
        {(Object.keys(TEMPS_CONFIG) as Temps[]).map((temps) => {
          const active = activeTemps === temps;
          const cfg = TEMPS_CONFIG[temps];
          return (
            <button
              key={temps}
              type="button"
              role="tab"
              id={`${baseId}-onglet-${temps}`}
              aria-selected={active}
              aria-controls={`${baseId}-panneau`}
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveTemps(temps)}
              className={cn(
                'flex-1 py-2.5 font-display text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sahla-primary',
                active ? `${cfg.activeBg} text-white` : `${cfg.bg} text-sahla-textSecondary hover:opacity-80`
              )}
            >
              {temps}
            </button>
          );
        })}
      </div>

      {/* Panneau du temps actif */}
      <div
        role="tabpanel"
        id={`${baseId}-panneau`}
        aria-labelledby={`${baseId}-onglet-${activeTemps}`}
        tabIndex={0}
      >
        {conj ? (
          <table className={`w-full text-sm ${config.bg}`}>
            <caption className="sr-only">
              {verbeArabizi ? `Conjugaison de ${verbeArabizi} au ${activeTemps}` : `Conjugaison au ${activeTemps}`}
            </caption>
            <tbody>
              {PRONOMS.map((pronom) => {
                const form = conj[pronom];
                return (
                  <tr key={pronom} className="border-b border-white/50 last:border-0">
                    <th scope="row" className="w-1/2 px-4 py-2.5 text-left font-medium text-sahla-textSecondary">
                      {PRONOM_LABELS[pronom]}
                    </th>
                    <td className="px-4 py-2.5 font-arabizi font-bold text-sahla-dark">{form ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className={`p-6 text-center text-sm text-sahla-textSecondary ${config.bg}`}>
            Pas de conjugaison disponible pour ce temps.
          </div>
        )}
      </div>

      {showLink && (
        <div className="px-4 py-3 bg-sahla-bg border-t border-sahla-bgAlt">
          <Link
            href={`/conjugaison/${verbId}`}
            className="text-sm text-sahla-primaryDark font-medium hover:underline"
          >
            Voir la conjugaison complète →
          </Link>
        </div>
      )}
    </div>
  );
}
