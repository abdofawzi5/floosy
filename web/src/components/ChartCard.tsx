import { useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from './Card';
import { StateEmpty } from './StateEmpty';

export interface ChartCardProps {
  title: string;
  sub?: string;
  /** The chart view (e.g. a BarChart). */
  chart: ReactNode;
  /** The data table view: the text alternative of the chart. */
  table: ReactNode;
  /** Button texts: each names the view it switches to. */
  labels: { table: string; chart: string };
  /** Set when there is nothing to draw: shows the empty state instead. */
  empty?: { title: string; body?: string };
}

/** A card whose body switches between a chart and its data table. */
export function ChartCard({ title, sub, chart, table, labels, empty }: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);
  if (empty) return <Card title={title}><StateEmpty title={empty.title} body={empty.body} /></Card>;
  return (
    <Card
      title={title}
      action={<Button variant="text" onClick={() => setShowTable((v) => !v)}>{showTable ? labels.chart : labels.table}</Button>}
    >
      {sub && <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{sub}</Typography>}
      {showTable ? table : chart}
    </Card>
  );
}
