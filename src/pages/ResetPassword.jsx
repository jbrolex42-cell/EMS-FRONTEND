import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

import { authService } from '../services/authService';
import Loader from '../components/Loader';

import {
  FiLock,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiArrowLeft,
  FiShield,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiArrowRight,
  FiActivity,
  FiKey,
} from 'react-icons/fi';

/* =========================================================
   PASSWORD REQUIREMENTS
========================================================= */

const PASSWORD_REQUIREMENTS = [
  {
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    label: 'One uppercase letter',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    label: 'One lowercase letter',
    test: (value) => /[a-z]/.test(value),
  },
  {
    label: 'At least one number',
    test: (value) => /[0-9]/.test(value),
  },
  {
    label: 'One special character',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

/* =========================================================
   PASSWORD STRENGTH
========================================================= */

const STRENGTH_LEVELS = [
  {
    label: 'Very weak',
    color: 'bg-red-500',
  },
  {
    label: 'Weak',
    color: 'bg-orange-500',
  },
  {
    label: 'Fair',
    color: 'bg-yellow-500',
  },
  {
    label: 'Strong',
    color: 'bg-lime-500',
  },
  {
    label: 'Very strong',
    color: 'bg-green-500',
  },
];

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(5);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    clearErrors,
    trigger,
    formState: {
      errors,
      isValid,
    },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  /* =========================================================
     FORM VALUES
  ========================================================= */

  const password = watch('password') || '';
  const confirmPassword = watch('confirmPassword') || '';

  const invalidToken = !token || !token.trim();

  /* =========================================================
     PASSWORD REQUIREMENT CHECKS
  ========================================================= */

  const requirements = useMemo(
    () =>
      PASSWORD_REQUIREMENTS.map((requirement) => ({
        ...requirement,
        passed: requirement.test(password),
      })),
    [password]
  );

  const completedRequirements = requirements.filter(
    (requirement) => requirement.passed
  ).length;

  const allRequirementsMet =
    completedRequirements === PASSWORD_REQUIREMENTS.length;

  const strengthIndex = Math.max(
    0,
    completedRequirements - 1
  );

  const strength = STRENGTH_LEVELS[strengthIndex];

  /* =========================================================
     REVALIDATE CONFIRM PASSWORD
  ========================================================= */

  useEffect(() => {
    if (confirmPassword) {
      trigger('confirmPassword');
    }
  }, [password, confirmPassword, trigger]);

  /* =========================================================
     AUTOMATIC REDIRECT AFTER SUCCESS
  ========================================================= */

  useEffect(() => {
    if (!success) return undefined;

    if (redirectCountdown <= 0) {
      navigate('/login', { replace: true });
      return undefined;
    }

    const timeout = setTimeout(() => {
      setRedirectCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timeout);
  }, [success, redirectCountdown, navigate]);

  /* =========================================================
     SUBMIT PASSWORD RESET
  ========================================================= */

  const onSubmit = async (data) => {
    if (loading || success || invalidToken) return;

    if (!allRequirementsMet) {
      setError('password', {
        type: 'manual',
        message: 'Please meet all password requirements.',
      });

      return;
    }

    if (data.password !== data.confirmPassword) {
      setError('confirmPassword', {
        type: 'manual',
        message: 'Passwords do not match.',
      });

      return;
    }

    setLoading(true);

    try {
      // Existing API call preserved.
      await authService.resetPassword(token, data.password);

      setSuccess(true);
      setRedirectCountdown(5);

      toast.success('Your password has been successfully updated!');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Your reset link is invalid or expired. Please request a new one.';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     INVALID OR MISSING TOKEN
  ========================================================= */

  if (invalidToken) {
    return (
      <div className="min-h-screen bg-ems-black flex items-center justify-center px-5 py-12">

        <div className="w-full max-w-md text-center">

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <FiAlertCircle
              size={34}
              className="text-emergency-red"
            />
          </div>

          <h1 className="font-display text-3xl text-ems-white mb-3">
            INVALID RESET LINK
          </h1>

          <p className="text-sm leading-relaxed text-ems-muted mb-8">
            This password reset link is missing or invalid.
            Please request a new password reset link to continue.
          </p>

          <Link
            to="/forgot-password"
            className="btn-emergency flex items-center justify-center gap-2 w-full py-3.5"
          >
            Request New Link
            <FiArrowRight size={17} />
          </Link>

          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 text-sm text-ems-muted hover:text-white transition-colors"
          >
            <FiArrowLeft size={15} />
            Back to Sign In
          </Link>

        </div>
      </div>
    );
  }

  /* =========================================================
     MAIN PAGE
  ========================================================= */

  return (
    <div className="min-h-screen bg-ems-black flex items-center justify-center px-5 py-10 sm:px-6">

      <div className="w-full max-w-md">

        {/* Back navigation */}

        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm text-ems-muted hover:text-white transition-colors mb-9"
        >
          <FiArrowLeft size={16} />
          Back to Sign In
        </Link>

        {/* Brand */}

        <Link
          to="/"
          className="inline-flex items-center gap-3 mb-9"
        >

          <div className="w-11 h-11 bg-emergency-red rounded-xl flex items-center justify-center shadow-lg shadow-emergency-red/20">
            <span className="text-white font-display text-sm font-bold tracking-wider">
              EMS
            </span>
          </div>

          <div>
            <p className="text-white font-semibold text-sm">
              EMS Kenya
            </p>

            <p className="text-ems-muted text-xs mt-0.5">
              Emergency Response System
            </p>
          </div>

        </Link>

        {/* =====================================================
            SUCCESS STATE
        ===================================================== */}

        {success ? (

          <div className="ems-card text-center p-7 sm:p-9">

            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 border border-green-500/20">
              <FiCheckCircle
                size={38}
                className="text-green-400"
              />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 mb-5">

              <span className="h-2 w-2 rounded-full bg-green-400" />

              <span className="text-xs font-semibold text-green-400">
                Password Updated
              </span>

            </div>

            <h1 className="font-display text-3xl text-ems-white mb-3">
              PASSWORD RESET!
            </h1>

            <p className="text-sm text-ems-muted leading-relaxed mb-7">
              Your EMS Kenya account password has been successfully
              changed. You can now sign in using your new password.
            </p>

            <div className="rounded-xl border border-ems-border bg-ems-dark p-4 mb-6">

              <div className="flex items-center justify-center gap-2 text-green-400 mb-2">
                <FiShield size={17} />

                <span className="text-sm font-semibold">
                  Account Secured
                </span>
              </div>

              <p className="text-xs text-ems-muted">
                Your new password is ready to use.
              </p>

            </div>

            <Link
              to="/login"
              className="btn-emergency w-full py-3.5 flex items-center justify-center gap-2"
            >
              Continue to Sign In
              <FiArrowRight size={17} />
            </Link>

            <p className="mt-5 text-xs text-ems-muted">
              Automatically redirecting in{' '}

              <span className="text-ems-white font-bold">
                {redirectCountdown}s
              </span>
            </p>

          </div>

        ) : (

          /* =====================================================
             RESET PASSWORD FORM
          ===================================================== */

          <>

            {/* Page heading */}

            <div className="mb-8">

              <div className="w-14 h-14 rounded-2xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center mb-6">
                <FiKey
                  size={25}
                  className="text-emergency-red"
                />
              </div>

              <div className="inline-flex items-center gap-2 text-emergency-red text-xs uppercase tracking-widest font-semibold mb-3">
                <FiShield size={14} />
                Account Security
              </div>

              <h1 className="font-display text-3xl sm:text-4xl text-ems-white mb-3">
                SET NEW PASSWORD
              </h1>

              <p className="text-ems-muted text-sm leading-relaxed">
                Create a strong, secure password to regain access
                to your EMS Kenya account.
              </p>

            </div>

            {/* =================================================
                PASSWORD FORM
            ================================================= */}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-6"
              noValidate
            >

              {/* New password */}

              <div>

                <label
                  htmlFor="new-password"
                  className="block text-sm font-medium text-ems-light mb-2"
                >
                  New Password
                </label>

                <div className="relative">

                  <FiLock
                    size={16}
                    aria-hidden="true"
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    id="new-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Enter your new password"
                    disabled={loading}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby="password-requirements password-error"
                    {...register('password', {
                      required: 'Password is required.',

                      validate: () =>
                        allRequirementsMet ||
                        'Please meet all password requirements.',
                    })}
                    className={`ems-input w-full pl-11 pr-12 ${
                      errors.password
                        ? 'border-red-500 focus:border-red-500'
                        : ''
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPass((previous) => !previous)}
                    disabled={loading}
                    aria-label={
                      showPass ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPass}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white transition-colors disabled:opacity-50"
                  >
                    {showPass ? (
                      <FiEyeOff size={17} />
                    ) : (
                      <FiEye size={17} />
                    )}
                  </button>

                </div>

                {errors.password && (
                  <p
                    id="password-error"
                    role="alert"
                    className="text-red-400 text-xs mt-2"
                  >
                    {errors.password.message}
                  </p>
                )}

              </div>

              {/* Password strength */}

              {password.length > 0 && (

                <div
                  id="password-requirements"
                  className="rounded-xl border border-ems-border bg-ems-dark p-4 space-y-4"
                >

                  <div className="flex items-center justify-between gap-3">

                    <span className="text-xs font-semibold text-ems-light">
                      Password Strength
                    </span>

                    <span
                      className={`text-xs font-bold ${
                        completedRequirements >= 4
                          ? 'text-green-400'
                          : completedRequirements >= 3
                            ? 'text-yellow-400'
                            : 'text-red-400'
                      }`}
                    >
                      {strength.label}
                    </span>

                  </div>

                  {/* Strength indicator */}

                  <div
                    className="flex gap-1.5"
                    aria-hidden="true"
                  >
                    {STRENGTH_LEVELS.map((level, index) => (
                      <div
                        key={level.label}
                        className="h-1.5 flex-1 rounded-full bg-ems-border overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            index < completedRequirements
                              ? level.color
                              : ''
                          }`}
                          style={{
                            width:
                              index < completedRequirements
                                ? '100%'
                                : '0%',
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Password requirements */}

                  <div className="space-y-2.5">

                    <p className="text-xs font-semibold text-ems-muted">
                      Password requirements
                    </p>

                    {requirements.map((requirement) => (

                      <div
                        key={requirement.label}
                        className={`flex items-center gap-2.5 text-xs transition-colors ${
                          requirement.passed
                            ? 'text-green-400'
                            : 'text-ems-muted'
                        }`}
                      >

                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full ${
                            requirement.passed
                              ? 'bg-green-500/15'
                              : 'bg-ems-border'
                          }`}
                        >
                          {requirement.passed ? (
                            <FiCheck size={10} />
                          ) : (
                            <FiX size={9} />
                          )}
                        </span>

                        {requirement.label}

                      </div>

                    ))}

                  </div>

                  <div className="flex items-center justify-between border-t border-ems-border pt-3">

                    <span className="text-xs text-ems-muted">
                      Requirements completed
                    </span>

                    <span className="text-xs font-bold text-ems-white">
                      {completedRequirements}/5
                    </span>

                  </div>

                </div>

              )}

              {/* Confirm password */}

              <div>

                <label
                  htmlFor="confirm-password"
                  className="block text-sm font-medium text-ems-light mb-2"
                >
                  Confirm New Password
                </label>

                <div className="relative">

                  <FiLock
                    size={16}
                    aria-hidden="true"
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    id="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm your new password"
                    disabled={loading}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    {...register('confirmPassword', {
                      required: 'Please confirm your password.',

                      validate: (value) =>
                        value === password ||
                        'Passwords do not match.',
                    })}
                    className={`ems-input w-full pl-11 pr-12 ${
                      errors.confirmPassword
                        ? 'border-red-500 focus:border-red-500'
                        : confirmPassword && confirmPassword === password
                          ? 'border-green-500/50'
                          : ''
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirm((previous) => !previous)}
                    disabled={loading}
                    aria-label={
                      showConfirm
                        ? 'Hide confirmation password'
                        : 'Show confirmation password'
                    }
                    aria-pressed={showConfirm}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white transition-colors disabled:opacity-50"
                  >
                    {showConfirm ? (
                      <FiEyeOff size={17} />
                    ) : (
                      <FiEye size={17} />
                    )}
                  </button>

                </div>

                {errors.confirmPassword && (
                  <p
                    role="alert"
                    className="text-red-400 text-xs mt-2"
                  >
                    {errors.confirmPassword.message}
                  </p>
                )}

                {!errors.confirmPassword &&
                  confirmPassword.length > 0 &&
                  confirmPassword === password && (

                    <p className="mt-2 flex items-center gap-1.5 text-xs text-green-400">
                      <FiCheckCircle size={13} />
                      Passwords match
                    </p>

                  )}

              </div>

              {/* Security notice */}

              <div className="flex items-start gap-3 rounded-xl border border-ems-border bg-ems-dark/70 p-4">

                <FiShield
                  size={18}
                  className="text-emergency-red shrink-0 mt-0.5"
                />

                <p className="text-xs text-ems-muted leading-relaxed">
                  Use a unique password that you do not use on other
                  websites. Never share your EMS Kenya login credentials.
                </p>

              </div>

              {/* Submit button */}

              <button
                type="submit"
                disabled={
                  loading ||
                  !isValid ||
                  !allRequirementsMet ||
                  !confirmPassword ||
                  password !== confirmPassword
                }
                className="btn-emergency w-full py-3.5 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >

                {loading ? (
                  <>
                    <Loader size="sm" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <FiLock size={16} />
                    <span>Reset Password</span>
                    <FiArrowRight size={17} />
                  </>
                )}

              </button>

            </form>

            {/* Footer */}

            <div className="mt-9 pt-6 border-t border-ems-border">

              <div className="flex items-center justify-center gap-2 text-ems-muted">
                <FiActivity
                  size={14}
                  className="text-emergency-red"
                />

                <span className="text-xs">
                  EMS Kenya · Emergency Response System
                </span>
              </div>

              <p className="text-center text-xs text-ems-muted/70 mt-3">
                Need assistance?{' '}

                <Link
                  to="/contact"
                  className="text-emergency-red hover:text-red-400 transition-colors font-medium"
                >
                  Contact Support
                </Link>
              </p>

            </div>

          </>

        )}

      </div>
    </div>
  );
}