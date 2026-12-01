import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import axios from 'axios';

import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import { KENYAN_COUNTIES } from '../utils/constants';

import {
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiMapPin,
  FiActivity,
  FiHeart,
  FiShield,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiSearch,
  FiX,
  FiCheck,
  FiAlertCircle,
  FiZap,
} from 'react-icons/fi';

// ============================================================
// CONSTANTS
// ============================================================

const ROLES = [
  {
    value: 'patient',
    label: 'Patient',
    description: 'Request emergency medical services',
    Icon: FiHeart,
  },
  {
    value: 'emt',
    label: 'EMT',
    description: 'Respond to emergency situations',
    Icon: FiActivity,
  },
];

const PERKS = [
  { icon: '🆘', text: 'One-tap SOS anywhere in Kenya' },
  { icon: '🚑', text: 'Live ambulance tracking' },
  { icon: '🤖', text: 'AI-powered triage support' },
  { icon: '🕐', text: '24/7 emergency response' },
];

const PASSWORD_RULES = [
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
    label: 'One number',
    test: (value) => /[0-9]/.test(value),
  },
  {
    label: 'One special character',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

// ============================================================
// HELPERS
// ============================================================

const normalizeKenyanPhone = (value = '') => {
  const phone = String(value).replace(/[\s()-]/g, '');

  if (phone.startsWith('+254')) {
    return `0${phone.slice(4)}`;
  }

  if (phone.startsWith('254')) {
    return `0${phone.slice(3)}`;
  }

  return phone;
};

const validateKenyanPhone = (value) => {
  const normalized = normalizeKenyanPhone(value);

  return (
    /^0[17][0-9]{8}$/.test(normalized) ||
    'Enter a valid Kenyan mobile number'
  );
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// ============================================================
// COMPONENT
// ============================================================

export default function Register() {
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('');

  const [registered, setRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [countySearch, setCountySearch] = useState('');
  const [showCountyList, setShowCountyList] = useState(false);

  const { register: registerUser } = useAuth();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    mode: 'onTouched',
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      address: {
        county: '',
      },
    },
  });

  // ==========================================================
  // WATCHED VALUES
  // ==========================================================

  const password = watch('password') || '';
  const confirmPassword = watch('confirmPassword') || '';
  const selectedCounty = watch('address.county') || '';

  // ==========================================================
  // PASSWORD STRENGTH
  // ==========================================================

  const passwordStrength = useMemo(() => {
    const passed = PASSWORD_RULES.filter((rule) =>
      rule.test(password)
    ).length;

    return {
      score: passed,
      percentage: (passed / PASSWORD_RULES.length) * 100,
      label:
        passed <= 2
          ? 'Weak'
          : passed <= 3
            ? 'Fair'
            : passed <= 4
              ? 'Good'
              : 'Strong',
    };
  }, [password]);

  // ==========================================================
  // COUNTY SEARCH
  // ==========================================================

  const filteredCounties = useMemo(() => {
    const search = countySearch.trim().toLowerCase();

    return KENYAN_COUNTIES.filter((county) =>
      county.toLowerCase().includes(search)
    );
  }, [countySearch]);

  const selectCounty = (county) => {
    setValue('address.county', county, {
      shouldValidate: true,
      shouldDirty: true,
    });

    clearErrors('address.county');
    setCountySearch('');
    setShowCountyList(false);
  };

  const handleCountyInput = (value) => {
    setCountySearch(value);
    setShowCountyList(true);

    if (selectedCounty) {
      setValue('address.county', '', {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  };

  // ==========================================================
  // REGISTRATION SUBMISSION
  // ==========================================================

  const onSubmit = async (data) => {
    if (loading) return;

    if (!selectedRole) {
      toast.error('Please select your account type.');
      return;
    }

    if (!selectedCounty) {
      setError('address.county', {
        type: 'manual',
        message: 'Please select your county',
      });

      toast.error('Please select your county.');
      return;
    }

    setLoading(true);

    try {
      // Preserve the existing registration payload.
      const normalizedData = {
        ...data,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim().toLowerCase(),
        phone: normalizeKenyanPhone(data.phone),
        address: {
          ...data.address,
          county: selectedCounty,
        },
        role: selectedRole,
      };

      // Never send the confirmation field to the backend.
      delete normalizedData.confirmPassword;

      await registerUser(normalizedData);

      setRegisteredEmail(normalizedData.email);
      setRegistered(true);

      setShowCountyList(false);

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });

      toast.success('Account created successfully!');
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          'Registration failed. Please try again.'
        )
      );

      // Backend field validation errors.
      const backendErrors = err.response?.data?.errors;

      if (
        backendErrors &&
        typeof backendErrors === 'object'
      ) {
        Object.entries(backendErrors).forEach(([field, error]) => {
          if (typeof error === 'string') {
            setError(field, {
              type: 'server',
              message: error,
            });
          }
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // RESEND VERIFICATION COOLDOWN
  // ==========================================================

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = setTimeout(() => {
      setResendCooldown((previous) =>
        Math.max(0, previous - 1)
      );
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ==========================================================
  // RESEND VERIFICATION EMAIL
  // ==========================================================

  const handleResend = async () => {
    if (resending || resendCooldown > 0 || !registeredEmail) {
      return;
    }

    setResending(true);

    try {
      // Existing endpoint preserved.
      await axios.post(
        `${import.meta.env.VITE_API_URL}/auth/resend-verification`,
        {
          email: registeredEmail,
        }
      );

      setResendCooldown(60);

      toast.success(
        'Verification email sent! Check your inbox.'
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        'Failed to resend verification email. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  // ==========================================================
  // INPUT STYLES
  // ==========================================================

  const inputClass = (error, extra = '') => `
    w-full rounded-xl border bg-white
    py-3 text-sm text-slate-900
    placeholder:text-slate-400
    outline-none transition-all
    focus:ring-4 focus:ring-red-500/10
    ${
      error
        ? 'border-red-400 focus:border-red-500'
        : 'border-slate-200 focus:border-red-500 hover:border-slate-300'
    }
    ${extra}
  `;

  // ==========================================================
  // SHARED BRAND
  // ==========================================================

  const Brand = ({ mobile = false }) => (
    <Link
      to="/"
      className={`
        flex w-fit items-center gap-3
        rounded-lg
        ${mobile ? 'mb-10 lg:hidden' : ''}
      `}
    >
      <div className={`
        flex items-center justify-center
        rounded-xl bg-red-600 text-white
        font-display font-bold
        shadow-lg shadow-red-600/20
        ${mobile ? 'h-11 w-11' : 'h-12 w-12'}
      `}>
        EMS
      </div>

      <div>
        <p className="text-sm font-bold text-slate-900">
          EMS Kenya
        </p>

        <p className="text-xs text-slate-500">
          Emergency Medical System
        </p>
      </div>
    </Link>
  );

  // ==========================================================
  // REGISTRATION SUCCESS SCREEN
  // ==========================================================

  if (registered) {
    return (
      <div className="
        flex min-h-screen items-center justify-center
        bg-slate-50 px-5 py-12
      ">
        <div className="w-full max-w-md">

          <div className="
            rounded-3xl border border-slate-200
            bg-white p-7 shadow-xl shadow-slate-200/50
            sm:p-10
          ">

            <div className="mb-10 flex justify-center">
              <Brand />
            </div>

            <div className="
              mx-auto mb-7 flex h-20 w-20
              items-center justify-center rounded-full
              border border-green-200 bg-green-50
            ">
              <FiCheckCircle
                size={34}
                className="text-green-600"
              />
            </div>

            <div className="text-center">

              <span className="
                text-xs font-bold uppercase
                tracking-widest text-green-600
              ">
                Registration successful
              </span>

              <h1 className="
                mt-3 font-display text-3xl
                tracking-tight text-slate-950 sm:text-4xl
              ">
                CHECK YOUR EMAIL
              </h1>

              <p className="
                mt-4 text-sm leading-relaxed text-slate-500
              ">
                We've sent a verification link to:
              </p>

              <p className="
                mt-2 break-all text-sm
                font-bold text-slate-900
              ">
                {registeredEmail}
              </p>

              <p className="
                mt-5 text-sm leading-relaxed text-slate-600
              ">
                Verify your email address to activate your
                account and access the EMS Kenya platform.
              </p>
            </div>

            {/* Verification information */}

            <div className="
              mt-7 rounded-2xl border
              border-blue-100 bg-blue-50 p-4
            ">
              <div className="flex items-start gap-3">
                <FiClock
                  className="mt-0.5 text-blue-600"
                  size={18}
                />

                <div>
                  <p className="text-sm font-bold text-blue-900">
                    Verification link
                  </p>

                  <p className="
                    mt-1 text-xs leading-relaxed text-blue-700
                  ">
                    Your verification link expires in 24 hours.
                    Check your spam or junk folder if you cannot
                    find the email.
                  </p>
                </div>
              </div>
            </div>

            {/* Resend verification */}

            <div className="
              mt-6 rounded-2xl border
              border-slate-200 bg-slate-50 p-5
            ">
              <p className="text-sm font-bold text-slate-900">
                Didn't receive the email?
              </p>

              <p className="mt-1 text-xs text-slate-500">
                You can request another verification email.
              </p>

              <button
                type="button"
                onClick={handleResend}
                disabled={resending || resendCooldown > 0}
                className="
                  mt-4 flex w-full items-center
                  justify-center gap-2 rounded-xl
                  border border-slate-200 bg-white
                  px-4 py-3 text-sm font-bold
                  text-red-600 transition-all
                  hover:border-red-200 hover:bg-red-50
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-red-500
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <FiRefreshCw
                  size={15}
                  className={resending ? 'animate-spin' : ''}
                />

                {resending
                  ? 'Sending email...'
                  : resendCooldown > 0
                    ? `Try again in ${resendCooldown}s`
                    : 'Resend verification email'}
              </button>
            </div>

            <Link
              to="/login"
              className="
                mt-7 flex items-center
                justify-center gap-2
                text-sm font-bold text-slate-500
                transition-colors hover:text-red-600
              "
            >
              <FiArrowRight
                className="rotate-180"
                size={16}
              />
              Back to sign in
            </Link>
          </div>

          <p className="
            mt-6 text-center text-xs text-slate-400
          ">
            © {new Date().getFullYear()} EMS Kenya.
            All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================================
  // REGISTRATION FORM
  // ==========================================================

  return (
    <div className="
      flex min-h-screen w-full
      overflow-hidden bg-white text-slate-800
    ">

      {/* =====================================================
          LEFT BRANDING PANEL
      ===================================================== */}

      <aside className="
        relative hidden w-[42%] flex-col
        overflow-hidden border-r border-slate-200
        bg-slate-50 p-10 lg:flex xl:p-14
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
            backgroundSize: '48px 48px',
          }}
        />

        {/* Decorative glow */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-32 top-1/4 h-96 w-96
            rounded-full bg-red-100
            opacity-70 blur-3xl
          "
        />

        {/* Brand */}

        <div className="relative">
          <Brand />
        </div>

        {/* Hero content */}

        <div className="
          relative my-auto space-y-8 pt-20
        ">

          <div className="
            inline-flex items-center gap-2
            rounded-full border border-red-200
            bg-red-50 px-3 py-2
          ">
            <span className="
              h-2 w-2 rounded-full
              bg-red-600 animate-pulse
            " />

            <span className="
              text-xs font-bold uppercase
              tracking-widest text-red-700
            ">
              Join the Network
            </span>
          </div>

          <div>
            <h2 className="
              font-display text-4xl
              leading-tight tracking-tight
              text-slate-950 xl:text-6xl
            ">
              BE READY.
              <span className="block text-red-600">
                SAVE LIVES.
              </span>
            </h2>

            <p className="
              mt-6 max-w-sm text-sm
              leading-relaxed text-slate-600
            ">
              Join Kenya's emergency medical response network.
              Create your account and access essential emergency
              services when every second matters.
            </p>
          </div>

          {/* Benefits */}

          <div className="space-y-4">
            {PERKS.map((perk) => (
              <div
                key={perk.text}
                className="flex items-center gap-4"
              >
                <div className="
                  flex h-10 w-10 shrink-0
                  items-center justify-center
                  rounded-xl border border-slate-200
                  bg-white text-lg shadow-sm
                ">
                  {perk.icon}
                </div>

                <p className="
                  text-sm font-medium text-slate-600
                ">
                  {perk.text}
                </p>
              </div>
            ))}
          </div>

          {/* Trust card */}

          <div className="
            flex items-center gap-3 rounded-2xl
            border border-green-200 bg-green-50 p-4
          ">
            <FiShield
              size={22}
              className="shrink-0 text-green-600"
            />

            <div>
              <p className="text-sm font-bold text-green-900">
                Your safety matters
              </p>

              <p className="mt-1 text-xs text-green-700">
                Your account information is handled with care.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}

        <div className="
          relative flex items-center
          justify-between gap-3
          border-t border-slate-200 pt-7
        ">
          <p className="text-xs text-slate-500">
            EMS Kenya
          </p>

          <p className="text-xs text-slate-500">
            24/7 Emergency Support
          </p>
        </div>
      </aside>

      {/* =====================================================
          RIGHT REGISTRATION PANEL
      ===================================================== */}

      <main className="
        flex flex-1 items-start justify-center
        overflow-y-auto bg-white
        px-5 py-8 sm:px-8 sm:py-12 lg:px-12
      ">

        <div className="w-full max-w-xl">

          {/* Mobile brand */}

          <div className="mb-10 lg:hidden">
            <Brand />
          </div>

          {/* Heading */}

          <div className="mb-8">
            <div className="
              mb-3 flex items-center gap-2
              text-xs font-bold uppercase
              tracking-widest text-red-600
            ">
              <FiZap size={14} />
              Get started today
            </div>

            <h1 className="
              font-display text-4xl
              tracking-tight text-slate-950 sm:text-5xl
            ">
              CREATE ACCOUNT
            </h1>

            <p className="mt-3 text-sm text-slate-500">
              Enter your details to join the EMS Kenya network.
            </p>
          </div>

          {/* Registration form */}

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >

            <fieldset
              disabled={loading}
              className="space-y-5 disabled:opacity-80"
            >

              {/* First and last name */}

              <div className="
                grid grid-cols-1 gap-4 sm:grid-cols-2
              ">
                {[
                  {
                    name: 'firstName',
                    label: 'First Name',
                    autoComplete: 'given-name',
                  },
                  {
                    name: 'lastName',
                    label: 'Last Name',
                    autoComplete: 'family-name',
                  },
                ].map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="
                        mb-2 block text-sm
                        font-bold text-slate-800
                      "
                    >
                      {field.label}
                    </label>

                    <div className="relative">
                      <FiUser className="
                        absolute left-4 top-1/2
                        -translate-y-1/2 text-slate-400
                      " />

                      <input
                        id={field.name}
                        type="text"
                        placeholder={`Enter your ${field.label.toLowerCase()}`}
                        autoComplete={field.autoComplete}
                        aria-invalid={Boolean(errors[field.name])}
                        {...register(field.name, {
                          required: `${field.label} is required`,
                          minLength: {
                            value: 2,
                            message: `${field.label} must contain at least 2 characters`,
                          },
                          validate: (value) =>
                            value.trim().length >= 2 ||
                            `${field.label} cannot contain only spaces`,
                        })}
                        className={inputClass(
                          errors[field.name],
                          'pl-11 pr-4'
                        )}
                      />
                    </div>

                    {errors[field.name] && (
                      <p
                        role="alert"
                        className="mt-1.5 text-xs text-red-600"
                      >
                        {errors[field.name].message}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Email */}

              <div>
                <label
                  htmlFor="email"
                  className="
                    mb-2 block text-sm
                    font-bold text-slate-800
                  "
                >
                  Email Address
                </label>

                <div className="relative">
                  <FiMail className="
                    absolute left-4 top-1/2
                    -translate-y-1/2 text-slate-400
                  " />

                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.email)}
                    {...register('email', {
                      required: 'Email address is required',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Enter a valid email address',
                      },
                      setValueAs: (value) =>
                        value.trim().toLowerCase(),
                    })}
                    className={inputClass(
                      errors.email,
                      'pl-11 pr-4'
                    )}
                  />
                </div>

                {errors.email && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-red-600"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Phone */}

              <div>
                <label
                  htmlFor="phone"
                  className="
                    mb-2 block text-sm
                    font-bold text-slate-800
                  "
                >
                  Phone Number
                </label>

                <div className="relative">
                  <FiPhone className="
                    absolute left-4 top-1/2
                    -translate-y-1/2 text-slate-400
                  " />

                  <input
                    id="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.phone)}
                    {...register('phone', {
                      required: 'Phone number is required',
                      validate: validateKenyanPhone,
                    })}
                    className={inputClass(
                      errors.phone,
                      'pl-11 pr-4'
                    )}
                  />
                </div>

                {errors.phone && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-red-600"
                  >
                    {errors.phone.message}
                  </p>
                )}

                <p className="mt-1.5 text-xs text-slate-400">
                  Kenyan mobile numbers are supported.
                </p>
              </div>

              {/* County */}

              <div className="relative">
                <label
                  htmlFor="county-search"
                  className="
                    mb-2 block text-sm
                    font-bold text-slate-800
                  "
                >
                  County
                </label>

                <div className="relative">
                  <FiMapPin className="
                    absolute left-4 top-1/2
                    -translate-y-1/2 text-slate-400
                  " />

                  <input
                    id="county-search"
                    type="text"
                    value={
                      showCountyList
                        ? countySearch
                        : selectedCounty
                    }
                    placeholder="Search or select your county"
                    autoComplete="off"
                    onFocus={() => {
                      setCountySearch('');
                      setShowCountyList(true);
                    }}
                    onChange={(event) =>
                      handleCountyInput(event.target.value)
                    }
                    className={inputClass(
                      errors.address?.county,
                      'pl-11 pr-11'
                    )}
                    role="combobox"
                    aria-expanded={showCountyList}
                    aria-controls="county-options"
                    aria-autocomplete="list"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setShowCountyList((previous) => !previous);
                      setCountySearch('');
                    }}
                    className="
                      absolute right-4 top-1/2
                      -translate-y-1/2
                      text-slate-400 hover:text-slate-700
                    "
                    aria-label="Toggle county list"
                  >
                    {showCountyList ? <FiX /> : <FiSearch />}
                  </button>
                </div>

                {showCountyList && (
                  <div
                    id="county-options"
                    className="
                      absolute z-30 mt-2 max-h-52
                      w-full overflow-y-auto
                      rounded-xl border border-slate-200
                      bg-white p-2 shadow-xl
                    "
                    role="listbox"
                  >
                    {filteredCounties.length > 0 ? (
                      filteredCounties.map((county) => (
                        <button
                          type="button"
                          key={county}
                          role="option"
                          aria-selected={selectedCounty === county}
                          onClick={() => selectCounty(county)}
                          className="
                            flex w-full items-center
                            justify-between rounded-lg
                            px-3 py-2.5 text-left
                            text-sm text-slate-700
                            transition-colors
                            hover:bg-red-50 hover:text-red-700
                          "
                        >
                          {county}

                          {selectedCounty === county && (
                            <FiCheck className="text-red-600" />
                          )}
                        </button>
                      ))
                    ) : (
                      <p className="
                        p-4 text-center text-xs text-slate-500
                      ">
                        No counties found.
                      </p>
                    )}
                  </div>
                )}

                {errors.address?.county && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs text-red-600"
                  >
                    {errors.address.county.message}
                  </p>
                )}
              </div>

              {/* Account role */}

              <div>
                <label className="
                  mb-3 block text-sm font-bold text-slate-800
                ">
                  Choose Your Account Type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {ROLES.map(({
                    value,
                    label,
                    description,
                    Icon,
                  }) => {
                    const active = selectedRole === value;

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setSelectedRole(value);
                          clearErrors('role');
                        }}
                        aria-pressed={active}
                        disabled={loading}
                        className={`
                          relative flex flex-col
                          items-center rounded-2xl
                          border p-4 text-center
                          transition-all duration-200
                          focus-visible:outline-none
                          focus-visible:ring-2
                          focus-visible:ring-red-500
                          ${
                            active
                              ? 'border-red-500 bg-red-50 shadow-md shadow-red-100'
                              : 'border-slate-200 bg-white hover:border-red-200 hover:bg-red-50/30'
                          }
                        `}
                      >
                        {active && (
                          <span className="
                            absolute right-3 top-3
                            flex h-5 w-5 items-center
                            justify-center rounded-full
                            bg-red-600 text-white
                          ">
                            <FiCheck size={12} />
                          </span>
                        )}

                        <Icon
                          size={24}
                          className={
                            active
                              ? 'text-red-600'
                              : 'text-slate-400'
                          }
                        />

                        <span className="
                          mt-3 text-xs font-extrabold
                          uppercase tracking-wider text-slate-900
                        ">
                          {label}
                        </span>

                        <span className="
                          mt-1 text-xs leading-relaxed text-slate-500
                        ">
                          {description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {!selectedRole && (
                  <p className="mt-2 text-xs text-slate-400">
                    Select an account type to continue.
                  </p>
                )}

                {selectedRole === 'emt' && (
                  <div className="
                    mt-3 flex gap-2 rounded-xl
                    border border-blue-100 bg-blue-50 p-3
                  ">
                    <FiShield className="
                      mt-0.5 shrink-0 text-blue-600
                    " />

                    <p className="
                      text-xs leading-relaxed text-blue-700
                    ">
                      EMT accounts may require additional verification
                      and administrative approval before accessing
                      emergency response operations.
                    </p>
                  </div>
                )}
              </div>

              {/* Password */}

              <div>
                <label
                  htmlFor="password"
                  className="
                    mb-2 block text-sm
                    font-bold text-slate-800
                  "
                >
                  Password
                </label>

                <div className="relative">
                  <FiLock className="
                    absolute left-4 top-1/2
                    -translate-y-1/2 text-slate-400
                  " />

                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password', {
                      required: 'Password is required',
                      validate: (value) =>
                        PASSWORD_RULES.every((rule) =>
                          rule.test(value)
                        ) ||
                        'Please meet all password requirements',
                    })}
                    className={inputClass(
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
                      -translate-y-1/2
                      text-slate-400 hover:text-slate-800
                    "
                  >
                    {showPass ? (
                      <FiEyeOff size={17} />
                    ) : (
                      <FiEye size={17} />
                    )}
                  </button>
                </div>

                {/* Password strength */}

                {password && (
                  <div className="mt-3 space-y-3">
                    <div className="
                      flex items-center justify-between
                    ">
                      <span className="
                        text-xs font-semibold text-slate-500
                      ">
                        Password strength
                      </span>

                      <span className={`
                        text-xs font-bold
                        ${
                          passwordStrength.score <= 2
                            ? 'text-red-600'
                            : passwordStrength.score <= 3
                              ? 'text-amber-600'
                              : 'text-green-600'
                        }
                      `}>
                        {passwordStrength.label}
                      </span>
                    </div>

                    <div className="
                      h-1.5 overflow-hidden rounded-full bg-slate-100
                    ">
                      <div
                        className={`
                          h-full rounded-full
                          transition-all duration-300
                          ${
                            passwordStrength.score <= 2
                              ? 'bg-red-500'
                              : passwordStrength.score <= 3
                                ? 'bg-amber-500'
                                : 'bg-green-500'
                          }
                        `}
                        style={{
                          width: `${passwordStrength.percentage}%`,
                        }}
                      />
                    </div>

                    <div className="
                      grid grid-cols-1 gap-2 sm:grid-cols-2
                    ">
                      {PASSWORD_RULES.map((rule) => {
                        const passed = rule.test(password);

                        return (
                          <div
                            key={rule.label}
                            className={`
                              flex items-center gap-2 text-xs
                              ${
                                passed
                                  ? 'text-green-600'
                                  : 'text-slate-400'
                              }
                            `}
                          >
                            {passed ? (
                              <FiCheckCircle size={13} />
                            ) : (
                              <FiAlertCircle size={13} />
                            )}

                            {rule.label}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {errors.password && (
                  <p
                    role="alert"
                    className="mt-2 text-xs text-red-600"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Confirm password */}

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="
                    mb-2 block text-sm
                    font-bold text-slate-800
                  "
                >
                  Confirm Password
                </label>

                <div className="relative">
                  <FiLock className="
                    absolute left-4 top-1/2
                    -translate-y-1/2 text-slate-400
                  " />

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPass ? 'text' : 'password'
                    }
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirmPassword)}
                    {...register('confirmPassword', {
                      required: 'Please confirm your password',
                      validate: (value) =>
                        value === password ||
                        'Passwords do not match',
                    })}
                    className={inputClass(
                      errors.confirmPassword,
                      'pl-11 pr-12'
                    )}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPass((previous) => !previous)
                    }
                    aria-label={
                      showConfirmPass
                        ? 'Hide password'
                        : 'Show password'
                    }
                    aria-pressed={showConfirmPass}
                    className="
                      absolute right-4 top-1/2
                      -translate-y-1/2
                      text-slate-400 hover:text-slate-800
                    "
                  >
                    {showConfirmPass ? (
                      <FiEyeOff size={17} />
                    ) : (
                      <FiEye size={17} />
                    )}
                  </button>
                </div>

                {confirmPassword && (
                  <p className={`
                    mt-2 flex items-center gap-2 text-xs
                    ${
                      password === confirmPassword
                        ? 'text-green-600'
                        : 'text-red-500'
                    }
                  `}>
                    {password === confirmPassword ? (
                      <FiCheckCircle />
                    ) : (
                      <FiAlertCircle />
                    )}

                    {password === confirmPassword
                      ? 'Passwords match'
                      : 'Passwords do not match'}
                  </p>
                )}

                {errors.confirmPassword && (
                  <p
                    role="alert"
                    className="mt-2 text-xs text-red-600"
                  >
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

            </fieldset>

            {/* Privacy notice */}

            <div className="
              flex items-start gap-3 rounded-xl
              border border-slate-200 bg-slate-50 p-4
            ">
              <FiShield className="
                mt-0.5 shrink-0 text-green-600
              " />

              <p className="
                text-xs leading-relaxed text-slate-500
              ">
                Your information is handled in accordance with our{' '}
                <Link
                  to="/privacy"
                  className="font-bold text-red-600 hover:underline"
                >
                  Privacy Policy
                </Link>
                . By creating an account, you acknowledge that you
                have read our privacy practices and agree to our{' '}
                <Link
                  to="/terms"
                  className="font-bold text-red-600 hover:underline"
                >
                  Terms of Service
                </Link>
                .
              </p>
            </div>

            {/* Submit */}

            <button
              type="submit"
              disabled={loading}
              className="
                flex w-full items-center
                justify-center gap-3 rounded-xl
                bg-red-600 px-5 py-4
                text-sm font-bold text-white
                shadow-lg shadow-red-600/20
                transition-all duration-200
                hover:-translate-y-0.5 hover:bg-red-700
                hover:shadow-xl hover:shadow-red-600/20
                focus:outline-none focus:ring-4
                focus:ring-red-500/20
                disabled:cursor-not-allowed
                disabled:opacity-60
                disabled:hover:translate-y-0
              "
            >
              {loading ? (
                <>
                  <Loader size="sm" />
                  Creating your account...
                </>
              ) : (
                <>
                  Create Account
                  <FiArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Login link */}

          <div className="
            mt-8 border-t border-slate-100
            pt-7 text-center
          ">
            <p className="text-sm text-slate-500">
              Already have an account?{' '}

              <Link
                to="/login"
                className="
                  font-bold text-red-600
                  transition-colors hover:text-red-700
                "
              >
                Sign in
              </Link>
            </p>
          </div>

          {/* Footer */}

          <p className="
            mt-8 text-center text-xs
            leading-relaxed text-slate-400
          ">
            © {new Date().getFullYear()} EMS Kenya.
            <br />
            Emergency Medical Response Network.
          </p>
        </div>
      </main>
    </div>
  );
}