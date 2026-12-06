import { screen } from '@testing-library/react';
import { TagChip } from './TagChip';
import { RankList } from './RankList';
import { renderThemed } from './a.test-utils';
import { hexOf } from '../services/color';

const row = { id: 'a', label: 'Food', value: 5, amount: '5', ariaLabel: 'Food', color: '#ff0000' };

describe('TagChip colour', () => {
  it('colours the icon with the chip colour', () => {
    // Arrange / Act
    renderThemed(<TagChip name="Trip" color="#102030" icon={<svg data-testid="g" />} />);
    // Assert
    expect(screen.getByTestId('g')).toHaveStyle({ color: '#102030' });
  });

  it('falls back to the text colour for an icon too pale to see', () => {
    // Arrange / Act
    renderThemed(<TagChip name="Trip" color="#f5f0a0" icon={<svg data-testid="g" />} />);
    // Assert
    expect(screen.getByTestId('g')).not.toHaveStyle({ color: '#f5f0a0' });
  });
});

describe('hexOf', () => {
  it('maps a palette token to its preset hex', () => {
    // Arrange / Act
    const result = hexOf('var(--pal-2)');
    // Assert
    expect(result).toBe('#2f7d1f');
  });
});

describe('RankList colour', () => {
  it('paints the bar with the row colour', () => {
    // Arrange / Act
    const { container } = renderThemed(<RankList rows={[row]} empty={{ title: 'none' }} />);
    // Assert
    expect(container.querySelector('.MuiLinearProgress-bar')).toHaveStyle({ backgroundColor: '#ff0000' });
  });
});
