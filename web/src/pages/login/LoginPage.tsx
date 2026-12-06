import { Ltr } from '../../components/Ltr';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Card } from '../../components/Card';
import { Logo } from '../../components/Logo';
import { Field } from '../../components/Field';
import { Notice } from '../../components/Notice';
import { useLoginForm } from '../../features/auth/useLoginForm';
import { PrefToggles } from '../../features/prefs/PrefToggles';
import { loginStrings } from '../../i18n/login';
import { useDocumentTitle } from '../../i18n/useDocumentTitle';
import { useT } from '../../i18n/useT';

/** Magic-link sign-in: email form, "check your email", failure with retry. */
export function LoginPage() {
  const t = useT(loginStrings);
  const { inputRef, resultRef, ...f } = useLoginForm();
  useDocumentTitle(t('title'));
  const [before, after] = t('sentBody', { e: '{e}' }).split('{e}');

  const form = (
    <form noValidate onSubmit={f.submit} className="flex flex-col gap-4">
      <Field
        id="login-email" label={t('email')} help={t('help')} error={f.invalid ? t('err') : ''}
        control={(p) => (
          <TextField
            {...p} inputRef={inputRef} type="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)}
            fullWidth slotProps={{ htmlInput: { autoComplete: 'email', inputMode: 'email', dir: 'ltr' } }}
          />
        )}
      />
      <Button type="submit" variant="contained" fullWidth disabled={f.busy} aria-busy={f.busy}>
        {t(f.busy ? 'sending' : 'send')}
      </Button>
    </form>
  );

  const sent = (
    <div role="status" className="flex flex-col gap-3">
      <Typography ref={resultRef} tabIndex={-1} variant="h6" component="h2">{t('sent')}</Typography>
      <Typography color="text.secondary">{before}<Ltr>{f.email}</Ltr>{after}</Typography>
      <Button variant="outlined" fullWidth onClick={f.resend} disabled={f.busy} aria-busy={f.busy}>
        {t(f.busy ? 'sending' : 'again')}
      </Button>
      <Button fullWidth onClick={f.useOther}>{t('other')}</Button>
    </div>
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-4">
      <div className="flex items-center gap-3">
        <Logo size={56} />
        <Typography variant="h5" component="span">{t('brand')}</Typography>
      </div>
      <Card>
        <div className="flex flex-col gap-4">
          <div>
            <Typography variant="h5" component="h1">{t('title')}</Typography>
            <Typography color="text.secondary">{t('sub')}</Typography>
          </div>
          {f.step === 'fail' && <Notice kind="err" body={t('fail')} />}
          {f.expired && f.step === 'form' && <Notice kind="warn" body={t('expired')} />}
          {f.step === 'sent' ? sent : form}
          <PrefToggles />
        </div>
      </Card>
    </main>
  );
}
