import { IconActionButton } from './IconActionButton';

type Props = {
  /** The accessible name, e.g. "Show charges of Acme". */
  label: string;
  onClick: () => void;
};

/** The receipt icon button that opens a merchant's charges. Passed as `action` to a row, never placed inside one. */
export const ChargesButton = ({ label, onClick }: Props) => <IconActionButton icon="receipt" label={label} onClick={onClick} />;
