import tokensCss from '../../tokens.css?raw';

/** Token name without the leading `--` to its value. */
export type TokenMap = Record<string, string>;
export interface Tokens {
  light: TokenMap;
  dark: TokenMap;
}

function declarations(body: string): TokenMap {
  const map: TokenMap = {};
  for (const [, name, value] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    if (name && value) map[name] = value.trim();
  }
  return map;
}

/** Merges every top-level `:root` block (not the indented ones inside @media) with one scheme block. */
export function parseTokens(css: string): Tokens {
  const root: TokenMap = {};
  for (const [, body] of css.matchAll(/^:root\s*\{([^}]*)\}/gm)) Object.assign(root, declarations(body ?? ''));
  const scheme = (name: 'light' | 'dark'): TokenMap => {
    const match = new RegExp(`\\[data-theme="${name}"\\]\\s*\\{([^}]*)\\}`).exec(css);
    return { ...root, ...declarations(match?.[1] ?? '') };
  };
  return { light: scheme('light'), dark: scheme('dark') };
}

export const tokens: Tokens = parseTokens(tokensCss);

/** Value of a token in a scheme. A missing name throws, so a renamed token fails loudly (and in the drift test). */
export function token(scheme: TokenMap, name: string): string {
  const value = scheme[name];
  if (value === undefined) throw new Error(`tokens.css has no --${name}`);
  return value;
}

/** `16px` to 16. */
export function px(scheme: TokenMap, name: string): number {
  return Number.parseFloat(token(scheme, name));
}

/** `120ms` to 120. */
export function ms(scheme: TokenMap, name: string): number {
  return Number.parseFloat(token(scheme, name));
}
