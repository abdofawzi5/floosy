import { useQuery } from '@tanstack/react-query';
import { cairoToday } from '../../../services/format';
import { queryKeys } from '../../../services/queryKeys';
import { fetchTagLinks, fetchTagRanges } from '../../../services/tagsApi';
import { tagUsage } from '../../../services/tagsCalc';

/** Usage counts per tag: its own key, so saving a tag does not refetch the links. */
export const useTagUsage = () => useQuery({ queryKey: queryKeys.settings.tagLinks(), queryFn: fetchTagLinks, select: (l) => tagUsage(l, cairoToday()) });

/** Date ranges. `enabled` follows the Trip tags flag: off means no request. */
export const useTagRanges = (enabled: boolean) => useQuery({ queryKey: queryKeys.settings.tagRanges(), queryFn: fetchTagRanges, enabled });
