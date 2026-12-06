import createCache, { type EmotionCache } from '@emotion/cache';
import { LAYER, prefixer, type Middleware } from 'stylis';
import rtlPlugin from 'stylis-plugin-rtl';
import { NONCE_PLACEHOLDER } from './csp';

/** The nonce web/middleware.ts wrote into index.html; undefined in dev or when the middleware did not run. */
export function readNonce(doc: Document): string | undefined {
  const value = doc.querySelector('meta[name="csp-nonce"]')?.getAttribute('content');
  return value && value !== NONCE_PLACEHOLDER ? value : undefined;
}

/**
 * stylis-plugin-rtl 2.1 only flips rules at the top level or inside @media/rules; our `@layer mui{}` wrapper hides
 * them. Showing it the rule as top level (spike finding, task 355) makes it flip them.
 */
const rtlInsideLayer: Middleware = (element, index, children, callback) => {
  const parent = element.parent;
  if (parent && parent.type === LAYER) element.parent = null;
  const result = rtlPlugin(element, index, children, callback);
  element.parent = parent;
  return result;
};

/**
 * Emotion cache for MUI with the CSP nonce on every <style> tag. Replaces StyledEngineProvider's
 * enableCssLayer cache, which takes no nonce: same `mui` key and the same `@layer mui` wrapping.
 * The RTL cache is built here too so it gets the nonce: own `muirtl` key plus the stylis RTL plugin.
 */
export function createStyleCache(nonce: string | undefined, direction: 'ltr' | 'rtl' = 'ltr'): EmotionCache {
  const cache = direction === 'rtl'
    ? createCache({ key: 'muirtl', nonce, stylisPlugins: [prefixer, rtlInsideLayer] })
    : createCache({ key: 'mui', nonce });
  const insert = cache.insert;
  cache.insert = (selector, serialized, sheet, shouldCache) => {
    // Same rule as MUI's StyledEngineProvider: do not nest a bare `@layer a, b;` statement.
    const styles = /^@layer\s+[^{]*$/.test(serialized.styles) ? serialized.styles : `@layer mui {${serialized.styles}}`;
    return insert(selector, { ...serialized, styles }, sheet, shouldCache);
  };
  return cache;
}
