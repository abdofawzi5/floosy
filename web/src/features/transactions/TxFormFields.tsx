import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { BankSaid } from '../../components/BankSaid';
import { Chip } from '../../components/Chip';
import { Combobox, type ComboOption } from '../../components/Combobox';
import { Field } from '../../components/Field';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { Segmented } from '../../components/Segmented';
import { TagToggles } from '../../components/TagToggles';
import { transactionStrings } from '../../i18n/transactions';
import { txFormStrings } from '../../i18n/txForm';
import { useT } from '../../i18n/useT';
import { date, rate as fmtRate, type Lang } from '../../services/format';
import { accountName, merchantName, name, palVar } from '../../services/referenceHelpers';
import {
  BANK_KINDS, KINDS, clean, curCode, egpPreview, isKind, isUsd, parseBankValues, rateState, type CurChoice, type FormErrors, type FormField, type FormState, type PairNote, type TxFormRow,
} from '../../services/txFormCalc';
import type { Category, MerchantRef, Tag } from '../../types/domain';
import type { AccountRef } from '../../services/transactionsData';

export type FieldsProps = {
  f: FormState; errors: FormErrors; row: TxFormRow | null; bank: boolean; lang: Lang; note: PairNote;
  patch: (p: Partial<FormState>) => void; setKind: (k: string) => void; setAcct: (a: string) => void;
  cat: { options: { value: string; label: string; labelAr: string; icon: string | null; color: number | null; colorHex: string | null }[]; value: string };
  spend: boolean; today: string;
  accounts: readonly AccountRef[]; merchants: readonly MerchantRef[]; tags: readonly Tag[]; categories: readonly Category[];
  txCount: number | null; onRename: () => void;
};

