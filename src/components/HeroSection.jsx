import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiShield,
  FiClock,
  FiMapPin,
  FiPhone,
  FiMessageCircle,
  FiActivity,
  FiCheckCircle,
  FiHeart,
  FiZap,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import EmergencyButton from './EmergencyButton';

const HERO_STATS = [
  {
    Icon: FiClock,
    value: '<13 min',
    label: 'Urban response target',
    description: 'Target response time',
  },
  {
    Icon: FiMapPin,
    value: '47',
    label: 'Counties',
    description: 'Nationwide coverage goal',
  },
  {
    Icon: FiShield,
    value: '24/7',
    label: 'Emergency support',
    description: 'Round-the-clock availability',
  },
];

const EMERGENCY_CONTACTS = [
  {
    label: 'Toll Free',
    value: '1514',
    href: 'tel:1514',
    Icon: FiPhone,
    description: 'Call support',
  },
  {
    label: 'Mobile',
    value: '0757 751 980',
    href: 'tel:+254757751980',
    Icon: FiPhone,
    description: 'Direct assistance',
  },
  {
    label: 'USSD',
    value: '*888#',
    href: null,
    Icon: FiActivity,
    description: 'Mobile network access',
  },
  {
    label: 'WhatsApp',
    value: '0757 751 980',
    href: 'https://wa.me/254757751980',
    Icon: FaWhatsapp,
    description: 'Message our team',
  },
];

function AvailabilityBadge() {
  return (
    <div className="
      inline-flex items-center gap-2.5
      rounded-full border border-green-200
      bg-green-50 px-4 py-2
      text-xs font-bold text-green-800
    ">
      <span className="relative flex h-2.5 w-2.5">
        <span className="
          absolute inline-flex h-full w-full
          animate-ping rounded-full bg-green-400 opacity-60
          motion-reduce:animate-none
        " />

        <span className="
          relative inline-flex h-2.5 w-2.5
          rounded-full bg-green-600
        " />
      </span>

      Emergency support information
    </div>
  );
}

function HeroStat({ Icon, value, label }) {
  return (
    <div className="
      group rounded-2xl border border-slate-200
      bg-white p-3 text-center shadow-sm
      transition-all duration-300
      hover:-translate-y-1 hover:border-red-200
      hover:shadow-lg hover:shadow-red-100/50
      sm:p-4
    ">
      <div className="
        mb-2 flex justify-center
      ">
        <div className="
          flex h-9 w-9 items-center justify-center
          rounded-xl bg-red-50 text-red-600
          transition-colors group-hover:bg-red-100
        ">
          <Icon size={18} />
        </div>
      </div>

      <div className="
        text-base font-extrabold text-slate-950
        sm:text-xl
      ">
        {value}
      </div>

      <div className="
        mt-1 text-[10px] font-medium
        leading-relaxed text-slate-500
        sm:text-xs
      ">
        {label}
      </div>
    </div>
  );
}

