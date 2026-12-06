import { Combobox, type ComboOption } from '../../components/Combobox';
import type { ReviewT } from './shared';

type Props = { label: string; value: string | null; options: ComboOption[]; onChange: (id: string) => void; t: ReviewT; chip?: boolean };

/** The category picker every Review control uses (row, bulk bar, one-by-one dialog). */
export function CategoryPick({ label, value, options, onChange, t, chip }: Props) {
  return (
    <Combobox
      label={label} value={value} options={options} chip={chip} searchMin={0} placeholder={t('choose')}
      onChange={(v) => v && onChange(v)}
      noOptionsText={t('noMatch')} clearText={t('clearList')} openText={t('open')} closeText={t('closeList')}
    />
  );
}
