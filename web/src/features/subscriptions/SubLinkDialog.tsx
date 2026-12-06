import { useQuery } from '@tanstack/react-query';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../components/AppDialog';
import { Avatar } from '../../components/Avatar';
import { Combobox, type ComboOption } from '../../components/Combobox';
import { Field } from '../../components/Field';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { Segmented } from '../../components/Segmented';
import { subscriptionsStrings } from '../../i18n/subscriptions';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import { queryKeys } from '../../services/queryKeys';
import { categoryOptions, merchantName, name as categoryName, palVar } from '../../services/referenceHelpers';
import { CURRENCIES, CYCLES, isCycle, linkNote, logoLevel, samePricePeer } from '../../services/subLinkForm';
import { fetchLinks } from '../../services/subscriptionsData';
import { useUiStore } from '../../stores/uiStore';
import type { Category } from '../../types/domain';
import type { SubRow } from '../../services/subLinksCalc';
import { useCategories } from '../reference/hooks';
import { FindApp } from './FindApp';
import type { SubData } from './hooks';
import { useSubLinkForm } from './useSubLinkForm';

/** Opened from a transaction that has no subscription yet: the merchant and currency prefill the add form. */
export type FromTxn = { merchantId: string; currency: string; /** Prefills the price and always adds a new subscription (Review: charges that match no app). */ amount?: number };
type Props = { row: SubRow | null; data: SubData | null; onClose: () => void; fromTxn?: FromTxn; /** After a save, instead of onClose. */ onSaved?: (linkId: number, name: string) => void };

// Wraps an amount so it keeps its left-to-right order inside Arabic text.
const ltr = (s: string) => `⁦${s}⁩`;

function categoryChoices(cats: readonly Category[], keep: string, sameLabel: string, lang: 'en' | 'ar'): ComboOption[] {
  return [
    { value: '', label: sameLabel },
    ...categoryOptions(cats, keep || null).map((c) => ({ value: c.value, label: lang === 'ar' ? c.labelAr : c.label, icon: c.icon ?? 'tag', color: palVar(c.color, c.colorHex) })),
  ];
}

