import { StateLoading } from './components/StateLoading';
import { useSession } from './features/auth/useSession';
import { Shell } from './features/shell/Shell';
import { loginStrings } from './i18n/login';
import { useT } from './i18n/useT';
import { LoginPage } from './pages/login/LoginPage';

/** Signed-out users see only the login page; nothing else mounts (or fetches) until there is a session. */
export function App() {
  const t = useT(loginStrings);
  const session = useSession();
  if (session === undefined) return <StateLoading label={t('loading')} />;
  if (!session) return <LoginPage />;
  return <Shell />;
}
