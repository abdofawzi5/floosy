import { leftToday, type BudgetLine, type SpendLine } from './leftTodayCalc';

const b: BudgetLine[] = [{ id: 'a', budget: 300 }, { id: 'b', budget: 100 }, { id: 'c', budget: null }];
const rows: SpendLine[] = [
  { category_id: 'a', amount: 100, today: false },
  { category_id: 'b', amount: 40, today: true },
  { category_id: 'c', amount: 999, today: true },
];

describe('leftToday', () => {
  test('under budget the state is ok', () => {
    // Arrange
    const day = 20;
    // Act
    const r = leftToday(b, rows, day, 30);
    // Assert
    expect(r.state).toBe('ok');
  });

  test('days left count today and the rest of the month', () => {
    // Arrange
    const day = 20;
    // Act
    const r = leftToday(b, rows, day, 30);
    // Assert
    expect(r).toMatchObject({ daysLeft: 11 });
  });

  test('per day is the remaining budget at the start of today over the days left, ignoring unbudgeted categories', () => {
    // Arrange
    const day = 20;
    // Act
    const r = leftToday(b, rows, day, 30);
    // Assert
    expect(r).toMatchObject({ perDay: expect.closeTo(300 / 11, 9) });
  });

  test('spending past the budget is over', () => {
    // Arrange
    const spend: SpendLine[] = [{ category_id: 'a', amount: 450, today: true }];
    // Act
    const r = leftToday(b, spend, 10, 30);
    // Assert
    expect(r.state).toBe('over');
  });

  test('no budgets is none', () => {
    // Arrange
    const none: BudgetLine[] = [{ id: 'd', budget: 0 }];
    // Act
    const r = leftToday(none, rows, 10, 30);
    // Assert
    expect(r.state).toBe('none');
  });

  test('days left never go below 1', () => {
    // Arrange
    const day = 31;
    // Act
    const r = leftToday(b, [], day, 30);
    // Assert
    expect(r).toMatchObject({ daysLeft: 1 });
  });
});
