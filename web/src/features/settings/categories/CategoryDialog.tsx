import { useState } from 'react';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { AppDialog } from '../../../components/AppDialog';
import { AppIcon } from '../../../components/AppIcon';
import { ColorField, type ColorValue } from '../../../components/ColorField';
import { Field } from '../../../components/Field';
import { IconPicker } from '../../../components/IconPicker';
import { Notice } from '../../../components/Notice';
import { colorFieldStrings, iconPickerStrings } from '../../../i18n/pickers';
import { settingsCategoriesStrings } from '../../../i18n/settingsCategories';
import { useT } from '../../../i18n/useT';
import { freeColor, parseBudget, validName } from '../../../services/categoryFormCalc';
import { money } from '../../../services/format';
import { name, palVar, userCategories } from '../../../services/referenceHelpers';
import { useUiStore } from '../../../stores/uiStore';
import type { Category, Tag } from '../../../types/domain';
import { CategoryTagsField } from './CategoryTagsField';
import { useSaveCategory } from './useCategoryMutations';

/** The icons offered first in the picker. */
export const SUGGESTED_ICONS = ['utensils', 'cart', 'car', 'zap', 'heart', 'bag', 'sub', 'terminal', 'calendar', 'gift', 'home', 'plane', 'book', 'coffee', 'phone', 'card'] as const;

type Props = {
  /** The category to edit, or null for a new one. Mount with a `key` per target so the form starts fresh. */
  category: Category | null;
  categories: readonly Category[];
  tags: readonly Tag[];
  /** Tag ids active on this category now (edit only). */
  activeTagIds: ReadonlySet<string>;
  onClose: () => void;
};

type Errors = { en: boolean; ar: boolean; budget: boolean };

/** Add or edit a category. Mounted only while open. The icon picker takes the screen while it is open (one dialog at a time). */
export function CategoryDialog({ category, categories, tags, activeTagIds, onClose }: Props) {
  const t = useT(settingsCategoriesStrings);
  const tc = useT(colorFieldStrings);
  const ti = useT(iconPickerStrings);
  const lang = useUiStore((s) => s.lang);
  const save = useSaveCategory();
  const others = userCategories(categories);
  const [en, setEn] = useState(category?.name ?? '');
  const [ar, setAr] = useState(category?.name_ar ?? '');
  const [budget, setBudget] = useState(category?.monthly_budget_egp != null ? String(Number(category.monthly_budget_egp)) : '');
  const [icon, setIcon] = useState(category?.icon ?? SUGGESTED_ICONS[0]);
  const [color, setColor] = useState<ColorValue>({ color: category?.color ?? freeColor(others.map((c) => c.color)), hex: category?.color_hex ?? null });
  const [colorValid, setColorValid] = useState(true);
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<Errors>({ en: false, ar: false, budget: false });

  const bud = parseBudget(budget);
  const iconLabel = (SUGGESTED_ICONS as readonly string[]).includes(icon) ? ti(icon as (typeof SUGGESTED_ICONS)[number]) : icon;
  const previewName = (lang === 'ar' ? ar : en).trim() || '…';
  const colorOthers = [...others.filter((c) => c.id !== category?.id), ...tags].map((i) => ({ name: name(i, lang), color: i.color, hex: i.color_hex }));

  const submit = () => {
    const next = { en: !validName(en), ar: !validName(ar), budget: bud === undefined };
    setErrors(next);
    if (next.en || next.ar || next.budget || !colorValid || bud === undefined) return;
    const rec = { name: en.trim(), name_ar: ar.trim(), icon, color: color.color, color_hex: color.hex, monthly_budget_egp: bud };
    save.mutate({ id: category?.id ?? null, rec, draftTags: [...draft] }, { onSuccess: onClose });
  };
  return (
    <>
      <AppDialog open={!picking} title={t(category ? 'editTitle' : 'add')} closeLabel={t('close')} cancelLabel={t('cancel')} onClose={onClose}
        primary={{ label: t('save'), onClick: submit, disabled: save.isPending }}>
        <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="flex items-center gap-2" aria-live="polite">
            <span style={{ color: palVar(color.color, color.hex) }}><AppIcon name={icon} /></span>
            <Typography sx={{ fontWeight: 600 }}>{previewName}</Typography>
            {bud !== undefined && <Typography variant="body2" color="text.secondary">{bud === null ? t('budgetNone') : t('budgetOn', { a: money(bud, 'EGP', lang) })}</Typography>}
          </div>
          <Field id="c-en" label={t('nameEn')} error={errors.en ? t('errEn') : ''} control={(p) => <TextField {...p} value={en} onChange={(e) => setEn(e.target.value)} autoComplete="off" autoFocus
            slotProps={{ htmlInput: { dir: 'ltr', lang: 'en', maxLength: 40 } }} />} />
          <Field id="c-ar" label={t('nameAr')} error={errors.ar ? t('errAr') : ''} control={(p) => <TextField {...p} value={ar} onChange={(e) => setAr(e.target.value)} autoComplete="off"
            slotProps={{ htmlInput: { dir: 'rtl', lang: 'ar', maxLength: 40 } }} />} />
          <div className="flex flex-col gap-1">
            <Typography variant="body2" component="span">{t('icon')}</Typography>
            <div className="flex items-center gap-2">
              <AppIcon name={icon} />
              <Typography sx={{ fontWeight: 600 }} className="grow">{iconLabel}</Typography>
              <Button variant="outlined" aria-label={t('changeIcon', { n: iconLabel })} onClick={() => setPicking(true)}>{t('choose')}</Button>
            </div>
          </div>
          <ColorField name="c-color" value={color} onChange={setColor} onValidChange={setColorValid} others={colorOthers} t={tc} />
          <Field id="c-bud" label={t('budget')} help={t('budgetHelp')} error={errors.budget ? t('budgetErr') : ''} control={(p) => <TextField {...p} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0.00" autoComplete="off"
            slotProps={{ htmlInput: { inputMode: 'decimal', dir: 'ltr' } }} />} />
          <div className="flex flex-col gap-1">
            <Typography variant="body2" component="span">{t('tags')}</Typography>
            <Typography variant="caption" color="text.secondary">{t('tagsHelp')} {t(category ? 'tagsEdit' : 'tagsNew')}</Typography>
            <CategoryTagsField tags={tags} selected={category ? activeTagIds : draft}
              mode={category ? { kind: 'edit', categoryId: category.id, categoryName: name(category, lang) } : { kind: 'new', onChange: setDraft }} />
          </div>
          {save.isError && <Notice kind="err" body={t('saveFail')} />}
        </form>
      </AppDialog>
      <IconPicker open={picking} current={icon} onPick={(v) => { setIcon(v); setPicking(false); }} onClose={() => setPicking(false)}
        closeLabel={t('close')} cancelLabel={t('cancel')} t={ti} suggested={SUGGESTED_ICONS.map((v) => ({ value: v, label: ti(v) }))} />
    </>
  );
}
