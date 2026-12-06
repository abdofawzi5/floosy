import type { ReactNode } from 'react';

/** Left-to-right isolate for IDs, masks, numbers, domains. `nowrap` keeps it on one line. */
export function Ltr({ children, nowrap, className }: { children: ReactNode; nowrap?: boolean; className?: string }) {
  return <bdi dir="ltr" className={className} style={nowrap ? { whiteSpace: 'nowrap', unicodeBidi: 'isolate' } : undefined}>{children}</bdi>;
}
