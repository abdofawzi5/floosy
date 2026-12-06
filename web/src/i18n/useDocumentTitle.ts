import { useEffect } from 'react';
import { useUiStore } from '../stores/uiStore';
import { directionOf, titleFor } from '../services/uiPrefs';

/** Keeps <html lang>, <html dir> and the document title in step with the language. Pass the route's title label. */
export function useDocumentTitle(label: string): void {
  const lang = useUiStore((s) => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = directionOf(lang);
  }, [lang]);
  useEffect(() => { document.title = titleFor(label, lang); }, [label, lang]);
}
