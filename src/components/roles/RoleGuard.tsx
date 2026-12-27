import type { ReactNode } from 'react';
import type { Language } from '../../data/cropData';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_COPY } from '../../i18n/roleTranslations';
import { getRoleHomeRoute, type Role } from '../../types/roles';
import { EditorialBackdrop } from '../EditorialBackdrop';

/**
 * <RoleGuard allow={['farmer']}>...</RoleGuard>
 * ---------------------------------------------------------------------------
 * Client-side route guard for UX protection.
 * IMPORTANT: Real authorization MUST be enforced server-side on every FastAPI
 * endpoint by verifying Firebase ID token claims and user district assignments.
 */

interface RoleGuardProps {
  allow: readonly Role[];
  language: Language;
  children: ReactNode;
}

export function UnauthorizedPage({
  language,
  requiredRoles,
}: {
  language: Language;
  requiredRoles: readonly Role[];
}) {
  const { user, navigate } = useAuth();
  const copy = ROLE_COPY[language];
  const fallbackRoute = user ? getRoleHomeRoute(user.role) : '/';

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col items-center justify-center px-4 py-12 bg-[#0e1410] text-[#f4f0e6]"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      <EditorialBackdrop imageSrc="/src/assets/images/hero_wheat_golden_hour_1797703631676.jpg" />
      <section className="relative z-10 w-full max-w-md rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-7 flex flex-col gap-4 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#ffd6d2] text-[#BA1A1A] flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
            gpp_bad
          </span>
        </div>
        <h1
          className="text-2xl sm:text-3xl font-semibold text-[#111813]"
          style={{ fontFamily: 'var(--font-editorial-serif)' }}
        >
          {copy.notAuthorizedTitle}
        </h1>
        <p className="text-sm text-[#343f36] leading-relaxed">
          {copy.notAuthorizedBody}
        </p>
        <p className="text-xs font-mono text-[#556158] bg-[#ece7da] rounded px-3 py-2">
          Required role: {requiredRoles.join(' / ')}
          {user ? ` · Your role: ${user.role}` : ''}
        </p>
        <button
          type="button"
          onClick={() => navigate(fallbackRoute, true)}
          className="w-full min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm hover:bg-[#f0b83a] transition-colors cursor-pointer"
        >
          {copy.goToMyHome}
        </button>
      </section>
    </div>
  );
}

export function RoleGuard({ allow, language, children }: RoleGuardProps) {
  const { user, isAuthorizedFor } = useAuth();
  if (!user || !isAuthorizedFor(allow)) {
    return <UnauthorizedPage language={language} requiredRoles={allow} />;
  }
  return <>{children}</>;
}
