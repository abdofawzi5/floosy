import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';

interface Props {
  /** Button text. */
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
}

/** A button that shows or hides a panel (aria-expanded, aria-controls). */
export function Disclosure({ label, children, defaultOpen = false, onToggle }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const toggle = () => {
    setOpen(!open);
    onToggle?.(!open);
  };
  return (
    <div>
      <Button variant="text" aria-expanded={open} aria-controls={panelId} onClick={toggle}>
        {label}
      </Button>
      <Collapse in={open}>
        <div id={panelId}>{children}</div>
      </Collapse>
    </div>
  );
}
