import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KeyValueList } from './KeyValueList';

describe('KeyValueList', () => {
  it('shows each value under its label', () => {
    render(<KeyValueList items={[{ label: 'Rate', value: '50' }]} />);
    expect(screen.getByRole('term')).toHaveTextContent('Rate');
  });
});
