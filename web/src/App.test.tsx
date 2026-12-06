import { render, screen } from '@testing-library/react';
import { App } from './App';
import { AppProviders } from './AppProviders';

test('App shows the Floosy title', () => {
  // Arrange
  render(<AppProviders nonce={undefined}><App /></AppProviders>);

  // Act
  const title = screen.getByRole('heading', { name: 'Floosy' });

  // Assert
  expect(title).toBeInTheDocument();
});
