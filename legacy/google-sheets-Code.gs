/**
 * Spending database — Google Apps Script bound to the "speending app" sheet.
 *
 * Tables (one tab each, row 1 = column names, *_id columns are keys):
 *   Categories, Rules, Accounts, Merchants, Transactions, Raw_SMS        <- data you own
 *   Review, Subscriptions, Monthly_Summary, Monthly_Totals               <- rebuilt automatically
 *
 * Your Mac (sync.py) POSTs new bank SMS to this script's web-app URL.
 * Categorise a merchant once (Merchants or Review tab) and every past and
 * future transaction from that merchant/terminal follows it.
 */
const TOKEN = 'REPLACE_ME'; // set in the Apps Script editor; never commit the real value

const SCHEMA = {
  Settings:        ['key', 'value', 'note'],
  Categories:      ['category_id', 'name', 'type', 'monthly_budget_egp'],
  Rules:           ['priority', 'pattern', 'category_id', 'note'],
  Accounts:        ['account_id', 'bank', 'type', 'label'],
  Merchants:       ['merchant_id', 'display_name', 'category_id', 'category_source', 'first_seen', 'last_seen', 'tx_count', 'total_egp', 'notes'],
  Transactions:    ['tx_id', 'datetime', 'month', 'bank', 'account_id', 'kind', 'currency', 'amount', 'merchant_id', 'category_id', 'category_override', 'note'],
  Raw_SMS:         ['sms_id', 'datetime', 'sender', 'text', 'parsed'],
  Review:          ['merchant_id', 'tx_count', 'total_egp', 'last_seen', 'example_sms', 'category_id'],
  Subscriptions:   ['subscription_id', 'merchant_id', 'category_id', 'cycle', 'per_cycle', 'currency', 'amount', 'monthly_cost', 'account_id', 'first_charge', 'last_charge', 'next_renewal', 'days_left', 'status', 'charges', 'previous_price'],
  Monthly_Summary: ['month', 'category_id', 'category', 'spent_egp', 'spent_usd', 'refunds_egp', 'tx_count'],
  Monthly_Totals:  ['month', 'spent_egp', 'spent_usd', 'subscriptions_egp', 'cash_egp', 'installments_egp', 'transfers_out_egp', 'transfers_in_egp', 'salary_egp', 'card_repayments_egp', 'tx_count'],
};
const TEXT_COLS = ['tx_id', 'sms_id', 'datetime', 'month', 'account_id', 'merchant_id', 'first_seen', 'last_seen', 'first_charge', 'last_charge', 'next_renewal', 'subscription_id'];
const KIND_CATEGORY = { atm: 'cash', xfer_out: 'transfer_out', xfer_in: 'transfer_in', salary: 'salary', card_payment: 'card_repayment' };
const SPEND_KINDS = { charge: 1, atm: 1, refund: -1 };
const SPEND_TYPES = { expense: 1, cash: 1, installment: 1 };
const SUB_CATS = { subscriptions: 1, dev_tools: 1, bills: 1 };
const SPLIT_BY_AMOUNT = ['APPLE.COM BILL', 'GOOGLE RADARBOT', 'GOOGLE LUDO', 'WE-FBB'];

/* ---------------- helpers ---------------- */
const ss = () => SpreadsheetApp.getActive();
function sheet(name) { return ss().getSheetByName(name); }

