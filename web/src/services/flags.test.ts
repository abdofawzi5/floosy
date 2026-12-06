import { describe, expect, it } from 'vitest';
import { FLAG_KEYS, parseFlags } from './flags';

describe('parseFlags', () => {
  it('keeps a known key set to true', () => {
    // Arrange
    const raw = { heatmap: true };
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({ heatmap: true });
  });

  it('drops a known key set to false', () => {
    // Arrange
    const raw = { heatmap: false };
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('drops truthy values that are not exactly true', () => {
    // Arrange
    const raw = { heatmap: 1, fees: 'true' };
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('drops unknown keys', () => {
    // Arrange
    const raw = { not_a_flag: true };
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('turns null into no flags', () => {
    // Arrange
    const raw = null;
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('turns undefined into no flags', () => {
    // Arrange
    const raw = undefined;
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('turns a string into no flags', () => {
    // Arrange
    const raw = 'checkin';
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('turns an empty object into no flags', () => {
    // Arrange
    const raw = {};
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(flags).toEqual({});
  });

  it('accepts every declared key', () => {
    // Arrange
    const raw = Object.fromEntries(FLAG_KEYS.map((k) => [k, true]));
    // Act
    const flags = parseFlags(raw);
    // Assert
    expect(Object.keys(flags)).toEqual([...FLAG_KEYS]);
  });
});
