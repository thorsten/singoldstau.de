import type { ReactNode } from 'react';

/** Link auf eine fremde Seite: öffnet immer in einem neuen Tab und sagt das auch Screenreadern */
export function ExternalLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (öffnet in neuem Tab)</span>
    </a>
  );
}