function ensureSheets() {
  const book = ss();
  Object.keys(SCHEMA).forEach((name, i) => {
    let sh = book.getSheetByName(name);
    if (!sh) {
      const blank = book.getSheetByName('Sheet1');
      if (blank && blank.getLastRow() === 0 && i === 0) { sh = blank.setName(name); }
      else sh = book.insertSheet(name);
    }
    const cols = SCHEMA[name];
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#f1f3f4');
    sh.setFrozenRows(1);
    cols.forEach((c, j) => { if (TEXT_COLS.indexOf(c) >= 0) sh.getRange(2, j + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
  });
  const st = sheet('Settings');
  if (st.getLastRow() < 2) {
    st.getRange(2, 1, 3, 3).setValues([
      ['usd_egp', '=GOOGLEFINANCE("CURRENCY:USDEGP")', 'Live rate, used only for rough EGP equivalents'],
      ['last_sync', '', 'Set by sync'],
      ['schema_version', 1, ''],
    ]);
  }
}

function read(name) {
  const sh = sheet(name);
  const n = sh.getLastRow() - 1, cols = SCHEMA[name].length;
  const rows = n > 0 ? sh.getRange(2, 1, n, cols).getValues() : [];
  return rows.map(r => r.map(v => v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm') : v));
}

function fit(sh, lastRowNeeded) {
  const extra = lastRowNeeded - sh.getMaxRows();
  if (extra > 0) sh.insertRowsAfter(sh.getMaxRows(), extra + 200);
}

function writeAll(name, rows) {
  const sh = sheet(name), cols = SCHEMA[name].length;
  fit(sh, rows.length + 1);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, cols).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, cols).setValues(rows);
}

function append(name, rows) {
  if (!rows.length) return;
  const sh = sheet(name);
  fit(sh, sh.getLastRow() + rows.length);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, SCHEMA[name].length).setValues(rows);
}

function col(name, field) { return SCHEMA[name].indexOf(field); }

function loadRules() {
  return read('Rules').filter(r => r[1] && r[2])
    .sort((a, b) => (Number(a[0]) || 9999) - (Number(b[0]) || 9999))
    .map(r => {
      const p = String(r[1]);
      return { cat: String(r[2]), test: p.startsWith('re:') ? (s => new RegExp(p.slice(3), 'i').test(s)) : (s => s.toUpperCase().indexOf(p.toUpperCase()) >= 0) };
    });
}
function ruleCategory(rules, merchant) {
  for (const r of rules) if (r.test(merchant)) return r.cat;
  return 'uncategorised';
}

function categoryTypes() {
  const m = {};
  read('Categories').forEach(r => { m[r[0]] = { name: r[1], type: r[2] }; });
  return m;
}

function addValidation() {
  const n = Math.max(sheet('Categories').getLastRow(), 2);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(sheet('Categories').getRange(2, 1, n - 1, 1), true).setAllowInvalid(false).build();
  [['Merchants', 'category_id'], ['Review', 'category_id'], ['Transactions', 'category_override'], ['Rules', 'category_id']].forEach(([s, f]) => {
    const sh = sheet(s);
    sh.getRange(2, col(s, f) + 1, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  });
}

/* ---------------- ingest (called by sync.py) ---------------- */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.token !== TOKEN) return json({ ok: false, error: 'bad token' });
    ensureSheets();
    if (p.seed && sheet('Categories').getLastRow() < 2) {
      append('Categories', p.seed.categories);
      append('Rules', p.seed.rules);
      addValidation();
    }
    const res = ingest(p);
    if (p.final) {
      recomputeCategories();
      rebuildDerived();
      sheet('Settings').getRange(3, 2).setValue(new Date());
    }
    return json(Object.assign({ ok: true }, res));
  } catch (err) {
    return json({ ok: false, error: String(err && err.stack || err) });
  } finally { lock.releaseLock(); }
}

function doGet() {
  // Lightweight read endpoint for a future app: totals + subscriptions only.
  return json({ monthly_totals: read('Monthly_Totals'), subscriptions: read('Subscriptions') });
}

