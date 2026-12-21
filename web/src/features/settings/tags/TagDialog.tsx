import { useState } from 'react';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { AppDialog } from '../../../components/AppDialog';
import { ColorField, type ColorValue } from '../../../components/ColorField';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { DateRange } from '../../../components/DateRange';
import { Field } from '../../../components/Field';
import { Notice } from '../../../components/Notice';
import { dateControlStrings } from '../../../i18n/dateControls';
import { colorFieldStrings } from '../../../i18n/pickers';
import { settingsTagsStrings } from '../../../i18n/settingsTags';
import { translate, useT } from '../../../i18n/useT';
import { rangeError } from '../../../services/dates';
import { cairoToday } from '../../../services/format';
import { name, userCategories } from '../../../services/referenceHelpers';
import { fmtRange, overlapping } from '../../../services/tagRangeCalc';
import { checkNames } from '../../../services/tagsCalc';
import type { TagRangeRow } from '../../../services/tagsCalc';
import type { Tag } from '../../../types/domain';
import { useUiStore } from '../../../stores/uiStore';
import { useCategories, useTags } from '../../reference/hooks';
import { useSaveTag } from './useTagsMutations';

export interface TagDialogProps {
  /** The tag to edit, or null to add one. Mount with a `key` per tag so the form starts fresh. */
  tag: Tag | null;
  ranges: readonly TagRangeRow[];
  /** Trip tags flag: the dates block shows only when on. */
  dated: boolean;
  onClose: () => void;
}

/** Add or edit a tag: names, colour and (Trip tags on) one optional inclusive date range. */
export function TagDialog({ tag, ranges, dated, onClose }: TagDialogProps) {
  const t = useT(settingsTagsStrings);
  const lang = useUiStore((s) => s.lang);
  const dc = dateControlStrings[lang];
  const tags = useTags().data ?? [];
  const categories = useCategories().data ?? [];
  const save = useSaveTag();
  const mine = ranges.find((r) => r.tag_id === tag?.id) ?? null;
  const [en, setEn] = useState(tag?.name ?? '');
  const [ar, setAr] = useState(tag?.name_ar ?? '');
  const [color, setColor] = useState<ColorValue>({ color: tag?.color ?? 9, hex: tag?.color_hex ?? null });
  const [colorOk, setColorOk] = useState(true);
  const [from, setFrom] = useState(mine?.since ?? '');
  const [to, setTo] = useState(mine?.until ?? '');
  const [tried, setTried] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  // A retry after a range failure must update the tag that was just created, not insert a second one.
  const [createdId, setCreatedId] = useState<string | null>(null);

  const names = checkNames(en, ar);
  const datesBad = dated && rangeError(from, to) !== '';
  const others = [...userCategories(categories), ...tags.filter((g) => g.id !== tag?.id)].map((i) => ({ name: name(i, lang), color: i.color, hex: i.color_hex }));
  const clash = dated && !datesBad && from ? overlapping(ranges.map((r) => ({ ...r })), tag?.id ?? '', from, to) : [];

  const run = () => {
    const range = dated ? { mineId: mine?.id ?? null, since: from, until: to } : null;
    save.mutate({ id: tag?.id ?? createdId, fields: { name: en.trim(), name_ar: ar.trim(), color: color.color, color_hex: color.hex }, range, rangeChanged: range !== null && (range.since !== (mine?.since ?? '') || range.until !== (mine?.until ?? '')), onTagId: setCreatedId }, { onSuccess: onClose });
  };
  const submit = () => {
    setTried(true);
    if (!names.en || !names.ar || !colorOk || datesBad) return;
    if (dated && mine && !from) setConfirmClear(true);
    else run();
  };
  const nameField = (id: string, label: string, value: string, set: (v: string) => void, ok: boolean, error: string, dir: 'ltr' | 'rtl') => (
    <Field id={id} label={label} error={tried && !ok ? error : ''}
      control={(props) => <TextField {...props} value={value} error={tried && !ok} autoComplete="off" onChange={(e) => set(e.target.value)}
        slotProps={{ htmlInput: { dir, lang: dir === 'rtl' ? 'ar' : 'en', maxLength: 40, 'aria-invalid': props['aria-invalid'], 'aria-describedby': props['aria-describedby'] } }} />} />
  );

  return (
    <>
      <AppDialog open={!confirmClear} title={t(tag ? 'editTitle' : 'addTitle')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose}
        primary={{ label: t('save'), onClick: submit, disabled: save.isPending }}>
        <form className="flex flex-col gap-4" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {nameField('tag-en', t('nameEn'), en, setEn, names.en, t('errEn'), 'ltr')}
          {nameField('tag-ar', t('nameAr'), ar, setAr, names.ar, t('errAr'), 'rtl')}
          <ColorField name="tag-color" value={color} onChange={setColor} onValidChange={setColorOk} others={others} t={(k, v) => translate(colorFieldStrings, lang, k, v)} />
          {tried && !colorOk && <Notice kind="err" body={t('colorErr')} />}
          {dated && (
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-1 font-semibold">{t('dLegend')}</legend>
              <p className="m-0 text-sm opacity-80">{t('dHelp')}</p>
              <DateRange id="tag-dr" optional from={from} to={to} presets={[]} labels={dc} onChange={(r) => { setFrom(r.from); setTo(r.to); }} />
              {clash.map((r) => (
                <Notice key={r.tag_id} body={t('dOverlap', { n: name(tags.find((g) => g.id === r.tag_id) ?? { name: '' }, lang), r: fmtRange(r.since, r.until, lang, cairoToday()) })} />
              ))}
              <Button variant="text" className="self-start" disabled={!from && !to} onClick={() => { setFrom(''); setTo(''); }}>{t('dClear')}</Button>
            </fieldset>
          )}
          {save.isError && <Notice kind="err" body={t('fail')} />}
        </form>
      </AppDialog>
      <ConfirmDialog open={confirmClear} title={t('delTitle')} body={t('delBody')} confirmLabel={t('delConfirm')} cancelLabel={t('delKeep')} closeLabel={t('close')}
        busy={save.isPending} onCancel={() => setConfirmClear(false)} onConfirm={run} />
    </>
  );
}
