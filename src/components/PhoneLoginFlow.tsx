import { FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_COUNTRY_CODE,
  isFirebaseConfigPlaceholder,
  OTP_LENGTH,
  OTP_RESEND_SECONDS,
  USE_MOCK_BACKEND,
} from '../config/authConfig';
import {
  EDITORIAL_HERO_IMAGES,
  Language,
  LANGUAGE_OPTIONS,
} from '../data/cropData';
import type { AuthFlowStep, RegisterPayload, UserRole } from '../types/auth';
import {
  buildRegisterPayload,
  formatDisplayPhone,
  formatE164Phone,
  normalizeCountryCode,
  sanitizePhoneDigits,
  validateOtpCode,
  validatePhoneNumber,
  validateRegistrationForm,
} from '../utils/authValidation';
import { EditorialBackdrop } from './EditorialBackdrop';

interface PhoneLoginFlowProps {
  step: Exclude<AuthFlowStep, 'authenticated'>;
  initialCountryCode?: string;
  initialDigits?: string;
  phoneNumber: string;
  busy: boolean;
  resending: boolean;
  error: string | null;
  canRetryVerify: boolean;
  onSendOtp: (countryCode: string, localDigits: string, e164: string) => void;
  onVerifyOtp: (code: string) => void;
  onResendOtp: () => Promise<boolean>;
  onRetryVerify: () => void;
  onChangeNumber: () => void;
  onRegister: (payload: RegisterPayload) => void;
  onSignOut: () => void;
  onClearError: () => void;
}

function ErrorBox({
  message,
  onRetry,
  retrying,
}: {
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  return (
    <div
      role="alert"
      className="rounded-md bg-[#ffd6d2] border border-[#BA1A1A]/35 px-4 py-3 text-sm text-[#6b110d] flex flex-col gap-2.5"
    >
      <div className="flex items-start gap-2">
        <span
          className="material-symbols-outlined text-[18px] text-[#BA1A1A] shrink-0 mt-0.5"
          aria-hidden="true"
        >
          error
        </span>
        <span className="leading-snug font-medium">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          className="self-start inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-md bg-[#111813] text-[#f4f0e6] text-xs font-semibold hover:bg-[#1B4332] disabled:opacity-60 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            refresh
          </span>
          <span>{retrying ? 'Retrying...' : 'Retry'}</span>
        </button>
      )}
    </div>
  );
}

