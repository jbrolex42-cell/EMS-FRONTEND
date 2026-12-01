import { useState } from 'react';
import MainLayout from '../layouts/MainLayout';
import {
  FiCheckCircle,
  FiHeart,
  FiFileText,
  FiHome,
  FiShield,
  FiArrowRight,
  FiExternalLink,
  FiInfo,
  FiChevronDown,
  FiActivity,
  FiClipboard,
  FiPhone,
  FiAlertCircle,
  FiUserCheck,
} from 'react-icons/fi';

const POINTS = [
  {
    Icon: FiHeart,
    number: '01',
    title: 'What Is SHA?',
    description: 'Understanding Kenya’s health coverage system',
    body: `The Social Health Authority (SHA) is Kenya's national health insurance authority, succeeding NHIF. It administers healthcare coverage arrangements under the Social Health Insurance framework, including the Emergency, Chronic and Critical Illness Fund (ECCIF), subject to applicable eligibility and benefit rules.`,
  },
  {
    Icon: FiHome,
    number: '02',
    title: 'SHA-Empanelled Hospitals',
    description: 'Accessing participating healthcare facilities',
    body: `Healthcare facilities empanelled with SHA participate in the applicable SHA arrangements. EMS Kenya may identify SHA-empanelled facilities on the Hospitals page and consider this information when coordinating hospital destinations. Actual service availability and coverage depend on the facility, benefit rules and member eligibility.`,
  },
  {
    Icon: FiFileText,
    number: '03',
    title: 'ECCIF and Emergency Care',
    description: 'Understanding emergency-related benefits',
    body: `The Emergency, Chronic and Critical Illness Fund (ECCIF) forms part of Kenya's Social Health Insurance framework. Eligible emergency services may be covered according to SHA rules. EMS Kenya can help maintain dispatch and hospital handover information, but documentation alone does not guarantee that a claim will be accepted or reimbursed.`,
  },
  {
    Icon: FiCheckCircle,
    number: '04',
    title: 'Checking Your SHA Status',
    description: 'Keeping your membership information accessible',
    body: `You can add your SHA registration number in your EMS Kenya account settings so that relevant information is available during care coordination. You should still verify your registration, contribution status and benefits directly with SHA.`,
  },
];

const CLAIM_STEPS = [
  {
    Icon: FiUserCheck,
    title: 'Confirm your membership',
    description:
      'Keep your SHA registration information accurate and verify your eligibility directly with SHA.',
  },
  {
    Icon: FiActivity,
    title: 'Receive emergency assistance',
    description:
      'Contact EMS Kenya for emergency coordination and appropriate ambulance assistance.',
  },
  {
    Icon: FiClipboard,
    title: 'Keep relevant records',
    description:
      'Retain available dispatch details, hospital handover records and other relevant medical documentation.',
  },
  {
    Icon: FiFileText,
    title: 'Follow SHA claim procedures',
    description:
      'Use the applicable SHA process to confirm required documents, benefit eligibility and claim status.',
  },
];

const FAQS = [
  {
    question: 'Does having an SHA number guarantee free emergency ambulance services?',
    answer:
      'No. Having an SHA registration number does not automatically guarantee that every ambulance or emergency service is covered. Coverage depends on applicable SHA benefit rules, eligibility, the service provided and the relevant arrangements.',
  },
  {
    question: 'Does EMS Kenya approve SHA claims?',
    answer:
      'No. EMS Kenya can facilitate emergency coordination and maintain relevant operational records. SHA is responsible for determining eligibility and processing claims under its applicable procedures.',
  },
  {
    question: 'Do I need to add my SHA number to my EMS Kenya account?',
    answer:
      'Adding your SHA number can make your membership information easier to reference during care coordination. It does not register you with SHA or verify your coverage status.',
  },
  {
    question: 'Can I choose any hospital?',
    answer:
      'Hospital selection depends on clinical needs, availability, location and applicable arrangements. Where appropriate, EMS Kenya may consider SHA-empanelled facilities when coordinating a destination.',
  },
  {
    question: 'What if my SHA status cannot be verified during an emergency?',
    answer:
      'Do not delay urgent medical assistance while trying to verify your membership. Seek emergency care first and follow up on membership verification and applicable payment or claim procedures when possible.',
  },
];

