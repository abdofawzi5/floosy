import { fireEvent, screen } from '@testing-library/react';
import { Combobox } from './Combobox';
import { renderThemed } from './a.test-utils';
it('dbg', async () => {
  const many = Array.from({ length: 9 }, (_, i) => ({ value: `v${i}`, label: `Item ${i}` }));
  renderThemed(<Combobox label="x" options={many} value={null} onChange={() => undefined} noOptionsText="n" clearText="c" openText="o" closeText="cl" />);
  const i = screen.getByRole('combobox');
  fireEvent.change(i, { target: { value: 'Item 3' } });
  console.log('VAL', (i as HTMLInputElement).value, (await screen.findAllByRole('option')).length);
  fireEvent.change(i, { target: { value: 'Item 3' } });
  console.log('VAL2', (i as HTMLInputElement).value, screen.queryAllByRole('option').length);
});
