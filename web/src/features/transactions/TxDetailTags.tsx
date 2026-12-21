import { useEffect, useRef, useState } from 'react';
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
import { activeCategoryTags, changedTag, groupRanges, handTags, inRange, rowTagIds, suggestedTag, tagSource } from '../../services/txDetailCalc';
import type { TxRow } from '../../services/txDetailData';
import { useCategories, useFlags, useTags } from '../reference/hooks';
import { useAccounts } from './hooks';
import { useTagContext, useExcludeTag, useTagRanges, useToggleTag } from './detailHooks';

const EMPTY: readonly never[] = [];

/** Tags of one transaction: toggles save at once; inherited tags (from category or account) can be removed and restored per transaction. */
export function TxDetailTags({ row, lang, disabled }: { row: TxRow; lang: Lang; disabled?: boolean }) {
  const t = useT(txDetailStrings);
  const tags = useTags();
  const cats = useCategories();
  const accounts = useAccounts();
  const ctx = useTagContext(row);
  const trip = useFlags().data?.trip_tags === true;
  const ranges = useTagRanges(trip);
  const toggle = useToggleTag();
  const exclude = useExcludeTag();
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState<{ id: string; excluded: boolean } | null>(null);
  // After a write the X and Restore controls swap: focus the new one once it exists (the old one was disabled while saving).
  const [focus, setFocus] = useState<{ id: string; removed: boolean } | null>(null);
  const inhRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus || exclude.isPending) return;
    const el = inhRef.current?.querySelector<HTMLElement>(`[data-tag="${focus.id}"][data-removed="${focus.removed}"] button:not(:disabled)`);
    if (el) { el.focus(); setFocus(null); }
  }, [focus, exclude.isPending, row.excluded_tag_ids, row.inherited_tag_ids]);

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

  const setExcluded = (id: string, excluded: boolean) => {
    if (exclude.isPending) return;
    setFailed(null);
    exclude.mutate({ id: row.id, tagId: id, excluded }, {
      onSuccess: () => { setStatus(t(excluded ? 's_rm' : 's_re', { n: tagName(id) })); setFocus({ id, removed: excluded }); },
      onError: (e) => { if (isReviewedLock(e)) return setStatus(''); setStatus(t('inh_fail')); setFailed({ id, excluded }); },
    });
  };

  const shown = all.filter((g) => !g.disabled || hand.has(g.id)).map((g) => {
    const rs = byTag.get(g.id);
    const outside = rs && hand.has(g.id) && !rs.some((x) => inRange(x, day)) ? t('outside', { r: rs.map(rng).join(', ') }) : undefined;
    return { id: g.id, name: name(g, lang), icon: <AppIcon name={rs && !outside ? 'calendar' : outside ? 'alert-triangle' : 'tag'} />, outsideText: outside, color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('off') : undefined };
  });
  const sugg = suggestedTag(all, byTag, day, rowTagIds(row));

  const category = cats.data?.find((c) => c.id === row.category_id);
  const catLinks = activeCategoryTags(ctx.data?.categoryTags ?? EMPTY, row.occurred_at);
  const accTags = new Set(ctx.data?.accountTags ?? EMPTY);
  const removedIds = new Set(row.excluded_tag_ids ?? EMPTY);
  // One list in a stable (id) order, so a removed chip stays where it was.
  const inherited = [...(row.inherited_tag_ids ?? EMPTY), ...removedIds].sort().map((id) => {
    const src = tagSource(accTags.has(id), catLinks.has(id));
    const text = t(src === 'both' ? 'tag_from_both' : src === 'acc' ? 'tag_from_acc' : src === 'range' ? 'tag_from_range' : 'tag_from', { c: category ? name(category, lang) : '', a: accountName(row.account_id, accounts.data ?? EMPTY, lang) });
    return { id, text, removed: removedIds.has(id) };
  });
  const saving = exclude.isPending ? exclude.variables?.tagId : undefined;
  const lock = disabled || exclude.isPending;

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
          <Typography color="text.secondary">{t('inh_help')}</Typography>
          <div ref={inhRef} className="flex flex-wrap items-center gap-x-2 gap-y-3">
            {inherited.map((x) => {
              const n = tagName(x.id);
              const props = { name: n, color: tagColor(x.id), icon: <AppIcon name="corner-down-right" />, fromText: saving === x.id ? t('saving') : x.removed ? t('removed') : x.text };
              return (
                <span key={x.id} data-tag={x.id} data-removed={x.removed} className="inline-flex items-center gap-1">
                  {x.removed ? (
                    <>
                      <TagChip {...props} struck />
                      <Button size="small" disabled={lock} aria-label={t('restore_l', { n })} startIcon={<AppIcon name="undo-2" />} onClick={() => setExcluded(x.id, false)}>{t('restore')}</Button>
                    </>
                  ) : (
                    <TagChip {...props} onRemove={() => setExcluded(x.id, true)} removeLabel={t('remove', { n })} disabled={lock} />
                  )}
                </span>
              );
            })}
          </div>
          {failed && <Notice kind="err" title={t('inh_fail_t')} body={t('inh_fail')} actions={<Button variant="outlined" onClick={() => setExcluded(failed.id, failed.excluded)}>{t('retry')}</Button>} />}
        </div>
      )}
      <div role="status" aria-live="polite" className="sr-only">{status}</div>
    </section>
  );
}