function ContactCard({ contact }) {
  const { label, value, href, Icon, description } = contact;

  const content = (
    <>
      <div className="
        mx-auto mb-2 flex h-9 w-9
        items-center justify-center
        rounded-xl bg-red-50 text-red-600
        transition-colors group-hover:bg-red-100
      ">
        <Icon size={17} />
      </div>

      <div className="
        text-xs font-semibold text-slate-500
      ">
        {label}
      </div>

      <div className="
        mt-1 break-words text-sm
        font-extrabold text-slate-900
        group-hover:text-red-600
        transition-colors
      ">
        {value}
      </div>

      <div className="
        mt-1 text-[10px] text-slate-400
      ">
        {description}
      </div>
    </>
  );

  const className = `
    group rounded-2xl border border-slate-200
    bg-white p-3 text-center shadow-sm
    transition-all duration-200
    hover:-translate-y-0.5 hover:border-red-200
    hover:shadow-md
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-red-500
    sm:p-4
  `;

  if (href) {
    return (
      <a
        href={href}
        target={href.startsWith('https://') ? '_blank' : undefined}
        rel={href.startsWith('https://') ? 'noopener noreferrer' : undefined}
        aria-label={`${label}: ${value}`}
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <div className={className}>
      {content}
    </div>
  );
}

function ComplianceNote() {
  const items = [
    'KMPDC compliance',
    'SHA ECCIF integration',
    'ODPC compliance',
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {items.map((item) => (
        <span
          key={item}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500"
        >
          <FiCheckCircle
            size={13}
            className="shrink-0 text-green-600"
          />
          {item}
        </span>
      ))}
    </div>
  );
}

export default function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="
        relative isolate flex min-h-screen
        w-full items-center overflow-hidden
        bg-white pt-24
      "
    >
      {/* Background grid */}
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
          backgroundSize: '60px 60px',
        }}
      />

      {/* Decorative backgrounds */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -right-40 top-1/4
          h-[500px] w-[500px] rounded-full
          bg-red-100/70 blur-3xl
        "
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -bottom-40 -left-40
          h-[450px] w-[450px] rounded-full
          bg-red-50 blur-3xl
        "
      />

      <div className="
        relative mx-auto w-full max-w-7xl
        px-4 py-16 sm:px-6 sm:py-20
        lg:px-8 lg:py-24
      ">
        <div className="
          grid items-center gap-14
          lg:grid-cols-2 lg:gap-12
        ">

          {/* LEFT: Hero content */}
          <div className="space-y-8">

            <AvailabilityBadge />

            {/* Main heading */}
            <div>
              <p className="
                mb-4 text-xs font-bold uppercase
                tracking-[0.25em] text-slate-500
              ">
                EMS Kenya • Emergency Medical Response
              </p>

              <h1
                id="hero-heading"
                className="
                  font-display text-5xl
                  leading-[0.98] tracking-wide
                  text-slate-950
                  sm:text-6xl
                  lg:text-7xl
                  xl:text-8xl
                "
              >
                EMERGENCY
                <br />

                <span className="text-red-600">
                  RESPONSE
                </span>

                <br />

                IN MINUTES
              </h1>
            </div>

            {/* Description */}
            <p className="
              max-w-xl text-base leading-8
              text-slate-600 sm:text-lg
            ">
              Get connected to emergency assistance through
              ambulance coordination, EMT support, and motorcycle
              first responders. Help starts with one connection.
            </p>

            {/* Trust indicators */}
            <div className="flex flex-wrap gap-3">
              <span className="
                inline-flex items-center gap-2
                rounded-lg bg-slate-100 px-3 py-2
                text-xs font-semibold text-slate-700
              ">
                <FiZap className="text-red-600" size={14} />
                GPS-enabled dispatch
              </span>

              <span className="
                inline-flex items-center gap-2
                rounded-lg bg-slate-100 px-3 py-2
                text-xs font-semibold text-slate-700
              ">
                <FiActivity className="text-red-600" size={14} />
                EMT network
              </span>

              <span className="
                inline-flex items-center gap-2
                rounded-lg bg-slate-100 px-3 py-2
                text-xs font-semibold text-slate-700
              ">
                <FiHeart className="text-red-600" size={14} />
                Emergency care
              </span>
            </div>

            {/* Statistics */}
            <div className="
              grid grid-cols-3 gap-3 sm:gap-4
            ">
              {HERO_STATS.map((stat) => (
                <HeroStat
                  key={stat.label}
                  {...stat}
                />
              ))}
            </div>

            {/* Action buttons */}
            <div className="
              flex flex-col gap-3
              sm:flex-row sm:flex-wrap
            ">
              <Link
                to="/register"
                className="
                  inline-flex items-center
                  justify-center gap-3
                  rounded-xl bg-red-600 px-7 py-4
                  text-sm font-bold text-white
                  shadow-lg shadow-red-600/20
                  transition-all duration-200
                  hover:-translate-y-0.5 hover:bg-red-700
                  hover:shadow-xl
                  focus-visible:outline-none
                  focus-visible:ring-4
                  focus-visible:ring-red-500/30
                  sm:text-base
                "
              >
                Get Emergency Cover
                <FiArrowRight size={17} />
              </Link>

              <Link
                to="/membership"
                className="
                  inline-flex items-center
                  justify-center gap-2
                  rounded-xl border border-slate-300
                  bg-white px-7 py-4
                  text-sm font-bold text-slate-800
                  transition-all duration-200
                  hover:-translate-y-0.5
                  hover:border-red-300 hover:bg-red-50
                  hover:text-red-700
                  focus-visible:outline-none
                  focus-visible:ring-4
                  focus-visible:ring-red-500/20
                  sm:text-base
                "
              >
                Explore Membership
              </Link>
            </div>

            {/* Compliance */}
            <ComplianceNote />
          </div>

          {/* RIGHT: Emergency assistance */}
          <div className="
            flex flex-col items-center
            justify-center gap-8
          ">

            {/* SOS introduction */}
            <div className="space-y-3 text-center">
              <div className="
                inline-flex items-center gap-2
                text-xs font-bold uppercase
                tracking-[0.2em] text-red-600
              ">
                <FiAlertTriangle size={15} />
                Emergency Assistance
              </div>

              <h2 className="
                text-2xl font-bold text-slate-900
                sm:text-3xl
              ">
                Need Help Right Now?
              </h2>

              <p className="
                mx-auto max-w-sm text-sm leading-6
                text-slate-600
              ">
                Use the SOS button to proceed to the emergency
                request page and request assistance.
              </p>
            </div>

            {/* SOS button container */}
            <div className="
              relative flex w-full items-center
              justify-center overflow-hidden
              rounded-3xl border border-red-100
              bg-red-50/70 px-4 py-12 shadow-sm
            ">
              <div
                aria-hidden="true"
                className="
                  pointer-events-none absolute
                  h-64 w-64 rounded-full
                  border border-red-200/60
                "
              />

              <div
                aria-hidden="true"
                className="
                  pointer-events-none absolute
                  h-48 w-48 rounded-full
                  border border-red-200/60
                "
              />

              <div className="relative z-10">
                <EmergencyButton size="lg" />
              </div>
            </div>

            {/* Direct contact details */}
            <div className="w-full max-w-sm">
              <div className="mb-4 text-center">
                <p className="
                  text-xs font-bold uppercase
                  tracking-[0.2em] text-slate-500
                ">
                  Other ways to reach us
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {EMERGENCY_CONTACTS.map((contact) => (
                  <ContactCard
                    key={contact.label}
                    contact={contact}
                  />
                ))}
              </div>

              {/* Contact reminder */}
              <div className="
                mt-4 flex items-start gap-2
                rounded-xl border border-blue-100
                bg-blue-50 p-3
              ">
                <FiShield
                  size={15}
                  className="mt-0.5 shrink-0 text-blue-600"
                />

                <p className="
                  text-xs leading-5 text-blue-800
                ">
                  If you are in immediate danger, contact
                  emergency services directly. USSD availability
                  depends on your mobile network.
                </p>
              </div>

              {/* WhatsApp CTA */}
              <a
                href="https://wa.me/254757751980"
                target="_blank"
                rel="noopener noreferrer"
                className="
                  mt-4 flex items-center justify-center
                  gap-2 rounded-xl border border-green-200
                  bg-green-50 px-4 py-3
                  text-sm font-bold text-green-700
                  transition-all hover:bg-green-100
                  focus-visible:outline-none
                  focus-visible:ring-2 focus-visible:ring-green-500
                "
              >
                <FaWhatsapp size={18} />
                Chat with EMS Kenya
                <FiArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}