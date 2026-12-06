import type { ReactNode } from 'react';

/** Puts nodes (amounts) into a translated sentence at their `{name}` spots; word order differs per language. */
export function Fill({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  return <>{text.split(/(\{\w+\})/).map((s, i) => (/^\{\w+\}$/.test(s) ? <span key={i}>{parts[s.slice(1, -1)]}</span> : s))}</>;
}