/** The one subscription-link dialog: add (row null), link a detected charge, or edit a link. Mount only while open. */
export function SubLinkDialog({ row, data, onClose, fromTxn, onSaved }: Props) {
  const t = useT(subscriptionsStrings);
  const lang = useUiStore((s) => s.lang);
  const cats = useCategories().data ?? [];
  const links = useQuery({ queryKey: queryKeys.subscriptions.links(), queryFn: fetchLinks }).data ?? [];
  const link = row?.link ?? null;
  const detected = !!row && !row.orphan;
  const mid = row ? (row.merchant_id ?? (row.orphan ? null : row.id)) : (fromTxn?.merchantId ?? null);
  const meta = mid ? data?.ctx.meta.get(mid) : undefined;
  const mName = mid && data ? merchantName(data.ctx.merchants, mid) : '';
  const linkCount = mid ? (data?.linkCounts.get(mid) ?? 0) : 0;
  const f = useSubLinkForm(
    { link, detected, mid, currency: link?.currency ?? row?.currency ?? fromTxn?.currency ?? 'EGP', name: link?.name ?? mName, price: String(link?.amount ?? row?.amount ?? fromTxn?.amount ?? '') },
    t, onClose, onSaved,
  );
  const v = f.values;
  const text = (id: string, label: string, key: keyof typeof v, set: (s: string) => void, field: 'name' | 'plan' | 'price' | 'domain' | 'note', opts: { help?: string; dir?: 'ltr' | 'auto'; mode?: 'decimal' | 'url'; rows?: number } = {}) => (
    <Field
      id={id} label={label} help={opts.help} error={f.errorText(field)}
      control={(p) => (
        <TextField {...p} value={v[key]} onChange={(e) => set(e.target.value)} fullWidth multiline={!!opts.rows} minRows={opts.rows}
          slotProps={{ htmlInput: { dir: opts.dir ?? 'auto', inputMode: opts.mode, autoComplete: 'off', autoCapitalize: opts.mode === 'url' ? 'off' : undefined, spellCheck: opts.mode === 'url' ? false : undefined } }} />
      )}
    />
  );
  const note = linkNote(row, !!link, linkCount);
  const shown = (a: number, c: string) => ltr(money(a, c, lang));
  const peer = !link ? samePricePeer(links.filter((l) => l.merchant_id === mid && mid !== null), v.currency, v.price) : undefined;
  const level = logoLevel(link?.logo_data, meta?.logo_data, !!row?.shared);
  const merchCat = cats.find((c) => c.id === meta?.category_id);
  const sameLabel = t('lk_cat_same', { c: merchCat ? categoryName(merchCat, lang) : t('lk_cat_none') });
  const cycleItems = [
    ...(detected ? [{ value: '', label: row && isCycle(row.cycle) ? t('lk_c_det_x', { c: t(row.cycle) }) : t('lk_c_det') }] : []),
    ...CYCLES.map((c) => ({ value: c as string, label: t(c) })),
  ];
  const err = f.failed ? <Notice kind="err" body={f.failed} /> : null;

  return (
    <AppDialog
      open title={t(link ? 'lk_edit' : detected ? 'lk_link' : 'lk_add')} closeLabel={t('lk_close')} cancelLabel={t('lk_cancel')} onClose={onClose}
      primary={{ label: f.busy ? t('lk_saving') : t('lk_save'), onClick: f.submit, disabled: f.busy }}
      lead={link ? { label: t('lk_remove'), onClick: f.removeLink, disabled: f.busy } : undefined}
    >
      <form noValidate onSubmit={(e) => { e.preventDefault(); f.submit(); }} className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name="" linkLogo={link?.logo_data} merchantLogo={row?.shared ? null : meta?.logo_data} size={56} />
          <Typography variant="body2" color="text.secondary">
            {t('lk_show')} {t(level === 'link' ? 'lk_s_link' : level === 'merchant' ? 'lk_s_merchant' : 'lk_s_letter')}
            {level === 'letter' && link?.app_domain && <> {t('lk_way')}</>}
          </Typography>
        </div>
        {note === 'diff' && row && link && (
          <Notice kind="warn" title={t('lk_diff')} body={t('lk_diff_b', { a: shown(Number(row.amount), row.currency ?? link.currency), b: shown(link.amount, link.currency) })}
            actions={<Button variant="outlined" onClick={() => f.set.price(String(row.amount))}>{t('lk_use', { a: shown(Number(row.amount), row.currency ?? link.currency) })}</Button>} />
        )}
        {note === 'wait' && <Notice title={t('lk_wait')} body={t('lk_wait_b')} />}
        {note === 'two' && <Notice kind="warn" title={t('lk_two_t', { m: mName })} body={t('lk_two_b')} />}
        {note === 'unlinked' && <Notice title={t('lk_unlinked')} body={t('lk_unlinked_b')} />}
        {peer && <Notice kind="warn" body={t('lk_same', { app: peer.name, a: shown(Number(v.price.replace(',', '.')), v.currency) })} />}
        {link && linkCount === 1 && mid && <Typography variant="body2" color="text.secondary">{t('lk_hint_one', { m: mName })}</Typography>}
        {detected && row && mid && (
          <Typography variant="body2">
            {t('lk_bank')}: <bdi dir="ltr">{mid}</bdi> · {t('lk_last')}: <Money amount={Number(row.amount)} currency={row.currency ?? 'EGP'} lang={lang} />
          </Typography>
        )}
        {text('sl-name', t('lk_name'), 'name', f.set.name, 'name')}
        <FindApp find={f.find} t={t} onSearch={f.search} onPick={f.pick} />
        {text('sl-plan', t('lk_plan'), 'plan', f.set.plan, 'plan')}
        <Field
          id="sl-cat" label={t('lk_cat')} help={t('lk_cat_h')}
          control={() => (
            <Combobox
              label={t('lk_cat')} options={categoryChoices(cats, v.categoryId, sameLabel, lang)} value={v.categoryId} onChange={(x) => f.set.categoryId(x ?? '')}
              noOptionsText={t('lk_no_match')} clearText={t('lk_clear')} openText={t('lk_open')} closeText={t('lk_close_list')}
            />
          )}
        />
        {text('sl-price', t('lk_price'), 'price', f.set.price, 'price', { dir: 'ltr', mode: 'decimal' })}
        <div className="flex flex-col gap-1">
          <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>{t('lk_cur')}</Typography>
          {detected || link
            ? <Typography dir="ltr" sx={{ fontFamily: 'var(--font-mono)' }}>{v.currency}</Typography>
            : <Segmented label={t('lk_cur')} items={CURRENCIES.map((c) => ({ value: c as string, label: c }))} value={v.currency} onChange={f.set.currency} />}
        </div>
        <div className="flex flex-col gap-1">
          <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>{t('lk_cycle')}</Typography>
          <Segmented label={t('lk_cycle')} items={cycleItems} value={v.cycle} onChange={f.set.cycle} />
          {f.errorText('cycle') && <Typography role="alert" variant="caption" color="error">{f.errorText('cycle')}</Typography>}
        </div>
        <Field
          id="sl-renew" label={t('lk_renew')} help={t('lk_renew_h')}
          control={(p) => <TextField {...p} type="date" value={v.renewal} onChange={(e) => f.set.renewal(e.target.value)} fullWidth slotProps={{ htmlInput: { dir: 'ltr' } }} />}
        />
        {text('sl-dom', t('lk_dom'), 'domain', f.set.domain, 'domain', { help: t('lk_dom_h'), dir: 'ltr', mode: 'url' })}
        {text('sl-note', t('lk_note'), 'note', f.set.note, 'note', { rows: 3 })}
        {link && <Typography variant="body2" color="text.secondary">{t('lk_rm_h')}</Typography>}
        {err}
      </form>
    </AppDialog>
  );
}
