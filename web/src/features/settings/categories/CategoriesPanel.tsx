import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../../components/AppIcon';
import { Card } from '../../../components/Card';
import { Chip } from '../../../components/Chip';
import { ListRow } from '../../../components/ListRow';
import { StateEmpty } from '../../../components/StateEmpty';
import { StateError } from '../../../components/StateError';
import { StateLoading } from '../../../components/StateLoading';
import { Switch } from '../../../components/Switch';
import { settingsCategoriesStrings } from '../../../i18n/settingsCategories';
import { useT } from '../../../i18n/useT';
import { activeLinks } from '../../../services/categoryFormCalc';
import { cairoToday, date, money } from '../../../services/format';
import { name, palVar, userCategories } from '../../../services/referenceHelpers';
import { useUiStore } from '../../../stores/uiStore';
import { useCategories, useTags } from '../../reference/hooks';
import { CategoryDialog } from './CategoryDialog';
import { useCategoryTags } from './useCategoryData';
import { useToggleCategory } from './useCategoryMutations';

/** Settings > Categories: every category with its budget and tags; add, edit, enable or disable. Categories are never deleted. */
export function CategoriesPanel() {
  const t = useT(settingsCategoriesStrings);
  const lang = useUiStore((s) => s.lang);
  const categories = useCategories();
  const tags = useTags();
  const links = useCategoryTags();
  const toggle = useToggleCategory();
  // 'new' or a category id; the dialog form is local UI state, the data stays in the queries.
  const [target, setTarget] = useState<string | null>(null);

  if (categories.isPending || tags.isPending || links.isPending) return <StateLoading label={t('loading')} />;
  if (categories.isError || tags.isError || links.isError) {
    return <StateError title={t('errTitle')} body={t('errBody')} retryLabel={t('retry')} onRetry={() => { void categories.refetch(); void tags.refetch(); void links.refetch(); }} />;
  }
  const today = cairoToday();
  const rows = userCategories(categories.data).sort((a, b) => Number(a.disabled) - Number(b.disabled));
  const editing = target && target !== 'new' ? rows.find((c) => c.id === target) ?? null : null;
  const activeFor = (id: string) => activeLinks(links.data.filter((l) => l.category_id === id), today);
  const add = <Button variant="contained" sx={{ minHeight: 44 }} startIcon={<AppIcon name="plus" />} onClick={() => setTarget('new')}>{t('add')}</Button>;

  return (
    <Card title={t('title')} action={add}>
      <Typography variant="body2" color="text.secondary" className="mb-3">{t('help')}</Typography>
      {rows.length === 0 ? <StateEmpty title={t('emptyTitle')} body={t('emptyBody')} /> : (
        <ul className="m-0 list-none p-0">
          {rows.map((c) => {
            const label = name(c, lang);
            const other = lang === 'ar' ? c.name : c.name_ar;
            const mine = activeFor(c.id);
            return (
              <li key={c.id} className="border-b border-solid last:border-b-0" style={{ borderColor: 'var(--mui-palette-divider)' }}>
                <ListRow
                  lead={<span style={{ color: palVar(c.color, c.color_hex) }}><AppIcon name={c.icon} /></span>}
                  title={<>{label}{other && other !== label && <Typography component="span" variant="body2" color="text.secondary" className="ms-2" lang={lang === 'ar' ? 'en' : 'ar'}>{other}</Typography>}</>}
                  meta={c.monthly_budget_egp != null ? t('budgetOn', { a: money(Number(c.monthly_budget_egp), 'EGP', lang) }) : t('budgetNone')}
                  chip={mine.length > 0 ? (
                    <div className="flex flex-wrap gap-1" aria-label={t('tagsLabel')}>
                      {mine.map((l) => {
                        const g = tags.data.find((x) => x.id === l.tag_id);
                        return g && <Chip key={l.tag_id} label={l.since ? `${name(g, lang)} · ${t('from', { d: date(l.since, lang) })}` : name(g, lang)} color={palVar(g.color, g.color_hex)} />;
                      })}
                    </div>
                  ) : undefined}
                  end={<Switch checked={!c.disabled} label={t(c.disabled ? 'swOff' : 'swOn')} name={`${t('enabledSw')} · ${label}`} onChange={(enabled) => toggle.mutate({ id: c.id, enabled, name: label })} />}
                  action={<Button aria-label={t('editNamed', { n: label })} sx={{ minHeight: 44 }} onClick={() => setTarget(c.id)}>{t('edit')}</Button>}
                />
              </li>
            );
          })}
        </ul>
      )}
      {target && (target === 'new' || editing) && (
        <CategoryDialog key={target} category={editing} categories={categories.data} tags={tags.data} onClose={() => setTarget(null)}
          activeTagIds={new Set(editing ? activeFor(editing.id).map((l) => l.tag_id) : [])} />
      )}
    </Card>
  );
}
