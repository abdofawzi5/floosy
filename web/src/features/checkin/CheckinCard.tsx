import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { CategoryChip } from '../../components/CategoryChip';
import { Chip } from '../../components/Chip';
import { Combobox } from '../../components/Combobox';
import { Money } from '../../components/Money';
import { Notice } from '../../components/Notice';
import { RatingToggle } from '../../components/RatingToggle';
import { TagToggles } from '../../components/TagToggles';
import { checkinStrings } from '../../i18n/checkin';
import { useT } from '../../i18n/useT';
import { handTags, signedAmountEgp, toggledTag, type CheckinRow } from '../../services/checkinCard';
import { date, type Lang } from '../../services/format';
import { categoryOptions, name, palVar, rowLabel } from '../../services/referenceHelpers';
import type { Category, MerchantRef, Tag } from '../../types/domain';
import type { useCheckinFlow } from './useCheckinFlow';

interface Props {
  row: CheckinRow;
  flow: ReturnType<typeof useCheckinFlow>;
  lang: Lang;
  merchants: readonly MerchantRef[];
  categories: readonly Category[];
  tags: readonly Tag[];
  worthOn: boolean;
}

const BTN = { minHeight: 44 } as const;

export function CheckinCard({ row, flow, lang, merchants, categories, tags, worthOn }: Props) {
  const t = useT(checkinStrings);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), [row.id]); // focus follows the card, as the design asks
  const title = rowLabel(row, merchants);
  const cat = categories.find((c) => c.id === row.category_id);
  const uncat = row.category_id === 'uncategorised';
  const needCat = uncat && !row.category_override;
  const hand = handTags(row);
  const confirm = () => flow.confirm(row);
  const options = [{ value: '', label: t('auto') }, ...categoryOptions(categories, row.category_override).map((o) => ({ value: o.value, label: lang === 'ar' ? o.labelAr : o.label, icon: o.icon ?? undefined }))];
  const tagList = tags.filter((g) => !g.disabled || hand.has(g.id)).map((g) => ({ id: g.id, name: name(g, lang), color: palVar(g.color, g.color_hex), disabledLabel: g.disabled ? t('tagOff') : undefined }));
  return (
    <div ref={ref} tabIndex={-1} role="group" aria-label={title} className="outline-none">
      <Card title={title}>
        <div className="flex flex-col gap-3">
          <Typography variant="h4" component="div"><Money amount={signedAmountEgp(row)} lang={lang} /></Typography>
          <div className="flex flex-wrap items-center gap-2">
            <Typography variant="body2">{date(row.occurred_at, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</Typography>
            {row.currency !== 'EGP' && <Typography variant="body2" color="text.secondary"><Money amount={row.amount} lang={lang} currency={row.currency} /></Typography>}
            {uncat || !cat
              ? <Chip tone="warning" icon={<AppIcon name="triangle-alert" />} label={t('unsorted')} />
              : <CategoryChip name={name(cat, lang)} icon={<Box component="span" sx={{ display: 'inline-flex', color: palVar(cat.color, cat.color_hex) }}><AppIcon name={cat.icon} /></Box>} />}
          </div>
          {!uncat && !row.category_override && <Typography variant="body2" color="text.secondary">{t('fromRule')}</Typography>}
          {worthOn && (
            <div className="flex flex-col gap-1">
              <Typography variant="body2" component="span">{t('worth')}</Typography>
              <RatingToggle value={row.worth_it} label={t('worth')} yesLabel={t('yes')} noLabel={t('no')} onChange={(v) => void flow.saveFields(row, { worth_it: v })} />
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="contained" sx={BTN} disabled={flow.busy} onClick={needCat ? flow.openPanel : confirm}>{t(needCat ? 'chooseFirst' : 'ok')}</Button>
            <Button variant="outlined" sx={BTN} aria-expanded={flow.panel} disabled={flow.busy} onClick={flow.togglePanel}>{t('change')}</Button>
            <Button sx={BTN} disabled={flow.busy} onClick={() => flow.skip(row)}>{t('skip')}</Button>
          </div>
          {flow.panel && (
            <div className="flex flex-col gap-3">
              <Combobox
                label={t('cat')} options={options} value={row.category_override ?? ''} searchMin={0}
                noOptionsText={t('noResults')} clearText={t('clear')} openText={t('open')} closeText={t('closeList')}
                onChange={(v) => void flow.saveFields(row, { category_override: v || null })}
              />
              <Typography variant="body2" component="span">{t('tags')}</Typography>
              <TagToggles label={t('tags')} tags={tagList} selected={hand}
                onChange={(next) => { const k = toggledTag(hand, next); if (k) void flow.saveTag(row, k.id, k.on); }} />
              <Button variant="contained" sx={BTN} disabled={flow.busy} onClick={confirm}>{t('done')}</Button>
            </div>
          )}
          {flow.failed && <Notice kind="err" body={t('fail')} />}
        </div>
      </Card>
    </div>
  );
}
