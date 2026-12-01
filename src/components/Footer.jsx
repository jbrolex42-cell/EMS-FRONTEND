import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FiPhone,
  FiMail,
  FiMapPin,
  FiFacebook,
  FiInstagram,
  FiTwitter,
  FiYoutube,
  FiHeart,
  FiArrowRight,
  FiArrowUp,
  FiShield,
  FiClock,
  FiActivity,
  FiExternalLink,
  FiAlertTriangle,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';

const SOCIAL_LINKS = [
  {
    label: 'Facebook',
    Icon: FiFacebook,
    href: 'https://www.facebook.com/profile.php?id=61574262032887',
  },
  {
    label: 'Instagram',
    Icon: FiInstagram,
    href: 'https://www.instagram.com/iced.rolex?igsh=MTZ6NmlwamNidmE0NQ==',
  },
  {
    label: 'X (Twitter)',
    Icon: FiTwitter,
    href: 'https://x.com/kenduniccur',
  },
  {
    label: 'YouTube',
    Icon: FiYoutube,
    href: 'https://youtube.com/@gamer254-k4c?si=aumUBJ2NgFAhbf-t',
  },
  {
    label: 'WhatsApp',
    Icon: FaWhatsapp,
    href: 'https://wa.me/qr/WYE74MOMBBA3J1',
  },
];

const SERVICES = [
  { label: 'Emergency Dispatch', to: '/emergency' },
  { label: 'Ambulance Network', to: '/ambulances' },
  { label: 'Motorcycle Response', to: '/services' },
  { label: 'Air Evacuation', to: '/services' },
  { label: 'Medical Taxi Escort', to: '/services' },
  { label: 'Telemedicine', to: '/services' },
];

