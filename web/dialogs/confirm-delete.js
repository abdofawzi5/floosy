// The one delete confirmation for transactions, in the shared #dlg. The caller passes every label and the back action.
import { h } from '../dom.js';
import { db } from '../api.js';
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
