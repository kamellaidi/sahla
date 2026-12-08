'use client';

import { useState, useRef, useEffect, useId } from 'react';
import Link from 'next/link';
import type { Mot } from '@/lib/types';
import { normalizeToken, getCategoryColor } from '@/lib/utils';

interface InteractivePhraseProps {
  phrase: string;
  lookupMot: (token: string) => Mot | null;
  className?: string;
}

/** Split la phrase en tokens (mots + ponctuation séparée) */
function tokenize(phrase: string): string[] {
  return phrase.match(/[a-zA-Z0-9éàèùâêîôûëïüæœ']+|[^\sa-zA-Z0-9éàèùâêîôûëïüæœ']+|\s+/g) ?? [];
}

function isWord(token: string): boolean {
  return /[a-zA-Z0-9]/.test(token);
}

/** Largeur du popover, alignée sur la classe w-64. */
const POPOVER_WIDTH = 256;
/** Marge minimale conservée avec le bord de la fenêtre. */
const VIEWPORT_MARGIN = 8;

interface PopoverState {
  mot: Mot;
  /** Index du token déclencheur, pour lui rendre le focus à la fermeture. */
  tokenIndex: number;
  /** Position, en pixels, relative au conteneur de la phrase. */
  left: number;
  top: number;
}

/**
 * Place le popover sous le mot cliqué plutôt qu'au début de la phrase, en le
 * ramenant dans la fenêtre s'il dépasserait à droite.
 */
function computePosition(container: HTMLElement, trigger: HTMLElement) {
  const containerBox = container.getBoundingClientRect();
  const triggerBox = trigger.getBoundingClientRect();

  const maxLeft = window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN;
  const viewportLeft = Math.max(VIEWPORT_MARGIN, Math.min(triggerBox.left, maxLeft));

  return {
    left: viewportLeft - containerBox.left,
    top: triggerBox.bottom - containerBox.top,
  };
}

export default function InteractivePhrase({ phrase, lookupMot, className }: InteractivePhraseProps) {
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggersRef = useRef(new Map<number, HTMLButtonElement>());
  const popoverId = useId();

  const tokens = tokenize(phrase);

  function close(restoreFocus: boolean) {
    const index = popover?.tokenIndex;
    setPopover(null);
    if (restoreFocus && index !== undefined) {
      triggersRef.current.get(index)?.focus();
    }
  }

  // Fermeture au clic extérieur
  useEffect(() => {
    if (!popover) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPopover(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [popover]);

  // Fermeture au clavier : Échap rend le focus au mot cliqué
  useEffect(() => {
    if (!popover) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close(true);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popover]);

  // Le contenu de la définition est annoncé dès son ouverture
  useEffect(() => {
    if (popover) popoverRef.current?.focus();
  }, [popover]);

  return (
    <span ref={containerRef} className={`relative inline ${className ?? ''}`}>
      {tokens.map((token, i) => {
        if (!isWord(token)) {
          return (
            <span key={i} className="whitespace-pre">
              {token}
            </span>
          );
        }

        const mot = lookupMot(normalizeToken(token));
        if (!mot) {
          return <span key={i}>{token}</span>;
        }

        const isOpen = popover?.tokenIndex === i;

        return (
          <button
            key={i}
            type="button"
            ref={(node) => {
              if (node) triggersRef.current.set(i, node);
              else triggersRef.current.delete(i);
            }}
            className="word-interactive rounded font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary focus-visible:ring-offset-1"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            aria-controls={isOpen ? popoverId : undefined}
            onClick={(event) => {
              event.stopPropagation();

              if (isOpen) {
                setPopover(null);
                return;
              }

              const container = containerRef.current;
              const trigger = event.currentTarget;
              const position = container
                ? computePosition(container, trigger)
                : { left: 0, top: trigger.offsetHeight };

              setPopover({ mot, tokenIndex: i, ...position });
            }}
          >
            {token}
          </button>
        );
      })}

      {popover && (
        <div
          id={popoverId}
          ref={popoverRef}
          role="dialog"
          aria-label={`Définition de ${popover.mot.mot_arabizi}`}
          tabIndex={-1}
          style={{ left: popover.left, top: popover.top }}
          className="absolute z-50 mt-1.5 w-64 rounded-xl border border-sahla-bgAlt bg-white p-4 text-left shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary"
        >
          <div className="mb-1 flex items-start justify-between gap-2">
            <span className="font-display font-arabizi text-lg font-bold text-sahla-dark">
              {popover.mot.mot_arabizi}
            </span>
            {popover.mot.categorie && (
              <span
                className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${getCategoryColor(popover.mot.categorie)}`}
              >
                {popover.mot.categorie}
              </span>
            )}
          </div>
          <p className="mb-1 font-medium text-sahla-dark">{popover.mot.traduction_fr}</p>
          {popover.mot.traduction_en && (
            <p className="mb-2 text-xs text-sahla-textSecondary">{popover.mot.traduction_en}</p>
          )}
          <Link
            href={`/dictionnaire/${popover.mot.slug}`}
            className="rounded text-sm font-medium text-sahla-primaryDark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sahla-primary"
            onClick={() => setPopover(null)}
          >
            Voir ce mot →
          </Link>
          <button
            type="button"
            onClick={() => close(true)}
            className="sr-only"
          >
            Fermer la définition
          </button>
        </div>
      )}
    </span>
  );
}
