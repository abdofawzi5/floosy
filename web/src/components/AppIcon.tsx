import { createElement, useEffect, useState } from 'react';
import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import { BUILTIN_ICONS } from '../services/builtinIcons';
import { iconShapes, libName, loadIconLib, type IconLib } from '../services/iconLib';

type Props = {
  /** Stored icon name (a Lucide name or an old alias). Unknown names show the tag icon. */
  name: string | null | undefined;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  label?: string;
  fontSize?: SvgIconProps['fontSize'];
  /** MUI slots (Chip icon, Button startIcon…) clone their icon with className/style; forward them. */
  className?: string;
  style?: SvgIconProps['style'];
};

/** One Lucide icon, one stroke weight, coloured by the text colour around it. Built-in names draw at once; others load the full library. */
export function AppIcon({ name, label, fontSize = 'inherit', className, style }: Props) {
  const key = libName(name);
  const needsLib = key !== null && !Object.hasOwn(BUILTIN_ICONS, key);
  const [lib, setLib] = useState<IconLib | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!needsLib) return;
    let live = true;
    loadIconLib().then((l) => live && setLib(l), () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [needsLib]);
  const source = needsLib ? (failed ? BUILTIN_ICONS : lib) : BUILTIN_ICONS;
  return (
    <SvgIcon
      fontSize={fontSize}
      className={className}
      style={style}
      titleAccess={label}
      fill="none"
      sx={{ fill: 'none' }} // MUI's SvgIcon CSS sets fill: currentColor, which beats the attribute
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {source ? iconShapes(source, name).map((s, i) => createElement(s.tag, { key: i, ...s.attrs })) : null}
    </SvgIcon>
  );
}
