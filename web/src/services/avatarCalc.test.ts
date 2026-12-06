import { firstLetter, textOn, textOnFill, usableLogos } from './avatarCalc';
import { contrast, PRESETS } from './color';

const PNG = 'data:image/png;base64,AAAA';

describe('textOn', () => {
  it('white text on a dark background', () => {
    // Arrange
    const bg = '#152A25';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('white');
  });

  it('black text on a pale background', () => {
    // Arrange
    const bg = '#FFEB3B';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('black');
  });

  it('black text on pure white', () => {
    // Arrange
    const bg = '#ffffff';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('black');
  });

  it('white text on pure black', () => {
    // Arrange
    const bg = '#000000';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('white');
  });

  it('non-hex colour falls back to white', () => {
    // Arrange
    const bg = 'rebeccapurple';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('white');
  });

  it('short hex (#fff) is not hex here and falls back to white', () => {
    // Arrange
    const bg = '#fff';
    // Act
    const result = textOn(bg);
    // Assert
    expect(result).toBe('white');
  });
});

describe('usableLogos', () => {
  it('link logo comes before merchant logo', () => {
    // Arrange
    const merchant = 'data:image/webp;base64,BBBB';
    // Act
    const result = usableLogos(PNG, merchant);
    // Assert
    expect(result).toEqual([PNG, merchant]);
  });

  it('drops svg, http and empty values', () => {
    // Arrange
    const svg = 'data:image/svg+xml;base64,AAAA';
    // Act
    const result = usableLogos(svg, 'https://example.test/a.png');
    // Assert
    expect(result).toEqual([]);
  });

  it('null and undefined give an empty list', () => {
    // Arrange / Act
    const result = usableLogos(null, undefined);
    // Assert
    expect(result).toEqual([]);
  });
});

describe('firstLetter', () => {
  it('upper-cases the first letter after trimming', () => {
    // Arrange
    const name = '  shop one';
    // Act
    const result = firstLetter(name);
    // Assert
    expect(result).toBe('S');
  });

  it('empty name gives ?', () => {
    // Arrange
    const name = '   ';
    // Act
    const result = firstLetter(name);
    // Assert
    expect(result).toBe('?');
  });
});

describe('textOnFill', () => {
  const fills = (['light', 'dark'] as const).flatMap((mode) => PRESETS[mode].map((hex, i) => [mode, i + 1, hex] as const));
  it.each(fills)('%s preset %i (%s) reaches 4.5:1 with its chosen text', (mode, n, hex) => {
    // Arrange
    const text = textOnFill(`var(--pal-${n})`, mode);
    // Act
    const ratio = contrast(hex, text === 'white' ? '#ffffff' : '#000000');
    // Assert
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
