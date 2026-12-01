import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  FiMail,
  FiArrowLeft,
  FiCheckCircle,
  FiRefreshCw,
  FiShield,
  FiLock,
  FiAlertCircle,
  FiEdit3,
} from 'react-icons/fi';

import { authService } from '../services/authService';
import Loader from '../components/Loader';

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isValid },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      email: '',
    },
  });

  const email = watch('email');

  // Normalize email before submitting.
  const normalizeEmail = (value) =>
    String(value || '').trim().toLowerCase();

  // Request password reset.
  const onSubmit = async ({ email }) => {
    if (loading) return;

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      toast.error('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      await authService.forgotPassword(normalizedEmail);

      setSubmittedEmail(normalizedEmail);
      setSent(true);

      toast.success('Password reset instructions requested.');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Unable to send password reset instructions. Please try again.';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Resend password reset instructions.
  const handleResend = async () => {
    if (!submittedEmail || loading) return;

    setLoading(true);

    try {
      await authService.forgotPassword(submittedEmail);

      toast.success('A new reset link has been requested.');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Could not resend the reset email. Please try again.';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Return to the form to change the email address.
  const handleEditEmail = () => {
    if (loading) return;

    reset({
      email: submittedEmail,
    });

    setSent(false);
  };

  return (
    <div className="min-h-screen bg-ems-black flex items-center justify-center px-5 py-10 relative overflow-hidden">

      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-emergency-red/5 rounded-full blur-3xl pointer-events-none" />

      <div className="absolute bottom-0 right-0 w-80 h-80 bg-emergency-red/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">

        {/* Back navigation */}
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-ems-muted hover:text-white text-sm mb-8 transition-colors group"
        >
          <FiArrowLeft
            size={16}
            className="group-hover:-translate-x-1 transition-transform"
          />

          Back to Sign In
        </Link>

        {/* Brand icon */}
        <div className="w-14 h-14 bg-emergency-red/10 border border-emergency-red/20 rounded-2xl flex items-center justify-center mb-6">
          {sent ? (
            <FiCheckCircle
              size={25}
              className="text-green-400"
            />
          ) : (
            <FiLock
              size={25}
              className="text-emergency-red"
            />
          )}
        </div>

        {/* =========================================
            SUCCESS SCREEN
        ========================================= */}
        {sent ? (
          <div className="space-y-6">

            {/* Success heading */}
            <div>
              <span className="text-green-400 text-xs font-bold tracking-[0.2em] uppercase">
                Request successful
              </span>

              <h1 className="text-3xl font-display text-ems-white mt-2 mb-3">
                CHECK YOUR EMAIL
              </h1>

              <p className="text-ems-muted text-sm leading-relaxed">
                If an account exists for the email address below,
                password reset instructions will be sent to it.
              </p>
            </div>

            {/* Submitted email */}
            <div className="bg-ems-dark border border-ems-border rounded-xl p-4 flex items-center gap-3">

              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                <FiMail
                  size={18}
                  className="text-green-400"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-ems-muted mb-1">
                  Reset instructions requested for
                </p>

                <p className="text-ems-white text-sm font-medium break-all">
                  {submittedEmail}
                </p>
              </div>

              <button
                type="button"
                onClick={handleEditEmail}
                disabled={loading}
                title="Change email address"
                aria-label="Change email address"
                className="text-ems-muted hover:text-white transition-colors p-2 disabled:opacity-50"
              >
                <FiEdit3 size={16} />
              </button>
            </div>

            {/* Instructions */}
            <div className="bg-ems-dark/70 border border-ems-border rounded-xl p-4 space-y-3">

              <div className="flex items-center gap-2 text-ems-white text-sm font-medium">
                <FiShield
                  size={16}
                  className="text-emergency-red"
                />

                What to do next
              </div>

              <div className="space-y-3">

                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emergency-red/10 text-emergency-red flex items-center justify-center text-xs shrink-0">
                    1
                  </span>

                  <p className="text-ems-muted text-xs leading-relaxed">
                    Open your email inbox and look for the password reset message.
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emergency-red/10 text-emergency-red flex items-center justify-center text-xs shrink-0">
                    2
                  </span>

                  <p className="text-ems-muted text-xs leading-relaxed">
                    If you cannot find it, check your spam or junk folder.
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emergency-red/10 text-emergency-red flex items-center justify-center text-xs shrink-0">
                    3
                  </span>

                  <p className="text-ems-muted text-xs leading-relaxed">
                    Follow the instructions in the email to create a new password.
                  </p>
                </div>

              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">

              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="w-full border border-ems-border text-ems-light hover:text-white hover:border-emergency-red/50 rounded-lg py-3 flex items-center justify-center gap-2 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader size="sm" />
                    Sending...
                  </>
                ) : (
                  <>
                    <FiRefreshCw size={15} />
                    Resend Reset Email
                  </>
                )}
              </button>

              <Link
                to="/login"
                className="btn-emergency w-full py-3.5 flex items-center justify-center gap-2 text-sm"
              >
                <FiArrowLeft size={16} />
                Return to Login
              </Link>

            </div>

            {/* Support information */}
            <p className="text-center text-xs text-ems-muted">
              Still having trouble? Contact your system administrator for assistance.
            </p>

          </div>
        ) : (

          /* =========================================
             PASSWORD RESET FORM
          ========================================= */
          <>

            {/* Heading */}
            <div className="mb-8">
              <span className="text-emergency-red text-xs font-bold tracking-[0.2em] uppercase">
                Account recovery
              </span>

              <h1 className="text-3xl font-display text-ems-white mt-2 mb-3">
                RESET PASSWORD
              </h1>

              <p className="text-ems-muted text-sm leading-relaxed">
                Forgot your password? Enter the email address associated
                with your account and we'll send you instructions to reset it.
              </p>
            </div>

            {/* Security notice */}
            <div className="flex items-start gap-3 bg-emergency-red/5 border border-emergency-red/10 rounded-xl p-4 mb-6">

              <FiShield
                size={18}
                className="text-emergency-red mt-0.5 shrink-0"
              />

              <p className="text-xs text-ems-muted leading-relaxed">
                Your account recovery request is processed securely.
                Never share your reset link or password with anyone.
              </p>

            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-5"
            >

              {/* Email field */}
              <div>

                <label
                  htmlFor="email"
                  className="text-ems-light text-sm font-medium mb-2 block"
                >
                  Email Address
                </label>

                <div className="relative">

                  <FiMail
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted pointer-events-none"
                  />

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="Enter your email address"
                    disabled={loading}
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email
                        ? 'email-error'
                        : 'email-hint'
                    }
                    {...register('email', {
                      required: 'Email address is required',

                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Please enter a valid email address',
                      },

                      maxLength: {
                        value: 254,
                        message: 'Email address is too long',
                      },

                      validate: (value) =>
                        value.trim().length > 0 ||
                        'Email address is required',
                    })}
                    className={`ems-input pl-11 ${
                      errors.email
                        ? 'border-red-500 focus:border-red-500'
                        : ''
                    }`}
                  />

                </div>

                {/* Validation message */}
                {errors.email ? (
                  <p
                    id="email-error"
                    role="alert"
                    className="text-red-400 text-xs mt-2 flex items-center gap-1"
                  >
                    <FiAlertCircle size={13} />
                    {errors.email.message}
                  </p>
                ) : (
                  <p
                    id="email-hint"
                    className="text-ems-muted text-xs mt-2"
                  >
                    Use the email address registered with your account.
                  </p>
                )}

              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={
                  loading ||
                  !isValid ||
                  !email?.trim()
                }
                className="btn-emergency w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <>
                    <Loader size="sm" />
                    Sending Reset Link...
                  </>
                ) : (
                  <>
                    Send Reset Link

                    <FiArrowLeft
                      size={16}
                      className="rotate-180"
                    />
                  </>
                )}
              </button>

            </form>

            {/* Footer */}
            <div className="mt-8 pt-6 border-t border-ems-border text-center">

              <p className="text-ems-muted text-sm">
                Remember your password?{' '}

                <Link
                  to="/login"
                  className="text-emergency-red hover:text-red-400 font-semibold transition-colors"
                >
                  Sign in
                </Link>
              </p>

            </div>

          </>
        )}

      </div>
    </div>
  );
}