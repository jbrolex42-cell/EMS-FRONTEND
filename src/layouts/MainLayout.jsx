import {
  useEffect,
  useRef,
} from "react";

import {
  useLocation,
} from "react-router-dom";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

import {
  FiLoader,
} from "react-icons/fi";

export default function MainLayout({
  children,

  // Page information
  title,
  description,

  // Layout options
  showNavbar = true,
  showFooter = true,
  fullWidth = true,
  centered = false,
  maxWidth = "max-w-7xl",

  // Navigation spacing
  headerOffset = "pt-[72px]",

  // Optional content styling
  className = "",
  mainClassName = "",
  contentClassName = "",

  // Loading state
  loading = false,
  loadingText = "Loading page...",

  // Accessibility
  mainId = "main-content",
  skipLinkText = "Skip to main content",

  // Scroll behavior
  scrollToTop = true,
  scrollBehavior = "instant",

  // Optional page header
  showPageHeader = false,
  pageHeader,

  // Optional page footer content
  bottomContent,
}) {
  const location = useLocation();
  const mainRef = useRef(null);

  /**
   * Update browser document title when a page title is supplied.
   */
  useEffect(() => {
    if (!title) return undefined;

    const previousTitle = document.title;

    document.title = `${title} | EMS Kenya`;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  /**
   * Update the page description when provided.
   */
  useEffect(() => {
    if (!description) return undefined;

    const descriptionElement =
      document.querySelector('meta[name="description"]');

    if (!descriptionElement) return undefined;

    const previousDescription =
      descriptionElement.getAttribute("content");

    descriptionElement.setAttribute(
      "content",
      description
    );

    return () => {
      if (previousDescription !== null) {
        descriptionElement.setAttribute(
          "content",
          previousDescription
        );
      }
    };
  }, [description]);

  /**
   * Return the user to the top when navigating to another route.
   */
  useEffect(() => {
    if (!scrollToTop) return;

    const behavior =
      scrollBehavior === "smooth" ? "smooth" : "instant";

    window.scrollTo({
      top: 0,
      left: 0,
      behavior,
    });
  }, [location.pathname, scrollToTop, scrollBehavior]);

  /**
   * Focus the main content after using the skip link.
   */
  const handleSkipToContent = (event) => {
    event.preventDefault();

    if (!mainRef.current) return;

    mainRef.current.focus();

    mainRef.current.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div
      className={`
        flex
        min-h-screen
        w-full
        flex-col
        overflow-x-hidden
        bg-white
        text-slate-800
        antialiased
        ${className}
      `}
    >
      {/* Accessibility skip link */}
      <a
        href={`#${mainId}`}
        onClick={handleSkipToContent}
        className="
          fixed
          left-4
          top-4
          z-[100]
          -translate-y-20
          rounded-lg
          bg-red-600
          px-4
          py-2
          text-sm
          font-semibold
          text-white
          shadow-lg
          transition-transform
          focus:translate-y-0
          focus:outline-none
          focus:ring-2
          focus:ring-red-400
          focus:ring-offset-2
        "
      >
        {skipLinkText}
      </a>

      {/* Global navigation */}
      {showNavbar && <Navbar />}

      {/* Main page content */}
      <main
        ref={mainRef}
        id={mainId}
        tabIndex={-1}
        aria-busy={loading}
        className={`
          relative
          flex
          min-h-[50vh]
          w-full
          min-w-0
          flex-1
          flex-col
          bg-white
          text-slate-800
          focus:outline-none
          ${showNavbar ? headerOffset : ""}
          ${mainClassName}
        `}
      >
        {/* Optional page heading */}
        {showPageHeader && (
          <section
            className="
              w-full
              border-b
              border-slate-100
              bg-slate-50
              px-4
              py-6
              md:px-6
              md:py-8
            "
          >
            <div
              className={`
                w-full
                ${centered ? "mx-auto" : ""}
                ${fullWidth ? "" : maxWidth}
              `}
            >
              {pageHeader || (
                <>
                  {title && (
                    <h1 className="
                      text-2xl
                      font-bold
                      tracking-tight
                      text-slate-900
                      md:text-3xl
                    ">
                      {title}
                    </h1>
                  )}

                  {description && (
                    <p className="
                      mt-2
                      max-w-3xl
                      text-sm
                      leading-relaxed
                      text-slate-600
                      md:text-base
                    ">
                      {description}
                    </p>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* Page content */}
        <div
          className={`
            relative
            w-full
            min-w-0
            flex-1
            ${fullWidth ? "" : maxWidth}
            ${centered && !fullWidth ? "mx-auto" : ""}
            ${contentClassName}
          `}
        >
          {children}
        </div>

        {/* Optional bottom content */}
        {bottomContent && (
          <div className="w-full">
            {bottomContent}
          </div>
        )}

        {/* Loading overlay */}
        {loading && (
          <div
            className="
              absolute
              inset-0
              z-40
              flex
              items-center
              justify-center
              bg-white/80
              backdrop-blur-sm
            "
            role="status"
            aria-live="polite"
          >
            <div className="
              flex
              flex-col
              items-center
              gap-3
              rounded-2xl
              bg-white
              px-8
              py-6
              shadow-lg
            ">
              <FiLoader
                size={30}
                className="animate-spin text-red-600"
              />

              <p className="
                text-sm
                font-medium
                text-slate-700
              ">
                {loadingText}
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Global footer */}
      {showFooter && <Footer />}
    </div>
  );
}