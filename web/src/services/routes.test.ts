import { navRoutes, oldDashboardHref, parseHash } from './routes';

test('parseHash reads the route name', () => {
  // Arrange
  const hash = '#transactions?cat=c1';
  // Act
  const route = parseHash(hash);
  // Assert
  expect(route.name).toBe('transactions');
});

test('parseHash reads the ?params', () => {
  // Arrange
  const hash = '#transactions?cat=c1&q=tea';
  // Act
  const route = parseHash(hash);
  // Assert
  expect(route.params).toEqual({ cat: 'c1', q: 'tea' });
});

test('parseHash sends an unknown route to overview', () => {
  // Arrange
  const hash = '#nope';
  // Act
  const route = parseHash(hash);
  // Assert
  expect(route).toEqual({ name: 'overview', params: {}, known: false });
});

test('parseHash treats an empty hash as unknown', () => {
  // Arrange
  const hash = '';
  // Act
  const route = parseHash(hash);
  // Assert
  expect(route.known).toBe(false);
});

test('navRoutes lists Check-in before Settings only when its flag is on', () => {
  // Arrange
  const on = true;
  // Act
  const routes = navRoutes(on);
  // Assert
  expect(routes.slice(-2)).toEqual(['checkin', 'settings']);
});

test('navRoutes leaves Check-in out when its flag is off', () => {
  // Arrange
  const on = false;
  // Act
  const routes = navRoutes(on);
  // Assert
  expect(routes).not.toContain('checkin');
});

test('oldDashboardHref keeps the route and its params', () => {
  // Arrange
  const params = { cat: 'c1' };
  // Act
  const href = oldDashboardHref('transactions', params);
  // Assert
  expect(href).toBe('index.html#transactions?cat=c1');
});
