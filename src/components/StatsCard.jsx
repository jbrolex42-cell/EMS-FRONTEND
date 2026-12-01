import { useMemo } from 'react';

import {
  FiArrowUpRight,
  FiArrowDownRight,
  FiMinus,
  FiTrendingUp,
  FiTrendingDown,
  FiActivity,
} from 'react-icons/fi';

function formatTrend(trend, decimals = 1) {
  const numericTrend = Number(trend);

  if (!Number.isFinite(numericTrend)) {
    return null;
  }

  return `${Math.abs(numericTrend).toFixed(decimals)}%`;
}

function formatValue(value, formatter) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  if (typeof formatter === 'function') {
    try {
      return formatter(value);
    } catch (error) {
      console.error('StatsCard formatter error:', error);
      return value;
    }
  }

  if (typeof value === 'number') {
    return new Intl.NumberFormat('en-KE', {
      maximumFractionDigits: 2,
    }).format(value);
  }

  return value;
}

function StatsCardSkeleton({ compact = false }) {
  return (
    <div
      className="
        min-w-0 animate-pulse
        rounded-2xl border border-slate-200
        bg-white p-5 shadow-sm
      "
      aria-label="Loading statistics"
      role="status"
    >
      <div className="mb-5 flex items-start justify-between">
        <div className="h-11 w-11 rounded-xl bg-slate-100" />
        <div className="h-6 w-16 rounded-full bg-slate-100" />
      </div>

      <div className="mb-3 h-9 w-2/3 rounded-lg bg-slate-100" />

      <div className="mb-2 h-4 w-1/2 rounded bg-slate-100" />

      {!compact && (
        <div className="h-3 w-3/4 rounded bg-slate-100" />
      )}

      <span className="sr-only">Loading statistics...</span>
    </div>
  );
}

function TrendIndicator({
  trend,
  trendLabel,
  trendDirection,
  decimals,
  invertTrend = false,
}) {
  if (trend === undefined || trend === null || trend === '') {
    return null;
  }

  const numericTrend = Number(trend);

  if (!Number.isFinite(numericTrend)) {
    return null;
  }

  const direction =
    trendDirection ||
    (numericTrend > 0
      ? 'up'
      : numericTrend < 0
        ? 'down'
        : 'neutral');

  const favorable =
    direction === 'neutral'
      ? null
      : invertTrend
        ? direction === 'down'
        : direction === 'up';

  const Icon =
    direction === 'up'
      ? FiArrowUpRight
      : direction === 'down'
        ? FiArrowDownRight
        : FiMinus;

  const colorClasses =
    favorable === null
      ? 'bg-slate-100 text-slate-600'
      : favorable
        ? 'bg-green-50 text-green-700'
        : 'bg-red-50 text-red-700';

  const accessibleLabel =
    trendLabel ||
    `${direction === 'up' ? 'Increased' : direction === 'down' ? 'Decreased' : 'No change'} by ${formatTrend(numericTrend, decimals)}`;

  return (
    <span
      className={`
        inline-flex max-w-full
        items-center gap-1
        rounded-full px-2.5 py-1
        text-xs font-bold
        ${colorClasses}
      `}
      title={accessibleLabel}
      aria-label={accessibleLabel}
    >
      <Icon size={13} aria-hidden="true" />

      <span>
        {numericTrend > 0 ? '+' : numericTrend < 0 ? '−' : ''}
        {formatTrend(numericTrend, decimals)}
      </span>
    </span>
  );
}

