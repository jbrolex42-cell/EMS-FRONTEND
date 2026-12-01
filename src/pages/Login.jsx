import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';

import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiPhone,
  FiShield,
  FiCheckCircle,
} from 'react-icons/fi';

const REMEMBER_KEY = 'ems_login_identifier';

const readRememberedLogin = () => {
  try {
    const saved = localStorage.getItem(REMEMBER_KEY);

    if (!saved) {
      return { identifier: '', mode: 'email' };
    }

    const parsed = JSON.parse(saved);

    return {
      identifier:
        typeof parsed.identifier === 'string'
          ? parsed.identifier
          : '',
      mode: parsed.mode === 'phone' ? 'phone' : 'email',
    };
  } catch {
    return { identifier: '', mode: 'email' };
  }
};

const normalizeIdentifier = (value) =>
  String(value || '').trim();

export default function Login() {
  const [remembered] = useState(readRememberedLogin);

  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [loginMode, setLoginMode] = useState(remembered.mode);
  const [rememberMe, setRememberMe] = useState(
    Boolean(remembered.identifier)
  );

  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm({
    mode: 'onTouched',
    defaultValues: {
      identifier: remembered.identifier,
      password: '',
    },
  });

  // =========================================================
  // SWITCH LOGIN MODE
  // =========================================================

  const switchMode = (mode) => {
    if (loading || mode === loginMode) return;

    setLoginMode(mode);
    setShowPass(false);

    reset({
      identifier: '',
      password: '',
    });

    setTimeout(() => setFocus('identifier'), 0);
  };

  // =========================================================
  // REMEMBER LOGIN IDENTIFIER
  // =========================================================

  const updateRememberedLogin = (identifier) => {
    try {
      if (rememberMe) {
        localStorage.setItem(
          REMEMBER_KEY,
          JSON.stringify({
            identifier,
            mode: loginMode,
          })
        );
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }
    } catch {
      // Local storage may be unavailable.
    }
  };

  // =========================================================
  // IDENTIFIER VALIDATION
  // =========================================================

  const validateIdentifier = (value) => {
    const identifier = normalizeIdentifier(value);

    if (!identifier) {
      return loginMode === 'phone'
        ? 'Phone number is required'
        : 'Email address is required';
    }

    if (loginMode === 'phone') {
      const phone = identifier.replace(/[\s()-]/g, '');

      return (
        /^(?:0[17]\d{8}|\+254[17]\d{8}|254[17]\d{8})$/.test(phone) ||
        'Enter a valid Kenyan mobile number'
      );
    }

    return (
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) ||
      'Enter a valid email address'
    );
  };

  // =========================================================
  // LOGIN SUBMISSION
  // =========================================================

  const onSubmit = async (data) => {
    if (loading) return;

    const identifier = normalizeIdentifier(data.identifier);

    setLoading(true);

    try {
      // Preserve the existing API payload structure.
      const payload =
        loginMode === 'phone'
          ? {
              phone: identifier,
              password: data.password,
            }
          : {
              email: identifier.toLowerCase(),
              password: data.password,
            };

      const res = await login(payload);

      if (!res?.user) {
        throw new Error(
          'Login response was incomplete. Please try again.'
        );
      }

      updateRememberedLogin(identifier);

      toast.success(
        `Welcome back${
          res.user.firstName
            ? `, ${res.user.firstName}`
            : ''
        }!`
      );

      const role = String(res.user.role || '').toLowerCase();

      const redirectMap = {
        admin: '/admin',
        superadmin: '/admin',
        emt: '/emt',
      };

      navigate(redirectMap[role] || from, {
        replace: true,
      });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Login failed. Please check your details and try again.';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // INPUT STYLES
  // =========================================================

  const inputClasses = (hasError, extra = '') => `
    ems-input w-full
    transition-all duration-200
    focus:outline-none
    focus-visible:ring-2
    focus-visible:ring-red-500/30
    ${
      hasError
        ? 'border-red-500 focus:border-red-600'
        : 'focus:border-red-500'
    }
    ${extra}
  `;

  // =========================================================
  // COMPONENT
  // =========================================================

  return (
    <main className="
      relative flex min-h-screen w-full
      overflow-hidden bg-white text-slate-800
    ">

      {/* =====================================================
          LEFT PANEL — DESKTOP
      ===================================================== */}

      <aside className="
        relative hidden w-1/2
        flex-col overflow-hidden
        border-r border-slate-200
        bg-slate-50 p-10
        lg:flex xl:p-14
      ">

        {/* Background grid */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute inset-0
            opacity-[0.035]
          "
          style={{
            backgroundImage: `
              linear-gradient(rgba(220,38,38,1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(220,38,38,1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />

        {/* Decorative backgrounds */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            left-1/2 top-1/2 h-96 w-96
            -translate-x-1/2 -translate-y-1/2
            rounded-full bg-red-100
            opacity-70 blur-3xl
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            bottom-0 left-0 h-64 w-64
            rounded-full bg-red-100
            opacity-60 blur-3xl
          "
        />

        {/* Brand */}

        <Link
          to="/"
          className="
            relative mb-auto flex w-fit
            items-center gap-3 rounded-lg
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-red-500
          "
        >
          <div className="
            flex h-12 w-12 items-center
            justify-center rounded-xl
            bg-red-600 shadow-lg
            shadow-red-600/20
          ">
            <span className="
              font-display text-sm font-bold
              tracking-wider text-white
            ">
              EMS
            </span>
          </div>

          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">
              EMS Kenya
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Emergency Response System
            </p>
          </div>
        </Link>

        {/* Promotional content */}

        <div className="relative space-y-7">

          <div className="
            inline-flex w-fit items-center gap-2
            rounded-full border border-red-200
            bg-red-50 px-3 py-2
          ">
            <span className="
              h-2 w-2 rounded-full
              bg-red-600 animate-pulse
            " />

            <span className="
              text-xs font-bold uppercase
              tracking-wider text-red-700
            ">
              Emergency Response Network
            </span>
          </div>

          <h2 className="
            font-display text-5xl
            leading-[1.05] tracking-tight
            text-slate-950 xl:text-6xl
          ">
            EVERY SECOND
            <br />
            <span className="text-red-600">
              MATTERS.
            </span>
          </h2>

          <p className="
            max-w-sm text-base
            leading-relaxed text-slate-600
          ">
            Sign in to access Kenya's emergency response
            network and coordinate life-saving operations.
          </p>

          {/* Features */}

          <div className="space-y-4 pt-3">

            <div className="flex items-center gap-3">
              <div className="
                flex h-9 w-9 items-center
                justify-center rounded-lg
                bg-white text-red-600 shadow-sm
              ">
                <FiShield size={17} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Secure account access
                </p>

                <p className="text-xs text-slate-500">
                  Access your authorized EMS workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="
                flex h-9 w-9 items-center
                justify-center rounded-lg
                bg-white text-red-600 shadow-sm
              ">
                <FiCheckCircle size={17} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  Connected response network
                </p>

                <p className="text-xs text-slate-500">
                  Access the tools available to your role
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Footer */}

        <div className="
          relative mt-auto flex items-center
          justify-between gap-4
          border-t border-slate-200 pt-8
        ">
          <p className="text-xs text-slate-500">
            Regulated by KMPDC
          </p>

          <p className="text-xs text-slate-500">
            24/7 Emergency System
          </p>
        </div>
      </aside>

      {/* =====================================================
          RIGHT PANEL — LOGIN FORM
      ===================================================== */}

      <section className="
        flex flex-1 items-center
        justify-center bg-white
        px-5 py-10 sm:px-8 sm:py-12
        lg:px-12
      ">

        <div className="w-full max-w-md">

          {/* Mobile brand */}

          <Link
            to="/"
            className="
              mb-10 flex w-fit items-center gap-3
              rounded-lg lg:hidden
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-500
            "
          >
            <div className="
              flex h-10 w-10 items-center
              justify-center rounded-xl
              bg-red-600 shadow-md
              shadow-red-600/20
            ">
              <span className="
                font-display text-xs font-bold
                tracking-wider text-white
              ">
                EMS
              </span>
            </div>

            <div>
              <p className="text-sm font-bold text-slate-900">
                EMS Kenya
              </p>

              <p className="text-xs text-slate-500">
                Emergency Response System
              </p>
            </div>
          </Link>

          {/* Heading */}

          <div className="mb-7">
            <div className="
              mb-3 inline-flex items-center gap-2
              text-xs font-bold uppercase
              tracking-widest text-red-600
            ">
              <FiShield size={14} />
              Secure Sign In
            </div>

            <h1 className="
              mb-2 font-display text-4xl
              tracking-tight text-slate-950
              sm:text-5xl
            ">
              WELCOME BACK
            </h1>

            <p className="
              text-sm leading-relaxed text-slate-500
            ">
              Sign in to your account to continue.
            </p>
          </div>

          {/* Login mode toggle */}

          <div
            className="
              mb-7 flex gap-1
              rounded-xl border border-slate-200
              bg-slate-100 p-1
            "
            aria-label="Choose login method"
          >
            <button
              type="button"
              onClick={() => switchMode('email')}
              aria-pressed={loginMode === 'email'}
              disabled={loading}
              className={`
                flex flex-1 items-center
                justify-center gap-2 rounded-lg
                py-2.5 text-sm font-bold
                transition-all duration-200
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
                disabled:cursor-not-allowed
                ${
                  loginMode === 'email'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }
              `}
            >
              <FiMail size={15} />
              Email
            </button>

            <button
              type="button"
              onClick={() => switchMode('phone')}
              aria-pressed={loginMode === 'phone'}
              disabled={loading}
              className={`
                flex flex-1 items-center
                justify-center gap-2 rounded-lg
                py-2.5 text-sm font-bold
                transition-all duration-200
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
                disabled:cursor-not-allowed
                ${
                  loginMode === 'phone'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }
              `}
            >
              <FiPhone size={15} />
              Phone
            </button>
          </div>

          {/* Login form */}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
            noValidate
          >

            <fieldset
              disabled={loading}
              className="space-y-5 disabled:opacity-80"
            >

              {/* Email or phone */}

              <div className="space-y-2">

                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-bold text-slate-800"
                >
                  {loginMode === 'phone'
                    ? 'Phone Number'
                    : 'Email Address'}
                </label>

                <div className="relative">

                  {loginMode === 'phone' ? (
                    <FiPhone
                      aria-hidden="true"
                      className="
                        absolute left-4 top-1/2
                        -translate-y-1/2 text-slate-400
                      "
                      size={17}
                    />
                  ) : (
                    <FiMail
                      aria-hidden="true"
                      className="
                        absolute left-4 top-1/2
                        -translate-y-1/2 text-slate-400
                      "
                      size={17}
                    />
                  )}

                  <input
                    id="login-identifier"
                    key={loginMode}
                    type={loginMode === 'phone' ? 'tel' : 'email'}
                    inputMode={loginMode === 'phone' ? 'tel' : 'email'}
                    autoComplete={
                      loginMode === 'phone' ? 'tel' : 'email'
                    }
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder={
                      loginMode === 'phone'
                        ? 'Enter your phone number'
                        : 'Enter your email address'
                    }
                    aria-invalid={Boolean(errors.identifier)}
                    aria-describedby={
                      errors.identifier
                        ? 'identifier-error'
                        : undefined
                    }
                    {...register('identifier', {
                      validate: validateIdentifier,
                    })}
                    className={inputClasses(
                      errors.identifier,
                      'pl-11'
                    )}
                  />
                </div>

                {errors.identifier && (
                  <p
                    id="identifier-error"
                    role="alert"
                    className="text-xs font-medium text-red-600"
                  >
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              {/* Password */}

              <div className="space-y-2">

                <div className="
                  flex items-center justify-between gap-3
                ">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-bold text-slate-800"
                  >
                    Password
                  </label>

                  <Link
                    to="/forgot-password"
                    className="
                      rounded text-xs font-semibold
                      text-red-600 transition-colors
                      hover:text-red-700
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-red-500
                    "
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">

                  <FiLock
                    aria-hidden="true"
                    className="
                      absolute left-4 top-1/2
                      -translate-y-1/2 text-slate-400
                    "
                    size={17}
                  />

                  <input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password
                        ? 'password-error'
                        : undefined
                    }
                    {...register('password', {
                      required: 'Password is required',
                    })}
                    className={inputClasses(
                      errors.password,
                      'pl-11 pr-12'
                    )}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPass((previous) => !previous)
                    }
                    aria-label={
                      showPass ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPass}
                    className="
                      absolute right-4 top-1/2
                      -translate-y-1/2 rounded
                      text-slate-400 transition-colors
                      hover:text-slate-800
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-red-500
                    "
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
                    className="text-xs font-medium text-red-600"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

            </fieldset>

            {/* Remember me */}

            <div className="
              flex items-center justify-between gap-3
            ">

              <label className="
                inline-flex cursor-pointer
                items-center gap-2.5
                text-sm text-slate-600
              ">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => {
                    const checked = event.target.checked;

                    setRememberMe(checked);

                    if (!checked) {
                      try {
                        localStorage.removeItem(REMEMBER_KEY);
                      } catch {
                        // Storage may be unavailable.
                      }
                    }
                  }}
                  className="
                    h-4 w-4 cursor-pointer
                    rounded border-slate-300
                    accent-red-600
                    focus-visible:ring-2
                    focus-visible:ring-red-500
                  "
                />

                Remember my login
              </label>

              <span className="text-xs text-slate-400">
                Don't share your password
              </span>
            </div>

            {/* Submit button */}

            <button
              type="submit"
              disabled={loading}
              className="
                btn-emergency mt-2
                flex w-full items-center
                justify-center gap-2
                rounded-xl py-3.5
                font-bold transition-all
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
                focus-visible:ring-offset-2
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {loading ? (
                <>
                  <Loader size="sm" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <FiArrowRight size={17} />
                </>
              )}
            </button>

          </form>

          {/* Register link */}

          <p className="
            mt-8 text-center text-sm text-slate-500
          ">
            Don't have an account?{' '}

            <Link
              to="/register"
              className="
                rounded font-bold text-red-600
                transition-colors hover:text-red-700
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
              "
            >
              Create one
            </Link>
          </p>

          {/* Emergency contact */}

          <div className="
            mt-7 rounded-xl border
            border-red-200 bg-red-50/70 p-5
            text-center
          ">
            <div className="
              mx-auto mb-2 flex h-9 w-9
              items-center justify-center
              rounded-full bg-red-100 text-red-600
            ">
              <FiPhone size={17} />
            </div>

            <p className="
              mb-1 text-xs font-medium text-slate-600
            ">
              In an emergency? Call now
            </p>

            <a
              href="tel:1514"
              className="
                inline-flex items-center
                justify-center gap-2
                rounded text-xl font-extrabold
                text-red-600 transition-colors
                hover:text-red-700
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
              "
            >
              1514
            </a>

            <p className="
              mt-1 text-[11px] text-slate-500
            ">
              Emergency assistance hotline
            </p>
          </div>

          {/* Security note */}

          <p className="
            mt-6 flex items-center
            justify-center gap-2
            text-center text-xs text-slate-400
          ">
            <FiShield size={13} />
            Protect your account by keeping your password private.
          </p>

          {/* Footer */}

          <div className="
            mt-8 border-t border-slate-100
            pt-5 text-center
          ">
            <Link
              to="/"
              className="
                text-xs font-medium text-slate-400
                transition-colors hover:text-red-600
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
              "
            >
              ← Back to home
            </Link>
          </div>

        </div>
      </section>
    </main>
  );
}