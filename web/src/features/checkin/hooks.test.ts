import { queryKeys } from '../../services/queryKeys';
import { CARD_SAVE_KEYS, finishKeys } from './hooks';

describe('what each check-in save marks stale', () => {
  test('a card save touches transactions, overview, report and review only', () => {
    // Arrange / Act
    const keys = CARD_SAVE_KEYS;
    // Assert
    expect(keys).toEqual([queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all]);
  });

  test('Finish touches the done list and the Overview prompt only', () => {
    // Arrange / Act
    const keys = finishKeys('2026-11-21');
    // Assert
    expect(keys).toEqual([queryKeys.checkin.done(), queryKeys.checkin.prompt('2026-11-21')]);
  });
});
