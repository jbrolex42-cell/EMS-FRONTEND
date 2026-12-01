const SIZE_CONFIG = {
  xs: {
    container: 'h-4 w-4',
    border: 'border-2',
    dot: 'h-1.5 w-1.5',
  },
  sm: {
    container: 'h-5 w-5',
    border: 'border-2',
    dot: 'h-2 w-2',
  },
  md: {
    container: 'h-8 w-8',
    border: 'border-[3px]',
    dot: 'h-2.5 w-2.5',
  },
  lg: {
    container: 'h-12 w-12',
    border: 'border-[3px]',
    dot: 'h-3 w-3',
  },
  xl: {
    container: 'h-16 w-16',
    border: 'border-4',
    dot: 'h-4 w-4',
  },
};

const COLOR_CONFIG = {
  red: {
    border: 'border-t-emergency-red',
    dot: 'bg-emergency-red',
    text: 'text-emergency-red',
  },
  white: {
    border: 'border-t-white',
    dot: 'bg-white',
    text: 'text-white',
  },
  blue: {
    border: 'border-t-blue-500',
    dot: 'bg-blue-500',
    text: 'text-blue-500',
  },
  green: {
    border: 'border-t-green-500',
    dot: 'bg-green-500',
    text: 'text-green-500',
  },
};

function Spinner({ size, color, variant }) {
  const sizeConfig = SIZE_CONFIG[size] || SIZE_CONFIG.md;
  const colorConfig = COLOR_CONFIG[color] || COLOR_CONFIG.red;

  if (variant === 'dots') {
    return (
      <div
        aria-hidden="true"
        className="flex items-center justify-center gap-1.5"
      >
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className={`
              ${sizeConfig.dot}
              ${colorConfig.dot}
              rounded-full
              animate-bounce
              motion-reduce:animate-none
            `}
            style={{
              animationDelay: `${dot * 150}ms`,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'dual') {
    return (
      <div
        aria-hidden="true"
        className={`${sizeConfig.container} relative`}
      >
        <div className={`
          absolute inset-0 rounded-full
          ${sizeConfig.border}
          border-ems-border
          opacity-40
        `} />

        <div className={`
          absolute inset-0 rounded-full
          ${sizeConfig.border}
          ${colorConfig.border}
          animate-spin
          motion-reduce:animate-none
        `} />

        <div className={`
          absolute inset-[20%] rounded-full
          ${sizeConfig.border}
          border-ems-border
          border-b-transparent
          animate-spin
          motion-reduce:animate-none
        `}
          style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeConfig.container} relative`}
    >
      <div className={`
        absolute inset-0 rounded-full
        ${sizeConfig.border}
        border-ems-border
      `} />

      <div className={`
        absolute inset-0 rounded-full
        ${sizeConfig.border}
        ${colorConfig.border}
        border-r-transparent
        border-b-transparent
        animate-spin
        motion-reduce:animate-none
      `} />
    </div>
  );
}

export default function Loader({
  size = 'md',
  text = '',
  subtitle = '',
  color = 'red',
  variant = 'spinner',
  className = '',
  textClassName = '',
  centered = true,
  showText = true,
  fullWidth = false,
  inline = false,
  label = 'Loading',
}) {
  const colorConfig = COLOR_CONFIG[color] || COLOR_CONFIG.red;

  const containerClasses = [
    'flex items-center gap-3',
    inline ? 'flex-row' : 'flex-col',
    centered ? 'justify-center' : 'justify-start',
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={containerClasses}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <Spinner
        size={size}
        color={color}
        variant={variant}
      />

      {showText && (text || subtitle) && (
        <div className={`
          ${inline ? 'text-left' : 'text-center'}
          min-w-0
        `}>
          {text && (
            <p className={`
              text-sm font-medium
              text-ems-muted
              ${colorConfig.text === 'text-white' ? 'text-white' : ''}
              ${textClassName}
            `}>
              {text}
            </p>
          )}

          {subtitle && (
            <p className="
              mt-1 text-xs leading-relaxed
              text-ems-muted opacity-75
            ">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <span className="sr-only">
        {text || label}
      </span>
    </div>
  );
}

/**
 * Full-page branded loading screen.
 */
export function FullPageLoader({
  text = 'Loading...',
  subtitle = '',
  background = 'dark',
  logo = 'EMS',
  size = 'lg',
  showLogo = true,
  variant = 'spinner',
  className = '',
  overlay = false,
}) {
  const isDark = background === 'dark';

  return (
    <div
      className={`
        ${overlay ? 'fixed inset-0 z-[9999]' : 'min-h-screen'}
        flex items-center justify-center
        overflow-hidden
        ${isDark ? 'bg-ems-black' : 'bg-white'}
        px-4 py-10
        ${className}
      `}
      role="status"
      aria-live="polite"
      aria-label={text || 'Loading application'}
    >
      {/* Decorative background */}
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

      <div className="relative z-10 w-full max-w-sm text-center">
        {showLogo && (
          <div className="mb-8">
            <div className="
              mx-auto mb-3 flex h-16 w-16
              items-center justify-center
              rounded-2xl bg-emergency-red
              text-2xl font-black text-white
              shadow-lg shadow-red-600/20
            ">
              {logo}
            </div>

            <h1 className={`
              font-display text-3xl font-bold
              tracking-wider
              ${isDark ? 'text-white' : 'text-slate-950'}
            `}>
              EMS <span className="text-emergency-red">KENYA</span>
            </h1>

            <p className={`
              mt-2 text-xs font-medium uppercase
              tracking-[0.2em]
              ${isDark ? 'text-slate-400' : 'text-slate-500'}
            `}>
              Emergency Medical Services
            </p>
          </div>
        )}

        <div className={`
          rounded-3xl border p-8
          ${isDark
            ? 'border-white/10 bg-white/[0.03]'
            : 'border-slate-200 bg-slate-50'
          }
        `}>
          <div className="flex justify-center">
            <Loader
              size={size}
              color="red"
              variant={variant}
              text={text}
              subtitle={subtitle}
              label="Please wait while the application loads"
              textClassName={isDark ? '!text-slate-200' : '!text-slate-700'}
            />
          </div>

          <div className={`
            mx-auto mt-6 h-1 w-full max-w-[180px]
            overflow-hidden rounded-full
            ${isDark ? 'bg-white/10' : 'bg-slate-200'}
          `}>
            <div className="
              h-full w-1/3 rounded-full
              bg-emergency-red
              animate-[loading-progress_1.5s_ease-in-out_infinite]
              motion-reduce:animate-none
            " />
          </div>

          <p className={`
            mt-5 text-[10px] font-medium
            uppercase tracking-widest
            ${isDark ? 'text-slate-500' : 'text-slate-400'}
          `}>
            Please wait
          </p>
        </div>

        <p className={`
          mt-6 text-xs
          ${isDark ? 'text-slate-500' : 'text-slate-400'}
        `}>
          Your safety is our priority.
        </p>
      </div>
    </div>
  );
}