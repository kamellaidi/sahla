import type { Config } from 'tailwindcss';

/**
 * Source de vérité unique de la charte sahla.dz.
 * app/globals.css dérive ses variables CSS de ces valeurs via theme(),
 * et le JSX ne doit utiliser que les classes générées ici
 * (text-sahla-primary, bg-sahla-bgAlt...), jamais de hex en dur.
 */
const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    // Indispensable : lib/utils.ts construit les classes de couleur des badges
    // de catégorie. Sans cette ligne, Tailwind ne les voit pas, ne les génère
    // pas, et tous les badges sortent sans couleur.
    './lib/**/*.{js,ts}',
  ],
  theme: {
    extend: {
      colors: {
        sahla: {
          primary: '#C17817',
          primaryDark: '#A06412',
          bg: '#FBF7F0',
          bgAlt: '#F5EDE3',
          dark: '#1A1A2E',
          olive: '#2D6A4F',
          blue: '#4A90B8',
          blueDark: '#3C7A9E',
          text: '#1A1A2E',
          textSecondary: '#5F5F6E',
        },
        conj: {
          passe: '#E8F0E5',
          present: '#E5EEF5',
          imperatif: '#F5EDE3',
        },
      },
      // Les variables sont posées par next/font dans app/layout.tsx : les
      // fichiers sont servis depuis notre domaine, plus depuis Google.
      fontFamily: {
        sans: ['var(--font-dm-sans)', 'sans-serif'],
        display: ['var(--font-outfit)', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
        arabizi: ['var(--font-jetbrains-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
