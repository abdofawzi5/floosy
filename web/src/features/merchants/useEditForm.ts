import { useState } from 'react';
import { useToastStore } from '../../stores/toastStore';
import { validateEdit, type EditErrors } from '../../services/merchantsCalc';
import type { Merchant } from '../../types/domain';
import { useRenameMerchant } from './hooks';
import type { MerchantsT } from './count';

/** Rename form state plus the "Can be a subscription" switch. `withDomain` adds the app-domain field (Subscriptions and the transaction form use it). */
export function useEditForm(m: Merchant, withDomain: boolean, t: MerchantsT, onDone: (saved: boolean) => void, doneText?: string) {
  const renamed = m.display_name?.trim() && m.display_name.trim() !== m.id ? m.display_name.trim() : '';
  const [name, setName] = useState(renamed);
  const [domain, setDomain] = useState(m.app_domain ?? '');
  const [canSub, setCanSub] = useState(!m.not_subscription);
  const [errors, setErrors] = useState<EditErrors>({});
  const [failed, setFailed] = useState(false);
  const mutation = useRenameMerchant();

  const submit = () => {
    const result = validateEdit(name, domain, withDomain);
    setFailed(false);
    if ('errors' in result) return setErrors(result.errors);
    setErrors({});
    if (!m.id) return;
    // Sent only when changed, so a plain rename never writes the flag.
    const patch = canSub === !m.not_subscription ? result.patch : { ...result.patch, not_subscription: !canSub };
    mutation.mutate({ id: m.id, patch }, {
      onSuccess: () => { onDone(true); useToastStore.getState().show(doneText ?? t('e_done')); },
      onError: () => setFailed(true),
    });
  };
  return { name, setName, domain, setDomain, canSub, setCanSub, errors, failed, busy: mutation.isPending, submit, reset: () => { setName(''); setErrors({}); } };
}
