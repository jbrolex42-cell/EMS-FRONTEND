import { useState, useEffect } from 'react';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiInfo,
  FiXCircle,
  FiX,
  FiAlertCircle,
} from 'react-icons/fi';

const ALERT_TYPES = {
  error: {
    icon: FiXCircle,
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    text: 'text-red-400',
    title: 'Error',
    role: 'alert',
    live: 'assertive',
  },
  success: {
    icon: FiCheckCircle,
    bg: 'bg-green-500/10',
    border: 'border-green-500/30',
    text: 'text-green-400',
    title: 'Success',
    role: 'status',
    live: 'polite',
  },
  warning: {
    icon: FiAlertTriangle,
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    text: 'text-yellow-400',
    title: 'Warning',
    role: 'alert',
    live: 'assertive',
  },
  info: {
    icon: FiInfo,
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    title: 'Information',
    role: 'status',
    live: 'polite',
  },
};

export default function AlertBox({
  type = 'info',
  message,
  title,
  className = '',
  dismissible = false,
  onDismiss,
  icon: CustomIcon,
  action,
  actionLabel,
  onAction,
  compact = false,
  showIcon = true,
  autoDismiss = false,
  duration = 5000,
  bordered = true,
}) {
  const [visible, setVisible] = useState(true);

  const config = ALERT_TYPES[type] || ALERT_TYPES.info;
  const Icon = CustomIcon || config.icon;

  const displayMessage =
    typeof message === 'string' || typeof message === 'number'
      ? message
      : message == null
        ? ''
        : String(message);

  const displayTitle = title ?? config.title;

  useEffect(() => {
    setVisible(true);
  }, [type, message, title]);

  useEffect(() => {
    if (!autoDismiss || !dismissible || duration <= 0) return;

    const timer = window.setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, duration);

    return () => window.clearTimeout(timer);
  }, [autoDismiss, dismissible, duration, message, onDismiss]);

  const handleDismiss = () => {
    setVisible(false);
    onDismiss?.();
  };

  if (!visible || (!displayMessage && !displayTitle && !action)) {
    return null;
  }

  const handleAction = () => {
    onAction?.();
  };

  return (
    <div
      role={config.role}
      aria-live={config.live}
      className={`
        ${config.bg}
        ${bordered ? `border ${config.border}` : ''}
        rounded-xl
        ${compact ? 'px-3 py-2' : 'px-4 py-3'}
        flex items-start gap-3
        ${className}
      `}
    >
      {showIcon && (
        <Icon
          size={compact ? 15 : 17}
          aria-hidden="true"
          className={`${config.text} mt-0.5 shrink-0`}
        />
      )}

      <div className="flex-1 min-w-0">
        {displayTitle && (
          <h4 className={`${config.text} text-sm font-semibold`}>
            {displayTitle}
          </h4>
        )}

        {displayMessage && (
          <p
            className={`
              ${config.text}
              text-sm
              whitespace-pre-line
              break-words
              ${displayTitle ? 'mt-1' : ''}
            `}
          >
            {displayMessage}
          </p>
        )}

        {action && (
          <div className="mt-2">
            {action}
          </div>
        )}

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={handleAction}
            className={`
              mt-2 text-sm font-semibold underline underline-offset-4
              ${config.text}
              hover:opacity-80 transition-opacity
              focus:outline-none focus:ring-2 focus:ring-current rounded
            `}
          >
            {actionLabel}
          </button>
        )}
      </div>

      {dismissible && (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss alert"
          className={`
            ${config.text}
            shrink-0
            p-1
            rounded-lg
            hover:bg-black/5
            dark:hover:bg-white/10
            transition-colors
            focus:outline-none
            focus:ring-2
            focus:ring-current
          `}
        >
          <FiX size={16} />
        </button>
      )}
    </div>
  );
}

// Optional reusable alert type definitions.
export { ALERT_TYPES };