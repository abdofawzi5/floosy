import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { ListRow } from '../../components/ListRow';
import { Money } from '../../components/Money';
import { overviewStrings } from '../../i18n/overview';
import { useT } from '../../i18n/useT';
import { money } from '../../services/format';
import type { NeedRow } from '../../services/overviewNeedsView';
import { useUiStore } from '../../stores/uiStore';
import { Fill } from './Fill';
import { useNeedsCard } from './heroHooks';

const go = (hash: string) => () => { location.hash = hash; };

/** Things to look at: merchants to categorise, charges waiting for a rate, categories above usual (at most 3 rows). */
export function NeedsCard({ month }: { month: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const { rows, currency } = useNeedsCard(month);
  if (!rows.length) return null;
  const P = (v: number) => money(v, currency, lang);
  return (
    <Card title={t('needs')}>
      <div className="flex flex-col">
        {rows.map((r) => <Row key={r.kind === 'unusual' ? r.categoryId : r.kind} r={r} month={month} P={P} currency={currency} />)}
      </div>
    </Card>
  );
}

function Row({ r, month, P, currency }: { r: NeedRow; month: string; P: (v: number) => string; currency: string }) {
  const t = useT(overviewStrings);
  const lang = useUiStore((s) => s.lang);
  const end = <span className="inline-flex rtl:-scale-x-100"><AppIcon name="chevron-right" /></span>;
  if (r.kind === 'review') {
    const title = r.count === 1 ? t('revTitle1') : t('revTitle', { n: r.count });
    return <ListRow lead={<AppIcon name="review" />} title={title} meta={t('revBody')} end={end} onClick={go('#review')} label={`${title}. ${t('revBody')}`} />;
  }
  if (r.kind === 'pending') {
    const title = r.count === 1 ? t('pendTitle1') : t('pendTitle', { n: r.count }), body = t('pendBody', { a: r.amounts });
    return <ListRow lead={<AppIcon name="info" />} title={title} meta={body} end={end} onClick={go(`#transactions?show=pend&month=${month}`)} label={`${title}. ${body}`} />;
  }
  const title = t(r.closed ? 'unTitleC' : 'unTitle', { c: r.name });
  const vars = { d: r.day };
  const meta = <Fill text={t(r.closed ? 'unMetaC' : 'unMeta', { ...vars, a: '{a}', b: '{b}' })} parts={{ a: <Money amount={r.cur} currency={currency} lang={lang} />, b: <Money amount={r.usual} currency={currency} lang={lang} /> }} />;
  const plain = t(r.closed ? 'unMetaC' : 'unMeta', { ...vars, a: P(r.cur), b: P(r.usual) });
  return <ListRow lead={<AppIcon name="arrow-up" />} title={title} meta={meta} end={end} onClick={go(`#transactions?category=${encodeURIComponent(r.categoryId)}&month=${month}`)} label={`${title}. ${plain}`} />;
}
