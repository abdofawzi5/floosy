import Button from '@mui/material/Button';
import { Notice } from './Notice';

interface StateErrorProps {
  title: string;
  body: string;
  retryLabel: string;
  onRetry: () => void;
  /** True: render above the last good data (the caller keeps showing it) instead of replacing it. */
  stale?: boolean;
}

/** Plain error with Retry. With `stale` the caller renders its last data below this banner. */
export function StateError({ title, body, retryLabel, onRetry, stale = false }: StateErrorProps) {
  return (
    <div className={stale ? 'mb-3' : undefined}>
      <Notice
        kind="err"
        title={title}
        body={body}
        actions={<Button variant="outlined" sx={{ minHeight: 44 }} onClick={onRetry}>{retryLabel}</Button>}
      />
    </div>
  );
}
