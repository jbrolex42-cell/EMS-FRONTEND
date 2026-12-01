import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

import MainLayout from '../layouts/MainLayout';

import {
  FiArrowLeft,
  FiArrowRight,
  FiHome,
  FiPhone,
  FiSearch,
  FiAlertTriangle,
  FiShield,
  FiCompass,
} from 'react-icons/fi';

export default function NotFound() {
  const navigate = useNavigate();

  // =========================================================
  // SCROLL TO TOP
  // =========================================================

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }, []);

  // =========================================================
  // NAVIGATION
  // =========================================================

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  };

  // =========================================================
  // COMPONENT
  // =========================================================

  return (
    <MainLayout>
      <main className="
        relative isolate flex min-h-[85vh]
        items-center justify-center
        overflow-hidden bg-ems-dark
        px-4 py-16 sm:px-6
      ">

        {/* =================================================
            BACKGROUND DECORATION
        ================================================= */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            inset-0 -z-10 opacity-[0.035]
          "
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,59,48,1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,59,48,1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            left-1/2 top-1/2 -z-10
            h-96 w-96 -translate-x-1/2
            -translate-y-1/2 rounded-full
            bg-emergency-red/10 blur-3xl
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -bottom-20 -right-20 -z-10
            h-72 w-72 rounded-full
            bg-emergency-red/5 blur-3xl
          "
        />

        {/* =================================================
            ERROR CONTENT
        ================================================= */}

        <div className="
          relative mx-auto w-full
          max-w-2xl text-center
        ">

          {/* Error icon */}

          <div className="
            mx-auto mb-6 flex h-16 w-16
            items-center justify-center
            rounded-2xl border
            border-emergency-red/20
            bg-emergency-red/10
            text-emergency-red
            shadow-lg shadow-emergency-red/5
          ">
            <FiCompass size={30} />
          </div>

          {/* 404 */}

          <div
            className="
              select-none font-display
              text-[110px] font-bold
              leading-none tracking-tighter
              text-emergency-red/15
              sm:text-[160px]
            "
            aria-hidden="true"
          >
            404
          </div>

          {/* Heading */}

          <div className="-mt-5 sm:-mt-8">

            <span className="
              mb-3 inline-flex items-center
              gap-2 rounded-full
              border border-emergency-red/20
              bg-emergency-red/10 px-3 py-1.5
              text-[10px] font-bold
              uppercase tracking-widest
              text-emergency-red
            ">
              <FiAlertTriangle size={12} />
              Error 404
            </span>

            <h1 className="
              font-display text-3xl
              tracking-tight text-ems-white
              sm:text-4xl lg:text-5xl
            ">
              PAGE NOT FOUND
            </h1>

            <p className="
              mx-auto mt-4 max-w-md
              text-sm leading-relaxed
              text-ems-muted sm:text-base
            ">
              Looks like you've taken a wrong turn.
              The page you're looking for may have been
              moved, deleted, or may never have existed.
            </p>

          </div>

          {/* =================================================
              ACTION BUTTONS
          ================================================= */}

          <div className="
            mt-9 flex flex-wrap
            items-center justify-center gap-3
          ">

            <Link
              to="/"
              className="
                btn-emergency inline-flex
                items-center justify-center
                gap-2 px-6 py-3
                text-sm font-semibold
                transition-all
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-emergency-red
                focus-visible:ring-offset-2
                focus-visible:ring-offset-ems-dark
              "
            >
              <FiHome size={16} />
              Back to Home
              <FiArrowRight size={15} />
            </Link>

            <button
              type="button"
              onClick={handleGoBack}
              className="
                btn-ghost inline-flex
                items-center justify-center
                gap-2 px-6 py-3
                text-sm font-semibold
                transition-all
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-emergency-red
              "
            >
              <FiArrowLeft size={16} />
              Go Back
            </button>

          </div>

          {/* =================================================
              QUICK NAVIGATION
          ================================================= */}

          <div className="
            mt-12 border-t
            border-ems-border pt-8
          ">

            <p className="
              mb-5 text-xs font-bold
              uppercase tracking-widest
              text-ems-muted
            ">
              Where would you like to go?
            </p>

            <div className="
              grid grid-cols-2
              gap-3 sm:grid-cols-4
            ">

              {[
                {
                  label: 'Home',
                  path: '/',
                  icon: <FiHome size={17} />,
                },
                {
                  label: 'Membership',
                  path: '/membership',
                  icon: <FiShield size={17} />,
                },
                {
                  label: 'Updates',
                  path: '/updates',
                  icon: <FiSearch size={17} />,
                },
                {
                  label: 'Register',
                  path: '/register',
                  icon: <FiArrowRight size={17} />,
                },
              ].map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="
                    group flex flex-col
                    items-center justify-center
                    gap-3 rounded-xl border
                    border-ems-border
                    bg-ems-card p-4
                    transition-all duration-200
                    hover:-translate-y-1
                    hover:border-emergency-red/40
                    hover:bg-emergency-red/5
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-emergency-red
                  "
                >
                  <span className="
                    flex h-10 w-10
                    items-center justify-center
                    rounded-lg bg-emergency-red/10
                    text-emergency-red
                    transition-colors
                    group-hover:bg-emergency-red
                    group-hover:text-white
                  ">
                    {item.icon}
                  </span>

                  <span className="
                    text-xs font-semibold
                    text-ems-muted
                    transition-colors
                    group-hover:text-ems-white
                  ">
                    {item.label}
                  </span>
                </Link>
              ))}

            </div>
          </div>

          {/* =================================================
              EMERGENCY CONTACT
          ================================================= */}

          <div className="
            mt-10 rounded-2xl
            border border-emergency-red/20
            bg-emergency-red/5 p-5 sm:p-6
          ">

            <div className="
              mx-auto mb-3 flex h-11 w-11
              items-center justify-center
              rounded-xl bg-emergency-red/10
              text-emergency-red
            ">
              <FiPhone size={21} />
            </div>

            <h2 className="
              text-sm font-bold text-ems-white
            ">
              Are you experiencing an emergency?
            </h2>

            <p className="
              mx-auto mt-2 max-w-sm
              text-xs leading-relaxed
              text-ems-muted
            ">
              Don't waste time searching this website
              if you need urgent medical assistance.
              Contact emergency services directly.
            </p>

            <a
              href="tel:1514"
              className="
                mt-5 inline-flex
                items-center justify-center
                gap-2 rounded-xl
                bg-emergency-red px-7 py-3
                text-sm font-bold text-white
                shadow-lg shadow-emergency-red/20
                transition-all duration-200
                hover:-translate-y-0.5
                hover:bg-red-700
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-emergency-red
                focus-visible:ring-offset-2
                focus-visible:ring-offset-ems-dark
              "
            >
              <FiPhone size={16} />
              Call 1514
            </a>

          </div>

          {/* Footer */}

          <p className="
            mt-8 text-[11px]
            text-ems-muted/60
          ">
            EMS Kenya · Emergency Response System
          </p>

        </div>
      </main>
    </MainLayout>
  );
}