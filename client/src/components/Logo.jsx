import { Check } from 'lucide-react';

export default function Logo({ light = false, compact = false }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''} ${compact ? 'logo-compact' : ''}`}>
      <span className="logo-mark" aria-hidden="true">
        <Check size={17} strokeWidth={3.2} />
      </span>
      {!compact && (
        <span className="logo-text">
          Task<span>Flow</span>
        </span>
      )}
    </span>
  );
}
