import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import { unwrap } from '@/lib/queries/unwrap';
import { selectAllRows } from '@/lib/queries/paginate';

const BASE_URL = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // `mots` dépasse le plafond de 1 000 lignes de PostgREST : sans pagination
  // explicite, le sitemap omettait silencieusement plus de la moitié des fiches.
  const [mots, verbesResult, gramResult, dialResult] = await Promise.all([
    selectAllRows<{ slug: string; created_at: string | null }>('Sitemap : mots', () =>
      supabase.from('mots').select('slug, created_at').order('id')
    ),
    supabase.from('verbes').select('verb_id'),
    supabase.from('grammaire').select('theme_slug'),
    supabase.from('dialogues').select('theme_slug'),
  ]);

  const verbes = unwrap('Sitemap : verbes', verbesResult);
  const gramThemes = unwrap('Sitemap : thèmes de grammaire', gramResult);
  const dialThemes = unwrap('Sitemap : thèmes de dialogues', dialResult);

  const gramSlugs = Array.from(new Set((gramThemes ?? []).map((r) => r.theme_slug)));
  const dialSlugs = Array.from(new Set((dialThemes ?? []).map((r) => r.theme_slug)));

  return [
    { url: BASE_URL, lastModified: new Date(), priority: 1 },
    { url: `${BASE_URL}/dictionnaire`, lastModified: new Date(), priority: 0.9 },
    { url: `${BASE_URL}/conjugaison`, lastModified: new Date(), priority: 0.8 },
    { url: `${BASE_URL}/grammaire`, lastModified: new Date(), priority: 0.8 },
    { url: `${BASE_URL}/dialogues`, lastModified: new Date(), priority: 0.8 },
    { url: `${BASE_URL}/guide-arabizi`, lastModified: new Date(), priority: 0.7 },
    { url: `${BASE_URL}/mentions-legales`, lastModified: new Date(), priority: 0.2 },
    { url: `${BASE_URL}/confidentialite`, lastModified: new Date(), priority: 0.2 },

    ...(mots ?? []).map((m) => ({
      url: `${BASE_URL}/dictionnaire/${m.slug}`,
      lastModified: m.created_at ? new Date(m.created_at) : new Date(),
      priority: 0.7,
    })),
    ...(verbes ?? []).map((v) => ({
      url: `${BASE_URL}/conjugaison/${v.verb_id}`,
      lastModified: new Date(),
      priority: 0.6,
    })),
    ...gramSlugs.map((slug) => ({
      url: `${BASE_URL}/grammaire/${slug}`,
      lastModified: new Date(),
      priority: 0.6,
    })),
    ...dialSlugs.map((slug) => ({
      url: `${BASE_URL}/dialogues/${slug}`,
      lastModified: new Date(),
      priority: 0.6,
    })),
  ];
}
