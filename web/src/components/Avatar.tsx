import { useState } from 'react';
import MuiAvatar from '@mui/material/Avatar';
import type { Theme } from '@mui/material/styles';
import { firstLetter, textOnFill, usableLogos } from '../services/avatarCalc';
import { AppIcon } from './AppIcon';

type Props = {
  /** Shown to screen readers. Pass '' when the name is written next to the avatar. */
  name: string;
  linkLogo?: string | null;
  merchantLogo?: string | null;
  /** Stored icon name, shown on `color` when there is no usable logo. */
  icon?: string | null;
  /** CSS colour (hex) behind the icon or letter. */
  color?: string;
  size?: number;
};

/** The one logo slot: link logo, then merchant logo, then icon on colour, then first letter. */
export function Avatar({ name, linkLogo, merchantLogo, icon, color, size = 40 }: Props) {
  const logos = usableLogos(linkLogo, merchantLogo);
  const [failed, setFailed] = useState(0);
  const src = logos[failed];
  const tile = color ? { bgcolor: color, color: (t: Theme) => t.vars.palette.common[textOnFill(color, t.palette.mode)] } : {};
  return (
    <MuiAvatar
      alt={name}
      src={src}
      slotProps={{ img: { onError: () => setFailed((n) => n + 1), alt: name } }}
      sx={{ width: size, height: size, fontSize: size * 0.45, borderRadius: 'var(--radius-icon-tile, 12px)', ...tile }}
      {...(name === '' ? { 'aria-hidden': true } : {})}
    >
      {icon ? <AppIcon name={icon} /> : firstLetter(name)}
    </MuiAvatar>
  );
}
