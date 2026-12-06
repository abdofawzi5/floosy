import { screen } from '@testing-library/react';
import { TagChip } from './TagChip';
import { RankList } from './RankList';
import { renderThemed } from './a.test-utils';
import { hexOf } from '../services/color';

const row = { id: 'a', label: 'Food', value: 5, amount: '5', ariaLabel: 'Food', color: '#ff0000' };

describe('TagChip colour', () => {
  it('fills the chip with the colour', () => {
    // Arrange / Act
    renderThemed(<TagChip name="Trip" color="#102030" />);
    // Assert
    expect(screen.getByText('Trip').parentElement).toHaveStyle({ backgroundColor: '#102030' });
  });

  it('uses white text on a dark colour', () => {
    // Arrange / Act
    renderThemed(<TagChip name="Trip" color="#102030" />);
    // Assert
    expect(screen.getByText('Trip').parentElement).toHaveStyle({ color: '#fff' });
  });

  it('uses black text on a pale colour', () => {
    // Arrange / Act
    renderThemed(<TagChip name="Trip" color="#f5f0a0" />);
    // Assert
    expect(screen.getByText('Trip').parentElement).toHaveStyle({ color: '#000' });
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