/** All the form's fields, no dialog chrome. A bank (SMS) row locks amount, date and currency and shows "Bank said" for what was changed. */
export function TxFormFields(p: FieldsProps) {
  const t = useT(txFormStrings);
  const tt = useT(transactionStrings);
  const { f, errors, row, bank, lang } = p;
  const bv = bank && row ? parseBankValues(row.bank_values) : {};
  const common = { noOptionsText: tt('noOptions'), clearText: tt('clear'), openText: tt('open'), closeText: tt('close') };
  const kindText = (k: string) => (isKind(k) ? t(`k_${k}`) : k);
  const acctText = (id: string | null | undefined) => (id ? accountName(id, p.accounts, lang) : t('no_acct'));
  const err = (k: FormField) => (errors[k] ? t(errors[k]) : undefined);
  const code = curCode(f);
  const foreign = f.cur !== 'EGP';
  const usd = isUsd(f);

  const text = (id: FormField, label: string, value: string, onChange: (v: string) => void, o: { help?: string; bankSaid?: ReactNode; ltr?: boolean; mode?: 'decimal'; max?: number; multiline?: boolean; onBlur?: () => void } = {}) => (
    <Field id={`tf-${id}`} label={label} help={o.help} bankSaid={o.bankSaid} error={err(id)}
      control={(c) => (
        <TextField {...c} fullWidth value={value} onChange={(e) => onChange(e.target.value)} onBlur={o.onBlur} multiline={o.multiline} minRows={o.multiline ? 2 : undefined}
          slotProps={{ htmlInput: { autoComplete: 'off', maxLength: o.max, dir: o.ltr ? 'ltr' : undefined, inputMode: o.mode } }} />
      )} />
  );
  const said = (value: string, name_: string, reset: () => void) => (
    <BankSaid value={value} label={t('bank_said')} resetLabel={t('reset')} resetAria={t('reset_f', { f: name_ })} onReset={reset} />
  );

  const kindList = bank ? BANK_KINDS : KINDS;
  const kindOptions: ComboOption[] = kindList.map((k) => ({ value: k, label: kindText(k) }));
  const acctOptions: ComboOption[] = p.accounts.filter((a) => !bank || a.id !== 'cash').map((a) => ({ value: a.id, label: accountName(a, p.accounts, lang) }));
  const catOptions: ComboOption[] = [
    ...(p.spend ? [] : [{ value: '', label: t('cat_def') }]),
    ...p.cat.options.map((o) => ({ value: o.value, label: lang === 'ar' ? o.labelAr : o.label, icon: o.icon ?? undefined, color: palVar(o.color, o.colorHex) })),
  ];
  const merchOptions: ComboOption[] = [{ value: '', label: t('no_merch') }, ...p.merchants.map((m) => ({ value: m.id, label: merchantName(p.merchants, m.id) }))];
  const curItems: { value: CurChoice; label: string }[] = [{ value: 'EGP', label: 'EGP' }, { value: 'USD', label: 'USD' }, { value: 'OTHER', label: t('other') }];

  const state = rateState(f, row);
  const preview = egpPreview(f);
  const bvRate = bv.fx_rate;
  const bvDesc = 'description' in bv ? (bv.description ?? merchantName(p.merchants, row?.merchant_id)) : null;
  const kv = (k: string, v: ReactNode) => <><dt>{k}</dt><dd className="m-0 text-end">{v}</dd></>;

  return (
    <div className="flex flex-col gap-4">
      {bank && row && (
        <div className="flex flex-col gap-2">
          <Typography sx={{ fontWeight: 600 }} dir="auto">{row.description?.trim() || merchantName(p.merchants, row.merchant_id)} {Object.keys(bv).length > 0 && <Chip label={t('edited')} />}</Typography>
          {row.hidden && <Notice body={t('hidden_n')} />}
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {kv(t('amt_l'), <Money amount={Number(row.amount)} currency={row.currency} lang={lang} />)}
            {kv(t('date'), date(row.occurred_at, lang, { day: 'numeric', month: 'short', year: 'numeric' }))}
            {kv(t('cur'), <bdi dir="ltr">{row.currency}</bdi>)}
          </dl>
          <Typography variant="body2" color="text.secondary">{t('bank_h')}</Typography>
        </div>
      )}
      {p.note !== '' && <Typography variant="body2" color="text.secondary" role="status" aria-live="polite">{t(p.note)}</Typography>}
      <Field id="tf-kind" label={t('kind')} help={isKind(f.kind) ? t(`h_${f.kind}`) : undefined} error={err('kind')}
        bankSaid={bv.kind !== undefined && f.kind !== bv.kind ? said(kindText(bv.kind), t('kind'), () => p.patch({ kind: bv.kind ?? f.kind })) : undefined}
        control={() => <Combobox {...common} label={t('kind')} placeholder={t('choose')} options={kindOptions} value={f.kind || null} onChange={(v) => v && p.setKind(v)} searchMin={kindOptions.length} />} />
      <Field id="tf-acct" label={t('acct')} error={err('acct')}
        bankSaid={'account_id' in bv && (f.acct ?? null) !== (bv.account_id ?? null) ? said(acctText(bv.account_id), t('acct'), () => p.patch({ acct: bv.account_id ?? null })) : undefined}
        control={() => <Combobox {...common} label={t('acct')} placeholder={t('choose')} options={acctOptions} value={f.acct} onChange={(v) => v && p.setAcct(v)} />} />
      {!bank && (
        <>
          <div className="flex flex-col gap-1">
            <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>{t('cur')}</Typography>
            <Segmented label={t('cur')} items={curItems} value={f.cur} onChange={(v) => p.patch({ cur: v })} />
          </div>
          {f.cur === 'OTHER' && text('code', t('code'), f.code, (v) => p.patch({ code: v }), { ltr: true, max: 3, onBlur: () => p.patch({ code: f.code.trim().toUpperCase() }) })}
          {text('amount', t('amount', { c: code || '…' }), f.amount, (v) => p.patch({ amount: v }), { ltr: true, mode: 'decimal' })}
          <Field id="tf-day" label={t('date')} error={err('day')}
            control={(c) => <TextField {...c} type="date" fullWidth value={f.day} onChange={(e) => p.patch({ day: e.target.value })} slotProps={{ htmlInput: { max: p.today, dir: 'ltr' } }} />} />
        </>
      )}
      {foreign && (
        <div className="flex flex-col gap-2">
          {text('rate', t('rate', { c: code || '…' }), f.rate, (v) => p.patch({ rate: v }), {
            ltr: true, mode: 'decimal', help: state === 'pending' ? t(usd ? 'hp_usd' : 'hp_other', { c: code || '…' }) : undefined,
            bankSaid: bvRate !== undefined && Number(clean(f.rate)) !== bvRate ? said(`@ ${fmtRate(bvRate)} · ${t(bv.fx_source === 'manual' ? 'by_hand' : 'online')}`, t('rate_n'), () => p.patch({ rate: String(bvRate) })) : undefined,
          })}
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <Chip label={t(state)} tone={state === 'pending' ? 'warning' : undefined} icon={<AppIcon name={state === 'pending' ? 'triangle-alert' : 'check'} />} />
            {preview !== null && <Typography variant="body2" color="text.secondary">= <Money amount={preview} lang={lang} /></Typography>}
          </div>
          {state === 'pending' && <Notice kind={usd ? 'info' : 'warn'} body={t(usd ? 'np_usd' : 'np_other', { c: code || '…' })} />}
        </div>
      )}
      {text('what', t(bank ? 'desc_row' : 'what'), f.what, (v) => p.patch({ what: v }), {
        max: 120, help: t(bank ? 'desc_h' : 'what_h'),
        bankSaid: bvDesc !== null && (f.what.trim() || null) !== ('description' in bv ? (bv.description ?? null) : null) ? said(bvDesc, t('desc_n'), () => p.patch({ what: bv.description ?? '' })) : undefined,
      })}
      {bank && row ? (
        <div className="flex flex-col gap-1">
          <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>{t('merch_all')}</Typography>
          {row.merchant_id ? (
            <div className="flex items-center justify-between gap-2">
              <Typography sx={{ fontWeight: 600 }} dir="auto">{merchantName(p.merchants, row.merchant_id)}<br /><bdi dir="ltr">{row.merchant_id}</bdi></Typography>
              <Button variant="outlined" sx={{ minHeight: 44 }} onClick={p.onRename} aria-label={t('rename_x', { n: merchantName(p.merchants, row.merchant_id) })}>{t('rename')}</Button>
            </div>
          ) : <Typography color="text.secondary">{t('no_merch_line')}</Typography>}
          <Typography variant="body2" color="text.secondary">{row.merchant_id ? (p.txCount != null ? t('merch_count', { n: p.txCount }) : '') : t('merch_none_h')}</Typography>
          {row.merchant_id && row.description && <Typography variant="body2" color="text.secondary">{t('merch_desc')}</Typography>}
        </div>
      ) : (
        <Field id="tf-merchant" label={t('merch')} help={t('merch_h')}
          control={() => <Combobox {...common} label={t('merch')} placeholder={t('no_merch')} options={merchOptions} value={f.merchant} onChange={(v) => p.patch({ merchant: v ?? '' })} />} />
      )}
      <Field id="tf-cat" label={t(p.spend ? 'cat' : 'cat_opt')} error={err('cat')}
        control={() => <Combobox {...common} label={t(p.spend ? 'cat' : 'cat_opt')} placeholder={p.spend ? t('choose') : t('cat_def')} options={catOptions} value={p.cat.value} searchMin={0} onChange={(v) => p.patch({ cat: v ?? '' })} />} />
      <TagsBlock f={f} patch={p.patch} tags={p.tags} lang={lang} saved={row?.tag_ids ?? []} />
      {text('note', t('note'), f.note, (v) => p.patch({ note: v }), { multiline: true })}
    </div>
  );
}

/** The tag toggles alone (also the only block shown when only the tags are left to save). A disabled tag shows only if the row has it. */
export function TagsBlock({ f, patch, tags, lang, saved }: { f: FormState; patch: (p: Partial<FormState>) => void; tags: readonly Tag[]; lang: Lang; saved: readonly string[] }) {
  const t = useT(txFormStrings);
  const items = tags.filter((g) => !g.disabled || f.tags.has(g.id) || saved.includes(g.id))
    .map((g) => ({ id: g.id, name: name(g, lang), icon: <AppIcon name="tag" />, color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('off') : undefined }));
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-1">
      <Typography component="span" variant="body2" sx={{ fontWeight: 500 }}>{t('tags')}</Typography>
      <TagToggles label={t('tags')} tags={items} selected={f.tags} onChange={(next) => patch({ tags: next })} />
    </div>
  );
}
