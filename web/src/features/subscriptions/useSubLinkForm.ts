import { useState } from 'react';
import type { SubKey } from '../../i18n/subscriptions';
import type { Brand } from '../../services/brandSearch';
import { restorable } from '../../services/subLinkData';
import { validateLink, type LinkErrorKey, type LinkField } from '../../services/subLinkForm';
import type { SubscriptionLink } from '../../types/domain';
import { useToastStore } from '../../stores/toastStore';
import { useCreateLink, useDeleteLink, useUpdateLink } from './linkHooks';
import { useFindApp } from './useFindApp';

type Init = { link: SubscriptionLink | null; detected: boolean; mid: string | null; currency: string; name: string; price: string };

/** State and actions of the link dialog. Server writes go through the mutation hooks; nothing is kept from the server except the initial values. */
export function useSubLinkForm(init: Init, t: (k: SubKey, v?: Record<string, string | number>) => string, onClose: () => void, onSaved?: (linkId: number, name: string) => void) {
  const { link, detected, mid } = init;
  const [name, setNameRaw] = useState(init.name);
  const [plan, setPlan] = useState(link?.plan ?? '');
  const [price, setPrice] = useState(init.price);
  const [renewal, setRenewal] = useState(link?.next_renewal ?? '');
  const [domain, setDomain] = useState(link?.app_domain ?? '');
  const [note, setNote] = useState(link?.note ?? '');
  const [categoryId, setCategoryId] = useState(link?.category_id ?? '');
  const [currency, setCurrency] = useState(init.currency);
  const [cycle, setCycle] = useState(link?.cycle ?? '');
  const [errors, setErrors] = useState<Partial<Record<LinkField, LinkErrorKey | 'e_find'>>>({});
  const [failed, setFailed] = useState('');
  const find = useFindApp();
  const update = useUpdateLink();
  const create = useCreateLink();
  const remove = useDeleteLink();
  const toast = useToastStore.getState().show;
  const busy = update.isPending || create.isPending || remove.isPending;

  const setName = (v: string) => { setNameRaw(v); if (find.state.status !== 'idle') find.close(); };
  const search = () => {
    setErrors((e) => ({ ...e, name: find.find(name) ? undefined : 'e_find' }));
  };
  const pick = (b: Brand) => { setNameRaw(b.name); setDomain(b.domain); setErrors((e) => ({ ...e, name: undefined, domain: undefined })); find.close(); toast(t('fd_picked', { name: b.name })); };

  const submit = () => {
    setFailed('');
    const r = validateLink({ name, plan, price, domain, note, cycle, renewal, categoryId }, detected);
    if ('error' in r) return setErrors({ [r.field]: r.error });
    setErrors({});
    // onSaved (opened from a transaction) replaces onClose: it moves on to the next dialog with the saved link's id.
    const finish = (id: number) => { toast(t('lk_saved')); if (onSaved) onSaved(id, name.trim()); else onClose(); };
    const fail = { onError: () => setFailed(t('lk_fail')) };
    if (link) update.mutate({ id: link.id, rec: r.rec }, { ...fail, onSuccess: () => finish(link.id) });
    else create.mutate({ ...r.rec, currency, merchant_id: mid }, { ...fail, onSuccess: finish });
  };

  const removeLink = () => {
    if (!link) return;
    setFailed('');
    remove.mutate(link.id, {
      onSuccess: () => {
        onClose();
        // The dialog is gone by the time "Undo" is pressed, so this uses mutateAsync (a per-call callback would not run).
        toast(t('lk_removed'), { label: t('lk_undo'), onClick: () => { create.mutateAsync(restorable(link)).catch(() => toast(t('lk_restore_fail'))); } });
      },
      onError: () => setFailed(t('lk_rm_fail')),
    });
  };

  return {
    values: { name, plan, price, renewal, domain, note, categoryId, currency, cycle },
    set: { name: setName, plan: setPlan, price: setPrice, renewal: setRenewal, domain: setDomain, note: setNote, categoryId: setCategoryId, currency: setCurrency, cycle: setCycle },
    errorText: (f: LinkField): string => { const k = errors[f]; return !k ? '' : k === 'e_find' ? t('fd_type') : t(`lk_${k}`); },
    failed, busy, find, search, pick, submit, removeLink,
  };
}
