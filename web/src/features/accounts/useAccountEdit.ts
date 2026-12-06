import { useState } from 'react';
import { accountName } from '../../services/referenceHelpers';
import { parseLabel, sameLabel, tagDiff } from '../../services/accountEditCalc';
import { useUiStore } from '../../stores/uiStore';
import { useToastStore } from '../../stores/toastStore';
import { accountsStrings } from '../../i18n/accounts';
import { useT } from '../../i18n/useT';
import { useSaveAccount } from './hooks';
import type { AccountItem } from '../../services/accountsData';

/** Draft state and save for one account's edit dialog. Tags: only the draft selection is local; the saved tags come from the query. */
export function useAccountEdit(account: AccountItem, onDone: () => void) {
  const lang = useUiStore((s) => s.lang);
  const t = useT(accountsStrings);
  const defaultName = accountName({ id: account.id }, [], lang);
  const [label, setLabel] = useState(account.label?.trim() ?? '');
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(account.tag_ids ?? []));
  const [invalid, setInvalid] = useState(false);
  const mutation = useSaveAccount();

  const save = () => {
    const parsed = parseLabel(label, defaultName);
    setInvalid(!parsed.ok);
    if (!parsed.ok) return;
    const { add, del } = tagDiff(account.tag_ids ?? [], selected);
    mutation.mutate(
      { id: account.id, label: sameLabel(parsed.label, account.label) ? undefined : parsed.label, add, del },
      { onSuccess: () => { useToastStore.getState().show(t('done', { a: parsed.label ?? defaultName })); onDone(); } },
    );
  };

  return {
    defaultName, label, selected, invalid, saving: mutation.isPending, failed: mutation.isError,
    setLabel: (v: string) => { setLabel(v); setInvalid(false); },
    resetLabel: () => { setLabel(''); setInvalid(false); },
    setSelected, save,
  };
}
