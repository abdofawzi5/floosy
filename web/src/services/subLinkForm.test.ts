import { describe, expect, it } from 'vitest';
import { logoLevel, samePricePeer, validateLink, type LinkInput } from './subLinkForm';

const ok: LinkInput = { name: ' Acme Video ', plan: '', price: '12,5', domain: 'Example.com', note: '', cycle: '', renewal: '', categoryId: '' };

describe('validateLink', () => {
  it('trims, parses a comma price and lowercases the domain', () => {
    // Arrange / Act
    const r = validateLink(ok, true);

    // Assert
    expect(r).toEqual({ rec: { name: 'Acme Video', plan: null, amount: 12.5, cycle: null, category_id: null, next_renewal: null, app_domain: 'example.com', note: null } });
  });

  it('rejects a price of zero', () => {
    // Arrange / Act
    const r = validateLink({ ...ok, price: '0' }, true);

    // Assert
    expect(r).toEqual({ field: 'price', error: 'e_price' });
  });

  it('rejects a domain with a scheme', () => {
    // Arrange / Act
    const r = validateLink({ ...ok, domain: 'https://example.com' }, true);

    // Assert
    expect(r).toEqual({ field: 'domain', error: 'e_dom' });
  });

  it('asks for a cycle when no charge was detected', () => {
    // Arrange / Act
    const r = validateLink(ok, false);

    // Assert
    expect(r).toEqual({ field: 'cycle', error: 'e_cycle' });
  });

  it('rejects a name with a control character', () => {
    // Arrange / Act
    const r = validateLink({ ...ok, name: 'a\u0007b' }, true);

    // Assert
    expect(r).toEqual({ field: 'name', error: 'e_name' });
  });
});

describe('samePricePeer', () => {
  it('finds a peer with the same currency and price', () => {
    // Arrange
    const peers = [{ name: 'Acme Plus', currency: 'EGP', amount: 50 }];

    // Act
    const hit = samePricePeer(peers, 'EGP', '50');

    // Assert
    expect(hit?.name).toBe('Acme Plus');
  });

  it('ignores a peer in another currency', () => {
    // Arrange
    const peers = [{ name: 'Acme Plus', currency: 'USD', amount: 50 }];

    // Act
    const hit = samePricePeer(peers, 'EGP', '50');

    // Assert
    expect(hit).toBeUndefined();
  });
});

describe('logoLevel', () => {
  it('skips the merchant logo when the merchant is shared', () => {
    // Arrange / Act
    const level = logoLevel(null, 'data:x', true);

    // Assert
    expect(level).toBe('letter');
  });
});
