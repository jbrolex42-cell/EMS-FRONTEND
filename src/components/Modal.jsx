import {
  useEffect,
  useRef,
  useId,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';

const SIZE_CONFIG = {
  xs: 'max-w-xs',
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-6xl',
  full: 'max-w-none',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',

  // Additional options
  description = '',
  footer = null,
  header = null,
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  closeOnOverlay = true,
  preventScroll = true,
  scrollable = true,
  centered = true,
  fullscreen = false,
  animation = true,
  closeButtonLabel = 'Close modal',
  className = '',
  contentClassName = '',
  overlayClassName = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  initialFocusRef = null,
  restoreFocus = true,
  onAfterOpen,
  onAfterClose,
  ariaLabel,
}) {
  const generatedId = useId();

  const titleId = `modal-title-${generatedId}`;
  const descriptionId = `modal-description-${generatedId}`;

  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const wasOpenRef = useRef(false);

  const sizeClass = SIZE_CONFIG[size] || SIZE_CONFIG.md;

  // Keep latest callback without re-registering event listeners.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const handleClose = useCallback(() => {
    onCloseRef.current?.();
  }, []);

  // Focus management and background scroll locking.
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    if (preventScroll) {
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = 'hidden';

      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }

    const focusTarget =
      initialFocusRef?.current ||
      modalRef.current?.querySelector(
        [
          'button:not([disabled])',
          'a[href]',
          'input:not([disabled])',
          'select:not([disabled])',
          'textarea:not([disabled])',
          '[tabindex]:not([tabindex="-1"])',
        ].join(',')
      );

    requestAnimationFrame(() => {
      if (focusTarget && document.contains(focusTarget)) {
        focusTarget.focus();
      } else {
        modalRef.current?.focus();
      }

      onAfterOpen?.();
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;

      if (restoreFocus) {
        const previousElement = previousFocusRef.current;

        requestAnimationFrame(() => {
          if (previousElement && document.contains(previousElement)) {
            previousElement.focus();
          }
        });
      }
    };
  }, [
    isOpen,
    preventScroll,
    restoreFocus,
    initialFocusRef,
    onAfterOpen,
  ]);

  // Escape key and keyboard focus trapping.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && closeOnEscape) {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const modal = modalRef.current;
      if (!modal) return;

      const focusableElements = modal.querySelectorAll(
        [
          'button:not([disabled])',
          'a[href]',
          'input:not([disabled])',
          'select:not([disabled])',
          'textarea:not([disabled])',
          '[tabindex]:not([tabindex="-1"])',
        ].join(',')
      );

      const focusable = Array.from(focusableElements).filter(
        (element) =>
          !element.hasAttribute('hidden') &&
          element.getAttribute('aria-hidden') !== 'true' &&
          element.getClientRects().length > 0
      );

      if (focusable.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, closeOnEscape, handleClose]);

  // Detect opening and closing transitions.
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      onAfterClose?.();
    }

    wasOpenRef.current = isOpen;
  }, [isOpen, onAfterClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (event) => {
    if (
      event.target === event.currentTarget &&
      closeOnBackdrop &&
      closeOnOverlay
    ) {
      handleClose();
    }
  };

  const modalContent = (
    <div
      className={`
        fixed inset-0 z-[1000]
        flex ${centered ? 'items-center' : 'items-start'}
        justify-center
        overflow-y-auto
        p-3 sm:p-5
        ${overlayClassName}
      `}
      onMouseDown={handleBackdropClick}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className={`
          fixed inset-0 bg-black/70
          backdrop-blur-sm
          ${animation ? 'animate-in fade-in duration-200' : ''}
        `}
        onClick={
          closeOnBackdrop && closeOnOverlay
            ? handleClose
            : undefined
        }
      />

      {/* Modal panel */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        aria-label={!title ? ariaLabel || 'Dialog' : undefined}
        tabIndex={-1}
        className={`
          relative z-10 flex w-full flex-col
          ${fullscreen
            ? 'h-full max-w-none rounded-none'
            : `${sizeClass} max-h-[calc(100vh-2rem)] rounded-2xl`
          }
          overflow-hidden
          border border-ems-border
          bg-ems-card
          shadow-2xl
          outline-none
          ${animation ? 'animate-slide-up' : ''}
          ${className}
        `}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* Header */}
        {(header || title || showCloseButton) && (
          <div className={`
            flex shrink-0 items-center
            justify-between gap-4
            border-b border-ems-border
            p-4 sm:p-6
            ${headerClassName}
          `}>
            <div className="min-w-0 flex-1">
              {header || (
                <>
                  {title && (
                    <h2
                      id={titleId}
                      className="
                        text-lg font-semibold
                        text-ems-white sm:text-xl
                      "
                    >
                      {title}
                    </h2>
                  )}

                  {description && (
                    <p
                      id={descriptionId}
                      className="
                        mt-1 text-sm leading-relaxed
                        text-ems-muted
                      "
                    >
                      {description}
                    </p>
                  )}
                </>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={handleClose}
                aria-label={closeButtonLabel}
                title={closeButtonLabel}
                className="
                  flex h-9 w-9 shrink-0
                  items-center justify-center
                  rounded-xl text-ems-muted
                  transition-colors
                  hover:bg-white/10 hover:text-white
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-emergency-red
                "
              >
                <FiX size={20} />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div
          className={`
            min-h-0 p-4 sm:p-6
            ${scrollable ? 'overflow-y-auto' : 'overflow-visible'}
            ${contentClassName}
            ${bodyClassName}
          `}
        >
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className={`
            flex shrink-0 flex-col-reverse
            gap-3 border-t border-ems-border
            p-4 sm:flex-row sm:items-center
            sm:justify-end sm:p-6
            ${footerClassName}
          `}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  // Render outside parent stacking contexts.
  return createPortal(modalContent, document.body);
}