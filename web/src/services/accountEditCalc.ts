// Account edit dialog: pure validation and tag diff, no DOM.
export const MAX_LABEL = 60;
const hasControl = (s: string) => [...s].some((c) => { const n = c.charCodeAt(0); return n <= 0x1f || (n >= 0x7f && n <= 0x9f); });

export type LabelResult = { ok: true; label: string | null } | { ok: false };

// A name equal to the default, or empty, clears the label (null).
export function parseLabel(raw: string, defaultName: string): LabelResult {
  const text = raw.trim();
  if ([...text].length > MAX_LABEL || hasControl(text)) return { ok: false };
  return { ok: true, label: text === '' || text === defaultName ? null : text };
}

export const sameLabel = (a: string | null | undefined, b: string | null | undefined): boolean => (a?.trim() || null) === (b?.trim() || null);

export function tagDiff(before: readonly string[], after: ReadonlySet<string>): { add: string[]; del: string[] } {
  const was = new Set(before);
  return { add: [...after].filter((x) => !was.has(x)), del: before.filter((x) => !after.has(x)) };
}
