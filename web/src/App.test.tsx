import { render, screen } from '@testing-library/react';
import { App } from './App';

test('App shows the Floosy title', () => {
  // Arrange
  render(<App />);

  // Act
  const title = screen.getByRole('heading', { name: 'Floosy' });

  // Assert
  expect(title).toBeInTheDocument();
});
