import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Command, Moon, Shield, Sparkles, Sun } from 'lucide-react';
import { CommandPalette, type CommandItem } from './components/platform/CommandPalette';
import { OnboardingTour } from './components/platform/OnboardingTour';
import { PlatformConsole } from './components/platform/PlatformConsole';
import { Tooltip } from './components/platform/Tooltip';
import { AuthModal } from './components/AuthModal';
import { OfficerDashboardScreen } from './components/OfficerDashboardScreen';
import { PhoneLoginFlow } from './components/PhoneLoginFlow';
import { WebHomePage } from './components/WebHomePage';
import { WebFooter, WebNavbar, WebPage } from './components/WebLayout';
import { WebMapPage } from './components/WebMapPage';
import { WebMarketPage } from './components/WebMarketPage';
import { WebScannerPage } from './components/WebScannerPage';
import { DEFAULT_COUNTRY_CODE } from './config/authConfig';
import {
  AppScreen,
  BroadcastLog,
  DiagnosisResult,
  INITIAL_ALERTS,
  INITIAL_DIAGNOSIS,
  INITIAL_ORDERS,
  INITIAL_VILLAGE_NODES,
  Language,
  RESIDUE_BUYERS,
  ScheduledOrder,
  VillageAlertRecord,
  VillageNode,
} from './data/cropData';
import { getMockDiagnosis, type LocalUser } from './data/mockServices';
import { BuyerPortal } from './components/roles/BuyerPortal';
import { FarmerPortal } from './components/roles/FarmerPortal';
import { OfficerPortal } from './components/roles/OfficerPortal';
import { RoleGuard, UnauthorizedPage } from './components/roles/RoleGuard';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { mockListPublishedAdvisories } from './lib/api.mock';
import { registerUserWithBackend, verifyUserWithBackend } from './lib/authApi';
import {
  confirmFirebaseOtp,
  getCurrentFirebaseIdToken,
  readSavedPhone,
  savePhoneToStorage,
  sendFirebaseOtp,
  signOutFirebase,
  subscribeToFirebaseAuth,
  type VerifiedPhoneSession,
} from './lib/firebaseAuth';
import type { AppUser, AuthFlowStep, RegisterPayload } from './types/auth';
import type { User } from './types/roles';
import { getLandingPageForRole } from './utils/authValidation';
import { findNearestVillage } from './utils/geo';
import { canRouteResidue } from './utils/residueRouting';

function toRoleUser(appUser: AppUser): User {
  return {
    id: appUser.id,
    name: appUser.name,
    phoneNumber: appUser.phoneNumber,
    role: appUser.role,
    language: appUser.language,
    district: appUser.district || 'Kathua',
    village: appUser.village || 'Nagri Parole',
    businessName: appUser.businessName,
    businessType: appUser.businessType,
    serviceRadiusKm: appUser.serviceRadiusKm,
  };
}

interface OfflineQueuedScan {
  id: string;
  imageBase64: string;
  language: Language;
  lat?: number;
  lng?: number;
  accuracy?: number;
  villageId?: string;
  plotLabel?: string;
  queuedAt: string;
}

const STORAGE_KEYS = {
  language: 'cropcycle_language',
  diagnosis: 'cropcycle_diagnosis',
  scanHistory: 'cropcycle_scan_history',
  villages: 'cropcycle_villages',
  alerts: 'cropcycle_alerts',
  orders: 'cropcycle_orders',
  broadcastLogs: 'cropcycle_broadcast_logs',
  broadcastText: 'cropcycle_broadcast_text',
  offlineQueue: 'cropcycle_offline_queue',
  user: 'cropcycle_local_user',
} as const;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted/private browsing contexts
  }
}

function mapAppScreenToWebPage(screen: AppScreen): WebPage {
  switch (screen) {
    case 'ai-diagnosis':
      return 'scanner';
    case 'residue-market':
      return 'market';
    case 'spread-map':
      return 'map';
    case 'officer-dashboard':
      return 'officer';
    case 'farmer-home':
    default:
      return 'home';
  }
}