function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function ingest(p) {
  const haveSms = new Set(read('Raw_SMS').map(r => String(r[0])));
  const sms = (p.sms || []).filter(s => !haveSms.has(String(s.sms_id)));
  append('Raw_SMS', sms.map(s => [s.sms_id, s.datetime, s.sender, s.text, s.parsed ? 'yes' : 'no']));

  const haveTx = new Set(read('Transactions').map(r => String(r[0])));
  const tx = (p.tx || []).filter(t => !haveTx.has(String(t.tx_id)));

  // accounts
  const acc = read('Accounts'), haveAcc = new Set(acc.map(r => String(r[0])));
  append('Accounts', (p.accounts || []).filter(a => !haveAcc.has(a.account_id)).map(a => [a.account_id, a.bank, a.type, '']));

  // merchants: new ones get a category from Rules
  const rules = loadRules();
  const merch = read('Merchants'), haveM = new Set(merch.map(r => String(r[0])));
  const newM = {};
  tx.forEach(t => {
    if (!t.merchant_id || haveM.has(t.merchant_id) || newM[t.merchant_id] || KIND_CATEGORY[t.kind]) return;
    const cat = ruleCategory(rules, t.merchant_id);
    newM[t.merchant_id] = [t.merchant_id, t.merchant_id, cat, cat === 'uncategorised' ? 'none' : 'rule', t.datetime.slice(0, 10), '', 0, 0, ''];
  });
  append('Merchants', Object.values(newM));

  append('Transactions', tx.map(t => [t.tx_id, t.datetime, t.datetime.slice(0, 7), t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id, '', '', '']));
  return { sms_added: sms.length, tx_added: tx.length, merchants_added: Object.keys(newM).length };
}

/* ---------------- categorisation ---------------- */
function merchantCategoryMap() {
  const m = {};
  read('Merchants').forEach(r => { m[String(r[0])] = r[2] || 'uncategorised'; });
  return m;
}

function recomputeCategories() {
  const mc = merchantCategoryMap();
  const sh = sheet('Transactions'), rows = read('Transactions');
  const ci = col('Transactions', 'category_id');
  const out = rows.map(r => {
    const override = r[col('Transactions', 'category_override')];
    const kind = r[col('Transactions', 'kind')];
    return [override || KIND_CATEGORY[kind] || mc[String(r[col('Transactions', 'merchant_id')])] || 'uncategorised'];
  });
  if (out.length) sh.getRange(2, ci + 1, out.length, 1).setValues(out);
}

/** Re-run Rules on every merchant you have NOT categorised by hand. */
function reapplyRules() {
  const rules = loadRules(), sh = sheet('Merchants'), rows = read('Merchants');
  const out = rows.map(r => {
    if (r[3] === 'manual') return [r[2], r[3]];
    const c = ruleCategory(rules, String(r[0]));
    return [c, c === 'uncategorised' ? 'none' : 'rule'];
  });
  if (out.length) sh.getRange(2, 3, out.length, 2).setValues(out);
}

function onEdit(e) {
  const sh = e.range.getSheet(), name = sh.getName();
  const r0 = e.range.getRow(), c0 = e.range.getColumn(), nr = e.range.getNumRows(), nc = e.range.getNumColumns();
  if (r0 < 2) return;
  const hits = f => { const c = col(name, f) + 1; return c >= c0 && c < c0 + nc; };
  if (name === 'Merchants' && hits('category_id')) {
    sh.getRange(r0, col('Merchants', 'category_source') + 1, nr, 1).setValue('manual');
  } else if (name === 'Review' && hits('category_id')) {
    const vals = sh.getRange(r0, 1, nr, SCHEMA.Review.length).getValues();
    const m = sheet('Merchants'), ids = m.getRange(2, 1, Math.max(m.getLastRow() - 1, 1), 1).getValues().map(x => String(x[0]));
    vals.forEach(v => {
      const i = ids.indexOf(String(v[0]));
      if (i >= 0 && v[5]) m.getRange(i + 2, 3, 1, 2).setValues([[v[5], 'manual']]);
    });
  } else if (name === 'Rules') {
    reapplyRules();
  } else if (!(name === 'Transactions' && hits('category_override'))) {
    return;
  }
  recomputeCategories();
  rebuildDerived();
}

