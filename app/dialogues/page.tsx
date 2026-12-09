import type { Metadata } from 'next';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import {
  MessageCircle, Bus, UtensilsCrossed, HeartPulse,
  Users, Briefcase, ShoppingCart, Home,
  Music2, BookOpen, Sun, AlertTriangle, Hand,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { getSahlaStatsForMetadata } from '@/lib/queries/stats';

/**
 * Pré-rendue au build, revalidée une fois par jour : la liste des dialogues ne change
 * qu'à l'import des données, il n'y a rien à recalculer à chaque visite.
 */
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const stats = await getSahlaStatsForMetadata();
  const phrases = stats ? `${stats.phrases} ` : '';

  return {
    title: 'Dialogues — Phrases de la vie quotidienne en darija',
    description: `${phrases}phrases de dialogue en darija algérienne par thème : salutations, transport, restaurant, santé...`,
  };
}

const THEME_ICONS: Record<string, LucideIcon> = {
  salutations: Hand,
  transport: Bus,
  restaurant: UtensilsCrossed,
  santé: HeartPulse,
  sante: HeartPulse,
  famille: Users,
  travail: Briefcase,
  courses: ShoppingCart,
  logement: Home,
  loisirs: Music2,
  education: BookOpen,
  météo: Sun,
  meteo: Sun,
  urgences: AlertTriangle,
};

function getIcon(themeSlug: string): LucideIcon {
  return THEME_ICONS[themeSlug.toLowerCase()] ?? MessageCircle;
}

async function getThemes() {
  const data = unwrap(
    'Thèmes de dialogues',
    await supabase.from('dialogues').select('theme, theme_slug')
  );
  const map = new Map<string, { theme: string; theme_slug: string; count: number }>();
  for (const row of data ?? []) {
    const key = row.theme_slug;
    if (!map.has(key)) map.set(key, { theme: row.theme, theme_slug: row.theme_slug, count: 0 });
    map.get(key)!.count++;
  }
  return Array.from(map.values());
}

export default async function DialoguesPage() {
  const themes = await getThemes();
  const totalPhrases = themes.reduce((sum, theme) => sum + theme.count, 0);

  return (
    <div className="max-container padding-container py-8">
      <div className="flex items-center gap-3 mb-2">
        <MessageCircle className="text-sahla-primary" size={28} />
        <h1 className="font-display text-3xl font-black text-sahla-dark">Dialogues</h1>
      </div>
      <p className="text-sahla-textSecondary mb-8">
        {totalPhrases} phrases authentiques par thème pour parler en dardja dès aujourd&apos;hui
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {themes.map((theme) => {
          const Icon = getIcon(theme.theme_slug);
          return (
            <Link
              key={theme.theme_slug}
              href={`/dialogues/${theme.theme_slug}`}
              className="bg-white rounded-2xl border border-sahla-bgAlt border-l-4 border-l-transparent hover:border-l-sahla-primary transition-all p-6 group"
            >
              <div className="w-10 h-10 bg-sahla-bgAlt rounded-xl flex items-center justify-center mb-3">
                <Icon size={20} className="text-sahla-primary" />
              </div>
              <h2 className="font-display font-bold text-sahla-dark group-hover:text-sahla-primaryDark transition-colors mb-1">
                {theme.theme}
              </h2>
              <p className="text-sahla-textSecondary text-sm">
                {theme.count} phrase{theme.count > 1 ? 's' : ''}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
