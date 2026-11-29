import { useEffect, useMemo, useRef, useState } from "react";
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
} from "react-icons/fi";

import {
  FaMobileAlt,
  FaAmbulance,
  FaFirstAid,
  FaUsers,
  FaHandHoldingHeart,
} from "react-icons/fa";

/* ------------------------------------------------------------------ */
/* CONFIG (API endpoints are unchanged)                                */
/* ------------------------------------------------------------------ */

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const MPESA_DETAILS = { paybill: "522522", account: "1296571637" };
const MPESA_SENDMONEY = { SendMoney: "0757751980" };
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
  },
  kcb: {
    name: "KCB",
    description: "KCB payment",
    endpoint: "/donations/kcb",
    icon: FiCreditCard,
    accent: "text-blue-700 bg-blue-100",
  },
  airtel: {
    name: "Airtel Money",
    description: "Mobile payment",
    endpoint: "/donations/airtel",
    icon: FiSmartphone,
    accent: "text-red-700 bg-red-100",
  },
};

const PURPOSES = [
  { id: "Ambulance", icon: FaAmbulance, hint: "Vehicles and equipment" },
  { id: "Emergency Response", icon: FaFirstAid, hint: "Rapid response and care" },
  { id: "Community EMT", icon: FaUsers, hint: "Train and support EMTs" },
  { id: "General Support", icon: FaHandHoldingHeart, hint: "Where it is needed most" },
];

const PRESET_AMOUNTS = [100, 500, 1000, 5000];
const PHONE_REGEX = /^(?:\+254|254|0)(?:7|1)\d{8}$/;
const MAX_AMOUNT = 250000; // adjust to your provider's per-transaction limit
const REQUEST_TIMEOUT = 30000;
const STORAGE_KEY = "ems_pending_donation";
const RESUME_WINDOW = 10 * 60 * 1000;
const MAX_POLL_ATTEMPTS = 40;
const POLL_INTERVAL = 3000;

const formatKes = (n) => `KSh ${Number(n || 0).toLocaleString()}`;

// Remember an in-flight payment so a page refresh can resume tracking it.
const savePending = (value) => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    /* storage unavailable */
  }
};
const clearPending = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
};
const readPending = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.checkoutId && Date.now() - saved.at < RESUME_WINDOW) return saved;
  } catch {
    /* ignore */
  }
  clearPending();
  return null;
};

/* ------------------------------------------------------------------ */
/* SMALL UI PIECES                                                     */
/* ------------------------------------------------------------------ */

const inputClass =
  "w-full h-12 rounded-xl border border-slate-300 bg-white px-4 text-[15px] text-slate-900 " +
  "placeholder:text-slate-500 caret-red-700 outline-none transition " +
  "focus:border-red-700 focus:ring-4 focus:ring-red-100 " +
  "disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed";

