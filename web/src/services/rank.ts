/** rows largest first -> first `n` plus one "Other" row built by makeOther(rest). Few rows: unchanged. */
export function topWithOther<T extends object, O extends object>(
  rows: T[], n: number, makeOther: (rest: T[]) => O,
): (T | (O & { isOther: true }))[] {
  return rows.length > n ? [...rows.slice(0, n), { ...makeOther(rows.slice(n)), isOther: true as const }] : rows;
}
