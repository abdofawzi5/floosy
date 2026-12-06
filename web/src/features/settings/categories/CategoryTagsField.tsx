import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { StateLoading } from '../../../components/StateLoading';
import { TagToggles } from '../../../components/TagToggles';
import { settingsCategoriesStrings } from '../../../i18n/settingsCategories';
import { useT } from '../../../i18n/useT';
import { name, palVar, pickable } from '../../../services/referenceHelpers';
import type { Tag } from '../../../types/domain';
import { useUiStore } from '../../../stores/uiStore';
import { useCategoryTxCount } from './useCategoryData';
import { useCategoryTag } from './useCategoryMutations';

export type TagsFieldProps = {
  tags: readonly Tag[];
  /** Tags on the category now (edit) or chosen so far (new). */
  selected: ReadonlySet<string>;
  /** New category: collects a draft. Edit: the category the past/future question is about. */
  mode: { kind: 'new'; onChange: (next: Set<string>) => void } | { kind: 'edit'; categoryId: string; categoryName: string };
};

/** Tag toggles of a category. Editing asks "past and future, or only future" before the RPC; a new category just collects a draft. */
export function CategoryTagsField({ tags, selected, mode }: TagsFieldProps) {
  const t = useT(settingsCategoriesStrings);
  const lang = useUiStore((s) => s.lang);
  const [asking, setAsking] = useState<{ tag: Tag; add: boolean } | null>(null);
  const change = useCategoryTag();
  const count = useCategoryTxCount(mode.kind === 'edit' ? mode.categoryId : '', mode.kind === 'edit' && asking !== null);
  const list = pickable(tags, null).filter((g) => !g.disabled || selected.has(g.id));

  if (mode.kind === 'edit' && asking) {
    const { tag, add } = asking;
    const g = name(tag, lang), c = mode.categoryName, k = add ? 'add' : 'rm';
    if (count.isPending) return <StateLoading label={t('loading')} />;
    const apply = (past: boolean) => change.mutate({ category: mode.categoryId, tag: tag.id, add, past, categoryName: c, tagName: g }, { onSettled: () => setAsking(null) });
    const vars = { n: count.data ?? 0, c };
    return (
      <div role="group" aria-label={t(add ? 'askAdd' : 'askRm', { g, c })} className="flex flex-col gap-2">
        <Typography sx={{ fontWeight: 600 }}>{t(add ? 'askAdd' : 'askRm', { g, c })}</Typography>
        <Typography>{t(add ? 'qAdd' : 'qRm')}</Typography>
        <Button variant="contained" disabled={change.isPending} autoFocus onClick={() => apply(true)}>{t('all')}</Button>
        <Typography variant="body2" color="text.secondary">{t(k === 'add' ? 'addAll' : 'rmAll', vars)}</Typography>
        <Button variant="outlined" disabled={change.isPending} onClick={() => apply(false)}>{t('future')}</Button>
        <Typography variant="body2" color="text.secondary">{t(k === 'add' ? 'addFuture' : 'rmFuture')}</Typography>
        <Button disabled={change.isPending} onClick={() => setAsking(null)}>{t('cancel')}</Button>
      </div>
    );
  }
  if (!list.length) return <Typography variant="body2" color="text.secondary">{t('tagsNone')}</Typography>;
  const onChange = (next: Set<string>) => {
    if (mode.kind === 'new') return mode.onChange(next);
    const id = [...next].find((x) => !selected.has(x)) ?? [...selected].find((x) => !next.has(x));
    const tag = tags.find((g) => g.id === id);
    if (tag) setAsking({ tag, add: next.has(tag.id) });
  };
  return (
    <TagToggles label={t('tags')} selected={selected} onChange={onChange}
      tags={list.map((g) => ({ id: g.id, name: name(g, lang), color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('disabled') : undefined }))} />
  );
}
