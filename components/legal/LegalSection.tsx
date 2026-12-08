interface LegalSectionProps {
  title: string;
  children: React.ReactNode;
}

/** Une section de page légale : un titre de niveau 2 et son contenu. */
export default function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl font-semibold text-sahla-dark">{title}</h2>
      {children}
    </section>
  );
}
