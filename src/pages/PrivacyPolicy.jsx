import { useMemo, useState } from 'react';
import MainLayout from '../layouts/MainLayout';
import {
  FiShield,
  FiMapPin,
  FiDatabase,
  FiLock,
  FiUsers,
  FiMail,
  FiChevronDown,
  FiChevronUp,
  FiSearch,
  FiPrinter,
  FiDownload,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPhone,
  FiExternalLink,
  FiEye,
  FiActivity,
  FiHeart,
  FiX,
} from 'react-icons/fi';

const SECTIONS = [
  {
    id: 'information',
    Icon: FiDatabase,
    title: '1. Information We Collect',
    summary: 'The personal and technical information we collect.',
    body: `We collect information you provide directly when registering, requesting emergency assistance, subscribing to membership services, or interacting with our platform.

This information may include:
• Full name and contact information.
• Phone number and national identification details.
• Next-of-kin and emergency contact information.
• Medical history and relevant emergency health information.
• Membership and subscription information.
• Payment and transaction records where applicable.

We also automatically collect certain technical information, including device information, IP address, platform usage data, and USSD session information for users accessing our services through *888#.

Real-time GPS location may also be collected during an active emergency request to facilitate accurate dispatch and emergency response.`,
  },
  {
    id: 'location',
    Icon: FiMapPin,
    title: '2. How We Use Location Data',
    summary: 'How GPS information supports emergency response.',
    body: `Location information is essential to providing fast and effective emergency medical assistance.

We use your live GPS location to:
• Identify your current emergency location.
• Dispatch the nearest available ambulance.
• Locate motorcycle emergency responders.
• Coordinate air evacuation where necessary.
• Share your position with the assigned EMT and ambulance crew.
• Help the receiving hospital prepare for your arrival.

Location tracking is intended to operate during an active emergency request and dispatch session. We do not intend to continuously track users in the background outside active emergency sessions.

Location information may be retained as part of emergency case records for medical, operational, legal, and regulatory purposes.`,
  },
  {
    id: 'sharing',
    Icon: FiUsers,
    title: '3. Sharing Information With Third Parties',
    summary: 'Who may access your information and why.',
    body: `We only share personal information where necessary to deliver emergency medical services, fulfill legal obligations, or support legitimate healthcare operations.

Information may be shared with:

• Emergency Medical Technicians (EMTs): To coordinate emergency response and provide appropriate care.
• Ambulance and rescue crews: To facilitate patient pickup, transportation, and treatment.
• Partner hospitals: To support emergency admission and continuity of care.
• Social Health Authority (SHA): For applicable ECCIF claims and healthcare administration.
• Kenya Medical Practitioners and Dentists Council (KMPDC): Where disclosure is required for regulatory compliance and audits.
• Authorized service providers: Where necessary for secure payment processing, communication, hosting, and platform operations.

We do not sell personal or health information to advertisers or unrelated third parties.

Any third-party access should be limited to information reasonably necessary for the relevant purpose and subject to appropriate confidentiality and security obligations.`,
  },
  {
    id: 'security',
    Icon: FiLock,
    title: '4. Data Security',
    summary: 'How we protect sensitive personal information.',
    body: `We take appropriate technical and organizational measures to protect personal, medical, and location information against unauthorized access, alteration, disclosure, loss, or destruction.

Our security practices include:
• Encryption of information in transit and at rest.
• Role-based access controls for patient records.
• Restricted access for authorized operational personnel.
• Secure password hashing.
• Administrative access controls.
• Monitoring and appropriate security procedures.
• Measures intended to prevent unauthorized disclosure.

Patient records are intended to be accessible only to authorized personnel with a legitimate operational or medical need, including on-duty EMTs, dispatch administrators, and relevant partner hospital staff.

Although we take reasonable steps to protect your information, no internet-based system can guarantee absolute security.`,
  },
  {
    id: 'retention',
    Icon: FiClock,
    title: '5. Data Retention',
    summary: 'How long we keep your information.',
    body: `We retain personal information only for as long as reasonably necessary to fulfill the purposes for which it was collected, meet legal obligations, resolve disputes, and maintain essential operational records.

Emergency case records, including relevant timelines and location history, are intended to be retained for a minimum of seven years in line with applicable Kenyan medical records requirements.

Membership and billing information may be retained throughout an active membership and for the applicable statutory retention period thereafter.

When information is no longer required, we take appropriate steps to securely delete, anonymize, or otherwise dispose of it, subject to applicable legal obligations.`,
  },
  {
    id: 'rights',
    Icon: FiShield,
    title: '6. Your Privacy Rights',
    summary: 'Your rights under the Kenya Data Protection Act.',
    body: `Under the Kenya Data Protection Act, 2019, and applicable regulations, you may have the right to:

• Be informed about how your personal information is used.
• Access personal information held about you.
• Request correction of inaccurate or incomplete information.
• Request deletion of personal information where legally applicable.
• Object to certain forms of data processing.
• Request restriction of processing in applicable circumstances.
• Withdraw consent where processing is based on consent.
• Lodge a complaint with the Office of the Data Protection Commissioner (ODPC).

Requests for deletion may be subject to legal and medical record retention requirements, particularly where information forms part of an emergency medical case.

You may also withdraw consent for non-essential communications through your account settings or by contacting our support team.

We aim to respond to privacy requests within 14 working days, subject to applicable legal requirements and the complexity of the request.`,
  },
  {
    id: 'cookies',
    Icon: FiEye,
    title: '7. Cookies and Platform Technologies',
    summary: 'How our website and application use technical information.',
    body: `Our website and digital services may use cookies, local storage, and similar technologies to support essential platform functionality and improve user experience.

These technologies may be used to:
• Maintain login sessions.
• Remember user preferences.
• Support account security.
• Improve platform performance.
• Understand general platform usage.

Where required, we will seek appropriate consent before using non-essential cookies or similar technologies.

You can manage cookies through your browser settings. Disabling certain cookies may affect some platform features.`,
  },
  {
    id: 'communications',
    Icon: FiMail,
    title: '8. Communications and Notifications',
    summary: 'How we communicate with you.',
    body: `We may contact you through SMS, phone calls, email, in-app notifications, or other supported communication channels.

Communications may include:
• Emergency dispatch updates.
• Ambulance arrival notifications.
• Hospital coordination information.
• Membership and subscription notifications.
• Account security alerts.
• Important service announcements.
• Non-essential promotional communications where permitted.

Emergency and essential service notifications may continue where necessary to provide the service or fulfill legal obligations.

You may opt out of non-essential marketing communications where applicable.`,
  },
  {
    id: 'children',
    Icon: FiHeart,
    title: '9. Children and Vulnerable Patients',
    summary: 'How we handle information relating to minors.',
    body: `Our emergency medical services may be used to assist children and vulnerable individuals during medical emergencies.

Where personal information relates to a child, we process that information in accordance with applicable Kenyan data protection laws and safeguards.

Where required, we seek authorization from a parent, guardian, or other legally authorized representative.

Emergency information may be processed when necessary to protect an individual's vital interests or provide urgent medical assistance, as permitted by applicable law.`,
  },
  {
    id: 'changes',
    Icon: FiFileText,
    title: '10. Changes to This Privacy Policy',
    summary: 'How updates to this policy are communicated.',
    body: `We may periodically update this Privacy Policy to reflect changes in our services, technology, operational practices, or applicable legislation.

When changes are made, we will update the revision date displayed on this page.

Where significant changes materially affect your privacy rights or how your information is processed, we will take reasonable steps to communicate those changes through appropriate channels.

We encourage users to review this policy periodically.`,
  },
  {
    id: 'contact',
    Icon: FiMail,
    title: '11. Contact Our Data Protection Officer',
    summary: 'How to contact us about privacy concerns.',
    body: `If you have questions, concerns, or requests relating to your personal information, contact our team through the following channels:

Email: info@ems.co.ke
Toll-free support: 1514
Office: Nairobi, Kenya

You may contact us regarding:
• Access to your personal information.
• Correction of inaccurate records.
• Data deletion requests where legally permitted.
• Questions about location tracking.
• Security concerns or suspected data breaches.
• Complaints about how your information is handled.

We aim to respond to data requests within 14 working days.

You may also contact the Office of the Data Protection Commissioner (ODPC) in Kenya if you wish to raise a formal data protection complaint.`,
  },
];

