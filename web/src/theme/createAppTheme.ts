import { createTheme, type Shadows, type ThemeOptions } from '@mui/material/styles';
import { ms, px, token, tokens, type TokenMap } from './tokens';

export type Mode = 'light' | 'dark';
export type AppTheme = ReturnType<typeof createTheme>;
export type Direction = 'ltr' | 'rtl';

const REM = 16;
const rem = (value: number): string => `${value / REM}rem`;
const v = (name: string): string => `var(--${name})`;

// Breakpoints are MUI's own scale; only `md` (900) is used: mobile first, md up = desktop.
const breakpoints = { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 } };

// Flat style: the only shadow is --elevation-popover, applied by the popover overrides.
const NO_SHADOWS: Shadows = ['none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none'];

function palette(t: TokenMap) {
  const c = (name: string) => token(t, `color-${name}`);
  const status = (name: string) => ({ main: c(name), contrastText: c('on-primary') });
  return {
    primary: { main: c('primary'), dark: c('primary-hover'), light: c('primary-tint'), contrastText: c('on-primary') },
    // Floosy has one hue; secondary exists only so MUI internals have a value. Never use color="secondary".
    secondary: { main: c('text'), contrastText: c('background') },
    error: status('error'),
    success: status('success'),
    warning: status('warning'),
    info: status('info'),
    text: { primary: c('text'), secondary: c('text-muted') },
    background: { default: c('background'), paper: c('surface') },
    divider: c('border'),
    action: { hover: c('surface-sunken'), selected: c('primary-tint'), disabledOpacity: 0.55 },
    surfaceSunken: c('surface-sunken'),
    borderStrong: c('border-strong'),
    accent: { main: c('accent'), text: c('accent-text') },
    chart: Array.from({ length: 10 }, (_, i) => token(t, `pal-${i + 1}`)),
    chartGray: c('chart-gray'),
    chartOther: c('chart-other'),
    scrim: `color-mix(in srgb, ${c('text')} 50%, transparent)`,
  };
}

/** One type role: mobile size at base, desktop size from `md`. Sizes in rem so text zooms. */
function role(t: TokenMap, name: string, up: string, extra: { lineHeight?: number; mono?: boolean } = {}) {
  const size = (kind: 'mobile' | 'desktop') => rem(px(t, `text-${name}-size-${kind}`));
  const lineHeight = extra.lineHeight ?? Number.parseFloat(token(t, `text-${name}-line-height`));
  return {
    fontFamily: extra.mono ? v('font-mono') : v('font-body'),
    fontWeight: Number.parseInt(token(t, `text-${name}-weight`), 10),
    fontSize: size('mobile'),
    lineHeight,
    letterSpacing: 0,
    textTransform: 'none' as const,
    ...(extra.mono ? { fontVariantNumeric: 'tabular-nums' } : {}),
    [up]: { fontSize: size('desktop') },
  };
}

function typography(t: TokenMap, lang: 'en' | 'ar', up: string) {
  const arabic = lang === 'ar' ? Number.parseFloat(token(t, 'text-line-height-body-arabic')) : undefined;
  const h1 = role(t, 'h1', up);
  const h3 = role(t, 'h3', up);
  const body = role(t, 'body', up, { lineHeight: arabic });
  const small = role(t, 'small', up, { lineHeight: arabic });
  const caption = role(t, 'caption', up, { lineHeight: arabic });
  return {
    htmlFontSize: REM,
    fontFamily: v('font-body'),
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    hero: role(t, 'hero', up, { mono: true }),
    // tokens.css has no KPI line-height; it shares H3's.
    kpi: role(t, 'kpi', up, { mono: true, lineHeight: Number.parseFloat(token(t, 'text-h3-line-height')) }),
    h1,
    h2: role(t, 'h2', up),
    h3,
    h4: h3,
    h5: h3,
    h6: h3,
    body1: body,
    body2: small,
    subtitle1: body,
    subtitle2: small,
    caption,
    overline: caption,
    button: { ...role(t, 'body', up, { lineHeight: arabic }), fontWeight: 600 },
  };
}