function AppContent() {
  const isOnline = useOnlineStatus();
  const {
    user: sessionUser,
    pathname,
    navigate,
    setSessionUser,
    redirectToRoleHome,
  } = useAuth();
  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const [activePage, setActivePage] = useState<WebPage>('home');
  const [language, setLanguage] = useState<Language>(() =>
    readJson<Language>(STORAGE_KEYS.language, 'en'),
  );
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult>(() =>
    readJson<DiagnosisResult>(STORAGE_KEYS.diagnosis, INITIAL_DIAGNOSIS),
  );
  const [scanHistory, setScanHistory] = useState<DiagnosisResult[]>(() =>
    readJson<DiagnosisResult[]>(STORAGE_KEYS.scanHistory, [INITIAL_DIAGNOSIS]),
  );
  const [villages, setVillages] = useState<VillageNode[]>(() =>
    readJson<VillageNode[]>(STORAGE_KEYS.villages, INITIAL_VILLAGE_NODES),
  );
  const [alerts, setAlerts] = useState<VillageAlertRecord[]>(() =>
    readJson<VillageAlertRecord[]>(STORAGE_KEYS.alerts, INITIAL_ALERTS),
  );
  const [orders, setOrders] = useState<ScheduledOrder[]>(() =>
    readJson<ScheduledOrder[]>(STORAGE_KEYS.orders, INITIAL_ORDERS),
  );
  const [broadcastLogs, setBroadcastLogs] = useState<BroadcastLog[]>(() =>
    readJson<BroadcastLog[]>(STORAGE_KEYS.broadcastLogs, []),
  );
  const [broadcastAlertText, setBroadcastAlertText] = useState<string | null>(() =>
    readJson<string | null>(STORAGE_KEYS.broadcastText, null),
  );
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedScan[]>(() =>
    readJson<OfflineQueuedScan[]>(STORAGE_KEYS.offlineQueue, []),
  );
  const [preselectedBuyerId, setPreselectedBuyerId] = useState<string | null>(null);
  const [user, setUser] = useState<LocalUser | null>(() =>
    readJson<LocalUser | null>(STORAGE_KEYS.user, null),
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Phone authentication & registration state
  const [authStep, setAuthStep] = useState<AuthFlowStep>('loading');
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [localDigits, setLocalDigits] = useState('');
  const [authPhone, setAuthPhone] = useState<string>(() => readSavedPhone() ?? '');
  const [verifiedSession, setVerifiedSession] = useState<VerifiedPhoneSession | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authResending, setAuthResending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [canRetryVerify, setCanRetryVerify] = useState(false);
  const handlingOtpVerifyRef = useRef(false);
  const initialAuthCheckDoneRef = useRef(false);

  const completeSignIn = useCallback(
    (appUser: AppUser, mode: 'login' | 'restore' = 'login') => {
      savePhoneToStorage(appUser.phoneNumber);
      setAuthPhone(appUser.phoneNumber);
      const roleUser = toRoleUser(appUser);
      setSessionUser(roleUser);
      const localProfile: LocalUser = {
        id: appUser.id,
        name: appUser.name,
        phone: appUser.phoneNumber,
        role: appUser.role,
        language: appUser.language,
      };
      setUser(localProfile);
      if (
        appUser.language === 'en' ||
        appUser.language === 'hi' ||
        appUser.language === 'pa' ||
        appUser.language === 'doi'
      ) {
        setLanguage(appUser.language);
      }
      setActivePage(getLandingPageForRole(appUser.role));
      setAuthError(null);
      setCanRetryVerify(false);
      setAuthStep('authenticated');

      // Redirect middleware behavior:
      // - Fresh login/signup always lands on the role's home route.
      // - Session restore keeps deep links intact so wrong-role URLs render "Not authorized".
      if (mode === 'login' || pathnameRef.current === '/' || pathnameRef.current === '') {
        redirectToRoleHome(roleUser.role);
      }
    },
    [setSessionUser, redirectToRoleHome],
  );

  const runBackendVerify = useCallback(
    async (
      session: VerifiedPhoneSession,
      failureMode: 'otp-inline' | 'verify-screen',
      mode: 'login' | 'restore',
    ) => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const res = await verifyUserWithBackend(session.phoneNumber, session.idToken);
        setCanRetryVerify(false);
        setVerifiedSession(session);
        setAuthPhone(session.phoneNumber);
        savePhoneToStorage(session.phoneNumber);

        if (res.exists) {
          completeSignIn(res.user, mode);
        } else {
          setUser(null);
          setSessionUser(null);
          setAuthStep('register');
        }
      } catch (err) {
        // Never treat a failed backend request as "exists: false".
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to verify your account right now. Please tap Retry.';
        setVerifiedSession(session);
        setAuthError(message);
        if (failureMode === 'otp-inline') {
          setCanRetryVerify(true);
          setAuthStep('otp');
        } else {
          setAuthStep('verify-error');
        }
      } finally {
        setAuthBusy(false);
      }
    },
    [completeSignIn, setSessionUser],
  );

  // Restore login session on reload by checking Firebase auth state and calling /auth/verify
  useEffect(() => {
    const unsubscribe = subscribeToFirebaseAuth((session) => {
      if (handlingOtpVerifyRef.current) return;
      if (initialAuthCheckDoneRef.current) return;
      initialAuthCheckDoneRef.current = true;

      if (!session) {
        setVerifiedSession(null);
        setUser(null);
        setSessionUser(null);
        setAuthStep('phone');
        return;
      }

      const resolvedPhone = session.phoneNumber || readSavedPhone() || '';
      if (!resolvedPhone) {
        setAuthStep('phone');
        return;
      }

      const normalized: VerifiedPhoneSession = {
        phoneNumber: resolvedPhone,
        idToken: session.idToken,
      };
      setAuthPhone(resolvedPhone);
      setVerifiedSession(normalized);
      void runBackendVerify(normalized, 'verify-screen', 'restore');
    });

    return () => {
      unsubscribe();
    };
  }, [runBackendVerify, setSessionUser]);

  const handleSendOtp = useCallback(
    async (cc: string, digits: string, e164: string) => {
      setAuthBusy(true);
      setAuthError(null);
      setCanRetryVerify(false);
      try {
        await sendFirebaseOtp(e164, 'recaptcha-container');
        setCountryCode(cc);
        setLocalDigits(digits);
        setAuthPhone(e164);
        setAuthStep('otp');
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Could not send OTP right now. Please try again.',
        );
      } finally {
        setAuthBusy(false);
      }
    },
    [],
  );

  const handleResendOtp = useCallback(async (): Promise<boolean> => {
    if (!authPhone) return false;
    setAuthResending(true);
    setAuthError(null);
    setCanRetryVerify(false);
    try {
      await sendFirebaseOtp(authPhone, 'recaptcha-container');
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not resend OTP right now. Please try again.',
      );
      return false;
    } finally {
      setAuthResending(false);
    }
  }, [authPhone]);

  const handleVerifyOtp = useCallback(
    async (code: string) => {
      setAuthBusy(true);
      setAuthError(null);
      setCanRetryVerify(false);
      handlingOtpVerifyRef.current = true;
      try {
        const session = await confirmFirebaseOtp(code);
        const resolvedPhone = session.phoneNumber || authPhone;
        const finalSession: VerifiedPhoneSession = {
          phoneNumber: resolvedPhone,
          idToken: session.idToken,
        };
        savePhoneToStorage(resolvedPhone);
        setAuthPhone(resolvedPhone);
        setVerifiedSession(finalSession);
        initialAuthCheckDoneRef.current = true;
        await runBackendVerify(finalSession, 'otp-inline', 'login');
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Incorrect or expired OTP. Please try again.',
        );
        setAuthBusy(false);
      } finally {
        handlingOtpVerifyRef.current = false;
      }
    },
    [authPhone, runBackendVerify],
  );

  const handleRetryVerify = useCallback(async () => {
    if (!verifiedSession) {
      setAuthStep('phone');
      return;
    }
    try {
      const freshToken = await getCurrentFirebaseIdToken(true);
      const refreshed: VerifiedPhoneSession = {
        phoneNumber: verifiedSession.phoneNumber,
        idToken: freshToken,
      };
      setVerifiedSession(refreshed);
      await runBackendVerify(
        refreshed,
        authStep === 'verify-error' ? 'verify-screen' : 'otp-inline',
        authStep === 'verify-error' ? 'restore' : 'login',
      );
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not refresh your session. Please sign in again.',
      );
    }
  }, [verifiedSession, authStep, runBackendVerify]);

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      setAuthBusy(true);
      setAuthError(null);
      try {
        const idToken =
          verifiedSession?.idToken || (await getCurrentFirebaseIdToken());
        const res = await registerUserWithBackend(payload, idToken);
        completeSignIn(res.user, 'login');
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Could not complete registration. Please try again.',
        );
      } finally {
        setAuthBusy(false);
      }
    },
    [verifiedSession, completeSignIn],
  );

  const handleChangeNumber = useCallback(() => {
    setAuthError(null);
    setCanRetryVerify(false);
    setAuthStep('phone');
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutFirebase();
    } finally {
      setVerifiedSession(null);
      setUser(null);
      setSessionUser(null);
      setAuthPhone('');
      setLocalDigits('');
      setCanRetryVerify(false);
      setAuthModalOpen(false);
      setAuthStep('phone');
      setAuthBusy(false);
      navigate('/', true);
    }
  }, [setSessionUser, navigate]);

  // Middleware-like redirect: if an authenticated user visits "/", send them to their role home route.
  useEffect(() => {
    if (authStep === 'authenticated' && sessionUser && pathname === '/') {
      redirectToRoleHome(sessionUser.role);
    }
  }, [authStep, sessionUser, pathname, redirectToRoleHome]);

  useEffect(() => writeJson(STORAGE_KEYS.language, language), [language]);
  useEffect(() => writeJson(STORAGE_KEYS.diagnosis, diagnosis), [diagnosis]);
  useEffect(() => writeJson(STORAGE_KEYS.scanHistory, scanHistory), [scanHistory]);
  useEffect(() => writeJson(STORAGE_KEYS.villages, villages), [villages]);
  useEffect(() => writeJson(STORAGE_KEYS.alerts, alerts), [alerts]);
  useEffect(() => writeJson(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => writeJson(STORAGE_KEYS.broadcastLogs, broadcastLogs), [broadcastLogs]);
  useEffect(() => writeJson(STORAGE_KEYS.broadcastText, broadcastAlertText), [broadcastAlertText]);
  useEffect(() => writeJson(STORAGE_KEYS.offlineQueue, offlineQueue), [offlineQueue]);
  useEffect(() => writeJson(STORAGE_KEYS.user, user), [user]);

  useEffect(() => {
    let active = true;
    void mockListPublishedAdvisories().then((list) => {
      if (!active || list.length === 0) return;
      setBroadcastAlertText((prev) =>
        prev || `${list[0].title} — ${list[0].description}`,
      );
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [activePage, authStep]);

  const handleNavigate = useCallback((page: WebPage) => {
    setActivePage(page);
  }, []);

  const handleClearPreselect = useCallback(() => {
    setPreselectedBuyerId(null);
  }, []);

  const handleDiagnosisUpdate = useCallback(
    (result: DiagnosisResult, isNewScan = false) => {
      setDiagnosis(result);

      if (!isNewScan) return;

      setScanHistory((prev) =>
        [result, ...prev.filter((item) => item.id !== result.id)].slice(0, 12),
      );

      const isContaminated = result.residueStatus === 'contaminated';
      const resolvedVillage =
        (result.villageId
          ? villages.find((v) => v.id === result.villageId)
          : undefined) ??
        (result.lat !== undefined && result.lng !== undefined
          ? findNearestVillage(result.lat, result.lng, villages)?.village
          : undefined) ??
        villages[0];

      if (!resolvedVillage) return;

      if (isContaminated) {
        setVillages((prev) =>
          prev.map((node) => {
            if (node.id !== resolvedVillage.id) return node;
            const nextCases = node.cases + 1;
            const nextRiskLevel: VillageNode['riskLevel'] =
              nextCases >= 8 ? 'high' : 'medium';
            const nextColor = nextRiskLevel === 'high' ? '#BA1A1A' : '#D97706';
            return {
              ...node,
              cases: nextCases,
              riskLevel: nextRiskLevel,
              riskLabel:
                nextRiskLevel === 'high'
                  ? 'High Risk • 48h Spread'
                  : 'Amber Zone • Wind Corridor',
              mapLabel: `${node.name} (${nextCases})`,
              threatSummary: `${result.pestName} • ${nextCases} Farms`,
              strokeColor: nextColor,
              fillColor: nextColor,
            };
          }),
        );
      }

      const newAlert: VillageAlertRecord = {
        id: `ALT-${Math.floor(200 + Math.random() * 799)}`,
        village: `${resolvedVillage.name} (${result.cropName} Scan)`,
        threat: result.pestName,
        farmsAffected: isContaminated ? 1 : 0,
        severity: isContaminated
          ? result.severity === 'high'
            ? 'High'
            : 'Moderate'
          : 'Resolved',
        advisorySent: false,
        reportedAt: 'Just now',
        residueFate: isContaminated ? 'Compost / Biogas Only' : 'Verified Clean',
      };

      setAlerts((prev) => [newAlert, ...prev]);
    },
    [villages],
  );

  const handleQueueOfflineScan = useCallback(
    (scan: Omit<OfflineQueuedScan, 'id' | 'queuedAt'>) => {
      const queued: OfflineQueuedScan = {
        ...scan,
        id: `offline-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        queuedAt: new Date().toISOString(),
      };
      setOfflineQueue((prev) => [queued, ...prev]);
    },
    [],
  );

  // Process any offline-queued scans locally when back online
  useEffect(() => {
    if (!isOnline || offlineQueue.length === 0) return;
    const pending = [...offlineQueue];
    setOfflineQueue([]);
    pending.reverse().forEach((item) => {
      const simulated = getMockDiagnosis({
        imageUrl: item.imageBase64,
        language: item.language,
        plotLabel: item.plotLabel,
        lat: item.lat,
        lng: item.lng,
        accuracy: item.accuracy,
        villageId: item.villageId,
      });
      handleDiagnosisUpdate(simulated, true);
    });
  }, [isOnline, offlineQueue, handleDiagnosisUpdate]);

  const handleScheduleOrder = useCallback(
    (
      orderInput: Omit<ScheduledOrder, 'id' | 'createdAt' | 'status'>,
      buyerId?: string,
    ): boolean => {
      if (orderInput.mode === 'sell') {
        const buyer = buyerId
          ? RESIDUE_BUYERS.find((b) => b.id === buyerId)
          : RESIDUE_BUYERS.find((b) => b.name === orderInput.itemName);
        if (buyer && !canRouteResidue(diagnosis.residueStatus, buyer)) {
          return false;
        }
      }

      const newOrder: ScheduledOrder = {
        ...orderInput,
        id: `PKP-${Math.floor(4100 + Math.random() * 5800)}`,
        status: 'Confirmed',
        createdAt: 'Just now',
      };
      setOrders((prev) => [newOrder, ...prev]);
      return true;
    },
    [diagnosis.residueStatus],
  );

  const handleBroadcastAlert = useCallback((targetCluster: string, advisory: string) => {
    const newLog: BroadcastLog = {
      id: `BRD-${Date.now()}`,
      targetCluster,
      advisory,
      recipients: 342,
      sentAt: 'Just now',
    };
    setBroadcastLogs((prev) => [newLog, ...prev]);
    setBroadcastAlertText(`${targetCluster} — ${advisory}`);
  }, []);

  const handleUpdateAlertStatus = useCallback(
    (id: string, nextSeverity: VillageAlertRecord['severity']) => {
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, severity: nextSeverity } : a)),
      );
    },
    [],
  );

  const handleAdvanceOrderStatus = useCallback((id: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== id) return order;
        const nextStatus: ScheduledOrder['status'] =
          order.status === 'Confirmed'
            ? 'Dispatched'
            : order.status === 'Dispatched'
              ? 'Collected'
              : 'Collected';
        return { ...order, status: nextStatus };
      }),
    );
  }, []);

  if (authStep !== 'authenticated') {
    return (
      <PhoneLoginFlow
        step={authStep}
        initialCountryCode={countryCode}
        initialDigits={localDigits}
        phoneNumber={authPhone}
        busy={authBusy}
        resending={authResending}
        error={authError}
        canRetryVerify={canRetryVerify}
        onSendOtp={(cc, digits, e164) => void handleSendOtp(cc, digits, e164)}
        onVerifyOtp={(code) => void handleVerifyOtp(code)}
        onResendOtp={handleResendOtp}
        onRetryVerify={() => void handleRetryVerify()}
        onChangeNumber={handleChangeNumber}
        onRegister={(payload) => void handleRegister(payload)}
        onSignOut={() => void handleSignOut()}
        onClearError={() => setAuthError(null)}
      />
    );
  }

  // Role-based portals (client-side UX guards; real enforcement must happen server-side)
  if (pathname === '/farmer') {
    return (
      <RoleGuard allow={['farmer']} language={language}>
        {sessionUser && (
          <FarmerPortal
            user={sessionUser}
            language={language}
            onLanguageChange={setLanguage}
            diagnosis={diagnosis}
            scanHistory={scanHistory}
            villages={villages}
            onDiagnosisUpdate={handleDiagnosisUpdate}
            onQueueOfflineScan={handleQueueOfflineScan}
            onOpenMainSite={() => navigate('/site')}
            onSignOut={() => void handleSignOut()}
          />
        )}
      </RoleGuard>
    );
  }

  if (pathname === '/officer') {
    return (
      <RoleGuard allow={['officer']} language={language}>
        {sessionUser && (
          <OfficerPortal
            user={sessionUser}
            language={language}
            onLanguageChange={setLanguage}
            onAdvisoryPublished={(advisory) =>
              setBroadcastAlertText(`${advisory.title} — ${advisory.description}`)
            }
            onOpenMainSite={() => navigate('/site')}
            onSignOut={() => void handleSignOut()}
          />
        )}
      </RoleGuard>
    );
  }

  if (pathname === '/buyer') {
    return (
      <RoleGuard allow={['buyer']} language={language}>
        {sessionUser && (
          <BuyerPortal
            user={sessionUser}
            language={language}
            onLanguageChange={setLanguage}
            onUserUpdated={(updated) => {
              setSessionUser(updated);
              setUser((prev) =>
                prev
                  ? { ...prev, name: updated.name, language: updated.language }
                  : prev,
              );
            }}
            onOpenMainSite={() => navigate('/site')}
            onSignOut={() => void handleSignOut()}
          />
        )}
      </RoleGuard>
    );
  }

  if (pathname === '/unauthorized') {
    return (
      <UnauthorizedPage
        language={language}
        requiredRoles={['farmer', 'officer', 'buyer']}
      />
    );
  }

  if (activePage === 'officer') {
    return (
      <>
        <OfficerDashboardScreen
          villages={villages}
          alerts={alerts}
          orders={orders}
          broadcastLogs={broadcastLogs}
          onBroadcastAlert={handleBroadcastAlert}
          onUpdateAlertStatus={handleUpdateAlertStatus}
          onAdvanceOrderStatus={handleAdvanceOrderStatus}
          onNavigate={(screen) => handleNavigate(mapAppScreenToWebPage(screen))}
        />
        <AuthModal
          open={authModalOpen}
          user={user}
          onClose={() => setAuthModalOpen(false)}
          onSignedIn={(signedIn) => setUser(signedIn)}
          onSignedOut={() => void handleSignOut()}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0e1410] text-[#f4f0e6]">
      <WebNavbar
        activePage={activePage}
        language={language}
        onLanguageChange={setLanguage}
        onNavigate={handleNavigate}
        isOnline={isOnline}
        pendingCount={offlineQueue.length}
        user={user}
        isDemoMode
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1 w-full">
        {activePage === 'home' && (
          <WebHomePage
            language={language}
            onLanguageChange={setLanguage}
            diagnosis={diagnosis}
            villages={villages}
            orders={orders}
            broadcastAlertText={broadcastAlertText}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'scanner' && (
          <WebScannerPage
            language={language}
            onLanguageChange={setLanguage}
            diagnosis={diagnosis}
            scanHistory={scanHistory}
            villages={villages}
            isOnline={isOnline}
            onQueueOfflineScan={handleQueueOfflineScan}
            onDiagnosisUpdate={handleDiagnosisUpdate}
            onRouteToBuyer={setPreselectedBuyerId}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'market' && (
          <WebMarketPage
            language={language}
            onLanguageChange={setLanguage}
            residueStatus={diagnosis.residueStatus}
            preselectedBuyerId={preselectedBuyerId}
            onClearPreselect={handleClearPreselect}
            orders={orders}
            onScheduleOrder={handleScheduleOrder}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'map' && (
          <WebMapPage villages={villages} onNavigate={handleNavigate} />
        )}
      </main>

      <WebFooter
        language={language}
        onLanguageChange={setLanguage}
        onNavigate={handleNavigate}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={(signedIn) => setUser(signedIn)}
        onSignedOut={() => void handleSignOut()}
      />
    </div>
  );
}

function PlatformShell() {
  const { navigate } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('cropcycle_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [tourOpen, setTourOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('cropcycle_onboarding_done') !== '1';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('cropcycle_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 320);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commands = useMemo<CommandItem[]>(
    () => [
      { id: 'theme', label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode', group: 'Appearance', description: 'Toggle dark/light theme across the entire app', action: toggleTheme },
      { id: 'console', label: 'Open Platform Security & Ops Console', group: 'Platform', shortcut: 'Shield', description: 'Firewall, DDoS, SSRF, mTLS, Encryption, Signed URLs, Queues, SSE', action: () => setConsoleOpen(true) },
      { id: 'tour', label: 'Start Onboarding Tour', group: 'Help', description: 'Interactive walkthrough of key features', action: () => setTourOpen(true) },
      { id: 'home', label: 'Go to Home', group: 'Navigation', action: () => navigate('/') },
      { id: 'farmer', label: 'Open Farmer Portal', group: 'Navigation', action: () => navigate('/farmer') },
      { id: 'buyer', label: 'Open Buyer Portal', group: 'Navigation', action: () => navigate('/buyer') },
      { id: 'officer', label: 'Open Officer Portal', group: 'Navigation', action: () => navigate('/officer') },
      { id: 'top', label: 'Scroll to Top', group: 'Navigation', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    ],
    [navigate, theme, toggleTheme],
  );

  return (
    <>
      <div className="glass-dock fixed bottom-5 right-5 z-[90] flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/85 p-1.5 shadow-xl dark:border-emerald-900/60 dark:bg-[#111a17]/85">
        {showScrollTop && (
          <Tooltip label="Back to Top">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-emerald-600 dark:text-emerald-200 dark:hover:bg-emerald-950"
              aria-label="Back to Top"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </Tooltip>
        )}
        <Tooltip label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 dark:text-amber-300 dark:hover:bg-emerald-950"
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </Tooltip>
        <Tooltip label="Start Onboarding Tour">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-amber-500 transition hover:bg-amber-50 dark:hover:bg-amber-950/50"
            aria-label="Start Onboarding Tour"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </Tooltip>
        <Tooltip label="Command Palette (Ctrl+K)">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-[#1b2b25] dark:text-emerald-100 dark:hover:bg-[#233730]"
            aria-label="Open Command Palette"
          >
            <Command className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ctrl+K</span>
          </button>
        </Tooltip>
        <Tooltip label="Security & Ops Console">
          <button
            type="button"
            onClick={() => setConsoleOpen(true)}
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-white shadow-md transition hover:scale-105 hover:bg-emerald-600 dark:bg-emerald-500 dark:text-slate-950"
            aria-label="Open Platform Security & Ops Console"
          >
            <Shield className="h-4 w-4" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400 animate-pulse dark:border-[#111a17]" />
          </button>
        </Tooltip>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={commands} />
      <PlatformConsole open={consoleOpen} onClose={() => setConsoleOpen(false)} />
      <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <PlatformShell />
    </AuthProvider>
  );
}
