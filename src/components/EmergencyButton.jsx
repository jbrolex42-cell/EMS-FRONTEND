import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiAlertTriangle,
  FiShield,
  FiLoader,
  FiX,
} from 'react-icons/fi';

const SIZE_CONFIG = {
  sm: {
    button: 'w-20 h-20',
    icon: 20,
    label: 'text-[10px]',
    ring: 'w-20 h-20',
  },
  md: {
    button: 'w-28 h-28',
    icon: 28,
    label: 'text-xs',
    ring: 'w-28 h-28',
  },
  lg: {
    button: 'w-40 h-40',
    icon: 36,
    label: 'text-sm',
    ring: 'w-40 h-40',
  },
};

export default function EmergencyButton({
  size = 'lg',
  className = '',
  label = 'SOS',
  holdDuration = 0,
  requireConfirmation = false,
  disabled = false,
  showPulse = true,
  onActivate,
  onCancel,
}) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [pressed, setPressed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [activating, setActivating] = useState(false);

  const timerRef = useRef(null);
  const countdownRef = useRef(null);
  const activationRef = useRef(false);
  const pressStartRef = useRef(0);
  const mountedRef = useRef(true);

  const config = SIZE_CONFIG[size] || SIZE_CONFIG.lg;

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (countdownRef.current) {
      window.clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const activateEmergency = useCallback(() => {
    if (activationRef.current || disabled) return;

    activationRef.current = true;
    clearTimers();

    if (!mountedRef.current) return;

    setPressed(false);
    setConfirming(false);
    setCountdown(0);
    setActivating(true);

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (typeof onActivate === 'function') {
      onActivate();
    }

    navigate('/emergency');
  }, [
    disabled,
    clearTimers,
    isAuthenticated,
    navigate,
    onActivate,
  ]);

  const cancelPress = useCallback(() => {
    clearTimers();

    if (!mountedRef.current) return;

    setPressed(false);
    setCountdown(0);

    if (confirming) {
      setConfirming(false);
      onCancel?.();
    }
  }, [clearTimers, confirming, onCancel]);

  const startPress = useCallback((event) => {
    if (disabled || activating || activationRef.current) return;

    // Avoid handling secondary mouse buttons.
    if (event?.button !== undefined && event.button !== 0) return;

    // Prevent duplicate pointer and touch activation.
    if (event?.type === 'mousedown' && event.sourceCapabilities?.firesTouchEvents) {
      return;
    }

    clearTimers();

    pressStartRef.current = Date.now();

    setPressed(true);

    if (holdDuration <= 0) return;

    const totalSeconds = Math.ceil(holdDuration / 1000);

    setCountdown(totalSeconds);

    countdownRef.current = window.setInterval(() => {
      if (!mountedRef.current) return;

      const elapsed = Date.now() - pressStartRef.current;
      const remaining = Math.max(
        0,
        Math.ceil((holdDuration - elapsed) / 1000)
      );

      setCountdown(remaining);
    }, 100);

    timerRef.current = window.setTimeout(() => {
      activateEmergency();
    }, holdDuration);
  }, [
    disabled,
    activating,
    clearTimers,
    holdDuration,
    activateEmergency,
  ]);

  const endPress = useCallback(() => {
    if (!pressed || activationRef.current) return;

    const elapsed = Date.now() - pressStartRef.current;

    if (holdDuration > 0 && elapsed < holdDuration) {
      cancelPress();
      return;
    }

    clearTimers();
    setPressed(false);

    if (requireConfirmation) {
      setConfirming(true);
      return;
    }

    activateEmergency();
  }, [
    pressed,
    holdDuration,
    requireConfirmation,
    clearTimers,
    cancelPress,
    activateEmergency,
  ]);

  const handleConfirm = () => {
    if (!confirming || activationRef.current) return;
    activateEmergency();
  };

  const handleKeyDown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();

    if (event.repeat) return;

    startPress(event);
  };

  const handleKeyUp = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    endPress();
  };

  const handleBlur = () => {
    if (pressed) cancelPress();
  };

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      {/* Emergency pulse rings */}
      {showPulse && !disabled && !confirming && (
        <>
          <div
            className={`absolute ${config.ring} rounded-full bg-emergency-red/20 animate-ping pointer-events-none`}
            style={{ animationDuration: '2s' }}
          />

          <div
            className={`absolute ${config.ring} rounded-full bg-emergency-red/10 animate-ping pointer-events-none`}
            style={{
              animationDuration: '2s',
              animationDelay: '0.5s',
            }}
          />
        </>
      )}

      {/* SOS button */}
      {!confirming ? (
        <button
          type="button"
          disabled={disabled || activating}
          aria-label={
            holdDuration > 0
              ? `Press and hold ${label} to request emergency assistance`
              : `Request emergency assistance using ${label}`
          }
          aria-busy={activating}
          onMouseDown={startPress}
          onMouseUp={endPress}
          onMouseLeave={() => {
            if (pressed) cancelPress();
          }}
          onTouchStart={(event) => {
            event.preventDefault();
            startPress(event);
          }}
          onTouchEnd={(event) => {
            event.preventDefault();
            endPress();
          }}
          onTouchCancel={cancelPress}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={handleBlur}
          onContextMenu={(event) => event.preventDefault()}
          className={`
            relative z-10
            ${config.button}
            rounded-full
            bg-emergency-red
            flex flex-col items-center justify-center gap-1
            text-white font-bold
            shadow-[0_0_40px_rgba(255,59,48,0.5)]
            hover:shadow-[0_0_60px_rgba(255,59,48,0.7)]
            hover:bg-red-600
            focus:outline-none
            focus-visible:ring-4
            focus-visible:ring-red-400/50
            transition-all duration-150
            select-none
            touch-none
            ${
              pressed
                ? 'scale-95 shadow-[0_0_20px_rgba(255,59,48,0.3)]'
                : 'scale-100'
            }
            disabled:opacity-50
            disabled:cursor-not-allowed
          `}
        >
          {activating ? (
            <FiLoader size={config.icon} className="animate-spin" />
          ) : (
            <FiAlertTriangle size={config.icon} />
          )}

          <span className={`font-display tracking-widest ${config.label}`}>
            {holdDuration > 0 && pressed && countdown > 0
              ? `${countdown}s`
              : label}
          </span>

          {holdDuration > 0 && pressed && (
            <span className="absolute inset-1 rounded-full border-2 border-white/50 pointer-events-none" />
          )}
        </button>
      ) : (
        /* Confirmation panel */
        <div className="relative z-20 w-64 max-w-full rounded-2xl bg-ems-dark border border-emergency-red/40 p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-emergency-red">
              <FiAlertTriangle size={18} />
              <span className="font-semibold text-sm">
                Confirm Emergency
              </span>
            </div>

            <button
              type="button"
              onClick={cancelPress}
              aria-label="Cancel emergency activation"
              className="p-1 text-ems-muted hover:text-white rounded-lg"
            >
              <FiX size={17} />
            </button>
          </div>

          <p className="text-ems-muted text-xs mb-4">
            Continue to the emergency request page?
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelPress}
              className="flex-1 py-2 rounded-lg border border-ems-border text-ems-muted text-xs font-semibold hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 py-2 rounded-lg bg-emergency-red text-white text-xs font-semibold hover:bg-red-600"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {holdDuration > 0 && !confirming && (
        <p className="relative z-10 mt-3 text-ems-muted text-xs text-center">
          Press and hold to activate
        </p>
      )}

      {!isAuthenticated && (
        <p className="relative z-10 mt-2 text-ems-muted text-xs text-center">
          Login required to request assistance
        </p>
      )}

      {holdDuration > 0 && (
        <div className="sr-only" aria-live="polite">
          {pressed
            ? `Emergency activation in ${countdown} seconds`
            : ''}
        </div>
      )}
    </div>
  );
}