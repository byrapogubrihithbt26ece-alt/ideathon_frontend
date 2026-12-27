import { FormEvent, useState } from 'react';
import type { LocalUser } from '../data/mockServices';
import { simulateDelay } from '../data/mockServices';

interface AuthModalProps {
  open: boolean;
  user: LocalUser | null;
  onClose: () => void;
  onSignedIn: (user: LocalUser) => void;
  onSignedOut: () => void;
}

export function AuthModal({
  open,
  user,
  onClose,
  onSignedIn,
  onSignedOut,
}: AuthModalProps) {
  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setStep('request');
    setOtp('');
    setStatusMsg(null);
    setErrorMsg(null);
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const cleanEmail = email.trim();
      const cleanPhone = phone.trim();
      if (channel === 'email' && !cleanEmail) {
        throw new Error('Please enter your email address.');
      }
      if (channel === 'phone' && !cleanPhone) {
        throw new Error('Please enter your mobile number with country code.');
      }
      await simulateDelay(350);
      setStep('verify');
      setStatusMsg(
        channel === 'email'
          ? `Demo login code ready for ${cleanEmail} (enter any code, e.g. 123456).`
          : `Demo SMS code ready for ${cleanPhone} (enter any code, e.g. 123456).`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send login code.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const token = otp.trim();
      if (!token) throw new Error('Enter the 6-digit code from your message.');
      await simulateDelay(350);
      const mockUser: LocalUser =
        channel === 'email'
          ? { id: `demo-${Date.now()}`, email: email.trim() }
          : { id: `demo-${Date.now()}`, phone: phone.trim() };
      onSignedIn(mockUser);
      resetForm();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid or expired code.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await Promise.resolve(onSignedOut());
      resetForm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="block text-xs font-semibold text-[#475249] uppercase tracking-wider">
              Cloud Sync Account
            </span>
            <h2
              id="auth-modal-title"
              className="text-2xl font-semibold text-[#111813] mt-0.5"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {user ? 'Account Connected' : 'Sign in with Login Code'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center border border-[#111813]/20 hover:bg-[#111813]/5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {user ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-md bg-[#e8f6ea] border border-[#1B4332]/25 p-4 text-sm text-[#1B4332] flex flex-col gap-1.5">
              <p className="font-semibold">Signed in as</p>
              {user.name && <p className="text-base font-bold text-[#111813]">{user.name}</p>}
              <p className="font-mono text-xs break-all">
                {user.phone || user.email || user.id}
              </p>
              {(user.role || user.language) && (
                <p className="text-xs text-[#274E3D] pt-1">
                  {user.role ? `Role: ${user.role.charAt(0).toUpperCase()}${user.role.slice(1)}` : ''}
                  {user.role && user.language ? ' · ' : ''}
                  {user.language ? `Language: ${user.language.toUpperCase()}` : ''}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="w-full min-h-[46px] rounded-md border border-[#111813]/25 bg-white font-semibold text-sm text-[#111813] hover:bg-[#111813]/5 cursor-pointer disabled:opacity-60"
            >
              Sign out
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-[#343f36] leading-relaxed">
              Scanning stays usable as a guest. Sign in with a simulated one-time code to preview the signed-in experience locally.
            </p>

            {/* Channel switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#ece7da] border border-[#111813]/12">
              <button
                type="button"
                onClick={() => {
                  setChannel('email');
                  resetForm();
                }}
                className={`min-h-[38px] rounded text-xs font-semibold cursor-pointer ${
                  channel === 'email'
                    ? 'bg-[#111813] text-[#f4f0e6]'
                    : 'text-[#343f36] hover:text-[#111813]'
                }`}
              >
                Email OTP
              </button>
              <button
                type="button"
                disabled
                title="Phone OTP is unavailable in frontend-only mode"
                className="min-h-[38px] rounded text-xs font-semibold text-[#6c756e] cursor-not-allowed"
              >
                Phone OTP (Soon)
              </button>
            </div>

            {step === 'request' ? (
              <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
                {channel === 'email' ? (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#343f36]">
                    <span>Email address</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="farmer@example.com"
                      className="min-h-[44px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm text-[#111813]"
                    />
                  </label>
                ) : (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#343f36]">
                    <span>Mobile number (with +91)</span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+919876543210"
                      className="min-h-[44px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm text-[#111813]"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[46px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm hover:bg-[#f0b83a] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Sending code...' : 'Send login code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#343f36]">
                  <span>Enter login code</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="min-h-[44px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm font-mono tracking-widest text-[#111813]"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 min-h-[44px] rounded-md border border-[#111813]/25 text-xs font-semibold cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-[2] min-h-[44px] rounded-md bg-[#111813] text-[#f4f0e6] text-sm font-semibold hover:bg-[#1B4332] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Verifying...' : 'Verify & Sign in'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}

        {statusMsg && (
          <p role="status" className="text-xs font-medium text-[#1B4332] bg-[#e8f6ea] rounded px-3 py-2">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-[#8c1d18] bg-[#ffd6d2] rounded px-3 py-2">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
