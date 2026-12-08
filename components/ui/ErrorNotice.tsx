import { AlertTriangle } from 'lucide-react';

interface ErrorNoticeProps {
  /** Ce qui n'a pas pu être chargé, côté utilisateur. */
  message: string;
  /** Détail technique, affiché discrètement pour le debug. */
  detail?: string | null;
  className?: string;
}

export default function ErrorNotice({ message, detail, className = '' }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border border-sahla-bgAlt bg-white p-4 ${className}`}
    >
      <AlertTriangle size={18} className="mt-0.5 flex-shrink-0 text-sahla-primary" aria-hidden="true" />
      <div>
        <p className="text-sm font-medium text-sahla-dark">{message}</p>
        {detail && <p className="mt-1 font-mono text-xs text-sahla-textSecondary">{detail}</p>}
      </div>
    </div>
  );
}