function components(t: TokenMap): ThemeOptions['components'] {
  const focusRing = { outline: `3px solid ${v('color-primary')}`, outlineOffset: '2px' };
  const tap = v('button-min-height');
  return {
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiCssBaseline: {
      styleOverrides: {
        ':focus-visible': focusRing,
        body: { fontVariantNumeric: 'normal' },
        'html[lang="ar"] *': { letterSpacing: 0 },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { transitionDuration: '0ms !important', animationDuration: '0ms !important' },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: tap, borderRadius: v('radius-button'), padding: `${v('space-8')} ${v('space-16')}`, textTransform: 'none', '&.Mui-disabled': { opacity: 0.55 } },
      },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: tap, minHeight: tap } } },
    MuiPaper: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: v('radius-card'), backgroundImage: 'none' } },
    },
    MuiCardContent: { styleOverrides: { root: { padding: v('space-16') } } },
    MuiChip: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: v('radius-chip'),
          backgroundColor: theme.vars.palette.surfaceSunken,
          color: theme.vars.palette.text.primary,
          fontSize: rem(px(t, 'text-small-size-mobile')),
          fontWeight: 500,
          height: 32,
          // Material 3 spacing, logical so RTL mirrors: 16 plain; 8 + 18px icon + 8 with a leading icon.
          '& .MuiChip-label': { paddingInline: '16px' },
          '& .MuiChip-icon': { fontSize: 18, marginInline: '8px 0' },
          '& .MuiChip-icon + .MuiChip-label': { paddingInlineStart: '8px' },
          '& .MuiChip-deleteIcon': { marginInline: '-8px 8px' },
          border: '1px solid transparent',
          // 32px to the eye, 44px to the finger: the hit area grows without moving the layout.
          '&.MuiChip-clickable, &.MuiChip-deletable': { position: 'relative', '&::after': { content: '""', position: 'absolute', insetInline: 0, top: '50%', height: tap, transform: 'translateY(-50%)' } },
          '&.Mui-selected': { backgroundColor: theme.vars.palette.primary.light, color: theme.vars.palette.primary.main },
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: tap,
          borderRadius: v('radius-button'),
          backgroundColor: theme.vars.palette.background.paper,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: theme.vars.palette.borderStrong },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: theme.vars.palette.borderStrong },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 2, borderColor: theme.vars.palette.primary.main },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderWidth: 2, borderColor: theme.vars.palette.error.main },
        }),
        input: { fontSize: rem(px(t, 'text-body-size-mobile')) },
      },
    },
    MuiInputLabel: { styleOverrides: { root: ({ theme }) => ({ color: theme.vars.palette.text.primary, fontWeight: 600 }) } },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: tap, textTransform: 'none', fontWeight: 500, color: theme.vars.palette.text.secondary,
          '&.Mui-selected': { fontWeight: 600, color: theme.vars.palette.primary.main },
          '&:hover': { backgroundColor: theme.vars.palette.surfaceSunken },
        }),
      },
    },
    MuiTabs: { styleOverrides: { root: { minHeight: tap }, indicator: { height: 3 } } },
    MuiDialog: { styleOverrides: { paper: ({ theme }) => ({
      borderRadius: v('radius-card'), boxShadow: v('elevation-popover'),
      // Mobile = bottom sheet.
      [theme.breakpoints.down('md')]: { margin: 0, width: '100%', maxWidth: 'none', maxHeight: '94vh', borderRadius: `${v('radius-card')} ${v('radius-card')} 0 0` },
    }), container: ({ theme }) => ({ [theme.breakpoints.down('md')]: { alignItems: 'flex-end' } }) } },
    MuiSnackbarContent: { styleOverrides: { root: ({ theme }) => ({
      backgroundColor: theme.vars.palette.text.primary, color: theme.vars.palette.background.default,
      borderRadius: v('radius-button'), boxShadow: v('elevation-popover'), padding: `${v('space-12')} ${v('space-16')}`,
    }) } },
    // Mobile: lift the toast above the tab bar and the add button (DESIGN.md section 6).
    MuiSnackbar: { styleOverrides: { root: ({ theme }) => ({
      [theme.breakpoints.down('md')]: { bottom: `calc(${v('tabbar-h')} + 76px)` },
      '& .MuiSnackbarContent-root': { maxWidth: 420 },
    }) } },
    MuiMenu: { styleOverrides: { paper: { boxShadow: v('elevation-popover'), borderRadius: v('radius-button') } } },
    MuiPopover: { styleOverrides: { paper: { boxShadow: v('elevation-popover'), borderRadius: v('radius-button') } } },
    MuiAutocomplete: { styleOverrides: {
      paper: { boxShadow: v('elevation-popover'), borderRadius: v('radius-button') },
      // The popper-level `option` slot loses to MUI's listbox `sm` rule (minHeight: auto), so target the listbox.
      listbox: { '& .MuiAutocomplete-option': { minHeight: tap } },
    } },
    MuiBackdrop: { styleOverrides: { root: ({ theme }) => ({ backgroundColor: theme.vars.palette.scrim }) } },
    MuiTooltip: { styleOverrides: { tooltip: ({ theme }) => ({
      backgroundColor: theme.vars.palette.text.primary, color: theme.vars.palette.background.default, borderRadius: v('space-8'),
    }) } },
    MuiSkeleton: { defaultProps: { animation: false }, styleOverrides: { root: ({ theme }) => ({ backgroundColor: theme.vars.palette.surfaceSunken }) } },
    MuiLink: { defaultProps: { underline: 'always' } },
    // Toggles (task 359): 44px targets, selected = primary tint.
    MuiFormControlLabel: { styleOverrides: { root: { minHeight: tap } } },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: tap, minWidth: tap, textTransform: 'none', fontWeight: 500, gap: v('space-8'),
          color: theme.vars.palette.text.secondary, borderColor: theme.vars.palette.borderStrong,
          '&.Mui-selected': { fontWeight: 600, color: theme.vars.palette.primary.main, backgroundColor: theme.vars.palette.primary.light },
          '&.Mui-selected:hover': { backgroundColor: theme.vars.palette.primary.light },
        }),
      },
    },
  };
}