export function PhoneLoginFlow({
  step,
  initialCountryCode = DEFAULT_COUNTRY_CODE,
  initialDigits = '',
  phoneNumber,
  busy,
  resending,
  error,
  canRetryVerify,
  onSendOtp,
  onVerifyOtp,
  onResendOtp,
  onRetryVerify,
  onChangeNumber,
  onRegister,
  onSignOut,
  onClearError,
}: PhoneLoginFlowProps) {
  const [countryCode, setCountryCode] = useState(initialCountryCode);
  const [localDigits, setLocalDigits] = useState(initialDigits);
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(OTP_RESEND_SECONDS);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('farmer');
  const [language, setLanguage] = useState<Language>('en');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setCountryCode(initialCountryCode);
  }, [initialCountryCode]);

  useEffect(() => {
    setLocalDigits(initialDigits);
  }, [initialDigits]);

  useEffect(() => {
    setLocalError(null);
    setResendMessage(null);
    if (step === 'otp') {
      setOtp('');
      setCountdown(OTP_RESEND_SECONDS);
    }
  }, [step]);

  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, countdown]);

  const activeError = localError || error;
  const mockMode = USE_MOCK_BACKEND;
  const simulatedOtp = USE_MOCK_BACKEND && isFirebaseConfigPlaceholder();

  const handlePhoneSubmit = (e: FormEvent) => {
    e.preventDefault();
    onClearError();
    const validationErr = validatePhoneNumber(countryCode, localDigits);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    setLocalError(null);
    const normalizedCc = normalizeCountryCode(countryCode);
    const digits = sanitizePhoneDigits(localDigits);
    onSendOtp(normalizedCc, digits, formatE164Phone(normalizedCc, digits));
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
    onClearError();
    const validationErr = validateOtpCode(otp);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    setLocalError(null);
    onVerifyOtp(otp.replace(/\D/g, ''));
  };

  const handleResendClick = async () => {
    if (countdown > 0 || resending || busy) return;
    setLocalError(null);
    setResendMessage(null);
    onClearError();
    const ok = await onResendOtp();
    if (ok) {
      setCountdown(OTP_RESEND_SECONDS);
      setOtp('');
      setResendMessage('A new 6-digit OTP has been sent.');
    }
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    onClearError();
    const validationErr = validateRegistrationForm({ name, role, language });
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    setLocalError(null);
    onRegister(buildRegisterPayload(name, role, language, phoneNumber));
  };

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col bg-[#0e1410] text-[#f4f0e6]"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      <EditorialBackdrop imageSrc={EDITORIAL_HERO_IMAGES.wheatField} />

      {/* Header matching CropCycle AI's top bar */}
      <header className="relative z-10 w-full bg-[#0a0c08]/80 backdrop-blur-md border-b border-white/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <span
            className="text-lg sm:text-xl font-bold tracking-tight text-[#f4f0e6]"
            style={{ fontFamily: 'var(--font-editorial-serif)' }}
          >
            CropCycle AI
          </span>
          {mockMode && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#e2dfd3]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E0A526]" aria-hidden="true" />
              Demo / Mock Auth
            </span>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <section className="w-full max-w-md rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-6 sm:p-8 flex flex-col gap-5">
          {/* Invisible reCAPTCHA mount point used by Firebase Phone Auth */}
          <div id="recaptcha-container" className="hidden" aria-hidden="true" />

          {step === 'loading' && (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <span
                className="material-symbols-outlined text-[40px] text-[#1B4332] animate-spin"
                aria-hidden="true"
              >
                progress_activity
              </span>
              <h1
                className="text-2xl font-semibold text-[#111813]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                Checking your session
              </h1>
              <p className="text-sm text-[#475249]">
                Verifying your account and loading your CropCycle AI workspace.
              </p>
            </div>
          )}

          {step === 'verify-error' && (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#475249] uppercase tracking-wider">
                  <span className="inline-block w-6 h-px bg-[#E0A526]" aria-hidden="true" />
                  Account Verification
                </span>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#111813]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Could not reach server
                </h1>
                <p className="text-sm text-[#343f36] leading-relaxed">
                  Your phone is still verified ({formatDisplayPhone(phoneNumber)}), but we
                  could not confirm your account profile yet.
                </p>
              </div>

              <ErrorBox
                message={
                  error ||
                  'Unable to verify your account right now. Please tap Retry.'
                }
                onRetry={onRetryVerify}
                retrying={busy}
              />

              <button
                type="button"
                disabled={busy}
                onClick={onSignOut}
                className="w-full min-h-[46px] rounded-md border border-[#111813]/25 bg-white text-sm font-semibold text-[#111813] hover:bg-[#111813]/5 disabled:opacity-60 cursor-pointer"
              >
                Use a different phone number
              </button>
            </>
          )}

          {step === 'phone' && (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#475249] uppercase tracking-wider">
                  <span className="inline-block w-6 h-px bg-[#E0A526]" aria-hidden="true" />
                  Phone Sign In
                </span>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#111813]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Enter your mobile number
                </h1>
                <p className="text-sm text-[#343f36] leading-relaxed">
                  We will send a 6-digit one-time code to open your CropCycle AI dashboard.
                </p>
              </div>

              <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="phone-number-input"
                    className="text-xs font-semibold text-[#343f36]"
                  >
                    Mobile number
                  </label>
                  <div className="flex items-stretch gap-2">
                    <input
                      id="country-code-input"
                      type="tel"
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => {
                        setCountryCode(normalizeCountryCode(e.target.value));
                        setLocalError(null);
                        onClearError();
                      }}
                      className="w-[78px] min-h-[52px] px-2.5 rounded-md border border-[#111813]/25 bg-white text-center font-mono text-base font-semibold text-[#111813] focus:outline-2 focus:outline-[#1B4332]"
                    />
                    <input
                      id="phone-number-input"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="9876543210"
                      value={localDigits}
                      onChange={(e) => {
                        setLocalDigits(sanitizePhoneDigits(e.target.value));
                        setLocalError(null);
                        onClearError();
                      }}
                      className="flex-1 min-w-0 min-h-[52px] px-3.5 rounded-md border border-[#111813]/25 bg-white font-mono text-base tracking-wide text-[#111813] focus:outline-2 focus:outline-[#1B4332]"
                    />
                  </div>
                </div>

                {activeError && <ErrorBox message={activeError} />}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[52px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-base hover:bg-[#f0b83a] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {busy ? (
                    <>
                      <span
                        className="material-symbols-outlined text-[20px] animate-spin"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                      <span>Sending OTP...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        sms
                      </span>
                      <span>Send OTP</span>
                    </>
                  )}
                </button>
              </form>

              {mockMode && (
                <div className="rounded-md border border-[#D97706]/40 bg-[#fff8e6] px-3.5 py-2.5 text-xs text-[#5c3d00] leading-relaxed">
                  <strong>Test allowlist:</strong> Farmer{' '}
                  <span className="font-mono font-semibold">9876543210</span> · Kathua Officer{' '}
                  <span className="font-mono font-semibold">9876543220</span> · Samba Officer{' '}
                  <span className="font-mono font-semibold">9876543221</span> · Safe Buyer{' '}
                  <span className="font-mono font-semibold">9876543230</span> · Clean Buyer{' '}
                  <span className="font-mono font-semibold">9876543232</span>. Any other number
                  registers as a Farmer.
                  {simulatedOtp && (
                    <>
                      {' '}
                      Use any 6-digit OTP (<span className="font-mono">000000</span> tests
                      invalid OTP).
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {step === 'otp' && (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#475249] uppercase tracking-wider">
                  <span className="inline-block w-6 h-px bg-[#E0A526]" aria-hidden="true" />
                  Verify OTP
                </span>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#111813]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Enter 6-digit code
                </h1>
                <p className="text-sm text-[#343f36]">
                  Sent to{' '}
                  <strong className="font-mono text-[#111813]">
                    {formatDisplayPhone(phoneNumber)}
                  </strong>
                  .{' '}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onChangeNumber}
                    className="font-semibold text-[#1B4332] underline underline-offset-2 hover:text-[#111813] cursor-pointer"
                  >
                    Change number
                  </button>
                </p>
              </div>

              <form onSubmit={handleOtpSubmit} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="otp-code-input" className="text-xs font-semibold text-[#343f36]">
                    One-time password
                  </label>
                  <input
                    id="otp-code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={OTP_LENGTH}
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH));
                      setLocalError(null);
                      onClearError();
                    }}
                    className="w-full min-h-[54px] px-4 rounded-md border border-[#111813]/25 bg-white text-center font-mono text-2xl font-semibold tracking-[0.45em] text-[#111813] focus:outline-2 focus:outline-[#1B4332]"
                  />
                </div>

                {resendMessage && (
                  <p
                    role="status"
                    className="text-xs font-medium text-[#1B4332] bg-[#e8f6ea] border border-[#1B4332]/25 rounded px-3 py-2"
                  >
                    {resendMessage}
                  </p>
                )}

                {activeError && (
                  <ErrorBox
                    message={activeError}
                    onRetry={canRetryVerify ? onRetryVerify : undefined}
                    retrying={busy}
                  />
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[52px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-base hover:bg-[#f0b83a] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {busy ? (
                    <>
                      <span
                        className="material-symbols-outlined text-[20px] animate-spin"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>Verify OTP</span>
                  )}
                </button>
              </form>

              <div className="flex items-center justify-between pt-2 border-t border-[#111813]/12 text-xs">
                <button
                  type="button"
                  disabled={countdown > 0 || resending || busy}
                  onClick={() => void handleResendClick()}
                  className="font-semibold text-[#1B4332] disabled:text-[#6b756d] hover:underline cursor-pointer disabled:cursor-not-allowed"
                >
                  {resending
                    ? 'Sending...'
                    : countdown > 0
                      ? `Resend OTP in ${countdown}s`
                      : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onChangeNumber}
                  className="font-semibold text-[#475249] hover:text-[#111813] cursor-pointer"
                >
                  Change number
                </button>
              </div>
            </>
          )}

          {step === 'register' && (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#475249] uppercase tracking-wider">
                  <span className="inline-block w-6 h-px bg-[#E0A526]" aria-hidden="true" />
                  New Account
                </span>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#111813]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Complete your profile
                </h1>
                <p className="text-sm text-[#343f36]">
                  Verified number:{' '}
                  <strong className="font-mono text-[#111813]">
                    {formatDisplayPhone(phoneNumber)}
                  </strong>
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-4" noValidate>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#343f36]">
                  <span>Full name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    placeholder="Enter your name"
                    onChange={(e) => {
                      setName(e.target.value);
                      setLocalError(null);
                      onClearError();
                    }}
                    className="min-h-[48px] px-3.5 rounded-md border border-[#111813]/25 bg-white text-sm text-[#111813] focus:outline-2 focus:outline-[#1B4332]"
                  />
                </label>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className="text-xs font-semibold text-[#343f36] mb-1">
                    Select your role
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'farmer', label: 'Farmer' },
                        { id: 'buyer', label: 'Buyer' },
                        { id: 'officer', label: 'Officer' },
                      ] as const
                    ).map((opt) => {
                      const active = role === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setRole(opt.id);
                            setLocalError(null);
                            onClearError();
                          }}
                          className={`min-h-[44px] px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1B4332] text-[#f4f0e6] border-[#1B4332]'
                              : 'bg-white text-[#111813] border-[#111813]/20 hover:border-[#111813]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className="text-xs font-semibold text-[#343f36] mb-1">
                    Preferred language
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = language === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setLanguage(opt.id);
                            setLocalError(null);
                          }}
                          className={`min-h-[44px] px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111813] text-[#f4f0e6] border-[#111813]'
                              : 'bg-white text-[#111813] border-[#111813]/20 hover:border-[#111813]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {activeError && <ErrorBox message={activeError} />}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[52px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-base hover:bg-[#f0b83a] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {busy ? (
                    <>
                      <span
                        className="material-symbols-outlined text-[20px] animate-spin"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <span>Create Account &amp; Continue</span>
                  )}
                </button>
              </form>

              <button
                type="button"
                disabled={busy}
                onClick={onSignOut}
                className="w-full text-center text-xs font-semibold text-[#475249] hover:text-[#111813] cursor-pointer"
              >
                Use a different phone number
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
