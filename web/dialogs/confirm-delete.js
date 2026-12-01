// The one delete confirmation for transactions, in the shared #dlg. The caller passes every label and the back action.
import { h } from '../dom.js';
import { db } from '../api.js';
import { t } from '../i18n.js';
import { openDialog, toast, dataChanged, dialogShell, errorBanner } from '../ui.js';

const dlg = () => document.getElementById('dlg');

// L: { title, body, yes, cancel, fail, done }; detail: a node (amount and description); back(): return to the form.
// act: replaces the delete (e.g. hide) and yesClass its button style; both default to deleting the row.
export function confirmDelete(id, { L, detail, back, act, yesClass = 'btn-danger' }) {
  const status = h('div');
  const yes = h('button', { class: `btn ${yesClass}`, type: 'button', text: L.yes, on: { click: async () => {
    status.replaceChildren(); yes.disabled = true;
    const { data, error } = await (act ? act() : db.from('transactions').delete().eq('id', id).select('id'));
    yes.disabled = false;
    if (error || !data?.length) { status.replaceChildren(errorBanner(error?.message || L.fail)); return; }
    dlg().close(); toast(L.done); dataChanged();
  } } });
  dialogShell(dlg(), L.title, h('p', { text: L.body }), detail, status,
    h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: back }, text: L.cancel }), yes));
  openDialog(dlg());
  dlg().querySelector('.dlg-f .btn')?.focus();
}

const T = {
  en: { undo: 'Undo', restored: 'Restored.', restore_fail: 'Couldn’t restore it. Add it again by hand.' },
  ar: { undo: 'تراجع', restored: 'تمت الاستعادة.', restore_fail: 'تعذّرت الاستعادة. أضفها مرة أخرى يدويًا.' },
};
// Columns the owner may insert on a manual row (grants in migrations 004, 011); an Undo re-creates the row with a new id.
const KEEP = 'source, bank, kind, currency, occurred_at, amount, description, category_override, note, account_id, merchant_id, fx_rate, fx_source';

// Deletes at once (no confirm) and offers Undo in the toast. L: { done, fail }. Returns an error text, or null when it worked.
export async function deleteWithUndo(id, L) {
  const [{ data: rec }, { data: tg }] = await Promise.all([db.from('transactions').select(KEEP).eq('id', id).maybeSingle(), db.from('transaction_tags').select('tag_id').eq('transaction_id', id)]);
  const { data, error } = await db.from('transactions').delete().eq('id', id).select('id');
  if (error || !data?.length) return error?.message || L.fail;
  dlg().close(); dataChanged();
  const undo = async () => {
    const { data: back, error } = await db.from('transactions').insert(rec).select('id');
    if (error || !back?.length) return toast(t(T, 'restore_fail'));
    if (tg?.length) await db.from('transaction_tags').insert(tg.map(x => ({ transaction_id: back[0].id, tag_id: x.tag_id }))); // a tag that fails to return is the smaller loss
    toast(t(T, 'restored')); dataChanged();
  };
  toast(L.done, rec && { action: { label: t(T, 'undo'), onClick: undo } });
  return null;
}