/** Builds the MUI theme from tokens.css. Both colour schemes are present; `mode` picks the default one. */
export function createAppTheme(mode: Mode, direction: Direction): AppTheme {
  const light = tokens.light;
  const up = createTheme({ breakpoints }).breakpoints.up('md');
  const duration = (name: string) => ms(light, name);
  const easing = token(light, 'ease-standard');
  return createTheme({
    direction,
    cssVariables: { colorSchemeSelector: '[data-theme="%s"]' },
    defaultColorScheme: mode,
    colorSchemes: { light: { palette: palette(tokens.light) }, dark: { palette: palette(tokens.dark) } },
    breakpoints,
    spacing: 4,
    shape: { borderRadius: px(light, 'radius-button'), iconTile: token(light, 'radius-icon-tile') },
    shadows: NO_SHADOWS,
    transitions: {
      duration: {
        shortest: duration('motion-fast'), shorter: duration('motion-fast'), leavingScreen: duration('motion-fast'),
        short: duration('motion-base'), standard: duration('motion-base'), complex: duration('motion-base'), enteringScreen: duration('motion-base'),
      },
      easing: { easeInOut: easing, easeOut: easing, easeIn: easing, sharp: easing },
    },
    typography: typography(light, direction === 'rtl' ? 'ar' : 'en', up),
    components: components(light),
  });
}
