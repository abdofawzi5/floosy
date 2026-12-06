import Tab from '@mui/material/Tab';
import MuiTabs from '@mui/material/Tabs';

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  label: string;
  items: readonly TabItem[];
  active: string;
  onChange: (id: string) => void;
}

/** MUI Tabs: arrow/Home/End keys and RTL are handled by MUI. Scrolls when the tabs do not fit. */
export function Tabs({ label, items, active, onChange }: TabsProps) {
  return (
    <MuiTabs value={active} onChange={(_, id: string) => onChange(id)} aria-label={label} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
      {items.map(({ id, label: text }) => (
        <Tab key={id} value={id} label={text} id={`tab-${id}`} />
      ))}
    </MuiTabs>
  );
}
