import { createElement, useEffect, useState } from 'react';
import SvgIcon, { type SvgIconProps } from '@mui/material/SvgIcon';
import { iconShapes, loadIconLib, type IconLib } from '../services/iconLib';

type Props = {
  /** Stored icon name (a Lucide name or an old alias). Unknown names show the tag icon. */
  name: string | null | undefined;
  /** Accessible name. Without it the icon is decorative (aria-hidden). */
  label?: string;
  fontSize?: SvgIconProps['fontSize'];
};

/** One Lucide icon, one stroke weight, coloured by the text colour around it. */
export function AppIcon({ name, label, fontSize = 'inherit' }: Props) {
  const [lib, setLib] = useState<IconLib | null>(null);
  useEffect(() => {
    let live = true;
    loadIconLib().then((l) => live && setLib(l), () => undefined);
    return () => {
      live = false;
    };
  }, []);
  return (
    <SvgIcon
      fontSize={fontSize}
      titleAccess={label}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {lib ? iconShapes(lib, name).map((s, i) => createElement(s.tag, { key: i, ...s.attrs })) : null}
    </SvgIcon>
  );
}
