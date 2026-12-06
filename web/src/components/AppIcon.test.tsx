import { render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AppIcon } from './AppIcon';
import { renderThemed } from './a.test-utils';

afterEach(() => vi.restoreAllMocks());

it('draws a built-in icon without fetching the icon library', () => {
  const spy = vi.spyOn(globalThis, 'fetch');
  render(<AppIcon name="plus" />);
  expect(spy).not.toHaveBeenCalled();
});

it('draws an outline: computed fill is none', () => {
  // Arrange
  renderThemed(<AppIcon name="plus" />);
  // Act
  const fill = getComputedStyle(document.querySelector('svg') as Element).fill;
  // Assert
  expect(fill).toBe('none');
});

it('forwards a className to the svg', () => {
  // Arrange
  renderThemed(<AppIcon name="plus" className="MuiChip-icon" />);
  // Act
  const svg = document.querySelector('svg') as Element;
  // Assert
  expect(svg.classList.contains('MuiChip-icon')).toBe(true);
});