const MEMBERSHIPS = [
  { label: 'Individual Cover', to: '/membership' },
  { label: 'Family Package', to: '/membership' },
  { label: 'Mum & Dad Cover', to: '/membership' },
  { label: 'Corporate Cover', to: '/membership' },
  { label: 'School Cover', to: '/membership' },
  { label: 'SACCO Package', to: '/membership' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms of Service', to: '/terms-of-service' },
  { label: 'KMPDC Compliance', to: '/kmpdc-compliance' },
  { label: 'SHA Integration', to: '/sha-integration' },
];

const CONTACT = {
  phone: '0757 751 980',
  email: 'info@ems.co.ke',
  location: 'Nairobi, Kenya — 47 Counties',
  ussd: '*888#',
  whatsapp: 'https://wa.me/qr/WYE74MOMBBA3J1',
};

const HEADING_CLASS =
  'text-slate-900 font-bold text-sm uppercase tracking-widest';

const FOOTER_LINK_CLASS = `
  group flex items-center gap-1
  w-fit text-sm text-slate-600
  hover:text-red-600
  transition-colors duration-200
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-red-500
  rounded-sm
`;

function FooterHeading({ children }) {
  return (
    <h3 className={HEADING_CLASS}>
      {children}
    </h3>
  );
}

function FooterLinkList({ links }) {
  return (
    <ul className="space-y-3">
      {links.map(({ label, to }) => (
        <li key={label}>
          <Link to={to} className={FOOTER_LINK_CLASS}>
            <span>{label}</span>
            <FiArrowRight
              size={12}
              className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SocialLinks() {
  return (
    <div className="flex flex-wrap gap-2.5">
      {SOCIAL_LINKS.map(({ label, Icon, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit EMS Kenya on ${label}`}
          title={label}
          className="
            flex h-10 w-10 items-center justify-center
            rounded-xl border border-slate-200 bg-slate-50
            text-slate-600 transition-all duration-200
            hover:border-red-200 hover:bg-red-50
            hover:text-red-600 hover:-translate-y-0.5
            focus-visible:outline-none focus-visible:ring-2
            focus-visible:ring-red-500
          "
        >
          <Icon size={17} />
        </a>
      ))}
    </div>
  );
}

function ContactItem({ Icon, children, href, red = false }) {
  const content = (
    <>
      <Icon
        size={16}
        className={`mt-0.5 shrink-0 ${
          red ? 'text-red-600' : 'text-slate-500'
        }`}
      />
      <span className="text-sm leading-6 text-slate-600">
        {children}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        className="flex items-start gap-3 group hover:text-red-600 transition-colors"
      >
        {content}
      </a>
    );
  }

  return (
    <div className="flex items-start gap-3">
      {content}
    </div>
  );
}

function DonationSection() {
  return (
    <section
      aria-labelledby="donation-heading"
      className="
        relative overflow-hidden rounded-2xl
        border border-red-200
        bg-gradient-to-br from-red-50 via-white to-orange-50
      "
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-red-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-orange-200/40 blur-3xl" />

      <div className="relative p-6 md:p-8">
        <div className="flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-100">
              <FiHeart className="text-red-600" size={22} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                Support Emergency Response
              </p>

              <h3
                id="donation-heading"
                className="mt-2 text-xl font-bold text-slate-900 md:text-2xl"
              >
                Every Second Saves a Life.
              </h3>

              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
                Your contribution helps EMS Kenya strengthen emergency
                response, support community EMTs, and help provide
                life-saving care across Kenya.
              </p>
            </div>
          </div>

          <Link
            to="/donate"
            className="
              inline-flex shrink-0 items-center justify-center gap-2
              rounded-xl bg-red-600 px-6 py-3.5
              text-sm font-bold text-white
              shadow-lg shadow-red-600/20
              transition-all duration-200
              hover:-translate-y-0.5 hover:bg-red-700
              hover:shadow-xl
              focus-visible:outline-none focus-visible:ring-4
              focus-visible:ring-red-500/30
            "
          >
            <FiHeart size={17} />
            Donate Now
            <FiArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-red-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-green-500" />

            <span className="text-xs font-medium text-slate-600">
              M-PESA & Bank Transfer Supported
            </span>
          </div>

          <span className="text-xs leading-5 text-slate-500">
            Ambulance • Emergency Response • Community EMT • General Support
          </span>
        </div>
      </div>
    </section>
  );
}

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }, []);

  return (
    <footer className="relative mt-24 w-full overflow-hidden border-t border-slate-200 bg-white text-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">

        {/* Emergency contact banner */}
        <div className="mb-12 flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <FiAlertTriangle size={21} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Need emergency assistance?
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Contact our emergency response team.
              </p>
            </div>
          </div>

          <a
            href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
            className="
              inline-flex items-center justify-center gap-2
              rounded-xl bg-red-600 px-5 py-3
              text-sm font-bold text-white
              hover:bg-red-700 transition-colors
              focus-visible:outline-none focus-visible:ring-4
              focus-visible:ring-red-500/30
            "
          >
            <FiPhone size={16} />
            Call {CONTACT.phone}
          </a>
        </div>

        {/* Main footer columns */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">

          {/* Brand */}
          <div className="space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-3"
              aria-label="EMS Kenya Home"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 shadow-md shadow-red-600/20">
                <span className="font-display text-lg font-bold text-white">
                  EMS
                </span>
              </div>

              <div>
                <div className="text-base font-bold text-slate-900">
                  EMS Kenya
                </div>

                <div className="text-xs font-medium text-slate-500">
                  Emergency Medical System
                </div>
              </div>
            </Link>

            <p className="max-w-sm text-sm leading-7 text-slate-600">
              Kenya's emergency dispatch network. Powered by real-time
              GPS, AI-assisted triage, and community EMTs. Serving
              communities across Kenya.
            </p>

            <SocialLinks />

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FiShield size={14} className="text-green-600" />
              Emergency-focused healthcare support
            </div>
          </div>

          {/* Services */}
          <div className="space-y-5">
            <FooterHeading>Services</FooterHeading>
            <FooterLinkList links={SERVICES} />
          </div>

          {/* Membership */}
          <div className="space-y-5">
            <FooterHeading>Membership</FooterHeading>
            <FooterLinkList links={MEMBERSHIPS} />
          </div>

          {/* Contact */}
          <div className="space-y-5">
            <FooterHeading>Contact</FooterHeading>

            <div className="space-y-4">
              <ContactItem
                Icon={FiPhone}
                href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
                red
              >
                {CONTACT.phone}
              </ContactItem>

              <ContactItem
                Icon={FiMail}
                href={`mailto:${CONTACT.email}`}
              >
                {CONTACT.email}
              </ContactItem>

              <ContactItem Icon={FiMapPin}>
                {CONTACT.location}
              </ContactItem>

              <ContactItem
                Icon={FaWhatsapp}
                href={CONTACT.whatsapp}
              >
                WhatsApp Support
              </ContactItem>
            </div>

            {/* USSD */}
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
                USSD Access
              </p>

              <p className="mt-1 text-lg font-bold tracking-wide text-red-700">
                {CONTACT.ussd}
              </p>

              <p className="mt-1 text-xs text-slate-600">
                Works on supported mobile networks.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FiClock size={14} />
              Emergency support information
            </div>
          </div>
        </div>

        {/* Donation */}
        <div className="mt-14">
          <DonationSection />
        </div>

        {/* Legal links and copyright */}
        <div className="mt-12 flex flex-col items-center justify-between gap-5 border-t border-slate-200 pt-8 md:flex-row">
          <div className="space-y-1 text-center md:text-left">
            <p className="text-sm text-slate-500">
              © {currentYear} EMS Kenya. All rights reserved.
            </p>

            <p className="text-xs text-slate-400">
              Developed by ROLEX.
            </p>
          </div>

          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap justify-center gap-x-6 gap-y-3"
          >
            {LEGAL_LINKS.map(({ label, to }) => (
              <Link
                key={label}
                to={to}
                className="
                  text-xs font-medium text-slate-500
                  transition-colors hover:text-red-600
                  focus-visible:outline-none focus-visible:ring-2
                  focus-visible:ring-red-500 rounded-sm
                "
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Back to top */}
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={scrollToTop}
            className="
              inline-flex items-center gap-2
              rounded-full border border-slate-200
              bg-slate-50 px-4 py-2
              text-xs font-semibold text-slate-600
              hover:border-red-200 hover:bg-red-50 hover:text-red-600
              transition-all duration-200
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-red-500
            "
          >
            Back to top
            <FiArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}