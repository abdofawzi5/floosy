// Pure: v_transactions rows of one merchant -> total paid per currency and price history.
// rows: [{ kind, amount, currency, occurred_at }]. Declined rows count nowhere. Currencies are never added.
export function groupStats(rows) {
  const total = {}, hist = [];
  const prev = {}; // last charge amount per currency
  const asc = rows.filter(r => r.kind === 'charge' || r.kind === 'refund').sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
  for (const r of asc) {
    const n = Number(r.amount), cur = r.currency;
    total[cur] = Math.round(((total[cur] || 0) + (r.kind === 'refund' ? -n : n)) * 100) / 100;
    if (r.kind !== 'charge') continue;
    if (prev[cur] != null && prev[cur] !== n) hist.push({ from: prev[cur], to: n, currency: cur, at: r.occurred_at });
    prev[cur] = n;
  }
  return { total, history: hist };
}
