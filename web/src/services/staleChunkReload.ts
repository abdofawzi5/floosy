const KEY = 'floosy:chunk-reload-at';
const WINDOW_MS = 10_000;
const CHUNK_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/;

export interface ReloadDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  now: () => number;
  reload: () => void;
}

/** A deploy removed the hashed chunk this tab still points at: reload once to pick up the new index.html.
 * Returns true when it reloaded; false (error not a chunk error, or already reloaded within 10 s) means show the error. */
export function reloadOnStaleChunk(error: unknown, { storage, now, reload }: ReloadDeps): boolean {
  if (!CHUNK_ERROR.test(error instanceof Error ? error.message : String(error))) return false;
  const last = Number(storage.getItem(KEY));
  if (last && now() - last < WINDOW_MS) return false;
  storage.setItem(KEY, String(now()));
  reload();
  return true;
}
