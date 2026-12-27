import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getRoleHomeRoute, type Role, type User } from '../types/roles';

/**
 * Auth & Client-Side Route Context
 * ---------------------------------------------------------------------------
 * Exposes `useAuth()` for role-based views and `<RoleGuard allow={[...]} />`.
 * Mirrors Next.js middleware redirection (`farmer -> /farmer`, `officer -> /officer`,
 * `buyer -> /buyer`) using the browser History API inside this Vite React app.
 *
 * SECURITY NOTE: Client-side route guards and redirects are for UX only.
 * Real authentication and role/district authorization MUST be enforced on the
 * FastAPI backend using verified Firebase ID token claims.
 */

interface AuthContextValue {
  user: User | null;
  role: Role | null;
  pathname: string;
  navigate: (path: string, replace?: boolean) => void;
  setSessionUser: (user: User | null) => void;
  redirectToRoleHome: (role: Role) => void;
  isAuthorizedFor: (allowed: readonly Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCurrentPath(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname || '/';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [pathname, setPathname] = useState<string>(readCurrentPath);

  useEffect(() => {
    const onPopState = () => setPathname(readCurrentPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== path) {
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
    }
    setPathname(path);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const redirectToRoleHome = useCallback(
    (role: Role) => {
      navigate(getRoleHomeRoute(role), true);
    },
    [navigate],
  );

  const isAuthorizedFor = useCallback(
    (allowed: readonly Role[]) => Boolean(user && allowed.includes(user.role)),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      pathname,
      navigate,
      setSessionUser: setUser,
      redirectToRoleHome,
      isAuthorizedFor,
    }),
    [user, pathname, navigate, redirectToRoleHome, isAuthorizedFor],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth() must be used inside an <AuthProvider>.');
  }
  return ctx;
}
