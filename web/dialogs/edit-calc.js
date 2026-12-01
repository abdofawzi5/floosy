// Pure helper for the bank (SMS) mode of the transaction form: the update record holds only what changed.
// Never amount, date, currency, merchant or bank_values. An empty rate input (pending, or cleared) sends no rate.
export function bankRecord(full, row, ratePart, rateSame) {
  const rec = {};
  for (const k of ['kind', 'account_id', 'description', 'category_override', 'note']) if (full[k] !== (row[k] ?? null)) rec[k] = full[k];
  if (!rateSame && ratePart.fx_rate != null) Object.assign(rec, ratePart);
  return rec;
}
