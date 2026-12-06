import Box from '@mui/material/Box';

/** The floosy mark. Light: green tile. Dark: light tile with brand glyph (same as the old app). Decorative. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Box
      component="svg" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false"
      sx={(theme) => ({
        flexShrink: 0,
        '--tile': theme.vars.palette.primary.main, '--gl': theme.vars.palette.background.default, '--coin': theme.vars.palette.accent.main,
        ...theme.applyStyles('dark', { '--tile': theme.vars.palette.text.primary, '--gl': 'var(--primitive-color-primary-500)', '--coin': 'var(--primitive-color-accent-700)' }),
      })}
    >
      <rect fill="var(--tile)" width="100" height="100" rx="23" />
      <path stroke="var(--gl)" d="M66 46v13c0 12-8 17-22 17H28" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle stroke="var(--gl)" cx="56" cy="46" r="10" fill="none" strokeWidth="8" />
      <circle fill="var(--coin)" cx="56" cy="22" r="7" />
    </Box>
  );
}
