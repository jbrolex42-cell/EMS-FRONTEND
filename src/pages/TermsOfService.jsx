import { useMemo, useState } from 'react';
import MainLayout from '../layouts/MainLayout';
import {
  FiFileText,
  FiAlertTriangle,
  FiCreditCard,
  FiUserCheck,
  FiXCircle,
  FiPhone,
  FiShield,
  FiLock,
  FiActivity,
  FiChevronDown,
  FiChevronUp,
  FiSearch,
  FiCalendar,
  FiCheckCircle,
  FiInfo,
  FiExternalLink,
  FiBookOpen,
  FiArrowUp,
} from 'react-icons/fi';

const SECTIONS = [
  {
    id: 'eligibility',
    Icon: FiUserCheck,
    title: '1. Eligibility and Accounts',
    body: [
      `You must be at least 18 years old, or have a parent or legal guardian register and manage an account on your behalf where permitted, to use EMS Kenya services.`,
      `You agree to provide accurate, current and complete personal, identification, contact and medical information when registering or updating your account. Inaccurate or incomplete information may affect emergency coordination and response.`,
      `You are responsible for maintaining the confidentiality of your login credentials and for activities carried out through your account. Notify EMS Kenya promptly if you suspect unauthorised access.`,
      `You must not impersonate another person, create accounts using false information or use another person's account without permission.`,
    ],
  },
  {
    id: 'dispatch',
    Icon: FiPhone,
    title: '2. Emergency Dispatch Services',
    body: [
      `EMS Kenya provides a platform intended to facilitate connections between people requesting emergency assistance, independent emergency medical responders, ambulance operators and partner hospitals.`,
      `We aim to coordinate assistance as quickly as reasonably possible. However, ambulance availability, traffic, weather, road conditions, location accuracy, county infrastructure, network connectivity and other circumstances may affect response times. We cannot guarantee a specific arrival time.`,
      `The availability of dispatch services may vary depending on your location, operating conditions, responder availability and technical infrastructure.`,
      `EMS Kenya is not a substitute for professional medical advice, diagnosis or treatment. Where immediate medical assistance is required, contact the appropriate emergency service or go to the nearest suitable emergency healthcare facility.`,
      `Do not rely solely on the app if it is unavailable, your device has no network connection or you cannot complete an emergency request. Use an alternative available emergency communication channel.`,
    ],
  },
  {
    id: 'membership',
    Icon: FiCreditCard,
    title: '3. Membership Plans and Billing',
    body: [
      `EMS Kenya may offer Individual, Family, Mum & Dad, Corporate, School and SACCO membership packages, subject to availability and the terms presented when you subscribe.`,
      `Membership fees are charged according to the billing cycle selected during signup, which may be monthly or annually. Applicable prices, payment methods, renewal arrangements and plan benefits will be presented during the subscription process.`,
      `Fees are generally non-refundable once a dispatch has been initiated under your plan for the relevant billing period, subject to applicable consumer protection laws and any refund policy communicated to you.`,
      `Membership benefits, coverage limits, service availability and partner hospital networks may change. Where changes materially affect a subscription, EMS Kenya will provide notice as required by applicable law and the relevant membership agreement.`,
      `You are responsible for ensuring that your payment information is accurate and that applicable subscription payments can be processed.`,
    ],
  },
  {
    id: 'acceptable-use',
    Icon: FiShield,
    title: '4. Acceptable Use',
    body: [
      `You agree to use EMS Kenya services responsibly and only for lawful purposes.`,
      `You must not knowingly submit false emergency requests, misuse dispatch resources, interfere with the platform, attempt unauthorised access or disrupt services for other users.`,
      `You must not upload malicious software, attempt to bypass security controls, abuse other users or submit information that you do not have permission to share.`,
      `Misuse of emergency services can put lives at risk. EMS Kenya may investigate suspected misuse and take proportionate action, including restricting or suspending accounts where appropriate.`,
    ],
  },
  {
    id: 'medical',
    Icon: FiActivity,
    title: '5. Medical Services and Third-Party Providers',
    body: [
      `EMS Kenya facilitates coordination with independent EMTs, ambulance operators, healthcare facilities and other service providers. The specific responsibilities of each provider depend on the arrangements applicable to that service.`,
      `Medical assessment, diagnosis, treatment and clinical decisions are made by appropriately qualified healthcare professionals within their scope of practice.`,
      `Although we seek to work with appropriately qualified and authorised providers, service availability and clinical outcomes cannot be guaranteed by the platform.`,
      `You acknowledge that emergency care may involve decisions made by medical professionals based on the patient's condition, available resources and clinical requirements.`,
    ],
  },
  {
    id: 'liability',
    Icon: FiAlertTriangle,
    title: '6. Limitation of Liability',
    body: [
      `EMS Kenya provides a coordination platform and does not operate as a hospital or replace the professional responsibilities of independent healthcare providers.`,
      `To the maximum extent permitted by applicable Kenyan law, EMS Kenya is not responsible for delays or interruptions caused by circumstances outside its reasonable control, including natural disasters, network outages, road closures, traffic conditions and third-party service interruptions.`,
      `Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited by applicable law, including any liability that cannot legally be excluded.`,
      `Nothing in these Terms removes the rights or protections that users may have under applicable consumer protection, healthcare or data protection laws.`,
    ],
  },
  {
    id: 'sha',
    Icon: FiFileText,
    title: '7. SHA and Insurance Claims',
    body: [
      `Where applicable, EMS Kenya may facilitate emergency coordination and provide relevant operational documentation to support interactions involving SHA-empanelled healthcare facilities and eligible healthcare benefits.`,
      `Eligibility, benefit limits, claim requirements, approvals and reimbursement timelines are determined by the Social Health Authority (SHA) and applicable rules.`,
      `EMS Kenya does not guarantee that a particular emergency service, ambulance journey, treatment or hospital expense will qualify for SHA or ECCIF coverage.`,
      `Users are responsible for providing accurate membership information and should verify their registration and benefit status directly with the relevant authority or insurer.`,
    ],
  },
  {
    id: 'privacy',
    Icon: FiLock,
    title: '8. Privacy and Personal Information',
    body: [
      `EMS Kenya may collect and process personal information necessary to provide its services, manage accounts, coordinate emergency assistance, communicate with users and maintain platform security.`,
      `Medical and emergency information may be processed or shared with relevant healthcare professionals, emergency responders and service providers where necessary for care coordination and subject to applicable law.`,
      `We aim to handle personal information in accordance with applicable Kenyan data protection requirements. Our Privacy Policy explains the categories of information collected, how it is used, relevant sharing arrangements and available privacy rights.`,
      `You should provide only accurate information that you are authorised to submit. Do not share another person's sensitive information unless you have an appropriate legal basis or authority to do so.`,
    ],
  },
  {
    id: 'termination',
    Icon: FiXCircle,
    title: '9. Suspension and Termination',
    body: [
      `You may request cancellation of your membership through the account settings or the applicable support channel. Unless otherwise required by law or your membership agreement, cancellation takes effect at the end of the current billing cycle.`,
      `Cancelling a membership does not necessarily delete your account or information. Personal information may be retained where required or permitted by applicable law and our Privacy Policy.`,
      `EMS Kenya may restrict, suspend or terminate access where there is a reasonable basis to suspect fraud, serious misuse, security threats, unlawful activity or a material breach of these Terms.`,
      `Where reasonably possible and appropriate, users will be informed of significant account restrictions and the steps available to resolve the issue.`,
    ],
  },
  {
    id: 'availability',
    Icon: FiActivity,
    title: '10. Platform Availability',
    body: [
      `We aim to maintain reliable access to the EMS Kenya platform but do not guarantee uninterrupted or error-free operation.`,
      `The platform may occasionally be unavailable due to maintenance, upgrades, infrastructure failures, network interruptions or circumstances beyond our control.`,
      `Some features may depend on third-party services, including mobile networks, mapping services, payment providers and external healthcare systems.`,
      `We may update, modify, suspend or discontinue platform features where reasonably necessary, subject to applicable legal obligations.`,
    ],
  },
  {
    id: 'changes',
    Icon: FiCalendar,
    title: '11. Changes to These Terms',
    body: [
      `EMS Kenya may revise these Terms to reflect changes in its services, operations, technology or applicable legal requirements.`,
      `Where a change is material, we will take reasonable steps to notify users through the platform, email or another appropriate communication channel.`,
      `The updated version will display its revision date. Continued use of the services after revised Terms take effect may constitute acceptance where permitted by applicable law.`,
      `If you do not agree with a material change, you may stop using the affected services and follow the applicable membership cancellation process.`,
    ],
  },
  {
    id: 'governing-law',
    Icon: FiBookOpen,
    title: '12. Governing Law and Disputes',
    body: [
      `These Terms are governed by the laws of the Republic of Kenya.`,
      `Where a dispute arises, the parties should first attempt to resolve it through good-faith communication and negotiation.`,
      `Where negotiation does not resolve the dispute, the matter may be referred to an appropriate dispute resolution process or competent court in Kenya, subject to applicable law and any valid agreement between the parties.`,
      `Nothing in this section prevents a user from exercising a statutory right to approach a competent regulatory authority or court.`,
    ],
  },
  {
    id: 'contact',
    Icon: FiPhone,
    title: '13. Contact and Support',
    body: [
      `If you have questions about these Terms, your membership or your use of EMS Kenya services, contact our support team through the official contact channels published on our website or within the platform.`,
      `Please do not use general account support channels as a substitute for emergency dispatch services.`,
    ],
  },
];