export default function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = '#FF3B30',
  trend,

  // Additional display options
  trendLabel,
  trendDirection,
  invertTrend = false,
  decimals = 1,
  formatter,
  prefix = '',
  suffix = '',
  compact = false,
  loading = false,
  error = false,
  errorMessage = 'Unable to load statistics',
  emptyLabel = '—',
  description,
  tooltip,
  footer,
  badge,
  variant = 'default',

  // Interaction
  onClick,
  href,
  disabled = false,

  // Styling
  className = '',
  valueClassName = '',
  titleClassName = '',
  iconClassName = '',
  showIcon = true,
  showTrend = true,
  showTrendIcon = true,
  showAccent = false,
  bordered = true,
  shadow = true,
  hoverable = true,
  rounded = '2xl',
  size = 'default',

  // Accessibility
  ariaLabel,
}) {
  const hasTrend =
    trend !== undefined &&
    trend !== null &&
    trend !== '';

  const isInteractive =
    typeof onClick === 'function' || Boolean(href);

  const isDisabled = disabled || loading;

  const formattedValue = useMemo(() => {
    if (error) return emptyLabel;

    const result = formatValue(value, formatter);

    if (result === '—') return emptyLabel;

    return `${prefix}${result}${suffix}`;
  }, [
    value,
    formatter,
    prefix,
    suffix,
    error,
    emptyLabel,
  ]);

  const variantClasses = {
    default: 'bg-white border-slate-200',
    dark: 'bg-slate-900 border-slate-800',
    subtle: 'bg-slate-50 border-slate-200',
    glass: 'bg-white/80 border-white/60 backdrop-blur',
  };

  const textClasses =
    variant === 'dark'
      ? {
          title: 'text-slate-300',
          value: 'text-white',
          subtitle: 'text-slate-400',
          muted: 'text-slate-400',
        }
      : {
          title: 'text-slate-800',
          value: 'text-slate-900',
          subtitle: 'text-slate-500',
          muted: 'text-slate-500',
        };

  const sizeClasses = {
    compact: 'p-3 sm:p-4',
    default: 'p-4 sm:p-5',
    large: 'p-5 sm:p-6',
  };

  const radiusClasses = {
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    '3xl': 'rounded-3xl',
  };

  const cardClasses = `
    group relative min-w-0 overflow-hidden
    ${variantClasses[variant] || variantClasses.default}
    ${sizeClasses[size] || sizeClasses.default}
    ${radiusClasses[rounded] || radiusClasses['2xl']}
    ${bordered ? 'border' : 'border border-transparent'}
    ${shadow ? 'shadow-sm' : ''}
    ${
      hoverable && isInteractive && !isDisabled
        ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-lg'
        : ''
    }
    ${
      isInteractive && !isDisabled
        ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-500'
        : ''
    }
    ${
      isDisabled
        ? 'cursor-not-allowed opacity-60'
        : ''
    }
    ${className}
  `;

  if (loading) {
    return <StatsCardSkeleton compact={compact} />;
  }

  const content = (
    <>
      {/* Accent bar */}
      {showAccent && (
        <div
          className="
            absolute left-0 top-0
            h-1 w-full
          "
          style={{ backgroundColor: color }}
        />
      )}

      {/* Header */}
      <div className="
        mb-4 flex min-w-0
        items-start justify-between gap-3
      ">
        {showIcon && (
          <div
            className={`
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl sm:h-11 sm:w-11
              ${iconClassName}
            `}
            style={{
              backgroundColor: `${color}18`,
            }}
          >
            {Icon ? (
              <Icon
                size={21}
                style={{ color }}
                aria-hidden="true"
              />
            ) : (
              <FiActivity
                size={21}
                style={{ color }}
                aria-hidden="true"
              />
            )}
          </div>
        )}

        <div className="
          flex min-w-0 flex-1
          flex-col items-end gap-2
        ">
          {showTrend && hasTrend && (
            <TrendIndicator
              trend={trend}
              trendLabel={trendLabel}
              trendDirection={trendDirection}
              invertTrend={invertTrend}
              decimals={decimals}
            />
          )}

          {badge && (
            <span className="
              max-w-full truncate
              rounded-full bg-slate-100
              px-2.5 py-1 text-[10px]
              font-semibold text-slate-600
            ">
              {badge}
            </span>
          )}
        </div>
      </div>

      {/* Main value */}
      <div
        className={`
          mb-1 break-words
          font-display text-3xl
          font-bold leading-tight
          tracking-tight
          ${textClasses.value}
          ${valueClassName}
        `}
      >
        {error ? (
          <span className="text-sm font-medium text-red-500">
            {errorMessage}
          </span>
        ) : (
          formattedValue
        )}
      </div>

      {/* Title */}
      <div
        className={`
          mb-1 text-sm font-bold
          leading-snug
          ${textClasses.title}
          ${titleClassName}
        `}
      >
        {title}
      </div>

      {/* Subtitle */}
      {!compact && subtitle && (
        <p className={`
          text-xs leading-relaxed
          ${textClasses.subtitle}
        `}>
          {subtitle}
        </p>
      )}

      {/* Description */}
      {!compact && description && (
        <p className={`
          mt-2 text-xs leading-relaxed
          ${textClasses.muted}
        `}>
          {description}
        </p>
      )}

      {/* Footer */}
      {footer && (
        <div className="
          mt-4 border-t border-slate-200/70
          pt-3 text-xs
        ">
          {footer}
        </div>
      )}

      {/* Interactive indicator */}
      {isInteractive && !isDisabled && (
        <div className="
          pointer-events-none absolute
          bottom-3 right-3
          opacity-0 transition-opacity
          group-hover:opacity-100
        ">
          <FiArrowUpRight
            size={15}
            className={textClasses.muted}
          />
        </div>
      )}
    </>
  );

  const sharedProps = {
    className: cardClasses,
    title: tooltip,
    'aria-label': ariaLabel || `${title}: ${formattedValue}`,
  };

  if (href && !isDisabled) {
    return (
      <a
        {...sharedProps}
        href={href}
        aria-label={sharedProps['aria-label']}
      >
        {content}
      </a>
    );
  }

  if (typeof onClick === 'function') {
    return (
      <button
        {...sharedProps}
        type="button"
        onClick={onClick}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        style={{ textAlign: 'left' }}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      {...sharedProps}
      role="group"
    >
      {content}
    </div>
  );
}