/* ---------------- derived tables ---------------- */
function rebuildDerived() {
  const cats = categoryTypes();
  const tx = read('Transactions');
  const T = f => col('Transactions', f);
  const spendSign = r => {
    const s = SPEND_KINDS[r[T('kind')]];
    const ct = cats[r[T('category_id')]];
    return s && (!ct || SPEND_TYPES[ct.type]) ? s : 0;
  };

  // Merchants stats
  const ms = {};
  tx.forEach(r => {
    const id = String(r[T('merchant_id')]); if (!id) return;
    const d = String(r[T('datetime')]).slice(0, 10);
    const o = ms[id] = ms[id] || { n: 0, egp: 0, first: d, last: d, smsId: r[T('tx_id')] };
    const s = spendSign(r);
    if (r[T('kind')] === 'charge') o.n++;
    if (s && r[T('currency')] === 'EGP') o.egp += s * Number(r[T('amount')]);
    if (d < o.first) o.first = d;
    if (d >= o.last) { o.last = d; o.smsId = r[T('tx_id')]; }
  });
  const msh = sheet('Merchants'), mrows = read('Merchants');
  if (mrows.length) {
    msh.getRange(2, col('Merchants', 'first_seen') + 1, mrows.length, 4).setValues(mrows.map(r => {
      const o = ms[String(r[0])] || { first: r[4], last: r[5], n: 0, egp: 0 };
      return [o.first, o.last, o.n, Math.round(o.egp * 100) / 100];
    }));
  }

  // Review queue: uncategorised merchants, biggest first
  const smsText = {};
  read('Raw_SMS').forEach(r => { smsText[String(r[0])] = String(r[3]).slice(0, 180); });
  const review = mrows.filter(r => (r[2] || 'uncategorised') === 'uncategorised' && r[3] !== 'manual')
    .map(r => { const o = ms[String(r[0])] || { n: 0, egp: 0, last: '' }; return [r[0], o.n, Math.round(o.egp), o.last, smsText[String(o.smsId)] || '', '']; })
    .sort((a, b) => b[2] - a[2]);
  writeAll('Review', review);

  // Monthly summaries
  const sum = {}, tot = {};
  tx.forEach(r => {
    const m = String(r[T('month')]), cat = r[T('category_id')], kind = r[T('kind')], cur = r[T('currency')], a = Number(r[T('amount')]) || 0;
    const t = tot[m] = tot[m] || { egp: 0, usd: 0, subs: 0, cash: 0, inst: 0, xo: 0, xi: 0, sal: 0, rep: 0, n: 0 };
    const s = spendSign(r);
    if (s) {
      const k = m + '|' + cat;
      const o = sum[k] = sum[k] || { m, cat, egp: 0, usd: 0, ref: 0, n: 0 };
      if (cur === 'EGP') { o.egp += s * a; t.egp += s * a; if (s < 0) o.ref += a; }
      else if (cur === 'USD') { o.usd += s * a; t.usd += s * a; }
      if (s > 0) { o.n++; t.n++; }
      if (cur === 'EGP' && SUB_CATS[cat] && cat !== 'bills') t.subs += s * a;
      if (cur === 'EGP' && cat === 'cash') t.cash += a;
      if (cur === 'EGP' && cats[cat] && cats[cat].type === 'installment') t.inst += s * a;
    }
    if (cur === 'EGP') {
      if (kind === 'xfer_out') t.xo += a;
      if (kind === 'xfer_in') t.xi += a;
      if (kind === 'salary') t.sal += a;
      if (kind === 'card_payment') t.rep += a;
    }
  });
  const r2 = x => Math.round(x * 100) / 100;
  writeAll('Monthly_Summary', Object.values(sum).sort((a, b) => a.m < b.m ? 1 : a.m > b.m ? -1 : b.egp - a.egp)
    .map(o => [o.m, o.cat, (cats[o.cat] || {}).name || o.cat, r2(o.egp), r2(o.usd), r2(o.ref), o.n]));
  writeAll('Monthly_Totals', Object.keys(tot).sort().reverse().map(m => {
    const t = tot[m]; return [m, r2(t.egp), r2(t.usd), r2(t.subs), r2(t.cash), r2(t.inst), r2(t.xo), r2(t.xi), r2(t.sal), r2(t.rep), t.n];
  }));

  writeAll('Subscriptions', buildSubscriptions(tx, cats));
}