const FAQS = [
  {
    question: 'When do these Terms apply?',
    answer:
      'These Terms apply when you access or use the EMS Kenya website, app, membership services or other platform features covered by these Terms.',
  },
  {
    question: 'Does EMS Kenya guarantee ambulance arrival times?',
    answer:
      'No. Response times depend on location, traffic, weather, responder availability, road conditions and other factors. We aim to coordinate assistance as quickly as reasonably possible.',
  },
  {
    question: 'Can I cancel my membership?',
    answer:
      'You may request cancellation through your account settings or the applicable support channel. Unless otherwise required by law or your membership agreement, cancellation takes effect at the end of the current billing cycle.',
  },
  {
    question: 'Does SHA automatically cover all emergency services?',
    answer:
      'No. SHA and ECCIF benefits depend on eligibility, applicable benefit rules, services provided and claim requirements. EMS Kenya cannot guarantee approval or reimbursement.',
  },
  {
    question: 'Can my account be suspended?',
    answer:
      'Yes. Accounts may be restricted or suspended where there is a reasonable basis to suspect fraud, serious misuse, security threats, unlawful activity or a material breach of these Terms.',
  },
];

export default function TermsOfService() {
  const [expandedSections, setExpandedSections] = useState(
    SECTIONS.map(section => section.id)
  );
  const [search, setSearch] = useState('');
  const [openFAQ, setOpenFAQ] = useState(0);

  const filteredSections = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return SECTIONS;

    return SECTIONS.filter(section => {
      const content = [
        section.title,
        ...section.body,
      ].join(' ').toLowerCase();

      return content.includes(query);
    });
  }, [search]);

  const toggleSection = (id) => {
    setExpandedSections(previous =>
      previous.includes(id)
        ? previous.filter(sectionId => sectionId !== id)
        : [...previous, id]
    );
  };

  const expandAll = () => {
    setExpandedSections(SECTIONS.map(section => section.id));
  };

  const collapseAll = () => {
    setExpandedSections([]);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <MainLayout>
      <section className="pt-28 sm:pt-32 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-ems-border bg-ems-dark p-6 sm:p-10 mb-8">
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-emergency-red/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emergency-red/10 border border-emergency-red/20 mb-5">
              <FiFileText className="text-emergency-red" size={14} />
              <span className="text-emergency-red text-xs font-semibold uppercase tracking-widest">
                Legal Information
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-display text-ems-white leading-tight">
              TERMS OF <span className="text-emergency-red">SERVICE</span>
            </h1>

            <p className="text-ems-muted text-sm sm:text-base mt-4 max-w-2xl leading-relaxed">
              Please read these terms carefully. They explain the rules,
              responsibilities and conditions that apply when using EMS Kenya.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-7">
              <div className="flex items-center gap-2 text-ems-muted text-xs">
                <FiCalendar size={14} className="text-emergency-red" />
                Last updated: January 2026
              </div>

              <div className="flex items-center gap-2 text-ems-muted text-xs">
                <FiShield size={14} className="text-emergency-red" />
                Republic of Kenya
              </div>
            </div>
          </div>
        </div>

        {/* Introduction */}
        <div className="ems-card mb-8">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emergency-red/10 flex items-center justify-center flex-shrink-0">
              <FiInfo className="text-emergency-red" size={19} />
            </div>

            <div>
              <h2 className="text-ems-white font-semibold mb-2">
                Agreement to these Terms
              </h2>

              <p className="text-ems-muted text-sm leading-relaxed">
                These Terms of Service govern your use of the EMS Kenya app,
                website and *888# USSD service, where available. By creating
                an account, requesting an emergency dispatch, subscribing to
                a membership plan or otherwise using our platform, you
                acknowledge that you have read and agree to these Terms,
                subject to applicable law.
              </p>
            </div>
          </div>
        </div>

        {/* Important notice */}
        <div className="ems-card mb-10 border border-amber-500/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
              <FiAlertTriangle className="text-amber-400" size={19} />
            </div>

            <div>
              <h2 className="text-ems-white font-semibold mb-2">
                Emergency service notice
              </h2>

              <p className="text-ems-muted text-sm leading-relaxed">
                EMS Kenya is a coordination platform and cannot guarantee
                ambulance availability or arrival times. Do not delay urgent
                medical attention because of an app or network problem.
                Contact an appropriate emergency service or proceed to the
                nearest suitable healthcare facility when necessary.
              </p>
            </div>
          </div>
        </div>

        {/* Table of contents */}
        <div className="ems-card mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <h2 className="text-ems-white font-semibold">
                Terms overview
              </h2>
              <p className="text-ems-muted text-xs mt-1">
                Jump to a section or expand the full terms below.
              </p>
            </div>

            <span className="text-xs text-ems-muted bg-ems-dark border border-ems-border rounded-lg px-3 py-2 w-fit">
              {SECTIONS.length} sections
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SECTIONS.map(section => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex items-center gap-2 p-3 rounded-xl bg-ems-dark border border-ems-border hover:border-emergency-red/40 transition-colors group"
              >
                <section.Icon
                  size={15}
                  className="text-emergency-red flex-shrink-0"
                />
                <span className="text-ems-light text-xs group-hover:text-white transition-colors">
                  {section.title}
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* Search and controls */}
        <div className="mb-6">
          <div className="relative">
            <FiSearch
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted"
            />

            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search terms, billing, privacy, dispatch..."
              className="ems-input w-full pl-11"
              aria-label="Search terms of service"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white"
                aria-label="Clear search"
              >
                <FiXCircle size={17} />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 mt-3">
            <p className="text-ems-muted text-xs">
              Showing {filteredSections.length} of {SECTIONS.length} sections
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={expandAll}
                className="text-xs text-emergency-red hover:underline"
              >
                Expand all
              </button>

              <button
                type="button"
                onClick={collapseAll}
                className="text-xs text-ems-muted hover:text-white"
              >
                Collapse all
              </button>
            </div>
          </div>
        </div>

        {/* Legal sections */}
        <div className="space-y-4">
          {filteredSections.length === 0 ? (
            <div className="ems-card text-center py-10">
              <FiSearch size={28} className="text-ems-muted mx-auto mb-3" />
              <h3 className="text-ems-white font-semibold">
                No matching sections
              </h3>
              <p className="text-ems-muted text-sm mt-1">
                Try a different search term.
              </p>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-emergency-red text-sm mt-4 hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            filteredSections.map(({ id, Icon, title, body }) => {
              const isExpanded = expandedSections.includes(id);

              return (
                <article
                  key={id}
                  id={id}
                  className="ems-card scroll-mt-28"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(id)}
                    aria-expanded={isExpanded}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center flex-shrink-0">
                        <Icon size={17} className="text-emergency-red" />
                      </div>

                      <h2 className="text-ems-white font-semibold text-sm sm:text-base">
                        {title}
                      </h2>
                    </div>

                    <div className="text-ems-muted flex-shrink-0">
                      {isExpanded ? (
                        <FiChevronUp size={19} />
                      ) : (
                        <FiChevronDown size={19} />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-5 pl-0 sm:pl-[52px] space-y-3">
                      {body.map((paragraph, index) => (
                        <p
                          key={index}
                          className="text-ems-muted text-sm leading-relaxed"
                        >
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* FAQs */}
        <div className="mt-14">
          <div className="mb-6">
            <p className="text-emergency-red text-xs uppercase tracking-widest font-semibold mb-2">
              Help and clarification
            </p>

            <h2 className="text-2xl font-display text-ems-white">
              Frequently asked questions
            </h2>

            <p className="text-ems-muted text-sm mt-2">
              Quick answers to common questions about using EMS Kenya.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, index) => {
              const isOpen = openFAQ === index;

              return (
                <div
                  key={faq.question}
                  className="bg-ems-dark border border-ems-border rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFAQ(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 p-4 text-left"
                  >
                    <span className="text-ems-white text-sm font-medium">
                      {faq.question}
                    </span>

                    {isOpen ? (
                      <FiChevronUp
                        size={17}
                        className="text-emergency-red flex-shrink-0"
                      />
                    ) : (
                      <FiChevronDown
                        size={17}
                        className="text-ems-muted flex-shrink-0"
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4">
                      <p className="text-ems-muted text-sm leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact */}
        <div className="ems-card mt-12">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emergency-red/10 flex items-center justify-center flex-shrink-0">
              <FiPhone size={20} className="text-emergency-red" />
            </div>

            <div className="flex-1">
              <h2 className="text-ems-white font-semibold">
                Questions about these Terms?
              </h2>
              <p className="text-ems-muted text-sm mt-1">
                Contact EMS Kenya through the official support channels
                published on our website.
              </p>
            </div>

            <a
              href="/contact"
              className="inline-flex items-center justify-center gap-2 bg-emergency-red hover:bg-emergency-red/90 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-colors"
            >
              Contact Us
              <FiExternalLink size={15} />
            </a>
          </div>
        </div>

        {/* Footer note */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <FiCheckCircle className="text-green-400" size={16} />
            <span className="text-ems-white text-xs font-medium">
              EMS Kenya Terms of Service
            </span>
          </div>

          <p className="text-ems-muted text-xs leading-relaxed max-w-2xl mx-auto">
            These Terms should be read together with the EMS Kenya Privacy
            Policy and any applicable membership agreement. If a provision
            conflicts with mandatory applicable law, that law takes
            precedence to the extent of the conflict.
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 text-emergency-red text-xs font-medium mt-5 hover:underline"
          >
            <FiArrowUp size={14} />
            Back to top
          </button>
        </div>
      </section>
    </MainLayout>
  );
}