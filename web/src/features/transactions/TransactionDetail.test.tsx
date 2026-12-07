import { fireEvent, screen } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import { TransactionDetail } from './TransactionDetail';

const mutate = vi.fn();
let row: Record<string, unknown>;
const idle = { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false };
vi.mock('../reference/hooks', () => ({ useCategories: () => ({ data: [] }), useMerchants: () => ({ data: [] }), useFlags: () => ({ data: {} }) }));
vi.mock('./hooks', () => ({ useAccounts: () => ({ data: [] }) }));
vi.mock('./detailHooks', () => ({
  useTxDetail: () => ({ data: row }), useSubLinks: () => ({ data: [] }), useSaveTransaction: () => idle, useDeleteTransaction: () => idle,
  useRestoreTransaction: () => idle, useSetWorth: () => idle,
}));
vi.mock('../review/hooks', () => ({ useSetReviewed: () => ({ mutate, isPending: false }) }));
vi.mock('./TxDetailTags', () => ({ TxDetailTags: ({ disabled }: { disabled?: boolean }) => <div data-testid="tags" data-disabled={String(!!disabled)} /> }));
vi.mock('../subscriptions/dialogs', () => ({ SubDialogSlots: () => null }));

const base = { id: 'tx-1', source: 'sms', kind: 'charge', amount: 10, currency: 'EGP', occurred_at: '2026-11-01T10:00:00Z', subscription_link_source: 'auto', reviewed: false };
beforeEach(() => { mutate.mockClear(); });

test('a reviewed row disables the note field', () => {
  // Arrange
  row = { ...base, reviewed: true };
  // Act
  renderThemed(<TransactionDetail id="tx-1" />);
  // Assert
  expect(screen.getByLabelText('Note (optional)')).toBeDisabled();
});

test('a reviewed row disables Save', () => {
  // Arrange
  row = { ...base, reviewed: true };
  // Act
  renderThemed(<TransactionDetail id="tx-1" />);
  // Assert
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('an unreviewed row keeps the note field enabled', () => {
  // Arrange
  row = base;
  // Act
  renderThemed(<TransactionDetail id="tx-1" />);
  // Assert
  expect(screen.getByLabelText('Note (optional)')).toBeEnabled();
});

test('Mark not reviewed unlocks through the mutation', () => {
  // Arrange
  row = { ...base, reviewed: true };
  renderThemed(<TransactionDetail id="tx-1" />);
  // Act
  fireEvent.click(screen.getByRole('button', { name: 'Mark not reviewed' }));
  // Assert
  expect(mutate.mock.calls[0]?.[0]).toEqual({ id: 'tx-1', reviewed: false });
});

test('Mark reviewed sends the id as given, colon kept', () => {
  // Arrange
  row = { ...base, id: 'manual:abc', source: 'manual' };
  renderThemed(<TransactionDetail id="manual:abc" />);
  // Act
  fireEvent.click(screen.getByRole('button', { name: 'Mark reviewed' }));
  // Assert
  expect(mutate.mock.calls[0]?.[0]).toEqual({ id: 'manual:abc', reviewed: true });
});

test('Mark reviewed is disabled while there are unsaved edits', () => {
  // Arrange
  row = base;
  renderThemed(<TransactionDetail id="tx-1" />);
  // Act
  fireEvent.change(screen.getByLabelText('Note (optional)'), { target: { value: 'x' } });
  // Assert
  expect(screen.getByRole('button', { name: 'Mark reviewed' })).toBeDisabled();
});

test('tags are disabled on a reviewed row', () => {
  // Arrange
  row = { ...base, reviewed: true };
  // Act
  renderThemed(<TransactionDetail id="tx-1" />);
  // Assert
  expect(screen.getByTestId('tags').dataset.disabled).toBe('true');
});
