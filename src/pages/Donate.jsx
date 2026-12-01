import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  FiHeart,
  FiArrowLeft,
  FiCheckCircle,
  FiShield,
  FiCreditCard,
  FiSmartphone,
  FiUser,
  FiMail,
  FiPhone,
  FiLoader,
  FiAlertCircle,
  FiInfo,
  FiCopy,
  FiCheck,
  FiPrinter,
  FiRefreshCw,
  FiX,
  FiWifiOff,
  FiClock,
  FiArrowRight,
  FiLock,
  FiCalendar,
  FiHash,
} from "react-icons/fi";

import {
  FaMobileAlt,
  FaAmbulance,
  FaFirstAid,
  FaUsers,
  FaHandHoldingHeart,
} from "react-icons/fa";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const MPESA_DETAILS = {
  paybill: "522522",
  account: "1296571637",
};

const MPESA_SENDMONEY = {
  number: "0757751980",
};

const KCB_DETAILS = {
  bank: "KCB Bank",
  accountName: "ROLEX",
  accountNumber: "1296571637",
};

const AIRTEL_DETAILS = {
  name: "Airtel Money",
  instructions:
    "Enter your Airtel Money number and follow the payment instructions.",
};

const PAYMENT_METHODS = {
  mpesa: {
    name: "M-PESA",
    description: "STK Push to your phone",
    endpoint: "/donations/mpesa/stkpush",
    icon: FaMobileAlt,
    accent: "text-green-700 bg-green-100",
    border: "border-green-500",
  },

  kcb: {
    name: "KCB",
    description: "KCB payment",
    endpoint: "/donations/kcb",
    icon: FiCreditCard,
    accent: "text-blue-700 bg-blue-100",
    border: "border-blue-500",
  },

  airtel: {
    name: "Airtel Money",
    description: "Mobile payment",
    endpoint: "/donations/airtel",
    icon: FiSmartphone,
    accent: "text-red-700 bg-red-100",
    border: "border-red-500",
  },
};

const PURPOSES = [
  {
    id: "Ambulance",
    icon: FaAmbulance,
    hint: "Vehicles and equipment",
  },
  {
    id: "Emergency Response",
    icon: FaFirstAid,
    hint: "Rapid response and care",
  },
  {
    id: "Community EMT",
    icon: FaUsers,
    hint: "Train and support EMTs",
  },
  {
    id: "General Support",
    icon: FaHandHoldingHeart,
    hint: "Where it is needed most",
  },
];

const PRESET_AMOUNTS = [100, 500, 1000, 5000];

const MIN_AMOUNT = 10;
const MAX_AMOUNT = 250000;

const PHONE_REGEX = /^(?:\+254|254|0)(?:7|1)\d{8}$/;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const REQUEST_TIMEOUT = 30000;
const STORAGE_KEY = "ems_pending_donation";
const RESUME_WINDOW = 10 * 60 * 1000;
const MAX_POLL_ATTEMPTS = 40;
const POLL_INTERVAL = 3000;

const formatKes = (value) =>
  `KSh ${Number(value || 0).toLocaleString("en-KE", {
    maximumFractionDigits: 0,
  })}`;

const normalizePhone = (value) =>
  String(value || "").replace(/\s+/g, "");

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getDonationReference = (donation) =>
  donation?.mpesaReceiptNumber ||
  donation?.reference ||
  donation?.paymentReference ||
  donation?.transactionReference ||
  donation?.checkoutRequestId ||
  donation?.id ||
  donation?._id ||
  "Pending confirmation";

const isFinalStatus = (status) =>
  ["completed", "cancelled", "failed"].includes(
    String(status || "").toLowerCase()
  );

const savePending = (value) => {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...value,
        at: Date.now(),
      })
    );
  } catch {

  }
};

const clearPending = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {

  }
};

const readPending = () => {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) || "null"
    );

    if (
      saved?.checkoutId &&
      saved?.at &&
      Date.now() - saved.at < RESUME_WINDOW
    ) {
      return saved;
    }
  } catch {

  }

  clearPending();
  return null;
};

const inputClass =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-[15px] text-slate-900 " +
  "placeholder:text-slate-500 outline-none transition " +
  "focus:border-red-700 focus:ring-4 focus:ring-red-100 " +
  "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

