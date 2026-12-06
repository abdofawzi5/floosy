import iconsUrl from '../../vendor/lucide/icons.json?url';

// Stored icon names -> Lucide names, and the lazy Lucide library (web/vendor/lucide/icons.json, same-origin asset).
export type IconShape = { tag: string; attrs: Record<string, string | number> };
export type IconLib = Readonly<Record<string, { n: readonly (readonly unknown[])[]; t?: readonly string[] }>>;

const ELEMENTS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const ATTRS = new Set(['d', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'rx', 'ry', 'points']);

const NAME_RE = /^[a-z0-9-]{1,48}$/;
// Old stored names that differ from the Lucide name.
const ALIASES: Readonly<Record<string, string>> = {
  cart: 'shopping-cart',
  bag: 'shopping-bag',
  sub: 'repeat',
  card: 'credit-card',
  home: 'house',
  terminal: 'square-terminal',
  phone: 'smartphone',
};
export const FALLBACK_ICON = 'tag';

/** Lucide name for a stored key, or null when the key is not a valid name. */
export function libName(key: unknown): string | null {
  if (typeof key !== 'string' || !NAME_RE.test(key)) return null;
  return Object.hasOwn(ALIASES, key) ? (ALIASES[key] ?? null) : key;
}

/** Drawable shapes for a stored key (allowlisted elements and attributes); unknown or invalid key gives the tag icon. */
export function iconShapes(lib: IconLib, key: unknown): IconShape[] {
  const name = libName(key);
  const hit = name !== null && Object.hasOwn(lib, name) ? lib[name] : undefined;
  const out: IconShape[] = [];
  for (const [tag, attrs] of (hit ?? lib[FALLBACK_ICON])?.n ?? []) {
    if (typeof tag !== 'string' || !ELEMENTS.has(tag) || typeof attrs !== 'object' || attrs === null) continue;
    const safe: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(attrs)) if (ATTRS.has(k) && (typeof v === 'string' || typeof v === 'number')) safe[k] = v;
    out.push({ tag, attrs: safe });
  }
  return out;
}

let pending: Promise<IconLib> | null = null;
/** Loaded once as a same-origin asset (not a JS chunk); a failed load is retried on the next call. */
export function loadIconLib(): Promise<IconLib> {
  pending ??= fetch(iconsUrl)
    .then((r) => (r.ok ? (r.json() as Promise<IconLib>) : Promise.reject(new Error(`icons ${r.status}`))))
    .catch((e: unknown) => {
      pending = null;
      throw e;
    });
  return pending;
}
