import { fireEvent, render, screen } from '@testing-library/react';
import { AskCategoryDialog } from './AskCategoryDialog';

const row = (merchant_id: string) => ({ merchant_id, example_sms: null, last_seen: '2026-01-05T10:00:00Z', total_egp: 5, tx_count: 1 });
const options = [{ value: 'food', label: 'Food' }];
const t = ((k: string, v?: Record<string, string | number>) => (v?.m ? `${k} ${v.m}` : k)) as never;

function setup(ok: boolean) {
  const onAssign = vi.fn(() => Promise.resolve({ ok }));
  render(
    <AskCategoryDialog
      rows={[row('SHOP A'), row('SHOP B')]} t={t} lang="en" options={options} suggestions={new Map()}
      catName={(id) => id} nameOf={(id) => id} onAssign={onAssign} onClose={() => {}}
    />,
  );
  return onAssign;
}

async function assignFood() {
  fireEvent.mouseDown(screen.getByRole('combobox'));
  fireEvent.click(await screen.findByRole('option', { name: 'Food' }));
  fireEvent.click(screen.getByRole('button', { name: 'assign' }));
}

describe('AskCategoryDialog', () => {
  test('stays on the merchant when the write fails', async () => {
    // Arrange
    setup(false);
    // Act
    await assignFood();
    // Assert
    expect(screen.getByRole('dialog', { name: 'q_cat SHOP A' })).toBeInTheDocument();
  });

  test('moves to the next merchant when the write works', async () => {
    // Arrange
    setup(true);
    // Act
    await assignFood();
    // Assert
    expect(await screen.findByRole('dialog', { name: 'q_cat SHOP B' })).toBeInTheDocument();
  });
});
