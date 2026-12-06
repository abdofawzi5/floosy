import Skeleton from '@mui/material/Skeleton';

export type LoadingShape = 'rows' | 'cards';

interface StateLoadingProps {
  /** Read out to screen readers, e.g. "Loading". */
  label: string;
  shape?: LoadingShape;
  rows?: number;
}

/** Static skeleton (the theme turns the shimmer off). */
export function StateLoading({ label, shape = 'rows', rows = 3 }: StateLoadingProps) {
  const count = shape === 'cards' ? 2 : rows;
  return (
    <div role="status" aria-label={label} className={shape === 'cards' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-3'}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={shape === 'cards' ? 120 : 56} />
      ))}
    </div>
  );
}
