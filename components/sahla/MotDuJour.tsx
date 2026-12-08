'use client';

import { useRandomMot } from '@/hooks/useRandomMot';
import { useMotLookup } from '@/hooks/useMotLookup';
import InteractivePhrase from './InteractivePhrase';
import Badge from '@/components/ui/Badge';
import ErrorNotice from '@/components/ui/ErrorNotice';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export default function MotDuJour() {
  const { mot, loading, error } = useRandomMot();
  const { lookupMot } = useMotLookup();

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-sahla-bgAlt p-6 animate-pulse">
        <div className="h-4 bg-sahla-bgAlt rounded w-24 mb-4" />
        <div className="h-8 bg-sahla-bgAlt rounded w-32 mb-2" />
        <div className="h-4 bg-sahla-bgAlt rounded w-48" />
      </div>
    );
  }

  if (error) {
    return <ErrorNotice message="Le mot du jour n'a pas pu être chargé." detail={error} />;
  }

  if (!mot) return null;

  return (
    <div className="bg-sahla-dark text-white rounded-2xl p-6">
      <div className="flex items-center gap-2 text-sahla-primary text-sm font-medium mb-4">
        <Sparkles size={16} />
        <span className="font-arabizi">Mot du jour</span>
      </div>

      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="font-display font-arabizi text-3xl font-black">{mot.mot_arabizi}</h3>
        <Badge label={mot.categorie} className="mt-1 flex-shrink-0" />
      </div>

      <p className="text-white/80 text-lg font-medium mb-1">{mot.traduction_fr}</p>
      {mot.traduction_en && (
        <p className="text-white/75 text-sm mb-4">{mot.traduction_en}</p>
      )}

      {mot.exemple_arabizi && (
        <div className="bg-white/10 rounded-xl p-4 mb-4">
          <p className="text-white font-medium mb-1">
            <InteractivePhrase phrase={mot.exemple_arabizi} lookupMot={lookupMot} />
          </p>
          {mot.exemple_fr && (
            <p className="text-white/75 text-sm italic">{mot.exemple_fr}</p>
          )}
        </div>
      )}

      <Link
        href={`/dictionnaire/${mot.slug}`}
        className="inline-flex items-center gap-1 text-sahla-primary font-semibold text-sm hover:gap-2 transition-all"
      >
        Voir ce mot →
      </Link>
    </div>
  );
}