function Field({ id, label, icon: Icon, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-900 mb-1.5">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
            size={17}
          />
        )}
        {children}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-semibold text-red-700 flex items-center gap-1">
          <FiAlertCircle size={13} /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-600">{hint}</p>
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
        <h3 className="donate-heading text-lg font-bold text-slate-900 leading-tight">{title}</h3>
        {sub && <p className="text-sm text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-600">{label}</p>
        <p className="text-base font-bold text-slate-900 tracking-wide truncate">{value}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="flex h-9 flex-none items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-700"
      >
        {copied ? <FiCheck size={14} className="text-green-700" /> : <FiCopy size={14} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

const Styles = () => (
  <style>{`
    .donate-root{font-family:'DM Sans',system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color-scheme:light;color:#0f172a}
    .donate-root .donate-heading{letter-spacing:-0.02em}
    .donate-root input[type=number]::-webkit-outer-spin-button,.donate-root input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
    .donate-root input[type=number]{-moz-appearance:textfield}
    .donate-root input,.donate-root select,.donate-root button{font-family:inherit}
    .donate-root input:not([type=checkbox]),.donate-root select,.donate-root textarea{color:#0f172a!important;-webkit-text-fill-color:#0f172a!important;background-color:#fff!important;opacity:1!important;caret-color:#b91c1c}
    .donate-root input:disabled{color:#475569!important;-webkit-text-fill-color:#475569!important;background-color:#f1f5f9!important}
    .donate-root input::placeholder{color:#64748b!important;-webkit-text-fill-color:#64748b!important;opacity:1!important}
    .donate-root input:-webkit-autofill{-webkit-text-fill-color:#0f172a!important;box-shadow:0 0 0 1000px #fff inset!important}
    .donate-root header{background-color:#7f1d1d}
    .donate-root header h1,.donate-root header a,.donate-root header span{color:#fff!important}
    .donate-root header p{color:#fee2e2!important}
    @media print{.no-print{display:none!important}}
    @media (prefers-reduced-motion:reduce){.donate-root *{animation:none!important;transition:none!important}}
  `}</style>
);

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function Donate() {
  const [amount, setAmount] = useState(500);
  const [customAmount, setCustomAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("mpesa");
  const [purpose, setPurpose] = useState("Emergency Response");
  const [anonymous, setAnonymous] = useState(false);

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [donation, setDonation] = useState(null);
  const [checkoutId, setCheckoutId] = useState("");
  const [checking, setChecking] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const [formData, setFormData] = useState({ name: "", email: "", phone: "" });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const pollToken = useRef(0);
  const submitting = useRef(false);
  const [online, setOnline] = useState(true);

  const donationAmount =
    amount === "custom" ? Number(customAmount) || 0 : Number(amount);

  const selectedPayment = PAYMENT_METHODS[paymentMethod];
  const isProcessing = status === "processing";
  const isWaiting = status === "waiting";

  /* ---------- validation ---------- */

  const errors = useMemo(() => {
    const e = {};
    const phone = formData.phone.trim().replace(/\s+/g, "");

    if (!Number.isFinite(donationAmount) || donationAmount < 10) {
      e.amount = "Enter a donation amount of at least KSh 10.";
    } else if (!Number.isInteger(donationAmount)) {
      e.amount = "Enter a whole number of shillings.";
    } else if (donationAmount > MAX_AMOUNT) {
      e.amount = `The maximum online donation is ${formatKes(MAX_AMOUNT)}.`;
    }
    if (!anonymous && !formData.name.trim()) {
      e.name = "Enter your full name, or choose to donate anonymously.";
    }
    if (!formData.phone.trim()) {
      e.phone = `Enter your ${selectedPayment.name} phone number.`;
    } else if (!PHONE_REGEX.test(phone)) {
      e.phone = "Enter a valid number, for example 0712345678.";
    }
    if (formData.email.trim() && !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      e.email = "Enter a valid email address.";
    }
    return e;
  }, [donationAmount, anonymous, formData, selectedPayment.name]);

  const show = (key) => (submitted || touched[key] ? errors[key] : undefined);

  /* ---------- polling ---------- */

  const stopPolling = () => {
    pollToken.current += 1;
  };

  useEffect(() => stopPolling, []);

  useEffect(() => {
    if (!isWaiting) {
      setWaitSeconds(0);
      return undefined;
    }
    const timer = setInterval(() => setWaitSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

  // Returns true when the donation reached a final state.
  const checkStatus = async (checkoutRequestId) => {
    try {
      const response = await fetch(
        `${API_BASE}/donations/status/${encodeURIComponent(checkoutRequestId)}`
      );
      const data = await response.json();

      if (response.ok && data.success && data.donation) {
        setDonation(data.donation);

        if (data.donation.status === "completed") {
          clearPending();
          setError("");
          setStatus("success");
          return true;
        }
        if (data.donation.status === "cancelled") {
          clearPending();
          setError("The payment was cancelled. You can try again.");
          setStatus("error");
          return true;
        }
        if (data.donation.status === "failed") {
          clearPending();
          setError(
            data.donation.resultDescription ||
              "The payment was not completed. You can try again."
          );
          setStatus("error");
          return true;
        }
      }
    } catch (pollError) {
      console.error("M-PESA STATUS ERROR:", pollError);
    }
    return false;
  };

  const pollMpesaStatus = (checkoutRequestId) => {
    stopPolling();
    const token = pollToken.current;
    let attempts = 0;

    const tick = async () => {
      if (token !== pollToken.current) return;
      attempts += 1;

      const done = await checkStatus(checkoutRequestId);
      if (done || token !== pollToken.current) return;

      if (attempts < MAX_POLL_ATTEMPTS) {
        setTimeout(tick, POLL_INTERVAL);
      } else {
        setError(
          "We are still waiting for confirmation. Check your payment messages, then press Check now."
        );
        setStatus("waiting");
      }
    };

    tick();
  };

  const manualCheck = async () => {
    if (!checkoutId) return;
    setChecking(true);
    await checkStatus(checkoutId);
    setChecking(false);
  };

  // Resume tracking after a refresh while a payment is pending.
  useEffect(() => {
    const saved = readPending();
    if (!saved) return;
    setPaymentMethod(saved.paymentMethod || "mpesa");
    setPurpose(saved.purpose || "Emergency Response");
    setAnonymous(!!saved.anonymous);
    setFormData((prev) => ({ ...prev, name: saved.name || "" }));
    setAmount("custom");
    setCustomAmount(String(saved.amount));
    setCheckoutId(saved.checkoutId);
    setError("");
    setStatus("waiting");
    pollMpesaStatus(saved.checkoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = "Donate | EMS Kenya";
    setOnline(navigator.onLine);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    if (status === "success") {
      document.getElementById("success-title")?.focus();
      window.scrollTo({ top: 0 });
    }
  }, [status]);

  /* ---------- submit ---------- */

  const handleChange = (event) => {
    const { name, value } = event.target;
    const clean = name === "phone" ? value.replace(/[^\d+\s]/g, "") : value;
    setFormData((prev) => ({ ...prev, [name]: clean }));
    if (error) setError("");
  };

  const markTouched = (key) => setTouched((prev) => ({ ...prev, [key]: true }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting.current || isProcessing || isWaiting) return;

    setSubmitted(true);
    const firstKey = ["amount", "name", "phone", "email"].find((k) => errors[k]);
    if (firstKey) {
      setError(errors[firstKey]);
      const ids = { amount: "custom-amount", name: "name", phone: "phone", email: "email" };
      document.getElementById(ids[firstKey])?.focus();
      return;
    }
    if (!online) {
      setError("You appear to be offline. Reconnect and try again.");
      return;
    }
    submitting.current = true;

    setStatus("processing");
    setError("");
    setDonation(null);
    setCheckoutId("");
    stopPolling();

    try {
      const payload = {
        amount: donationAmount,
        phone: formData.phone,
        name: anonymous ? "Anonymous" : formData.name,
        email: formData.email,
        purpose,
        paymentMethod,
        anonymous,
      };

      const method = PAYMENT_METHODS[paymentMethod];
      if (!method) throw new Error("Unsupported payment method.");

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
      let response;
      try {
        response = await fetch(`${API_BASE}${method.endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || `Unable to initiate ${method.name} payment.`
        );
      }

      setDonation(
        data.donation || {
          id: data.donationId,
          amount: donationAmount,
          status: data.status || "processing",
          paymentMethod,
        }
      );

      if (data.checkoutRequestId) {
        setStatus("waiting");
        setCheckoutId(data.checkoutRequestId);
        savePending({
          checkoutId: data.checkoutRequestId,
          amount: donationAmount,
          purpose,
          paymentMethod,
          anonymous,
          name: anonymous ? "" : formData.name,
        });
        pollMpesaStatus(data.checkoutRequestId);
        return;
      }

      if (paymentMethod === "mpesa") {
        setStatus("waiting");
        setError(
          "M-PESA request was submitted, but we are waiting for confirmation."
        );
        return;
      }

      setStatus(data.status === "completed" ? "success" : "waiting");
    } catch (submitError) {
      console.error("DONATION ERROR:", submitError);
      setError(
        submitError.name === "AbortError"
          ? "The request took too long. Check your connection and try again."
          : submitError instanceof TypeError
          ? "Cannot reach the server. Check your connection and try again."
          : submitError.message || "Unable to start the payment. Please try again."
      );
      setStatus("error");
    } finally {
      submitting.current = false;
    }
  };

  /* ---------- helpers ---------- */

  const resetDonation = () => {
    stopPolling();
    clearPending();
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
    setFormData({ name: "", email: "", phone: "" });
  };

  const cancelWaiting = () => {
    stopPolling();
    clearPending();
    setStatus("idle");
    setError("");
  };

  const selectPayment = (method) => {
    if (isProcessing || isWaiting) return;
    setPaymentMethod(method);
    setError("");
    setStatus("idle");
  };

  const selectAmount = (value) => {
    setAmount(value);
    setCustomAmount("");
    setError("");
  };

  /* ---------------------------------------------------------------- */
  /* SUCCESS                                                          */
  /* ---------------------------------------------------------------- */

  if (status === "success") {
    const rows = [
      ["Amount", formatKes(donationAmount)],
      ["Purpose", purpose],
      ["Payment method", selectedPayment.name],
      ["Donor", anonymous ? "Anonymous" : formData.name],
      ...(donation?.mpesaReceiptNumber
        ? [["M-PESA receipt", String(donation.mpesaReceiptNumber).toUpperCase()]]
        : []),
      ["Date", new Date().toLocaleString()],
    ];

    return (
      <div className="donate-root min-h-screen bg-slate-50 px-4 py-14">
        <Styles />
        <div className="mx-auto max-w-xl">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl md:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <FiCheckCircle className="text-green-700" size={34} />
            </div>

            <h1 id="success-title" tabIndex={-1} className="donate-heading mt-6 text-center text-3xl font-extrabold text-slate-900 outline-none">
              Thank you. Your donation was received.
            </h1>
            <p className="mt-3 text-center leading-relaxed text-slate-700">
              Your gift of <strong className="text-slate-900">{formatKes(donationAmount)}</strong>{" "}
              supports emergency medical response across Kenya.
            </p>

            <dl className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50 px-5">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-slate-600">{k}</dt>
                  <dd className="text-right font-semibold text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="no-print mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/"
                className="flex-1 rounded-xl bg-red-700 px-5 py-3 text-center font-semibold text-white hover:bg-red-800"
              >
                Return home
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-900 hover:bg-slate-100"
              >
                <FiPrinter size={16} /> Print receipt
              </button>
              <button
                type="button"
                onClick={resetDonation}
                className="flex-1 rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-900 hover:bg-slate-100"
              >
                Donate again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* FORM                                                             */
  /* ---------------------------------------------------------------- */

  const locked = isProcessing || isWaiting;
  const mm = String(Math.floor(waitSeconds / 60)).padStart(2, "0");
  const ss = String(waitSeconds % 60).padStart(2, "0");

  return (
    <div className="donate-root min-h-screen bg-slate-50 text-slate-900">
      <Styles />

      {/* HERO */}
      <header className="bg-red-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-red-100 hover:text-white"
          >
            <FiArrowLeft size={16} /> Back to EMS Kenya
          </Link>

          <h1 className="donate-heading mt-8 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-white md:text-6xl">
            Fund faster emergency care across Kenya.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-red-50 md:text-lg">
            Your donation strengthens emergency response, supports community
            EMTs, and helps patients get critical care when every second counts.
          </p>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium text-red-50">
            <span className="flex items-center gap-2">
              <FiShield size={17} /> Secure payment
            </span>
            <span className="flex items-center gap-2">
              <FiSmartphone size={17} /> M-PESA, KCB and Airtel Money
            </span>
            <span className="flex items-center gap-2">
              <FiHeart size={17} /> Give anonymously if you prefer
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
        {!online && (
          <div role="alert" className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
            <FiWifiOff size={18} /> You are offline. Reconnect to complete your donation.
          </div>
        )}
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          {/* ---------------- FORM ---------------- */}
          <form
            id="donate-form"
            onSubmit={handleSubmit}
            noValidate
            className="space-y-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
          >
            {/* 1 AMOUNT */}
            <section aria-labelledby="s1">
              <span id="s1" className="sr-only">Amount</span>
              <Step n="1" title="Choose an amount" sub="Minimum donation is KSh 10." />

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PRESET_AMOUNTS.map((value) => {
                  const on = amount === value;
                  return (
                    <button
                      type="button"
                      key={value}
                      disabled={locked}
                      aria-pressed={on}
                      onClick={() => selectAmount(value)}
                      className={`h-14 rounded-xl border-2 text-sm font-bold transition disabled:opacity-60 ${
                        on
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
                  type="button"
                  disabled={locked}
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
                    <Field id="custom-amount" label="Custom amount" error={show("amount")} hint={`Whole shillings, KSh 10 to ${formatKes(MAX_AMOUNT).replace("KSh ", "")}.`}>
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-700">
                        KSh
                      </span>
                      <input
                        id="custom-amount"
                        type="number"
                        inputMode="numeric"
                        min="10"
                        step="1"
                        disabled={locked}
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setError("");
                        }}
                        onBlur={() => markTouched("amount")}
                        placeholder="Enter amount"
                        className={`${inputClass} pl-14`}
                      />
                    </Field>
                  </div>
                )}
              </div>
            </section>

            {/* 2 PURPOSE */}
            <section>
              <Step n="2" title="Where should it go?" sub="Pick the area you want to support." />
              <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Donation purpose">
                {PURPOSES.map(({ id, icon: Icon, hint }) => {
                  const on = purpose === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={locked}
                      onClick={() => setPurpose(id)}
                      className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition disabled:opacity-60 ${
                        on
                          ? "border-red-700 bg-red-50"
                          : "border-slate-200 bg-white hover:border-red-400"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${
                          on ? "bg-red-700 text-white" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <Icon size={18} />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-slate-900">{id}</span>
                        <span className="block text-xs text-slate-600">{hint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3 DETAILS */}
            <section>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <Step n="3" title="Your details" sub="Used for your receipt and payment confirmation." />
                <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-900">
                  <input
                    type="checkbox"
                    checked={anonymous}
                    disabled={locked}
                    onChange={(e) => setAnonymous(e.target.checked)}
                    className="h-4 w-4 accent-red-700"
                  />
                  Donate anonymously
                </label>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Field id="name" label="Full name" icon={FiUser} error={show("name")}>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={anonymous ? "" : formData.name}
                    onChange={handleChange}
                    onBlur={() => markTouched("name")}
                    disabled={anonymous || locked}
                    placeholder={anonymous ? "Anonymous" : "Enter your full name"}
                    className={`${inputClass} pl-11`}
                  />
                </Field>

                <Field id="email" label="Email (optional)" icon={FiMail} error={show("email")}>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={120}
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={() => markTouched("email")}
                    disabled={locked}
                    placeholder="you@example.com"
                    className={`${inputClass} pl-11`}
                  />
                </Field>

                <div className="md:col-span-2">
                  <Field
                    id="phone"
                    label={`${selectedPayment.name} phone number`}
                    icon={FiPhone}
                    error={show("phone")}
                    hint="Accepted formats: 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX or +2547XXXXXXXX."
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
                      disabled={locked}
                      placeholder="0712 345 678"
                      className={`${inputClass} pl-11`}
                    />
                  </Field>
                </div>
              </div>
            </section>

            {/* 4 PAYMENT METHOD */}
            <section>
              <Step n="4" title="Payment method" />
              <div className="mt-5 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Payment method">
                {Object.entries(PAYMENT_METHODS).map(([key, m]) => {
                  const on = paymentMethod === key;
                  const Icon = m.icon;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={locked}
                      onClick={() => selectPayment(key)}
                      className={`rounded-xl border-2 p-4 text-left transition disabled:opacity-60 ${
                        on
                          ? "border-red-700 bg-red-50"
                          : "border-slate-200 bg-white hover:border-red-400"
                      }`}
                    >
                      <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${m.accent}`}>
                        <Icon size={20} />
                      </span>
                      <span className="mt-3 block text-sm font-bold text-slate-900">{m.name}</span>
                      <span className="block text-xs text-slate-600">{m.description}</span>
                    </button>
                  );
                })}
              </div>

              {/* instructions */}
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-start gap-3">
                  <FiInfo className="mt-0.5 flex-none text-red-700" size={19} />
                  <div className="flex-1">
                    {paymentMethod === "mpesa" && (
                      <>
                        <p className="text-sm leading-relaxed text-slate-800">
                          Press the donate button and an M-PESA prompt will appear on your
                          phone. Enter your M-PESA PIN to finish. You can also pay manually:
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <CopyRow label="PayBill" value={MPESA_DETAILS.paybill} />
                          <CopyRow label="Account number" value={MPESA_DETAILS.account} />
                          <CopyRow label="Send Money" value={MPESA_SENDMONEY.SendMoney} />
                        </div>
                      </>
                    )}

                    {paymentMethod === "kcb" && (
                      <>
                        <p className="text-sm leading-relaxed text-slate-800">
                          Your KCB payment request is submitted securely. Follow the KCB
                          instructions to finish. Bank details:
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <CopyRow label="Account name" value={KCB_DETAILS.accountName} />
                          <CopyRow label="Account number" value={KCB_DETAILS.accountNumber} />
                        </div>
                      </>
                    )}

                    {paymentMethod === "airtel" && (
                      <p className="text-sm leading-relaxed text-slate-800">
                        {AIRTEL_DETAILS.instructions}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </form>

          {/* ---------------- SUMMARY ---------------- */}
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="donate-heading text-xl font-extrabold text-slate-900">Your donation</h2>

              <p className="donate-heading mt-4 text-4xl font-extrabold text-red-700">
                {formatKes(donationAmount)}
              </p>

              <dl className="mt-5 divide-y divide-slate-200 text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-600">Purpose</dt>
                  <dd className="font-semibold text-slate-900">{purpose}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-600">Payment</dt>
                  <dd className="font-semibold text-slate-900">{selectedPayment.name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-600">Donor</dt>
                  <dd className="font-semibold text-slate-900">
                    {anonymous ? "Anonymous" : formData.name.trim() || "Not entered"}
                  </dd>
                </div>
              </dl>

              {/* live status area */}
              <div aria-live="polite" className="mt-5 space-y-3">
                {error && (
                  <div role="alert" className="flex gap-3 rounded-xl border border-red-300 bg-red-50 p-4">
                    <FiAlertCircle className="mt-0.5 flex-none text-red-700" size={18} />
                    <p className="text-sm font-medium text-red-900">{error}</p>
                  </div>
                )}

                {isWaiting && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                    <div className="flex gap-3">
                      <FiLoader className="mt-0.5 flex-none animate-spin text-amber-700" size={18} />
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Waiting for payment confirmation
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700">
                          {paymentMethod === "mpesa"
                            ? "Check your phone and enter your M-PESA PIN. We are waiting for Safaricom to confirm."
                            : `Complete your ${selectedPayment.name} payment, then wait for confirmation.`}
                        </p>
                        <p className="mt-2 text-xs font-semibold tabular-nums text-slate-800">
                          Waiting {mm}:{ss}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {paymentMethod === "mpesa" && checkoutId && (
                        <button
                          type="button"
                          onClick={manualCheck}
                          disabled={checking}
                          className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          <FiRefreshCw size={13} className={checking ? "animate-spin" : ""} />
                          Check now
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={cancelWaiting}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-400 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                      >
                        <FiX size={13} /> Cancel and edit
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                form="donate-form"
                disabled={locked}
                className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-red-700 text-sm font-bold text-white shadow-sm transition hover:bg-red-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-red-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <FiLoader size={17} className="animate-spin" /> Sending request…
                  </>
                ) : isWaiting ? (
                  <>
                    <FiLoader size={17} className="animate-spin" /> Waiting for payment…
                  </>
                ) : (
                  <>
                    <FiHeart size={17} />
                    Donate {formatKes(donationAmount)} with {selectedPayment.name}
                  </>
                )}
              </button>

              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                <FiShield className="mt-0.5 flex-none text-slate-700" size={14} />
                By donating you confirm the information you provided is accurate.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur lg:hidden">
        <button
          type="submit"
          form="donate-form"
          disabled={locked}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 text-sm font-bold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {locked ? <FiLoader size={17} className="animate-spin" /> : <FiHeart size={17} />}
          {isProcessing ? "Sending request…" : isWaiting ? "Waiting for payment…" : `Donate ${formatKes(donationAmount)}`}
        </button>
      </div>

      <footer className="border-t border-slate-200 bg-white pb-20 lg:pb-0">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center">
          <FiHeart className="mx-auto text-red-700" size={26} />
          <h2 className="donate-heading mt-4 text-2xl font-extrabold text-slate-900 md:text-3xl">
            Every second saves a life.
          </h2>
          <p className="mx-auto mt-3 max-w-xl leading-relaxed text-slate-700">
            Thank you for standing with EMS Kenya. Together we can make
            emergency medical care faster and more accessible for communities
            across Kenya.
          </p>
        </div>
      </footer>
    </div>
  );
}
