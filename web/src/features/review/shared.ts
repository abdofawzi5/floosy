import type { ReviewKey } from '../../i18n/review';
import type { Lang } from '../../services/format';

export type ReviewT = (key: ReviewKey, vars?: Record<string, string | number>) => string;
export type { Lang };
