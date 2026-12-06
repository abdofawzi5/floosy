import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import { useToastStore } from '../stores/toastStore';

const HIDE_AFTER_MS = 6000;

/** The one toast. Mount once near the app root; call `useToastStore.getState().show(text, action?)`. */
export function Toast() {
  const current = useToastStore((s) => s.current);
  const hide = useToastStore((s) => s.hide);
  const action = current?.action;
  return (
    <Snackbar
      key={current?.id}
      open={current !== null}
      autoHideDuration={HIDE_AFTER_MS}
      onClose={(_event, reason) => reason !== 'clickaway' && hide()}
      message={current?.text}
      slotProps={{ content: { role: 'status' } }}
      action={
        action && (
          <Button
            color="inherit"
            sx={{ minHeight: 44, minWidth: 44, textDecoration: 'underline' }}
            onClick={() => {
              hide();
              action.onClick();
            }}
          >
            {action.label}
          </Button>
        )
      }
    />
  );
}
