// Dialog ids the transaction dialogs listen for in the UI store: add (optionally with a cash-check prefill), edit form, detail.
export const ADD_ID = 'transaction-add';
export const FORM_PREFIX = 'transaction-form:';
export const DETAIL_PREFIX = 'transaction-detail:';
export const TX_DIALOG = { detail: (id: string) => `${DETAIL_PREFIX}${id}`, form: (id: string) => `${FORM_PREFIX}${id}`, add: ADD_ID } as const;
