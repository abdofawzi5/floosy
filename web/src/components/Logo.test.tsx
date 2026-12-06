import { renderThemed } from './a.test-utils';
import { Logo } from './Logo';

describe('Logo', () => {
  it('is a decorative svg of the given size', () => {
    // Arrange / Act
    const { container } = renderThemed(<Logo size={40} />);
    // Assert
    expect(container.querySelector('svg[aria-hidden="true"][width="40"]')).not.toBeNull();
  });
});
