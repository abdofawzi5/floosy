import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CssBaseline from '@mui/material/CssBaseline';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ThemeProvider } from '@mui/material/styles';
import { CacheProvider } from '@emotion/react';
import { themePreviewStrings, type Lang } from '../../i18n/themePreview';
import { ComponentDemos } from './ComponentDemos';
import { useThemePreview } from './useThemePreview';

interface Props {
  nonce: string | undefined;
}

/** Dev-only showcase of the themed controls (#theme-preview). Not part of the product UI. */
export function ThemePreview({ nonce }: Props) {
  const [dark, setDark] = useState(false);
  const [arabic, setArabic] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const lang: Lang = arabic ? 'ar' : 'en';
  const { theme, cache } = useThemePreview({ dark, arabic, nonce });
  const t = themePreviewStrings[lang];

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme} defaultMode={dark ? 'dark' : 'light'} storageManager={null} key={`${dark}-${arabic}`}>
        <CssBaseline />
        <Box className="mx-auto flex max-w-reading flex-col gap-4 p-4 md:p-8">
          <Typography variant="h1">{t.title}</Typography>
          <Box className="flex flex-wrap gap-4">
            <FormControlLabel control={<Switch checked={dark} onChange={(e) => setDark(e.target.checked)} />} label={t.theme} />
            <FormControlLabel control={<Switch checked={arabic} onChange={(e) => setArabic(e.target.checked)} />} label={t.arabic} />
          </Box>
          <Tabs value={tab} onChange={(_, value: number) => setTab(value)}>
            {t.tabs.map((label) => <Tab key={label} label={label} />)}
          </Tabs>
          <Box className="flex flex-wrap gap-2">
            <Button variant="contained">{t.primary}</Button>
            <Button variant="outlined">{t.outlined}</Button>
            <Button variant="text">{t.text}</Button>
            <Button variant="outlined" color="error">{t.danger}</Button>
            <Button variant="contained" disabled>{t.disabled}</Button>
            <Chip label={t.chip} />
          </Box>
          <TextField label={t.field} helperText={t.fieldHint} slotProps={{ htmlInput: { dir: 'auto' } }} />
          <Card>
            <CardContent>
              <Typography variant="h2">{t.title}</Typography>
              <Typography variant="body1">{t.card}</Typography>
              <Typography variant="hero" dir="ltr">{t.amount}</Typography>
              <Typography variant="kpi" dir="ltr">{t.amount}</Typography>
              <Link href="#theme-preview">{t.link}</Link>
            </CardContent>
          </Card>
          <Box><Button variant="outlined" onClick={() => setOpen(true)}>{t.open}</Button></Box>
          <ComponentDemos lang={lang} />
        </Box>
        <Dialog open={open} onClose={() => setOpen(false)}>
          <DialogTitle>{t.dialogTitle}</DialogTitle>
          <DialogContent><Typography>{t.card}</Typography></DialogContent>
          <DialogActions><Button onClick={() => setOpen(false)}>{t.close}</Button></DialogActions>
        </Dialog>
      </ThemeProvider>
    </CacheProvider>
  );
}
