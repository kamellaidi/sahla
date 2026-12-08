import type { SahlaStats } from '@/lib/types';

interface StatsBarProps {
  stats: SahlaStats;
  className?: string;
}

export default function StatsBar({ stats, className = '' }: StatsBarProps) {
  const items = [
    { value: stats.mots, label: 'kelma', sublabel: 'mots' },
    { value: stats.verbes, label: 'fi3l', sublabel: 'verbes conjugués' },
    { value: stats.regles, label: '9a3ida', sublabel: 'règles de grammaire' },
    { value: stats.phrases, label: '7iwar', sublabel: 'phrases de dialogue' },
  ];

  return (
    <div className={`flex flex-wrap justify-center gap-6 sm:gap-10 ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="text-center">
          <div className="font-display text-3xl font-black text-sahla-primary">
            {item.value.toLocaleString('fr')}
          </div>
          <div className="font-arabizi text-sm font-semibold text-sahla-dark mt-0.5">{item.label}</div>
          <div className="text-xs text-sahla-textSecondary">{item.sublabel}</div>
        </div>
      ))}
    </div>
  );
}