function Styles() {
  return (
    <style>{`
      .donate-root {
        font-family: 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
        color-scheme: light;
        color: #0f172a;
      }

      .donate-root .donate-heading {
        letter-spacing: -0.025em;
      }

      .donate-root input[type=number]::-webkit-outer-spin-button,
      .donate-root input[type=number]::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }

      .donate-root input[type=number] {
        -moz-appearance: textfield;
      }

      .donate-root input,
      .donate-root select,
      .donate-root button {
        font-family: inherit;
      }

      .donate-root input:not([type=checkbox]),
      .donate-root select {
        color: #0f172a !important;
        -webkit-text-fill-color: #0f172a !important;
        background-color: #fff !important;
        opacity: 1 !important;
        caret-color: #b91c1c;
      }

      .donate-root input:disabled {
        color: #475569 !important;
        -webkit-text-fill-color: #475569 !important;
        background-color: #f1f5f9 !important;
      }

      .donate-root input::placeholder {
        color: #64748b !important;
        -webkit-text-fill-color: #64748b !important;
        opacity: 1 !important;
      }

      .donate-root input:-webkit-autofill {
        -webkit-text-fill-color: #0f172a !important;
        box-shadow: 0 0 0 1000px #fff inset !important;
      }

      @media print {
        .no-print {
          display: none !important;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .donate-root *,
        .donate-root *::before,
        .donate-root *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
      }
    `}</style>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  error,
  hint,
  required,
  children,
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-slate-900"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-600">*</span>
        )}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            size={17}
          />
        )}

        {children}
      </div>

      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-red-700">
          <FiAlertCircle size={13} />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Step({ n, title, sub }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
        {n}
      </span>

      <div>
        <h3 className="donate-heading text-lg font-bold leading-tight text-slate-900">
          {title}
        </h3>

        {sub && (
          <p className="mt-0.5 text-sm text-slate-600">
            {sub}
          </p>
        )}
      </div>
    </div>
  );
}

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));

      setCopied(true);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-600">
          {label}
        </p>

        <p className="truncate text-base font-bold tracking-wide text-slate-900">
          {value}
        </p>
      </div>

      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="flex h-9 flex-none items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-700"
      >
        {copied ? (
          <FiCheck size={14} className="text-green-700" />
        ) : (
          <FiCopy size={14} />
        )}

        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function Alert({ type = "error", children }) {
  const styles = {
    error: "border-red-300 bg-red-50 text-red-900",
    warning: "border-amber-300 bg-amber-50 text-amber-900",
    success: "border-green-300 bg-green-50 text-green-900",
    info: "border-blue-300 bg-blue-50 text-blue-900",
  };

  const Icon = type === "warning"
    ? FiAlertCircle
    : type === "success"
      ? FiCheckCircle
      : type === "info"
        ? FiInfo
        : FiAlertCircle;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border p-4 ${styles[type]}`}
    >
      <Icon size={18} className="mt-0.5 flex-none" />
      <div className="min-w-0 text-sm font-medium leading-relaxed">
        {children}
      </div>
    </div>
  );
}

export default function Donate() {

  const [amount, setAmount] = useState(500);
  const [customAmount, setCustomAmount] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("mpesa");
  const [purpose, setPurpose] = useState("Emergency Response");
  const [anonymous, setAnonymous] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [donation, setDonation] = useState(null);
  const [checkoutId, setCheckoutId] = useState("");

  const [checking, setChecking] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  const pollToken = useRef(0);
  const submitting = useRef(false);
  const pollingRef = useRef(false);
  const pollTimerRef = useRef(null);
  const requestControllerRef = useRef(null);

  const donationAmount =
    amount === "custom"
      ? Number(customAmount) || 0
      : Number(amount);

  const selectedPayment = PAYMENT_METHODS[paymentMethod];

  const isProcessing = status === "processing";
  const isWaiting = status === "waiting";
  const isSuccess = status === "success";
  const isLocked = isProcessing || isWaiting;

  const errors = useMemo(() => {
    const validation = {};
    const phone = normalizePhone(formData.phone);

    if (
      !Number.isFinite(donationAmount) ||
      donationAmount < MIN_AMOUNT
    ) {
      validation.amount =
        `Enter a donation amount of at least ${formatKes(MIN_AMOUNT)}.`;
    } else if (!Number.isInteger(donationAmount)) {
      validation.amount =
        "Enter a whole number of shillings.";
    } else if (donationAmount > MAX_AMOUNT) {
      validation.amount =
        `The maximum online donation is ${formatKes(MAX_AMOUNT)}.`;
    }

    if (!anonymous && !formData.name.trim()) {
      validation.name =
        "Enter your full name or choose anonymous donation.";
    } else if (!anonymous && formData.name.trim().length < 2) {
      validation.name =
        "Please enter a valid name.";
    }

    if (!formData.phone.trim()) {
      validation.phone =
        `Enter your ${selectedPayment.name} phone number.`;
    } else if (!PHONE_REGEX.test(phone)) {
      validation.phone =
        "Enter a valid Kenyan number, e.g. 0712345678.";
    }

    if (
      formData.email.trim() &&
      !EMAIL_REGEX.test(formData.email.trim())
    ) {
      validation.email =
        "Enter a valid email address.";
    }

    return validation;
  }, [
    donationAmount,
    anonymous,
    formData,
    selectedPayment.name,
  ]);

  const showError = (key) =>
    submitted || touched[key] ? errors[key] : undefined;

  const hasErrors = Object.keys(errors).length > 0;

  const stopPolling = useCallback(() => {
    pollToken.current += 1;

    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    pollingRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      stopPolling();

      if (requestControllerRef.current) {
        requestControllerRef.current.abort();
      }
    };
  }, [stopPolling]);

  useEffect(() => {
    if (!isWaiting) {
      setWaitSeconds(0);
      return undefined;
    }

    const timer = setInterval(() => {
      setWaitSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isWaiting]);

  const minutes = String(
    Math.floor(waitSeconds / 60)
  ).padStart(2, "0");

  const seconds = String(
    waitSeconds % 60
  ).padStart(2, "0");

  useEffect(() => {
    document.title = "Donate | EMS Kenya";

    setOnline(navigator.onLine);

    const handleOnline = () => {
      setOnline(true);
    };

    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const checkStatus = useCallback(async (requestId) => {
    if (!requestId) return false;

    try {
      const response = await fetch(
        `${API_BASE}/donations/status/${encodeURIComponent(requestId)}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success || !data.donation) {
        return false;
      }

      const currentDonation = data.donation;
      const currentStatus = String(
        currentDonation.status || ""
      ).toLowerCase();

      setDonation(currentDonation);

      if (currentStatus === "completed") {
        clearPending();
        setError("");
        setStatus("success");
        return true;
      }

      if (currentStatus === "cancelled") {
        clearPending();
        setError(
          "The payment was cancelled. You can start a new donation."
        );
        setStatus("error");
        return true;
      }

      if (currentStatus === "failed") {
        clearPending();
        setError(
          currentDonation.resultDescription ||
            "The payment was not completed. Please try again."
        );
        setStatus("error");
        return true;
      }
    } catch (pollError) {
      console.error("DONATION STATUS ERROR:", pollError);
    }

    return false;
  }, []);

  const pollMpesaStatus = useCallback(
    (requestId, initialAttempts = 0) => {
      if (!requestId) return;

      stopPolling();

      const token = pollToken.current;
      let attempts = initialAttempts;

      const tick = async () => {
        if (token !== pollToken.current) return;
        if (pollingRef.current) return;

        pollingRef.current = true;
        attempts += 1;

        const finished = await checkStatus(requestId);

        pollingRef.current = false;

        if (token !== pollToken.current || finished) {
          return;
        }

        if (attempts < MAX_POLL_ATTEMPTS) {
          pollTimerRef.current = setTimeout(
            tick,
            POLL_INTERVAL
          );
        } else {
          setError(
            "We are still waiting for payment confirmation. Check your M-PESA messages, then use Check now."
          );

          setStatus("waiting");
        }
      };

      tick();
    },
    [checkStatus, stopPolling]
  );

  const manualCheck = async () => {
    if (!checkoutId || checking) return;

    setChecking(true);

    try {
      const finished = await checkStatus(checkoutId);

      if (!finished && isWaiting) {
        setError(
          "Payment confirmation has not arrived yet. Please wait a little longer."
        );
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const saved = readPending();

    if (!saved) return;

    setPaymentMethod(
      PAYMENT_METHODS[saved.paymentMethod]
        ? saved.paymentMethod
        : "mpesa"
    );

    setPurpose(saved.purpose || "Emergency Response");
    setAnonymous(Boolean(saved.anonymous));

    setFormData((previous) => ({
      ...previous,
      name: saved.name || "",
    }));

    setAmount("custom");
    setCustomAmount(String(saved.amount || ""));
    setCheckoutId(saved.checkoutId);

    setError("");
    setStatus("waiting");

    pollMpesaStatus(saved.checkoutId);
  }, [pollMpesaStatus]);

  useEffect(() => {
    if (isSuccess) {
      document.getElementById("success-title")?.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [isSuccess]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    const cleanValue =
      name === "phone"
        ? value.replace(/[^\d+\s]/g, "")
        : value;

    setFormData((previous) => ({
      ...previous,
      [name]: cleanValue,
    }));

    if (error) setError("");
  };

  const markTouched = (key) => {
    setTouched((previous) => ({
      ...previous,
      [key]: true,
    }));
  };

  const selectAmount = (value) => {
    if (isLocked) return;

    setAmount(value);
    setCustomAmount("");
    setError("");
  };

  const selectPurpose = (value) => {
    if (isLocked) return;

    setPurpose(value);
    setError("");
  };

  const selectPayment = (value) => {
    if (isLocked || !PAYMENT_METHODS[value]) return;

    setPaymentMethod(value);
    setError("");
    setStatus("idle");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      submitting.current ||
      isProcessing ||
      isWaiting
    ) {
      return;
    }

    setSubmitted(true);

    const firstInvalid = [
      "amount",
      "name",
      "phone",
      "email",
    ].find((key) => errors[key]);

    if (firstInvalid) {
      setError(errors[firstInvalid]);

      const inputIds = {
        amount: "custom-amount",
        name: "name",
        phone: "phone",
        email: "email",
      };

      if (firstInvalid === "amount" && amount !== "custom") {
        document
          .getElementById("custom-amount-toggle")
          ?.focus();
      } else {
        document
          .getElementById(inputIds[firstInvalid])
          ?.focus();
      }

      return;
    }

    if (!online) {
      setError(
        "You appear to be offline. Reconnect before starting your donation."
      );
      return;
    }

    const method = PAYMENT_METHODS[paymentMethod];

    if (!method) {
      setError("Please select a valid payment method.");
      return;
    }

    submitting.current = true;

    setStatus("processing");
    setError("");
    setDonation(null);
    setCheckoutId("");

    stopPolling();

    const controller = new AbortController();
    requestControllerRef.current = controller;

    const timeout = setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT);

    try {
      const payload = {
        amount: donationAmount,
        phone: normalizePhone(formData.phone),
        name: anonymous ? "Anonymous" : formData.name.trim(),
        email: formData.email.trim(),
        purpose,
        paymentMethod,
        anonymous,
      };

      const response = await fetch(
        `${API_BASE}${method.endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            `Unable to initiate ${method.name} payment.`
        );
      }

      const createdDonation = data.donation || {
        id: data.donationId,
        amount: donationAmount,
        status: data.status || "processing",
        paymentMethod,
      };

      setDonation(createdDonation);

      if (data.checkoutRequestId) {
        setCheckoutId(data.checkoutRequestId);

        savePending({
          checkoutId: data.checkoutRequestId,
          amount: donationAmount,
          purpose,
          paymentMethod,
          anonymous,
          name: anonymous ? "" : formData.name,
        });

        setStatus("waiting");

        pollMpesaStatus(data.checkoutRequestId);
        return;
      }

      if (
        String(data.status || "").toLowerCase() === "completed" ||
        String(createdDonation.status || "").toLowerCase() === "completed"
      ) {
        clearPending();
        setStatus("success");
        return;
      }

      setStatus("waiting");

      setError(
        `${method.name} payment request was submitted. Follow the provider's payment instructions and wait for confirmation.`
      );
    } catch (submitError) {
      console.error("DONATION ERROR:", submitError);

      setError(
        submitError.name === "AbortError"
          ? "The request took too long. Check your payment status before trying again."
          : submitError instanceof TypeError
            ? "Cannot reach the server. Check your internet connection and try again."
            : submitError.message ||
              "Unable to start the payment. Please try again."
      );

      setStatus("error");
    } finally {
      clearTimeout(timeout);
      requestControllerRef.current = null;
      submitting.current = false;
    }
  };

  const resetDonation = () => {
    stopPolling();
    clearPending();

    if (requestControllerRef.current) {
      requestControllerRef.current.abort();
    }

    setAmount(500);
    setCustomAmount("");
    setPaymentMethod("mpesa");
    setPurpose("Emergency Response");
    setAnonymous(false);

    setStatus("idle");
    setError("");
    setDonation(null);
    setCheckoutId("");

    setTouched({});
    setSubmitted(false);

    setFormData({
      name: "",
      email: "",
      phone: "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelWaiting = () => {
    stopPolling();
    clearPending();

    setStatus("idle");
    setError("");
    setDonation(null);
    setCheckoutId("");
  };

  if (isSuccess) {
    const receiptReference = getDonationReference(donation);

    const receiptRows = [
      ["Amount", formatKes(donationAmount)],
      ["Purpose", purpose],
      ["Payment method", selectedPayment.name],
      ["Donor", anonymous ? "Anonymous" : formData.name],
      ["Transaction reference", receiptReference],
      [
        "Date",
        formatDate(donation?.createdAt || donation?.updatedAt || new Date()),
      ],
    ];

    return (
      <div className="donate-root min-h-screen bg-slate-50 px-4 py-14">
        <Styles />

        <div className="mx-auto max-w-xl">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl md:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <FiCheckCircle
                className="text-green-700"
                size={34}
              />
            </div>

            <h1
              id="success-title"
              tabIndex={-1}
              className="donate-heading mt-6 text-center text-3xl font-extrabold text-slate-900 outline-none"
            >
              Thank you for your donation!
            </h1>

            <p className="mt-3 text-center leading-relaxed text-slate-700">
              Your gift of{" "}
              <strong className="text-slate-900">
                {formatKes(donationAmount)}
              </strong>{" "}
              supports emergency medical response across Kenya.
            </p>

            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Payment status
              </p>

              <p className="mt-1 text-lg font-bold text-green-800">
                Successfully completed
              </p>
            </div>

            <dl className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50 px-5">
              {receiptRows.map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 py-3 text-sm"
                >
                  <dt className="text-slate-600">{label}</dt>

                  <dd className="max-w-[60%] break-words text-right font-semibold text-slate-900">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="no-print mt-8 grid gap-3 sm:grid-cols-2">
              <Link
                to="/"
                className="rounded-xl bg-red-700 px-5 py-3 text-center font-semibold text-white transition hover:bg-red-800"
              >
                Return home
              </Link>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                <FiPrinter size={16} />
                Print receipt
              </button>

              <button
                type="button"
                onClick={resetDonation}
                className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-900 transition hover:bg-slate-100 sm:col-span-2"
              >
                Make another donation
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="donate-root min-h-screen bg-slate-50 text-slate-900">
      <Styles />

      {/* ======================================================
          HERO
      ====================================================== */}

      <header className="bg-red-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-red-100 transition hover:text-white"
          >
            <FiArrowLeft size={16} />
            Back to EMS Kenya
          </Link>

          <div className="mt-8 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-300/30 bg-red-800/60 px-3 py-1.5 text-xs font-semibold text-red-100">
              <FiHeart size={13} />
              Support emergency medical care
            </span>

            <h1 className="donate-heading mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-white md:text-6xl">
              Fund faster emergency care across Kenya.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-red-50 md:text-lg">
              Your donation strengthens emergency response, supports
              community EMTs, and helps patients get critical care
              when every second counts.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium text-red-50">
            <span className="flex items-center gap-2">
              <FiShield size={17} />
              Secure payment
            </span>

            <span className="flex items-center gap-2">
              <FiSmartphone size={17} />
              M-PESA, KCB and Airtel Money
            </span>

            <span className="flex items-center gap-2">
              <FiHeart size={17} />
              Anonymous giving available
            </span>
          </div>
        </div>
      </header>

      {/* ======================================================
          MAIN
      ====================================================== */}

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        {!online && (
          <div className="mb-6">
            <Alert type="warning">
              <div className="flex items-center gap-2">
                <FiWifiOff size={16} />
                You are offline. Reconnect before submitting your donation.
              </div>
            </Alert>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">

          {/* ==================================================
              DONATION FORM
          ================================================== */}

          <form
            id="donate-form"
            onSubmit={handleSubmit}
            noValidate
            className="min-w-0 space-y-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
          >

            {/* ----------------------------------------------
                STEP 1: AMOUNT
            ---------------------------------------------- */}

            <section aria-labelledby="amount-heading">
              <Step
                n="1"
                title="Choose an amount"
                sub={`Minimum donation: ${formatKes(MIN_AMOUNT)}.`}
              />

              <h2 id="amount-heading" className="sr-only">
                Choose donation amount
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PRESET_AMOUNTS.map((value) => {
                  const selected = amount === value;

                  return (
                    <button
                      type="button"
                      key={value}
                      disabled={isLocked}
                      aria-pressed={selected}
                      onClick={() => selectAmount(value)}
                      className={`h-14 rounded-xl border-2 text-sm font-bold transition disabled:opacity-60 ${
                        selected
                          ? "border-red-700 bg-red-700 text-white"
                          : "border-slate-300 bg-white text-slate-900 hover:border-red-700"
                      }`}
                    >
                      {formatKes(value)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3">
                <button
                  id="custom-amount-toggle"
                  type="button"
                  disabled={isLocked}
                  aria-pressed={amount === "custom"}
                  onClick={() => {
                    setAmount("custom");
                    setError("");
                  }}
                  className={`h-12 w-full rounded-xl border-2 text-sm font-bold transition disabled:opacity-60 ${
                    amount === "custom"
                      ? "border-red-700 bg-red-50 text-red-800"
                      : "border-dashed border-slate-300 bg-white text-slate-900 hover:border-red-700"
                  }`}
                >
                  Enter a different amount
                </button>

                {amount === "custom" && (
                  <div className="mt-3">
                    <Field
                      id="custom-amount"
                      label="Custom donation amount"
                      error={showError("amount")}
                      hint={`Enter whole shillings, from ${formatKes(MIN_AMOUNT)} to ${formatKes(MAX_AMOUNT)}.`}
                      required
                    >
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-700">
                        KSh
                      </span>

                      <input
                        id="custom-amount"
                        type="number"
                        inputMode="numeric"
                        min={MIN_AMOUNT}
                        max={MAX_AMOUNT}
                        step="1"
                        disabled={isLocked}
                        value={customAmount}
                        onChange={(event) => {
                          setCustomAmount(event.target.value);
                          setError("");
                        }}
                        onBlur={() => markTouched("amount")}
                        placeholder="Enter amount"
                        aria-invalid={Boolean(showError("amount"))}
                        className={`${inputClass} pl-14`}
                      />
                    </Field>
                  </div>
                )}
              </div>
            </section>

            {/* ----------------------------------------------
                STEP 2: PURPOSE
            ---------------------------------------------- */}

            <section>
              <Step
                n="2"
                title="Where should it go?"
                sub="Choose the area you want to support."
              />

              <div
                className="mt-5 grid gap-3 sm:grid-cols-2"
                role="radiogroup"
                aria-label="Donation purpose"
              >
                {PURPOSES.map(({ id, icon: Icon, hint }) => {
                  const selected = purpose === id;

                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isLocked}
                      onClick={() => selectPurpose(id)}
                      className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition disabled:opacity-60 ${
                        selected
                          ? "border-red-700 bg-red-50"
                          : "border-slate-200 bg-white hover:border-red-400"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${
                          selected
                            ? "bg-red-700 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Icon size={18} />
                      </span>

                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-slate-900">
                          {id}
                        </span>

                        <span className="mt-0.5 block text-xs text-slate-600">
                          {hint}
                        </span>
                      </span>

                      {selected && (
                        <FiCheckCircle
                          size={17}
                          className="ml-auto flex-none text-red-700"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ----------------------------------------------
                STEP 3: DONOR DETAILS
            ---------------------------------------------- */}

            <section>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <Step
                  n="3"
                  title="Your details"
                  sub="Used for payment and receipt information."
                />

                <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-900">
                  <input
                    type="checkbox"
                    checked={anonymous}
                    disabled={isLocked}
                    onChange={(event) => {
                      setAnonymous(event.target.checked);
                      setError("");
                    }}
                    className="h-4 w-4 accent-red-700"
                  />

                  Donate anonymously
                </label>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Field
                  id="name"
                  label="Full name"
                  icon={FiUser}
                  error={showError("name")}
                  required={!anonymous}
                >
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={anonymous ? "" : formData.name}
                    onChange={handleChange}
                    onBlur={() => markTouched("name")}
                    disabled={anonymous || isLocked}
                    placeholder={
                      anonymous ? "Anonymous donor" : "Enter your full name"
                    }
                    aria-invalid={Boolean(showError("name"))}
                    className={`${inputClass} pl-11`}
                  />
                </Field>

                <Field
                  id="email"
                  label="Email address"
                  icon={FiMail}
                  error={showError("email")}
                  hint="Optional. Used for correspondence if provided."
                >
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={120}
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={() => markTouched("email")}
                    disabled={isLocked}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(showError("email"))}
                    className={`${inputClass} pl-11`}
                  />
                </Field>

                <div className="md:col-span-2">
                  <Field
                    id="phone"
                    label={`${selectedPayment.name} phone number`}
                    icon={FiPhone}
                    error={showError("phone")}
                    hint="Accepted formats: 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX or +2547XXXXXXXX."
                    required
                  >
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={16}
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={() => markTouched("phone")}
                      disabled={isLocked}
                      placeholder="0712 345 678"
                      aria-invalid={Boolean(showError("phone"))}
                      className={`${inputClass} pl-11`}
                    />
                  </Field>
                </div>
              </div>
            </section>

            {/* ----------------------------------------------
                STEP 4: PAYMENT METHOD
            ---------------------------------------------- */}

            <section>
              <Step
                n="4"
                title="Choose payment method"
                sub="Select how you want to make your contribution."
              />

              <div
                className="mt-5 grid gap-3 md:grid-cols-3"
                role="radiogroup"
                aria-label="Payment method"
              >
                {Object.entries(PAYMENT_METHODS).map(([key, method]) => {
                  const selected = paymentMethod === key;
                  const Icon = method.icon;

                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isLocked}
                      onClick={() => selectPayment(key)}
                      className={`rounded-xl border-2 p-4 text-left transition disabled:opacity-60 ${
                        selected
                          ? `${method.border} bg-red-50`
                          : "border-slate-200 bg-white hover:border-red-400"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-lg ${method.accent}`}
                      >
                        <Icon size={20} />
                      </span>

                      <span className="mt-3 block text-sm font-bold text-slate-900">
                        {method.name}
                      </span>

                      <span className="mt-0.5 block text-xs text-slate-600">
                        {method.description}
                      </span>

                      {selected && (
                        <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-red-700">
                          <FiCheckCircle size={12} />
                          Selected
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* PAYMENT INSTRUCTIONS */}

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-start gap-3">
                  <FiInfo
                    className="mt-0.5 flex-none text-red-700"
                    size={19}
                  />

                  <div className="min-w-0 flex-1">
                    {paymentMethod === "mpesa" && (
                      <>
                        <h4 className="text-sm font-bold text-slate-900">
                          M-PESA payment instructions
                        </h4>

                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          Press Donate and an M-PESA prompt should appear on
                          your phone. Enter your M-PESA PIN to authorize the
                          transaction.
                        </p>

                        <p className="mt-2 text-xs text-slate-600">
                          You can also use the following manual payment details.
                          Confirm your payment before leaving this page.
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <CopyRow
                            label="PayBill"
                            value={MPESA_DETAILS.paybill}
                          />

                          <CopyRow
                            label="Account number"
                            value={MPESA_DETAILS.account}
                          />

                          <CopyRow
                            label="Send Money"
                            value={MPESA_SENDMONEY.number}
                          />
                        </div>
                      </>
                    )}

                    {paymentMethod === "kcb" && (
                      <>
                        <h4 className="text-sm font-bold text-slate-900">
                          KCB payment instructions
                        </h4>

                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          Submit your payment request and follow the KCB
                          payment instructions.
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <CopyRow
                            label="Bank"
                            value={KCB_DETAILS.bank}
                          />

                          <CopyRow
                            label="Account name"
                            value={KCB_DETAILS.accountName}
                          />

                          <CopyRow
                            label="Account number"
                            value={KCB_DETAILS.accountNumber}
                          />
                        </div>
                      </>
                    )}

                    {paymentMethod === "airtel" && (
                      <>
                        <h4 className="text-sm font-bold text-slate-900">
                          Airtel Money instructions
                        </h4>

                        <p className="mt-1 text-sm leading-relaxed text-slate-700">
                          {AIRTEL_DETAILS.instructions}
                        </p>

                        <p className="mt-2 text-xs text-slate-600">
                          Use the phone number entered above and follow the
                          payment instructions sent by your provider.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* ----------------------------------------------
                VALIDATION SUMMARY
            ---------------------------------------------- */}

            {submitted && hasErrors && (
              <Alert type="error">
                Please correct the highlighted fields before submitting
                your donation.
              </Alert>
            )}
          </form>

          {/* ==================================================
              DONATION SUMMARY
          ================================================== */}

          <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <h2 className="donate-heading text-xl font-extrabold text-slate-900">
                  Your donation
                </h2>

                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-700">
                  <FiHeart size={18} />
                </span>
              </div>

              <p className="donate-heading mt-5 break-words text-4xl font-extrabold text-red-700">
                {formatKes(donationAmount)}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Your contribution
              </p>

              <div className="my-5 h-px bg-slate-200" />

              <dl className="divide-y divide-slate-200 text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Purpose</dt>
                  <dd className="text-right font-semibold text-slate-900">
                    {purpose}
                  </dd>
                </div>

                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Payment</dt>
                  <dd className="text-right font-semibold text-slate-900">
                    {selectedPayment.name}
                  </dd>
                </div>

                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-slate-600">Donor</dt>
                  <dd className="max-w-[60%] break-words text-right font-semibold text-slate-900">
                    {anonymous
                      ? "Anonymous"
                      : formData.name.trim() || "Not entered"}
                  </dd>
                </div>
              </dl>

              {/* PAYMENT STATUS */}

              <div
                aria-live="polite"
                aria-atomic="true"
                className="mt-5 space-y-3"
              >
                {error && (
                  <Alert type="error">
                    {error}
                  </Alert>
                )}

                {isWaiting && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="flex items-start gap-3">
                      <FiLoader
                        className="mt-0.5 flex-none animate-spin text-amber-700"
                        size={18}
                      />

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          Waiting for payment confirmation
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-slate-700">
                          {paymentMethod === "mpesa"
                            ? "Check your phone and enter your M-PESA PIN. We are waiting for payment confirmation."
                            : `Complete your ${selectedPayment.name} payment and wait for confirmation.`}
                        </p>

                        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold tabular-nums text-slate-800">
                          <FiClock size={13} />
                          Waiting {minutes}:{seconds}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {checkoutId && (
                        <button
                          type="button"
                          onClick={manualCheck}
                          disabled={checking}
                          className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                        >
                          <FiRefreshCw
                            size={13}
                            className={checking ? "animate-spin" : ""}
                          />

                          {checking ? "Checking..." : "Check now"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={cancelWaiting}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-400 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-100"
                      >
                        <FiX size={13} />
                        Cancel and edit
                      </button>
                    </div>
                  </div>
                )}

                {isProcessing && (
                  <Alert type="info">
                    <div className="flex items-center gap-2">
                      <FiLoader size={15} className="animate-spin" />
                      Sending your payment request. Please wait...
                    </div>
                  </Alert>
                )}
              </div>

              {/* SUBMIT */}

              <button
                type="submit"
                form="donate-form"
                disabled={isLocked || !online}
                className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-700 text-sm font-bold text-white shadow-sm transition hover:bg-red-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-red-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <FiLoader size={17} className="animate-spin" />
                    Sending request...
                  </>
                ) : isWaiting ? (
                  <>
                    <FiLoader size={17} className="animate-spin" />
                    Waiting for payment...
                  </>
                ) : (
                  <>
                    <FiHeart size={17} />
                    Donate {formatKes(donationAmount)}
                  </>
                )}
              </button>

              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                <FiShield
                  className="mt-0.5 flex-none text-slate-700"
                  size={14}
                />

                Your payment information is submitted to the EMS Kenya
                payment service for processing.
              </p>

              <div className="mt-5 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-[10px] font-medium text-slate-500">
                <FiLock size={12} />
                Secure payment request
              </div>
            </div>

            {/* IMPACT CARD */}

            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-5">
              <div className="flex items-center gap-2">
                <FiHeart className="text-red-700" size={17} />

                <h3 className="text-sm font-bold text-slate-900">
                  Your generosity matters
                </h3>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-700">
                Every contribution helps strengthen emergency response,
                support trained responders and improve access to critical
                medical care.
              </p>
            </div>
          </aside>
        </div>
      </main>

      {/* ======================================================
          MOBILE DONATION BAR
      ====================================================== */}

      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-slate-500">
              Donation amount
            </p>

            <p className="truncate text-lg font-extrabold text-red-700">
              {formatKes(donationAmount)}
            </p>
          </div>

          <button
            type="submit"
            form="donate-form"
            disabled={isLocked || !online}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLocked ? (
              <FiLoader size={17} className="animate-spin" />
            ) : (
              <FiHeart size={17} />
            )}

            {isProcessing
              ? "Sending..."
              : isWaiting
                ? "Waiting..."
                : "Donate now"}
          </button>
        </div>
      </div>

      {/* ======================================================
          FOOTER
      ====================================================== */}

      <footer className="border-t border-slate-200 bg-white pb-20 lg:pb-0">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center">
          <FiHeart
            className="mx-auto text-red-700"
            size={26}
          />

          <h2 className="donate-heading mt-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
            Every second saves a life.
          </h2>

          <p className="mx-auto mt-3 max-w-xl leading-relaxed text-slate-700">
            Thank you for standing with EMS Kenya. Together we can
            make emergency medical care faster and more accessible
            for communities across Kenya.
          </p>

          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:text-red-800"
          >
            Return to home
            <FiArrowRight size={15} />
          </Link>
        </div>
      </footer>
    </div>
  );
}