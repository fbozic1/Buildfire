import type { ReactNode } from "react";

/** A table's own scroll box: a named region that the keyboard can reach (dizajn §5.1). */
export function TableScroll({ className, labelledBy, label, children }: {
  className: string | undefined;
  labelledBy?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className={className} role="region" tabIndex={0} aria-labelledby={labelledBy} aria-label={label}>
      {children}
    </div>
  );
}
