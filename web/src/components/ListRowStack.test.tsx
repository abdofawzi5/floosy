import { screen } from '@testing-library/react';
import { ListRow } from './ListRow';
import { TxRow } from './TxRow';
import { renderThemed } from './a.test-utils';

// jsdom ignores media queries, so read the emitted rules: the mobile-first rule of this element's class.
const wide = (el: HTMLElement) => {
  const cls = el.className.split(' ').find((c) => c.startsWith('css-')) ?? '';
  const css = Array.from(document.head.querySelectorAll('style')).map((st) => st.textContent).join('');
  return new RegExp(`\\.${cls}\\{[^}]*flex:1 1 100%`).test(css) ? '100%' : 'no';
};

test('ListRow gives the trailing amount its own full-width line on narrow screens', () => {
  // Arrange
  renderThemed(<ListRow title="Name" end={<span data-testid="end">10</span>} />);
  // Act
  const box = screen.getByTestId('end').parentElement as HTMLElement;
  // Assert
  expect(wide(box)).toBe('100%');
});

test('TxRow stacks its amount under the text through ListRow', () => {
  // Arrange
  renderThemed(<TxRow title="Shop" amount={5} lang="en" />);
  // Act
  const ancestors: HTMLElement[] = [];
  for (let el = screen.getByText(/5/) as HTMLElement | null; el; el = el.parentElement) ancestors.push(el);
  // Assert
  expect(ancestors.map(wide)).toContain('100%');
});
