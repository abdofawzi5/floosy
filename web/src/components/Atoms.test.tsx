import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../theme/createAppTheme';
import { Money } from './Money';
import { Avatar } from './Avatar';
import { AppIcon } from './AppIcon';
import { renderThemed } from './a.test-utils';

const PNG = 'data:image/png;base64,AAAA';
const WEBP = 'data:image/webp;base64,BBBB';

describe('Money', () => {
  it('keeps dir=ltr', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={1234.5} lang="en" />);
    // Assert
    expect(container.firstElementChild).toHaveAttribute('dir', 'ltr');
  });

  it('keeps dir=ltr in an RTL page', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={1234.5} lang="ar" />, 'rtl');
    // Assert
    expect(container.firstElementChild).toHaveAttribute('dir', 'ltr');
  });

  it('formats en with currency code and 2 decimals', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={1234.5} lang="en" />);
    // Assert
    expect(container).toHaveTextContent('EGP 1,234.50');
  });

  it('formats ar with the Arabic currency name', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={10} lang="ar" />);
    // Assert
    expect(container).toHaveTextContent('10.00 ج.م');
  });

  it('negative shows a minus sign as text', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={-5} lang="en" />);
    // Assert
    expect(container).toHaveTextContent('−EGP 5.00');
  });

  it('sign shows + for positive amounts', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={5} lang="en" sign />);
    // Assert
    expect(container).toHaveTextContent('+EGP 5.00');
  });

  it('no + without sign', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={5} lang="en" />);
    // Assert
    expect(container).not.toHaveTextContent('+');
  });

  it('currency prop is used', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={5} lang="en" currency="USD" />);
    // Assert
    expect(container).toHaveTextContent('USD 5.00');
  });

  it('zero renders as 0.00', () => {
    // Arrange / Act
    const { container } = renderThemed(<Money amount={0} lang="en" />);
    // Assert
    expect(container).toHaveTextContent('EGP 0.00');
  });
});

describe('Avatar', () => {
  it('shows the first letter when there is no logo or icon', () => {
    // Arrange / Act
    renderThemed(<Avatar name="Shop One" />);
    // Assert
    expect(screen.getByText('S')).toBeInTheDocument();
  });

  it('empty name shows ? and is hidden from screen readers', () => {
    // Arrange / Act
    const { container } = renderThemed(<Avatar name="" />);
    // Assert
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('a named avatar is not hidden', () => {
    // Arrange / Act
    const { container } = renderThemed(<Avatar name="Shop" />);
    // Assert
    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden');
  });

  it('shows the link logo first', () => {
    // Arrange / Act
    renderThemed(<Avatar name="Shop" linkLogo={PNG} merchantLogo={WEBP} />);
    // Assert
    expect(screen.getByRole('img', { name: 'Shop' })).toHaveAttribute('src', PNG);
  });

  it('falls back to the merchant logo when the link logo fails to load', () => {
    // Arrange
    renderThemed(<Avatar name="Shop" linkLogo={PNG} merchantLogo={WEBP} />);
    // Act
    fireEvent.error(screen.getByRole('img', { name: 'Shop' }));
    // Assert
    expect(screen.getByRole('img', { name: 'Shop' })).toHaveAttribute('src', WEBP);
  });

  it('falls back to the letter when every logo fails', () => {
    // Arrange
    renderThemed(<Avatar name="Shop" linkLogo={PNG} />);
    // Act
    fireEvent.error(screen.getByRole('img', { name: 'Shop' }));
    // Assert
    expect(screen.queryByRole('img', { name: 'Shop' })).toBeNull();
  });

  it('ignores a non-raster logo and shows the letter', () => {
    // Arrange / Act
    renderThemed(<Avatar name="Shop" linkLogo="https://example.test/a.png" />);
    // Assert
    expect(screen.getByText('S')).toBeInTheDocument();
  });

  it('icon replaces the letter', () => {
    // Arrange / Act
    renderThemed(<Avatar name="Shop" icon="cart" />);
    // Assert
    expect(screen.queryByText('S')).toBeNull();
  });

  it('light text on a dark colour (textOn)', () => {
    // Arrange / Act
    const { container } = renderThemed(<Avatar name="Shop" color="#152A25" />);
    // Assert
    expect(container.firstElementChild).toHaveStyle({ color: 'rgb(255, 255, 255)' });
  });

  it('dark text on a pale colour (textOn)', () => {
    // Arrange / Act
    const { container } = renderThemed(<Avatar name="Shop" color="#FFEB3B" />);
    // Assert
    expect(container.firstElementChild).toHaveStyle({ color: 'rgb(0, 0, 0)' });
  });

  it('picks text for a palette token from the active (dark) preset', () => {
    // Arrange / Act
    const { container } = render(<ThemeProvider theme={createAppTheme('dark', 'ltr')}><Avatar name="Shop" color="var(--pal-1)" /></ThemeProvider>);
    // Assert
    expect(container.firstElementChild).toHaveStyle({ color: 'rgb(0, 0, 0)' });
  });

  it('size sets width', () => {
    // Arrange / Act
    const { container } = renderThemed(<Avatar name="Shop" size={64} />);
    // Assert
    expect(container.firstElementChild).toHaveStyle({ width: '64px' });
  });

  it('renders in RTL', () => {
    // Arrange / Act
    renderThemed(<Avatar name="متجر" />, 'rtl');
    // Assert
    expect(screen.getByText('م')).toBeInTheDocument();
  });
});

describe('AppIcon', () => {
  it('without a label it is decorative (aria-hidden)', () => {
    // Arrange / Act
    const { container } = renderThemed(<AppIcon name="cart" />);
    // Assert
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('with a label it has that accessible name', () => {
    // Arrange / Act
    renderThemed(<AppIcon name="cart" label="Cart" />);
    // Assert
    expect(screen.getByRole('img', { name: 'Cart' })).toBeInTheDocument();
  });

  it('draws shapes once the library has loaded', async () => {
    // Arrange
    const { container } = renderThemed(<AppIcon name="cart" />);
    // Act
    // Assert
    await waitFor(() => expect(container.querySelectorAll('svg > *').length).toBeGreaterThan(0));
  });

  it('unknown name still draws (the tag icon)', async () => {
    // Arrange
    const { container } = renderThemed(<AppIcon name="no-such-icon" />);
    // Act
    // Assert
    await waitFor(() => expect(container.querySelectorAll('svg > *').length).toBeGreaterThan(0));
  });

  it('null name still draws (the tag icon)', async () => {
    // Arrange
    const { container } = renderThemed(<AppIcon name={null} />);
    // Act
    // Assert
    await waitFor(() => expect(container.querySelectorAll('svg > *').length).toBeGreaterThan(0));
  });
});
