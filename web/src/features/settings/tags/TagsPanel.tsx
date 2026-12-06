import { Ltr } from '../../../components/Ltr';
import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Avatar } from '../../../components/Avatar';
import { Card } from '../../../components/Card';
import { Chip } from '../../../components/Chip';
import { ListRow } from '../../../components/ListRow';
import { Notice } from '../../../components/Notice';
import { StateEmpty } from '../../../components/StateEmpty';
import { StateError } from '../../../components/StateError';
import { StateLoading } from '../../../components/StateLoading';
import { Switch } from '../../../components/Switch';
import { settingsTagsStrings } from '../../../i18n/settingsTags';
import { useT } from '../../../i18n/useT';
import { cairoToday } from '../../../services/format';
import { isOn } from '../../../services/flags';
import { name, palVar } from '../../../services/referenceHelpers';
import { fmtRange } from '../../../services/tagRangeCalc';
import { rangeFacts, sortTags, type TagUsage } from '../../../services/tagsCalc';
import type { Tag } from '../../../types/domain';
import { useUiStore } from '../../../stores/uiStore';
import { useFlags, useTags } from '../../reference/hooks';
import { TagDialog } from './TagDialog';
import { useTagRanges, useTagUsage } from './useTagsData';
import { useToggleTag } from './useTagsMutations';

const NO_USE: TagUsage = { tx: 0, cat: 0, acc: 0 };
type Target = { tag: Tag | null };

/** Settings > Tags: add, edit and switch tags on or off (never delete), with optional date ranges. */
export function TagsPanel() {
  const t = useT(settingsTagsStrings);
  const lang = useUiStore((s) => s.lang);
  const other = lang === 'ar' ? 'en' : 'ar';
  const tags = useTags();
  const usage = useTagUsage();
  const dated = isOn(useFlags().data ?? {}, 'trip_tags');
  const ranges = useTagRanges(dated);
  const toggle = useToggleTag();
  const [target, setTarget] = useState<Target | null>(null);

  if (tags.isPending || usage.isPending || ranges.isPending && dated) return <StateLoading label={t('loading')} />;
  if (tags.isError || usage.isError || ranges.isError) {
    return <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => { void tags.refetch(); void usage.refetch(); void ranges.refetch(); }} />;
  }
  const today = cairoToday();
  const rangeRows = dated ? ranges.data ?? [] : [];
  const usageLine = (u: TagUsage) => [
    u.tx && t(u.tx === 1 ? 'usedTx1' : 'usedTx', { n: u.tx }),
    u.cat && t(u.cat === 1 ? 'usedCat1' : 'usedCat', { n: u.cat }),
    u.acc && t(u.acc === 1 ? 'usedAcc1' : 'usedAcc', { n: u.acc }),
  ].filter(Boolean).join(' · ') || t('usedNone');
  const statusKey = { now: 'sNow', upcoming: 'sUpcoming', past: 'sPast' } as const;

  return (
    <Card title={t('title')} action={<Button variant="contained" sx={{ minHeight: 44 }} onClick={() => setTarget({ tag: null })}>{t('add')}</Button>}>
      <Typography variant="body2" color="text.secondary" className="mb-3">{t('help')}</Typography>
      {!dated && (
        <div className="mb-3">
          <Notice body={t('dOff')} actions={<Button size="small" href="#settings?tab=features">{t('dOffLink')}</Button>} />
        </div>
      )}
      {tags.data.length === 0 ? <StateEmpty title={t('emptyTitle')} body={t('emptyBody')} /> : (
        <ul className="m-0 list-none p-0">
          {sortTags(tags.data).map((g) => {
            const r = rangeRows.find((x) => x.tag_id === g.id);
            const facts = r && rangeFacts(r, today);
            const label = name(g, lang);
            const alt = (other === 'ar' ? g.name_ar : g.name) ?? '';
            return (
              <li key={g.id}>
                <ListRow
                  lead={<Avatar name="" icon="tag" color={palVar(g.color, g.color_hex)} />}
                  title={<><span>{label}</span>{alt && alt !== label && <Typography component="span" variant="body2" color="text.secondary" className="ms-2" lang={other}>{alt}</Typography>}</>}
                  meta={<>
                    {r && facts && <span className="block"><Ltr>{fmtRange(r.since, r.until, lang, today)}</Ltr>{' · '}{r.since === r.until ? t('day1') : t('days', { n: facts.count })}</span>}
                    {usageLine(usage.data.get(g.id) ?? NO_USE)}
                  </>}
                  chip={<span className="flex flex-wrap gap-1">
                    {facts && <Chip tone={facts.status === 'now' ? 'success' : 'info'} label={t(statusKey[facts.status])} />}
                    {g.disabled && <Chip label={t('disabledChip')} />}
                  </span>}
                  end={<span className="flex items-center gap-1">
                    <Switch checked={!g.disabled} label={t(g.disabled ? 'swOff' : 'swOn')} name={`${t('enabledSw')} · ${label}`} disabled={toggle.isPending} onChange={(enabled) => toggle.mutate({ tag: g, enabled })} />
                    <Button size="small" aria-label={`${t('edit')} · ${label}`} sx={{ minHeight: 44 }} onClick={() => setTarget({ tag: g })}>{t('edit')}</Button>
                  </span>}
                />
              </li>
            );
          })}
        </ul>
      )}
      {target && <TagDialog key={target.tag?.id ?? 'new'} tag={target.tag} ranges={rangeRows} dated={dated} onClose={() => setTarget(null)} />}
    </Card>
  );
}