function dayNum(s) { const p = String(s).slice(0, 10).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
function dayStr(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
function median(a) { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

function buildSubscriptions(tx, cats) {
  const T = f => col('Transactions', f);
  const today = dayNum(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
  const groups = {};
  tx.forEach(r => {
    const kind = r[T('kind')], mid = String(r[T('merchant_id')]);
    if ((kind !== 'charge' && kind !== 'declined') || !mid) return;
    let key = mid;
    if (SPLIT_BY_AMOUNT.some(p => mid.indexOf(p) === 0)) key += ' · ' + r[T('currency')] + ' ' + Number(r[T('amount')]);
    (groups[key] = groups[key] || []).push(r);
  });
  const out = [];
  Object.keys(groups).forEach(key => {
    const rs = groups[key].sort((a, b) => a[T('datetime')] < b[T('datetime')] ? -1 : 1);
    const charged = rs.filter(r => r[T('kind')] === 'charge');
    if (rs.length < 3 || !charged.length) return;
    const last = charged[charged.length - 1];
    const cat = last[T('category_id')];
    if (cats[cat] && cats[cat].type === 'installment') return;
    const days = Array.from(new Set(rs.map(r => dayNum(r[T('datetime')])))).sort((a, b) => a - b);
    const gaps = days.slice(1).map((d, i) => d - days[i]).filter(g => g >= 20).slice(-8);
    if (!gaps.length) return;
    const fits = (x, step, tol, maxk) => { const k = Math.round(x / step); return k >= 1 && k <= maxk && Math.abs(x - k * step) <= tol * k; };
    let cycle = null, step = 0;
    if (gaps.some(x => x >= 26 && x <= 35) && gaps.filter(x => fits(x, 30.4, 5, 3)).length / gaps.length >= 0.7) { cycle = 'Monthly'; step = 30.4; }
    else if (gaps.some(x => x >= 330 && x <= 400) && gaps.filter(x => fits(x, 365, 25, 2)).length / gaps.length >= 0.7) { cycle = 'Yearly'; step = 365; }
    if (!cycle) return;
    const amts = charged.slice(-6).map(r => Number(r[T('amount')]));
    const mean = amts.reduce((a, b) => a + b, 0) / amts.length;
    const sd = Math.sqrt(amts.reduce((a, b) => a + (b - mean) * (b - mean), 0) / amts.length);
    const stable = sd / Math.max(mean, 1) < 0.2;
    if (!(SUB_CATS[cat] || (stable && days.length >= 4))) return;
    const lastDay = days[days.length - 1];
    const cutoff = lastDay - Math.round(step * 3);
    const perCycle = cycle === 'Monthly' ? Math.max(1, Math.round(charged.filter(r => dayNum(r[T('datetime')]) > cutoff).length / 3)) : 1;
    const g = Math.round(step);
    const cands = days.map(d => d + g).filter(d => d > lastDay);
    const next = cands.length ? Math.min.apply(null, cands) : lastDay + g;
    let status = (today - lastDay) <= step * 1.5 + 5 ? 'Active' : 'Probably stopped';
    if (status === 'Active' && rs[rs.length - 1][T('kind')] === 'declined') status = 'Failing (declined)';
    const amt = Number(last[T('amount')]), firstAmt = Number(charged[0][T('amount')]);
    out.push([key, String(last[T('merchant_id')]), cat, cycle, perCycle, last[T('currency')], amt,
      Math.round(amt * perCycle * 30.4 / step * 100) / 100, last[T('account_id')],
      String(charged[0][T('datetime')]).slice(0, 10), dayStr(lastDay),
      status === 'Probably stopped' ? '' : dayStr(next), status === 'Probably stopped' ? '' : next - today,
      status, charged.length, Math.abs(amt - firstAmt) > 0.01 ? firstAmt : '']);
  });
  const order = { 'Active': 0, 'Failing (declined)': 1, 'Probably stopped': 2 };
  return out.sort((a, b) => (order[a[13]] - order[b[13]]) || String(a[11] || a[10]).localeCompare(String(b[11] || b[10])));
}

/* ---------------- menu ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('💰 Finance')
    .addItem('Rebuild summaries', 'rebuildAll')
    .addItem('Re-apply rules to un-edited merchants', 'reapplyAndRebuild')
    .addToUi();
}
function rebuildAll() { ensureSheets(); addValidation(); recomputeCategories(); rebuildDerived(); }
function reapplyAndRebuild() { reapplyRules(); recomputeCategories(); rebuildDerived(); }
