import type { ReactElement } from 'react';
import { Chip } from './Chip';

export type CategoryChipProps = {
  name: string;
  /** Category icon, already coloured by the caller. */
  icon?: ReactElement;
  /** Shown after the name when the category is switched off. */
  disabledLabel?: string;
};

export function CategoryChip({ name, icon, disabledLabel }: CategoryChipProps) {
  return <Chip icon={icon} label={disabledLabel ? `${name} · ${disabledLabel}` : name} />;
}
