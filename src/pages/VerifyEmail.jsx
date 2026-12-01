import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  FiCheckCircle,
  FiXCircle,
  FiLoader,
  FiShield,
  FiMail,
  FiArrowRight,
  FiRefreshCw,
  FiClock,
  FiAlertCircle,
  FiLock,
} from 'react-icons/fi';

const REDIRECT_DELAY = 5;

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [countdown, setCountdown] = useState(REDIRECT_DELAY);

  const requestRef = useRef(0);
  const redirectRef = useRef(null);
  const countdownRef = useRef(null);
  const hasVerifiedRef = useRef(false);

  useEffect(() => {
    return () => {
      requestRef.current += 1;

      if (redirectRef.current) {
        clearTimeout(redirectRef.current);
      }

      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  const verifyEmail = useCallback(async () => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token was found in this link.');
      return;
    }

    const currentRequest = ++requestRef.current;

    setStatus('loading');
    setMessage('');
    setCountdown(REDIRECT_DELAY);
    hasVerifiedRef.current = false;

    if (redirectRef.current) {
      clearTimeout(redirectRef.current);
      redirectRef.current = null;
    }

    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    try {
      // Existing API endpoint preserved.
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/auth/verify/${token}`
      );

      if (currentRequest !== requestRef.current) return;

      setStatus('success');
      setMessage(
        res.data.message || 'Your email has been verified successfully.'
      );

      hasVerifiedRef.current = true;
    } catch (error) {
      if (currentRequest !== requestRef.current) return;

      setStatus('error');
      setMessage(
        error.response?.data?.message ||
          'Verification failed. Your link may be invalid or expired.'
      );
    }
  }, [token]);

  useEffect(() => {
    // Avoid duplicate requests during React Strict Mode's effect replay.
    if (hasVerifiedRef.current) return;

    verifyEmail();

    return () => {
      requestRef.current += 1;
    };
  }, [verifyEmail]);

  useEffect(() => {
    if (status !== 'success') return undefined;

    setCountdown(REDIRECT_DELAY);

    countdownRef.current = setInterval(() => {
      setCountdown((previous) => {
        if (previous <= 1) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    redirectRef.current = setTimeout(() => {
      navigate('/login', { replace: true });
    }, REDIRECT_DELAY * 1000);

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }

      if (redirectRef.current) {
        clearTimeout(redirectRef.current);
        redirectRef.current = null;
      }
    };
  }, [status, navigate]);

  const handleRetry = async () => {
    setRetryCount((previous) => previous + 1);
    await verifyEmail();
  };

  const handleGoToLogin = () => {
    navigate('/login');
  };

  const statusConfig = {
    loading: {
      icon: FiLoader,
      iconClass: 'text-emergency-red animate-spin',
      containerClass: 'bg-emergency-red/10 border-emergency-red/30',
      title: 'VERIFYING YOUR EMAIL',
      description: 'Please wait while we confirm your email address.',
    },
    success: {
      icon: FiCheckCircle,
      iconClass: 'text-green-400',
      containerClass: 'bg-green-500/10 border-green-500/30',
      title: 'EMAIL VERIFIED',
      description: 'Your email address has been successfully verified.',
    },
    error: {
      icon: FiXCircle,
      iconClass: 'text-red-400',
      containerClass: 'bg-red-500/10 border-red-500/30',
      title: 'VERIFICATION FAILED',
      description: 'We could not verify your email address.',
    },
  };

  const current = statusConfig[status];
  const StatusIcon = current.icon;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ems-black px-4 py-12 sm:px-6">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-emergency-red/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-emergency-red/5 blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Branding */}
        <div className="mb-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-3"
            aria-label="EMS Kenya home"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emergency-red shadow-lg shadow-red-900/20">
              <span className="text-sm font-black tracking-wider text-white">
                EMS
              </span>
            </div>

            <div className="text-left">
              <p className="text-lg font-bold tracking-tight text-white">
                EMS KENYA
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-ems-muted">
                Emergency Response System
              </p>
            </div>
          </Link>
        </div>

        {/* Main card */}
        <div className="rounded-2xl border border-ems-border bg-ems-dark p-6 shadow-2xl sm:p-8">
          {/* Security indicator */}
          <div className="mb-8 flex items-center justify-center gap-2">
            <FiShield size={14} className="text-green-500" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ems-muted">
              Secure Email Verification
            </span>
          </div>

          {/* Status icon */}
          <div className="text-center">
            <div
              className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border ${current.containerClass} ${
                status === 'loading' ? 'animate-pulse' : ''
              }`}
              role="status"
              aria-live="polite"
            >
              <StatusIcon size={34} className={current.iconClass} />
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {current.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-ems-muted">
              {current.description}
            </p>
          </div>

          {/* Loading */}
          {status === 'loading' && (
            <div className="mt-8 space-y-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-ems-surface">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-emergency-red" />
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-ems-muted">
                <FiLock size={13} />
                Validating your verification link...
              </div>
            </div>
          )}

          {/* Success */}
          {status === 'success' && (
            <div className="mt-8">
              <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
                <div className="flex items-start gap-3">
                  <FiMail
                    size={19}
                    className="mt-0.5 flex-shrink-0 text-green-400"
                  />

                  <div>
                    <p className="text-sm font-semibold text-green-400">
                      Verification complete
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-ems-muted">
                      {message}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleGoToLogin}
                  className="btn-emergency flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold"
                >
                  Sign In Now
                  <FiArrowRight size={17} />
                </button>

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-ems-muted">
                  <FiClock size={14} />
                  Redirecting to sign in in {countdown} second
                  {countdown === 1 ? '' : 's'}...
                </div>

                <div className="mt-3 h-1 overflow-hidden rounded-full bg-ems-surface">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all duration-1000"
                    style={{
                      width: `${
                        ((REDIRECT_DELAY - countdown) / REDIRECT_DELAY) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div className="mt-8 space-y-5">
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                <div className="flex items-start gap-3">
                  <FiAlertCircle
                    size={19}
                    className="mt-0.5 flex-shrink-0 text-red-400"
                  />

                  <div>
                    <p className="text-sm font-semibold text-red-400">
                      We couldn't verify your account
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-ems-muted">
                      {message}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={!token}
                  className="btn-emergency flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FiRefreshCw size={16} />
                  Try Verification Again
                </button>

                <Link
                  to="/login"
                  className="btn-ghost flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold"
                >
                  Back to Sign In
                  <FiArrowRight size={16} />
                </Link>
              </div>

              <div className="border-t border-ems-border pt-5">
                <p className="text-center text-xs leading-relaxed text-ems-muted">
                  Need a new verification link?
                </p>

                <p className="mt-2 text-center text-xs leading-relaxed text-ems-muted">
                  Visit the sign-in page and use the available account
                  verification or resend option.
                </p>

                {retryCount > 0 && (
                  <p className="mt-3 text-center text-[10px] text-ems-muted">
                    Retry attempts: {retryCount}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Footer security note */}
          <div className="mt-8 border-t border-ems-border pt-5">
            <div className="flex items-center justify-center gap-2 text-[10px] text-ems-muted">
              <FiShield size={12} />
              Your account security matters to us.
            </div>
          </div>
        </div>

        {/* Bottom branding */}
        <div className="mt-7 text-center">
          <p className="text-xs text-ems-muted">
            EMS Kenya — Emergency Response System
          </p>

          <p className="mt-2 text-[10px] text-ems-muted/60">
            © {new Date().getFullYear()} EMS Kenya. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}