const HIGHLIGHTS = [
  {
    Icon: FiLock,
    title: 'Your data is protected',
    description: 'Security measures help protect your personal and medical information.',
  },
  {
    Icon: FiMapPin,
    title: 'Limited location tracking',
    description: 'GPS location is used for active emergency response sessions.',
  },
  {
    Icon: FiUsers,
    title: 'Controlled data sharing',
    description: 'Information is shared with authorized emergency and healthcare partners.',
  },
  {
    Icon: FiShield,
    title: 'Your rights matter',
    description: 'You can request access, correction, and deletion where legally permitted.',
  },
];

export default function PrivacyPolicy() {
  const [search, setSearch] = useState('');
  const [expandedSections, setExpandedSections] = useState(
    SECTIONS.map((section) => section.id)
  );
  const [showAll, setShowAll] = useState(true);

  const filteredSections = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return SECTIONS;

    return SECTIONS.filter((section) =>
      [
        section.title,
        section.summary,
        section.body,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [search]);

  const toggleSection = (id) => {
    setExpandedSections((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleAll = () => {
    if (showAll) {
      setExpandedSections([]);
    } else {
      setExpandedSections(filteredSections.map((section) => section.id));
    }

    setShowAll(!showAll);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const content = [
      'EMS KENYA - PRIVACY POLICY',
      'Last updated: December 2026',
      '',
      'EMS Kenya operates an emergency medical dispatch platform.',
      'This policy explains how personal information is collected, used, and protected.',
      '',
      ...SECTIONS.map(
        (section) =>
          `${section.title}\n\n${section.body}\n`
      ),
      '',
      'CONTACT',
      'Email: info@ems.co.ke',
      'Toll-free: 1514',
      'Nairobi, Kenya',
    ].join('\n');

    const blob = new Blob([content], {
      type: 'text/plain;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'EMS-Kenya-Privacy-Policy.txt';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-ems-dark">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-white/5">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-32 -right-20 w-96 h-96 rounded-full bg-emergency-red/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-blue-500/5 blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emergency-red/10 border border-emergency-red/20 mb-6">
                <FiShield className="text-emergency-red" size={14} />
                <span className="text-emergency-red text-xs font-semibold uppercase tracking-widest">
                  Legal & Privacy
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-ems-white leading-tight">
                Your Privacy.
                <span className="block text-emergency-red">
                  Our Responsibility.
                </span>
              </h1>

              <p className="text-ems-muted mt-6 text-base sm:text-lg leading-relaxed max-w-2xl">
                Your personal information helps us coordinate emergency
                medical assistance. We are committed to protecting your
                privacy, securing your data, and respecting your rights.
              </p>

              <div className="flex flex-wrap items-center gap-4 mt-8 text-sm text-ems-muted">
                <div className="flex items-center gap-2">
                  <FiClock size={15} className="text-emergency-red" />
                  Last updated: December 2026
                </div>

                <span className="hidden sm:block w-1 h-1 rounded-full bg-ems-muted" />

                <div className="flex items-center gap-2">
                  <FiFileText size={15} className="text-emergency-red" />
                  {SECTIONS.length} policy sections
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-8 print:hidden">
                <button
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white font-semibold text-sm transition-all"
                >
                  <FiPrinter size={16} />
                  Print Policy
                </button>

                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-ems-white font-semibold text-sm transition-all"
                >
                  <FiDownload size={16} />
                  Download Policy
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main content */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Introduction */}
          <div className="ems-card mb-10 border border-white/10">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 flex-shrink-0 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center">
                <FiShield className="text-emergency-red" size={22} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-ems-white mb-2">
                  Your privacy is important to us
                </h2>

                <p className="text-sm text-ems-muted leading-relaxed">
                  EMS Kenya ("we", "us", or "our") operates an emergency
                  medical dispatch platform across all 47 counties in Kenya.
                  This Privacy Policy explains what information we collect,
                  why we collect it, how it is used, who it may be shared
                  with, and the rights you have over your personal data.
                </p>

                <p className="text-sm text-ems-muted leading-relaxed mt-3">
                  This policy applies to our mobile application, website,
                  and *888# USSD service. Please read it carefully to
                  understand our privacy practices.
                </p>
              </div>
            </div>
          </div>

          {/* Privacy highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
            {HIGHLIGHTS.map(({ Icon, title, description }) => (
              <div
                key={title}
                className="ems-card border border-white/5 hover:border-emergency-red/30 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-emergency-red/10 flex items-center justify-center mb-4 group-hover:bg-emergency-red/20 transition-colors">
                  <Icon size={19} className="text-emergency-red" />
                </div>

                <h3 className="text-ems-white font-semibold text-sm mb-2">
                  {title}
                </h3>

                <p className="text-ems-muted text-xs leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>

          {/* Important notice */}
          <div className="flex gap-3 p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 mb-10">
            <FiActivity className="text-blue-400 flex-shrink-0 mt-0.5" size={18} />

            <div>
              <h3 className="text-sm text-ems-white font-semibold mb-1">
                Emergency assistance comes first
              </h3>

              <p className="text-xs text-ems-muted leading-relaxed">
                During an emergency, we may process necessary personal
                information to protect life, coordinate medical assistance,
                and support the delivery of urgent healthcare services,
                subject to applicable data protection laws.
              </p>
            </div>
          </div>

          {/* Policy navigation and content */}
          <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8 items-start">
            {/* Table of contents */}
            <aside className="lg:sticky lg:top-28 print:hidden">
              <div className="ems-card border border-white/5">
                <h3 className="text-ems-white font-bold text-sm mb-4">
                  On this page
                </h3>

                <nav className="space-y-1">
                  {SECTIONS.map((section) => (
                    <button
                      key={section.id}
                      onClick={() => scrollToSection(section.id)}
                      className="w-full flex items-center gap-2 text-left px-3 py-2.5 rounded-lg text-xs text-ems-muted hover:text-ems-white hover:bg-white/5 transition-all"
                    >
                      <section.Icon
                        size={14}
                        className="text-emergency-red flex-shrink-0"
                      />

                      <span>{section.title.replace(/^\d+\.\s*/, '')}</span>
                    </button>
                  ))}
                </nav>

                <div className="border-t border-white/10 mt-4 pt-4">
                  <p className="text-xs text-ems-muted mb-2">
                    Need assistance?
                  </p>

                  <a
                    href="mailto:info@ems.co.ke"
                    className="flex items-center gap-2 text-xs text-emergency-red hover:underline"
                  >
                    <FiMail size={14} />
                    Contact our team
                  </a>

                  <a
                    href="tel:1514"
                    className="flex items-center gap-2 text-xs text-emergency-red hover:underline mt-3"
                  >
                    <FiPhone size={14} />
                    Toll-free: 1514
                  </a>
                </div>
              </div>
            </aside>

            {/* Policy sections */}
            <div className="min-w-0">
              {/* Search and controls */}
              <div className="flex flex-col sm:flex-row gap-3 mb-6 print:hidden">
                <div className="relative flex-1">
                  <FiSearch
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search privacy policy..."
                    className="w-full pl-11 pr-10 py-3 rounded-xl bg-ems-card border border-white/10 text-sm text-ems-white placeholder:text-ems-muted focus:outline-none focus:border-emergency-red/50 transition-all"
                    aria-label="Search privacy policy"
                  />

                  {search && (
                    <button
                      onClick={() => setSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white"
                      aria-label="Clear search"
                    >
                      <FiX size={16} />
                    </button>
                  )}
                </div>

                <button
                  onClick={toggleAll}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-ems-white text-xs font-semibold transition-all"
                >
                  {showAll ? (
                    <>
                      <FiChevronUp size={15} />
                      Collapse all
                    </>
                  ) : (
                    <>
                      <FiChevronDown size={15} />
                      Expand all
                    </>
                  )}
                </button>
              </div>

              {search && (
                <p className="text-xs text-ems-muted mb-4">
                  {filteredSections.length} result(s) found for "{search}"
                </p>
              )}

              {/* Sections */}
              <div className="space-y-4">
                {filteredSections.map((section) => {
                  const isExpanded = expandedSections.includes(section.id);
                  const Icon = section.Icon;

                  return (
                    <article
                      id={section.id}
                      key={section.id}
                      className="ems-card border border-white/5 hover:border-white/10 transition-all scroll-mt-28"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`${section.id}-content`}
                        className="w-full flex items-center gap-4 text-left group"
                      >
                        <div className="w-11 h-11 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center flex-shrink-0 group-hover:bg-emergency-red/20 transition-colors">
                          <Icon size={19} className="text-emergency-red" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h2 className="text-sm sm:text-base font-bold text-ems-white">
                            {section.title}
                          </h2>

                          <p className="text-xs text-ems-muted mt-1">
                            {section.summary}
                          </p>
                        </div>

                        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center flex-shrink-0 text-ems-muted">
                          {isExpanded ? (
                            <FiChevronUp size={17} />
                          ) : (
                            <FiChevronDown size={17} />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          id={`${section.id}-content`}
                          className="mt-5 pt-5 border-t border-white/5"
                        >
                          <p className="text-sm text-ems-muted leading-7 whitespace-pre-line">
                            {section.body}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}

                {filteredSections.length === 0 && (
                  <div className="ems-card text-center py-14">
                    <FiSearch
                      size={30}
                      className="mx-auto text-ems-muted mb-4"
                    />

                    <h3 className="text-ems-white font-semibold mb-2">
                      No matching sections found
                    </h3>

                    <p className="text-xs text-ems-muted mb-5">
                      Try searching with different keywords.
                    </p>

                    <button
                      onClick={() => setSearch('')}
                      className="text-sm text-emergency-red hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                )}
              </div>

              {/* Contact card */}
              <div className="mt-8 rounded-2xl border border-emergency-red/20 bg-emergency-red/5 p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 text-emergency-red mb-3">
                      <FiShield size={18} />
                      <span className="text-xs font-bold uppercase tracking-widest">
                        We're here to help
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-ems-white mb-2">
                      Have a privacy concern?
                    </h2>

                    <p className="text-sm text-ems-muted leading-relaxed max-w-md">
                      Our team is available to assist with data access,
                      correction, privacy questions, and other concerns.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 flex-shrink-0">
                    <a
                      href="mailto:info@ems.co.ke"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emergency-red text-white text-sm font-semibold hover:bg-emergency-red/90 transition-all"
                    >
                      <FiMail size={16} />
                      Email us
                      <FiExternalLink size={13} />
                    </a>

                    <a
                      href="tel:1514"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-ems-white text-sm font-semibold hover:bg-white/10 transition-all"
                    >
                      <FiPhone size={16} />
                      Call 1514
                    </a>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-10 pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-3 text-xs text-ems-muted">
                <p>© {new Date().getFullYear()} EMS Kenya. All rights reserved.</p>
                <p>Privacy Policy · Kenya Data Protection Act, 2019</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }

          nav,
          aside,
          button,
          .print\\:hidden {
            display: none !important;
          }

          .ems-card {
            background: white !important;
            color: black !important;
            border: 1px solid #ddd !important;
            box-shadow: none !important;
            break-inside: avoid;
          }

          h1, h2, h3, p {
            color: black !important;
          }

          section {
            padding-top: 20px !important;
          }

          article > div[id$="-content"] {
            display: block !important;
          }
        }
      `}</style>
    </MainLayout>
  );
}