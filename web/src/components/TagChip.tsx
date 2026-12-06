import type { ReactElement } from 'react';
import { Chip } from './Chip';

export type TagChipProps = {
  name: string;
  /** Icon for the state: tag, inherited arrow, calendar (ranged) or warning (outside). */
  icon?: ReactElement;
  /** Explains an inherited tag, e.g. "From category X"; also used as tooltip and screen-reader text. */
  fromText?: string;
  /** Set when the tag is outside its date range; replaces the ranged icon. */
  outsideText?: string;
  disabledLabel?: string;
  selected?: boolean;
  pressed?: boolean;
  onClick?: () => void;
};

export function TagChip({ name, icon, fromText, outsideText, disabledLabel, selected, pressed, onClick }: TagChipProps) {
  const extra = [fromText, outsideText, disabledLabel].filter(Boolean).join(' · ');
  return (
    <Chip
      icon={icon}
      tone={outsideText ? 'warning' : undefined}
      label={extra ? `${name} · ${extra}` : name}
      title={fromText || outsideText}
      selected={selected}
      pressed={pressed}
      onClick={onClick}
    />
  );
}
