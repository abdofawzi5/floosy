import '@mui/material/styles';

declare module '@mui/material/styles' {
  // cssVariables is always on: types `theme.vars` and `theme.colorSchemes`.
  interface CssThemeVariables {
    enabled: true;
  }
  interface Palette {
    surfaceSunken: string;
    borderStrong: string;
    accent: { main: string; text: string };
    chart: string[];
    chartGray: string;
    chartOther: string;
    scrim: string;
  }
  interface PaletteOptions {
    surfaceSunken?: string;
    borderStrong?: string;
    accent?: { main: string; text: string };
    chart?: string[];
    chartGray?: string;
    chartOther?: string;
    scrim?: string;
  }
  interface TypographyVariants {
    hero: React.CSSProperties;
    kpi: React.CSSProperties;
  }
  interface TypographyVariantsOptions {
    hero?: React.CSSProperties;
    kpi?: React.CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    hero: true;
    kpi: true;
  }
}

declare module '@mui/system' {
  interface Shape {
    iconTile: string;
  }
}
