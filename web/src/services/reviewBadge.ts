// Nav badge for Review: the same count as the visible page (category inbox + every missing group except D), REVIEW_FROM applied to both.
import { badgeCount } from './reviewMissingCalc';
import { fetchMissingGroups } from './reviewMissingData';
import { fetchReviewItems } from './reviewData';

export async function fetchReviewBadge(): Promise<number> {
  const [items, groups] = await Promise.all([fetchReviewItems(), fetchMissingGroups()]);
  return items.length + badgeCount(groups);
}
