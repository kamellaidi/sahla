import { cn, getCategoryColor } from '@/lib/utils';

interface BadgeProps {
  label: string | null;
  className?: string;
  /**
   * Couleur dérivée de la catégorie. Mettre `false` pour un badge neutre,
   * quand le libellé n'est pas une catégorie du dictionnaire.
   */
  colorByCategory?: boolean;
}

/**
 * Pastille de catégorie.
 *
 * Elle affichait la même couleur pour les 26 catégories, alors que
 * `getCategoryColor()` existait et n'était utilisée que par le popover des
 * phrases d'exemple. Le même mot ressortait donc dans deux couleurs selon
 * l'endroit où on le croisait.
 */
export default function Badge({ label, className, colorByCategory = true }: BadgeProps) {
  if (!label) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border border-transparent',
        colorByCategory ? getCategoryColor(label) : 'bg-sahla-bgAlt text-sahla-olive',
        className
      )}
    >
      {label}
    </span>
  );
}
