import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { AppIcon } from '../../components/AppIcon';
import { Avatar } from '../../components/Avatar';
import { ListRow } from '../../components/ListRow';
import { Notice } from '../../components/Notice';
import { StateEmpty } from '../../components/StateEmpty';
import { StateLoading } from '../../components/StateLoading';
import type { Brand } from '../../services/brandSearch';
import type { SubKey } from '../../i18n/subscriptions';
import type { useFindApp } from './useFindApp';

type Props = {
  find: ReturnType<typeof useFindApp>;
  t: (key: SubKey, vars?: Record<string, string | number>) => string;
  /** Presses the button: the form reads the typed name. */
  onSearch: () => void;
  onPick: (brand: Brand) => void;
};

/** The Find app button and its result panel. Hidden when the client ID is empty. Nothing is sent until the button is pressed. */
export function FindApp({ find, t, onSearch, onPick }: Props) {
  const { state, close } = find;
  if (!find.enabled) return null;
  const busy = state.status === 'busy';
  const live = state.status === 'results' ? t('fd_live', { n: state.results.length })
    : state.status === 'busy' ? t('fd_busy', { q: state.q }) : state.status === 'error' && state.error === 'none' ? t('fd_none', { q: state.q }) : '';
  const head = (title: string) => (
    <div className="flex items-center justify-between gap-2">
      <Typography variant="subtitle2" component="h3">{title}</Typography>
      <IconButton aria-label={t('fd_close')} onClick={close} sx={{ width: 44, height: 44 }}><AppIcon name="x" /></IconButton>
    </div>
  );
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button variant="outlined" startIcon={<AppIcon name="globe" />} onClick={onSearch} disabled={busy} aria-busy={busy} aria-describedby="sl-find-h" sx={{ minHeight: 44 }}>
          {busy ? t('fd_finding') : t('fd_find')}
        </Button>
      </div>
      <Typography id="sl-find-h" variant="caption" color="text.secondary">{t('fd_privacy')}</Typography>
      <p className="sr-only" role="status" aria-live="polite">{live}</p>
      {state.status !== 'idle' && (
        <Box role="group" aria-label={t('fd_find')} className="flex flex-col gap-2 rounded-lg border border-solid p-2" sx={{ borderColor: 'divider' }}>
          {state.status === 'busy' && <>{head(t('fd_busy', { q: state.q }))}<StateLoading label={t('fd_busy', { q: state.q })} rows={3} /></>}
          {state.status === 'results' && (
            <>
              {head(t(state.results.length === 1 ? 'fd_one' : 'fd_many', { n: state.results.length, q: state.q }))}
              <ul className="m-0 list-none p-0">
                {state.results.map((r) => (
                  <li key={r.domain}>
                    <ListRow lead={<Avatar name="" size={40} />} title={<bdi>{r.name}</bdi>} meta={<bdi dir="ltr">{r.domain}</bdi>} label={t('fd_use', { name: r.name, domain: r.domain })} onClick={() => onPick(r)} />
                  </li>
                ))}
              </ul>
            </>
          )}
          {state.status === 'error' && state.error === 'none' && (
            <StateEmpty title={t('fd_none', { q: state.q })} body={t('fd_none_b')} icon={<AppIcon name="globe" />} action={<Button onClick={close}>{t('fd_close')}</Button>} />
          )}
          {state.status === 'error' && state.error !== 'none' && (
            <Notice
              kind={state.error === 'network' ? 'err' : 'warn'}
              title={t(state.error === 'rate' ? 'fd_rate' : state.error === 'timeout' ? 'fd_time' : 'fd_net')}
              body={t(state.error === 'rate' ? 'fd_rate_b' : state.error === 'timeout' ? 'fd_time_b' : 'fd_net_b')}
              actions={<><Button variant="outlined" onClick={onSearch}>{t('fd_retry')}</Button><Button onClick={close}>{t('fd_close')}</Button></>}
            />
          )}
        </Box>
      )}
    </div>
  );
}
