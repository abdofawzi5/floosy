import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Notice } from '../../components/Notice';
import { TagChip } from '../../components/TagChip';
import { TagToggles } from '../../components/TagToggles';
import { txDetailStrings } from '../../i18n/txDetail';
import { useT } from '../../i18n/useT';
import { cairoDay, cairoToday, type Lang } from '../../services/format';
import { accountName, name, palVar } from '../../services/referenceHelpers';
import { isReviewedLock } from '../../services/reviewedLock';
import { fmtRange } from '../../services/tagRangeCalc';
import { activeCategoryTags, changedTag, groupRanges, handTags, inRange, suggestedTag, tagSource } from '../../services/txDetailCalc';
import type { TxRow } from '../../services/txDetailData';
import { useCategories, useFlags, useTags } from '../reference/hooks';
import { useAccounts } from './hooks';
import { useTagContext, useTagRanges, useToggleTag } from './detailHooks';

const EMPTY: readonly never[] = [];

/** Tags of one transaction: toggles save at once; inherited tags (from category or account) are shown, read only. */
export function TxDetailTags({ row, lang, disabled }: { row: TxRow; lang: Lang; disabled?: boolean }) {
  const t = useT(txDetailStrings);
  const tags = useTags();
  const cats = useCategories();
  const accounts = useAccounts();
  const ctx = useTagContext(row);
  const trip = useFlags().data?.trip_tags === true;
  const ranges = useTagRanges(trip);
  const toggle = useToggleTag();
  const [status, setStatus] = useState('');

  const all = tags.data ?? EMPTY;
  const hand = handTags(row);
  const byTag = groupRanges(ranges.data ?? EMPTY);
  const day = cairoDay(new Date(row.occurred_at));
  const today = cairoToday();
  const rng = (x: { since: string; until: string }) => fmtRange(x.since, x.until, lang, today);
  const tagColor = (id: string) => { const g = all.find((x) => x.id === id); return g ? palVar(g.color, g.color_hex) : undefined; };
  const tagName = (id: string) => { const g = all.find((x) => x.id === id); return g ? name(g, lang) : id; };

  const change = (id: string, add: boolean) => {
    if (toggle.isPending) return;
    toggle.mutate({ id: row.id, tagId: id, on: add }, {
      onSuccess: () => setStatus(t(add ? 'tag_on' : 'tag_off', { n: tagName(id) })),
      onError: (e) => setStatus(isReviewedLock(e) ? '' : t('tag_fail')),
    });
  };

  const shown = all.filter((g) => !g.disabled || hand.has(g.id)).map((g) => {
    const rs = byTag.get(g.id);
    const outside = rs && hand.has(g.id) && !rs.some((x) => inRange(x, day)) ? t('outside', { r: rs.map(rng).join(', ') }) : undefined;
    return { id: g.id, name: name(g, lang), icon: <AppIcon name={rs && !outside ? 'calendar' : outside ? 'alert-triangle' : 'tag'} />, outsideText: outside, color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('off') : undefined };
  });
  const sugg = suggestedTag(all, byTag, day, row.tag_ids ?? EMPTY);

  const category = cats.data?.find((c) => c.id === row.category_id);
  const catLinks = activeCategoryTags(ctx.data?.categoryTags ?? EMPTY, row.occurred_at);
  const accTags = new Set(ctx.data?.accountTags ?? EMPTY);
  const inherited = (row.inherited_tag_ids ?? EMPTY).map((id) => {
    const src = tagSource(accTags.has(id), catLinks.has(id));
    return { id, text: t(src === 'both' ? 'tag_from_both' : src === 'acc' ? 'tag_from_acc' : 'tag_from', { c: category ? name(category, lang) : '', a: accountName(row.account_id, accounts.data ?? EMPTY, lang) }) };
  });

  return (
    <section className="flex flex-col gap-2">
      <Typography variant="h3" component="h3">{t('tags')}</Typography>
      <Typography color="text.secondary">{t('tags_help')}</Typography>
      {sugg && (
        <Notice kind="info" body={t('sugg', { n: name(sugg.tag, lang), r: rng(sugg.range) })}
          actions={<Button variant="outlined" disabled={disabled} onClick={() => change(sugg.tag.id, true)}>{t('add', { n: name(sugg.tag, lang) })}</Button>} />
      )}
      <TagToggles disabled={disabled} tags={shown} selected={hand} label={t('tags')} onChange={(next) => { const id = changedTag(hand, next); if (id) change(id, next.has(id)); }} />
      {inherited.length > 0 && (
        <div className="flex flex-col gap-2">
          <Typography variant="h3" component="h3">{t('from_cat')}</Typography>
          <div className="flex flex-wrap gap-2">
            {inherited.map((x) => <TagChip key={x.id} name={tagName(x.id)} color={tagColor(x.id)} icon={<AppIcon name="corner-down-right" />} fromText={x.text} />)}
          </div>
        </div>
      )}
      <div role="status" aria-live="polite" className="sr-only">{status}</div>
    </section>
  );
}
