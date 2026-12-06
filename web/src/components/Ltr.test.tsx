import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Ltr } from './Ltr';

describe('Ltr', () => {
  it('renders text in an ltr bdi', () => {
    const { container } = render(<Ltr>•••• 1234</Ltr>);
    expect(container.querySelector('bdi')?.getAttribute('dir')).toBe('ltr');
  });
  it('keeps the mask on one line with nowrap', () => {
    const { container } = render(<Ltr nowrap>1234</Ltr>);
    expect(container.querySelector('bdi')?.style.whiteSpace).toBe('nowrap');
  });
  it('does not set white-space by default', () => {
    const { container } = render(<Ltr>1234</Ltr>);
    expect(container.querySelector('bdi')?.style.whiteSpace).toBe('');
  });
});
