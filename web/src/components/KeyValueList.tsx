import type { ReactNode } from 'react';

export type KeyValue = { label: string; value: ReactNode };

/** Label/value pairs as a description list; values align to the end. */
export function KeyValueList({ items }: { items: readonly KeyValue[] }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {items.map((x) => <div key={x.label} className="contents"><dt>{x.label}</dt><dd className="m-0 text-end">{x.value}</dd></div>)}
    </dl>
  );
}
