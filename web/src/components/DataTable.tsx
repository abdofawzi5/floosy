import type { ReactNode } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

export interface DataTableProps {
  caption: string;
  heads: readonly string[];
  rows: readonly (readonly ReactNode[])[];
  /** Column indexes aligned to the inline end. */
  numericCols?: readonly number[];
  /** Makes rows act: the first cell gets a real button stretched over the whole row. */
  onRowClick?: (rowIndex: number) => void;
  /** aria-label of the row button. */
  rowLabel?: (rowIndex: number) => string;
  /** Row shown but not actionable (no button). */
  rowDisabled?: (rowIndex: number) => boolean;
}

/** Table from 900px up; a card list below, so no column is ever cut off. */
export function DataTable({ caption, heads, rows, numericCols = [], onRowClick, rowLabel, rowDisabled }: DataTableProps) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  // textAlign 'end' follows the writing direction (MUI's align="right" is physical).
  const numSx = (i: number) => (numericCols.includes(i) ? { textAlign: 'end' } : undefined);

  // The button sits in the first cell; ::after stretches it over the row (the row/card is the positioned parent).
  const cellWithButton = (r: number, cell: ReactNode, i: number) =>
    i === 0 && onRowClick && !rowDisabled?.(r) ? (
      <ButtonBase onClick={() => onRowClick(r)} aria-label={rowLabel?.(r)} sx={{ position: 'static', font: 'inherit', textAlign: 'start', minHeight: 44, '&::after': { content: '""', position: 'absolute', inset: 0 }, '&:focus-visible': { outline: 'none' } }}>
        {cell}
      </ButtonBase>
    ) : cell;
  const actionable = (r: number) => !!onRowClick && !rowDisabled?.(r);
  const rowSx = (r: number) => actionable(r)
    ? { position: 'relative', '&:hover': { bgcolor: 'action.hover' }, '&:has(:focus-visible)': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: -3 } }
    : undefined;

  if (compact) {
    return (
      <Stack component="ul" aria-label={caption} spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rows.map((row, r) => (
          <Paper key={r} component="li" variant="outlined" sx={{ p: 2, ...rowSx(r) }}>
            {row.map((cell, i) => (
              <Stack key={i} direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">{heads[i]}</Typography>
                <Typography variant="body2" component="span">{cellWithButton(r, cell, i)}</Typography>
              </Stack>
            ))}
          </Paper>
        ))}
      </Stack>
    );
  }

  return (
    <TableContainer sx={{ maxHeight: '70vh' }}>
      <Table stickyHeader>
        <caption>{caption}</caption>
        <TableHead>
          <TableRow>
            {heads.map((head, i) => (
              <TableCell key={i} scope="col" sx={numSx(i)}>{head}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, r) => (
            <TableRow key={r} sx={rowSx(r)}>
              {row.map((cell, i) => (
                <TableCell key={i} sx={numSx(i)}>{cellWithButton(r, cell, i)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
