import type { ReactNode } from 'react';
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
}

/** Table from 900px up; a card list below, so no column is ever cut off. */
export function DataTable({ caption, heads, rows, numericCols = [] }: DataTableProps) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  // textAlign 'end' follows the writing direction (MUI's align="right" is physical).
  const numSx = (i: number) => (numericCols.includes(i) ? { textAlign: 'end' } : undefined);

  if (compact) {
    return (
      <Stack component="ul" aria-label={caption} spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rows.map((row, r) => (
          <Paper key={r} component="li" variant="outlined" sx={{ p: 2 }}>
            {row.map((cell, i) => (
              <Stack key={i} direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">{heads[i]}</Typography>
                <Typography variant="body2" component="span">{cell}</Typography>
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
            <TableRow key={r}>
              {row.map((cell, i) => (
                <TableCell key={i} sx={numSx(i)}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
