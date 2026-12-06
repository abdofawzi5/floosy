import type { FlagKey } from '../../services/flags';
import { CashCheckCard } from './CashCheckCard';
import { CheckinPromptCard } from './CheckinPromptCard';
import { FeesCard } from './FeesCard';
import { HeatmapCard } from './HeatmapCard';
import { useShownInsights } from './insightBHooks';
import { LeftTodayCard } from './LeftTodayCard';
import { LetterCard } from './LetterCard';
import { RegretCard } from './RegretCard';
import { UsdCard } from './UsdCard';

const card = (key: FlagKey, month: string) => {
  switch (key) {
    case 'checkin': return <CheckinPromptCard key={key} />;
    case 'left_today': return <LeftTodayCard key={key} month={month} />;
    case 'usd_view': return <UsdCard key={key} />;
    case 'heatmap': return <HeatmapCard key={key} month={month} />;
    case 'cash_check': return <CashCheckCard key={key} />;
    case 'letter': return <LetterCard key={`${key}${month}`} month={month} />;
    case 'fees': return <FeesCard key={key} />;
    case 'worth_it': return <RegretCard key={key} month={month} />;
    default: return null;
  }
};

/** Insight cards, each behind its flag. At most two at a time, as the old Overview did; a flag that is off never starts its query. */
export function Insights({ month }: { month: string }) {
  const shown = useShownInsights(month);
  return <>{shown.map((k) => card(k, month))}</>;
}