function SectionTitle({ eyebrow, title, description }) {
  return (
    <div className="mb-8">
      {eyebrow && (
        <p className="text-emergency-red text-xs uppercase tracking-widest font-semibold mb-2">
          {eyebrow}
        </p>
      )}
      <h2 className="text-2xl sm:text-3xl font-display text-ems-white">
        {title}
      </h2>
      {description && (
        <p className="text-ems-muted text-sm mt-2 leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}

function FAQItem({ question, answer, isOpen, onClick }) {
  return (
    <div className="border border-ems-border rounded-xl overflow-hidden bg-ems-dark">
      <button
        type="button"
        onClick={onClick}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-4 p-4 sm:p-5 text-left hover:bg-white/[0.02] transition-colors"
      >
        <span className="text-ems-white text-sm font-medium">
          {question}
        </span>
        <FiChevronDown
          size={18}
          className={`text-ems-muted flex-shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-5">
          <p className="text-ems-muted text-sm leading-relaxed">
            {answer}
          </p>
        </div>
      )}
    </div>
  );
}

export default function SHAIntegration() {
  const [openFAQ, setOpenFAQ] = useState(0);

  return (
    <MainLayout>
      <section className="pt-28 sm:pt-32 pb-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-ems-border bg-ems-dark p-6 sm:p-10 mb-8">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-emergency-red/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emergency-red/20 bg-emergency-red/10 mb-5">
              <FiShield className="text-emergency-red" size={14} />
              <span className="text-emergency-red text-xs uppercase tracking-widest font-semibold">
                Healthcare Coverage
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-display text-ems-white leading-tight">
              SHA <span className="text-emergency-red">INTEGRATION</span>
            </h1>

            <p className="text-ems-muted text-sm sm:text-base leading-relaxed mt-4 max-w-2xl">
              Understanding how EMS Kenya supports emergency coordination
              alongside Kenya's Social Health Authority healthcare coverage
              framework.
            </p>

            <div className="flex flex-wrap gap-3 mt-7">
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 bg-emergency-red hover:bg-emergency-red/90 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-colors"
              >
                How it works
                <FiArrowRight size={16} />
              </a>

              <a
                href="#faqs"
                className="inline-flex items-center gap-2 border border-ems-border hover:border-ems-muted text-ems-white text-sm font-medium px-5 py-3 rounded-xl transition-colors"
              >
                Common questions
              </a>
            </div>
          </div>
        </div>

        {/* Introduction */}
        <div className="ems-card mb-12">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emergency-red/10 flex items-center justify-center flex-shrink-0">
              <FiInfo className="text-emergency-red" size={19} />
            </div>

            <div>
              <h2 className="text-ems-white font-semibold mb-2">
                Our approach to SHA integration
              </h2>
              <p className="text-ems-muted text-sm leading-relaxed">
                EMS Kenya aims to make emergency coordination more informed
                by supporting access to relevant membership information,
                hospital details and operational documentation. Our platform
                complements the healthcare coverage framework; it does not
                replace SHA registration, benefit verification or official
                claim procedures.
              </p>
            </div>
          </div>
        </div>

        {/* Information cards */}
        <SectionTitle
          eyebrow="Understanding the system"
          title="SHA and emergency healthcare"
          description="Learn about the key areas where SHA information may be relevant during emergency care."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-14">
          {POINTS.map(({ Icon, number, title, description, body }) => (
            <article
              key={title}
              className="ems-card group hover:border-emergency-red/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center">
                  <Icon size={19} className="text-emergency-red" />
                </div>

                <span className="text-ems-muted/40 font-display text-2xl">
                  {number}
                </span>
              </div>

              <h3 className="text-ems-white font-semibold text-lg mb-1">
                {title}
              </h3>

              <p className="text-emergency-red text-xs font-medium mb-3">
                {description}
              </p>

              <p className="text-ems-muted text-sm leading-relaxed">
                {body}
              </p>
            </article>
          ))}
        </div>

        {/* How it works */}
        <div id="how-it-works" className="mb-14 scroll-mt-28">
          <SectionTitle
            eyebrow="The process"
            title="How emergency documentation works"
            description="A general guide to the information and steps that may be relevant when seeking emergency care."
          />

          <div className="ems-card">
            <div className="space-y-0">
              {CLAIM_STEPS.map(({ Icon, title, description }, index) => (
                <div
                  key={title}
                  className={`relative flex gap-4 sm:gap-5 pb-7 ${
                    index !== CLAIM_STEPS.length - 1 ? '' : 'pb-0'
                  }`}
                >
                  <div className="relative flex flex-col items-center">
                    <div className="w-11 h-11 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="text-emergency-red" size={18} />
                    </div>

                    {index !== CLAIM_STEPS.length - 1 && (
                      <div className="w-px flex-1 min-h-8 bg-ems-border mt-2" />
                    )}
                  </div>

                  <div className="pt-1">
                    <span className="text-emergency-red text-xs font-semibold uppercase tracking-wider">
                      Step {index + 1}
                    </span>
                    <h3 className="text-ems-white font-semibold mt-1">
                      {title}
                    </h3>
                    <p className="text-ems-muted text-sm leading-relaxed mt-2">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Important information */}
        <div className="ems-card mb-14 border border-amber-500/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
              <FiAlertCircle className="text-amber-400" size={19} />
            </div>

            <div>
              <h3 className="text-ems-white font-semibold mb-2">
                Important coverage information
              </h3>

              <p className="text-ems-muted text-sm leading-relaxed">
                SHA registration, eligibility decisions, benefit limits,
                empanelment arrangements and claim approvals are determined
                under SHA's applicable rules and procedures. EMS Kenya
                facilitates emergency coordination and relevant documentation
                but does not guarantee coverage, reimbursement or claim
                approval.
              </p>

              <p className="text-ems-muted text-sm leading-relaxed mt-3">
                In a medical emergency, seek urgent assistance without
                delaying care to verify insurance or membership information.
              </p>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div id="faqs" className="mb-14 scroll-mt-28">
          <SectionTitle
            eyebrow="Need clarification?"
            title="Frequently asked questions"
            description="Answers to common questions about SHA information and EMS Kenya."
          />

          <div className="space-y-3">
            {FAQS.map((faq, index) => (
              <FAQItem
                key={faq.question}
                question={faq.question}
                answer={faq.answer}
                isOpen={openFAQ === index}
                onClick={() =>
                  setOpenFAQ(openFAQ === index ? -1 : index)
                }
              />
            ))}
          </div>
        </div>

        {/* Final CTA */}
        <div className="relative overflow-hidden rounded-2xl border border-emergency-red/20 bg-emergency-red/5 p-6 sm:p-8">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <FiShield className="text-emergency-red" size={19} />
              <span className="text-emergency-red text-xs font-semibold uppercase tracking-widest">
                Stay informed
              </span>
            </div>

            <h2 className="text-2xl font-display text-ems-white mb-3">
              Keep your membership information accessible
            </h2>

            <p className="text-ems-muted text-sm leading-relaxed max-w-2xl mb-6">
              Add your SHA registration number to your EMS Kenya profile
              where applicable. Remember to verify your membership and
              coverage directly through official SHA channels.
            </p>

            <a
              href="/dashboard/settings"
              className="inline-flex items-center gap-2 bg-emergency-red hover:bg-emergency-red/90 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-colors"
            >
              Update My Profile
              <FiArrowRight size={16} />
            </a>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-8 text-center">
          <p className="text-ems-muted text-xs leading-relaxed max-w-3xl mx-auto">
            This page provides general information about SHA and EMS Kenya's
            intended coordination processes. It is not an official SHA
            publication, a guarantee of benefits, insurance advice or a
            substitute for confirmation from SHA. Applicable coverage and
            claims are subject to official rules and procedures.
          </p>
        </div>
      </section>
    </MainLayout>
  );
}