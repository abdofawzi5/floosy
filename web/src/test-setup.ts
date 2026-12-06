import '@testing-library/jest-dom/vitest';

// jsdom has no matchMedia; the theme provider reads the OS colour scheme through it.
window.matchMedia ??= (query: string) => ({
  matches: false, media: query, onchange: null,
  addEventListener: () => undefined, removeEventListener: () => undefined,
  addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
});
