// The one delete confirmation for transactions, in the shared #dlg. The caller passes every label and the back action.
import { h, ico } from '../dom.js';
import { db } from '../api.js';
import { openDialog, toast, dataChanged } from '../ui.js';

const dlg = () => document.getElementById('dlg');

// L: { title, body, yes, cancel, close, fail, done }; detail: a node (amount and description); back(): return to the form.
export function confirmDelete(id, { L, detail, back }) {
  const status = h('div');
  const yes = h('button', { class: 'btn btn-danger', type: 'button', text: L.yes, on: { click: async () => {
    status.replaceChildren(); yes.disabled = true;
    const { data, error } = await db.from('transactions').delete().eq('id', id).select('id');
    yes.disabled = false;
    if (error || !data?.length) { status.replaceChildren(h('div', { class: 'notice err', role: 'alert' }, ico('warn'), h('p', { class: 'grow', text: error?.message || L.fail }))); return; }
    dlg().close(); toast(L.done); dataChanged();
  } } });
  dlg().replaceChildren(
    h('div', { class: 'dlg-h' }, h('h2', { id: 'dlg-title', text: L.title }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': L.close, on: { click: () => dlg().close() } }, ico('x'))),
    h('div', { class: 'dlg-b' }, h('p', { text: L.body }), detail, status,
      h('div', { class: 'dlg-f' }, h('button', { class: 'btn btn-secondary', type: 'button', on: { click: back }, text: L.cancel }), yes)));
  openDialog(dlg());
  dlg().querySelector('.dlg-f .btn')?.focus();
}
