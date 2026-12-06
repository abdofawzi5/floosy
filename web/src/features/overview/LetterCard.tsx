import { useState } from 'react';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Chip } from '../../components/Chip';
import { MonthPicker } from '../../components/MonthPicker';
import { Notice } from '../../components/Notice';
import { StateError } from '../../components/StateError';
import { StateLoading } from '../../components/StateLoading';
import { overviewInsightStrings } from '../../i18n/overviewInsights';
import { useT } from '../../i18n/useT';
import { copyText } from '../../services/clipboard';
import { date, monthLabel } from '../../services/format';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import { useLetterCard } from './insightBHooks';

/** The stored monthly letter. Read only: Claude writes it in a chat session. */
export function LetterCard({ month }: { month: string }) {
  const t = useT(overviewInsightStrings);
  const lang = useUiStore((s) => s.lang);
  const show = useToastStore((s) => s.show);
  const [picked, setPicked] = useState(month);
  const { months, shown, view, pending, failed, retry } = useLetterCard(month, picked);
  const phrase = t('lePhrase', { m: monthLabel(shown, lang) });
  const picker = <MonthPicker months={months} value={shown} onChange={setPicked} lang={lang} labels={{ month: t('month'), prev: t('prevMonth'), next: t('nextMonth') }} />;
  const copy = async () => { if (await copyText(phrase)) show(t('leCopied')); };
  let body;
  if (failed) body = <StateError title={t('leErr')} body={t('errBody')} retryLabel={t('retry')} onRetry={retry} />;
  else if (pending || !view) body = <StateLoading label={t('loading')} rows={2} />;
  else if (view.kind === 'text') {
    body = (
      <div className="flex flex-col gap-2">
        <div lang={view.lang} dir={view.lang === 'ar' ? 'rtl' : 'ltr'} className="flex flex-col gap-2">
          {view.paragraphs.map((p, i) => <Typography key={i}>{p}</Typography>)}
        </div>
        <Typography variant="body2" color="text.secondary" component="div">{t('leWritten', { d: date(view.writtenOn, lang) })} · <Chip label={t(view.lang === 'ar' ? 'leAr' : 'leEn')} /></Typography>
        {view.translated && <Typography variant="body2" color="text.secondary">{t('leNoTr')}</Typography>}
      </div>
    );
  } else if (view.kind === 'open') body = <Notice body={t('leOpen')} />;
  else {
    body = (
      <div className="flex flex-col items-start gap-2">
        <Typography sx={{ fontWeight: 'bold' }}>{t('leNone', { m: monthLabel(shown, lang) })}</Typography>
        <Typography variant="body2">{t('leHow')}</Typography>
        <code dir="auto">{phrase}</code>
        <Button variant="outlined" onClick={() => void copy()} sx={{ minHeight: 44 }}>{t('leCopy')}</Button>
        <Typography variant="body2" color="text.secondary">{t('leAfter')}</Typography>
      </div>
    );
  }
  return <Card title={t('leTitle')} action={picker}>{body}</Card>;
}
