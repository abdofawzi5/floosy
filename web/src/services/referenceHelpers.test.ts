import { describe, expect, it } from 'vitest';
import { parseFlags, isOn } from './flags';
import { accountName, merchantName, pickable, palVar } from './referenceHelpers';

describe('parseFlags', () => {
  it('keeps only known keys set to true', () => {
    // Arrange
    const raw = { checkin: true, fees: 'yes', bogus: true, letter: false };
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({ checkin: true });
  });

  it('turns non-object JSON into no flags', () => {
    // Arrange
    const raw = ['checkin'];
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });
});

describe('isOn', () => {
  it('is false for a flag that is not set', () => {
    // Arrange
    const flags = { checkin: true } as const;
    // Act
    const on = isOn(flags, 'fees');
    // Assert
    expect(on).toBe(false);
  });
});

describe('referenceHelpers', () => {
  it('keeps a disabled item that is the current value', () => {
    // Arrange
    const list = [{ id: 'a', disabled: true }, { id: 'b', disabled: true }, { id: 'c', disabled: false }];
    // Act
    const ids = pickable(list, 'a').map((i) => i.id);
    // Assert
    expect(ids).toEqual(['a', 'c']);
  });

  it('falls back to the id when a merchant has no display name', () => {
    // Arrange
    const merchants = [{ id: 'm1', display_name: ' ', category_id: 'c1' }];
    // Act
    const label = merchantName(merchants, 'm1');
    // Assert
    expect(label).toBe('m1');
  });

  it('names the cash account in Arabic', () => {
    // Arrange
    const accounts: { id: string }[] = [];
    // Act
    const label = accountName('cash', accounts, 'ar');
    // Assert
    expect(label).toBe('نقدي');
  });

  it('maps a colour index to its palette token', () => {
    // Arrange
    const index = 2;
    // Act
    const token = palVar(index);
    // Assert
    expect(token).toBe('var(--pal-3)');
  });
});
