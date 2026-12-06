import { screen } from '@testing-library/react';
import { renderThemed } from '../../components/a.test-utils';
import { accountsStrings } from '../../i18n/accounts';
import { AccountRow } from './AccountRow';

test('the masked number is one unbreakable left-to-right island', () => {
  // Arrange
  const t = (k: keyof typeof accountsStrings.en) => accountsStrings.ar[k] as string;
  renderThemed(<AccountRow account={{ id: 'CIB:1234', tx_count: 2, spent_egp: 10 } as never} tags={[]} t={t} lang="ar" onEdit={() => undefined} />, 'rtl');
  // Act
  const mask = screen.getByText('•••• 1234');
  // Assert
  expect([mask.tagName, mask.getAttribute('dir'), mask.style.whiteSpace]).toEqual(['BDI', 'ltr', 'nowrap']);
});
