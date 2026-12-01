import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';

import { MEMBERSHIP_PLANS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

import toast from 'react-hot-toast';

import {
  FiCheckCircle,
  FiArrowRight,
  FiPhone,
  FiMail,
  FiShield,
  FiHeart,
  FiUsers,
  FiChevronDown,
  FiChevronUp,
  FiCheck,
  FiStar,
  FiInfo,
  FiRefreshCw,
  FiLock,
} from 'react-icons/fi';

// =========================================================
// FAQ DATA
// =========================================================

const FAQS = [
  {
    question: 'How does SHA ECCIF integrate with membership?',
    answer:
      'SHA eligibility and emergency-care benefits depend on the applicable Social Health Authority rules and your individual coverage. Link your SHA details in your profile where supported, and confirm your eligibility and covered services with SHA or the relevant healthcare provider.',
  },
  {
    question: 'Does membership guarantee ambulance availability?',
    answer:
      'Membership benefits may include priority access to available response resources, depending on your plan and coverage area. Actual dispatch and arrival times depend on ambulance availability, location, traffic, and the nature of the emergency.',
  },
  {
    question: 'What if my emergency happens outside Kenya?',
    answer:
      'Membership coverage is subject to the terms of your selected plan. Contact our support team before relying on your membership for international emergency assistance or medical evacuation.',
  },
  {
    question: 'Can I add beneficiaries after activation?',
    answer:
      'Some membership plans may support additional beneficiaries. Contact our support team to confirm the rules for your plan and get help updating your membership.',
  },
  {
    question: 'Can I change my membership plan?',
    answer:
      'You can select another available plan through this page. Any upgrade, replacement, pricing, or renewal conditions are subject to the membership rules configured for your account.',
  },
  {
    question: 'How do I get help with my membership?',
    answer:
      'Contact our support team by phone or email. Have your membership number available if your plan has already been activated.',
  },
];

// =========================================================
// COMPONENT
// =========================================================

export default function Membership() {
  const [loading, setLoading] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const plans = Array.isArray(MEMBERSHIP_PLANS)
    ? MEMBERSHIP_PLANS
    : [];

  const currentMembership = user?.membership;
  const hasActiveMembership =
    currentMembership?.status === 'active';

  const activePlan = plans.find(
    (plan) => plan.type === currentMembership?.type
  );

  // =========================================================
  // PLAN HELPERS
  // =========================================================

  const formatPrice = (price) => {
    const amount = Number(price);

    if (!Number.isFinite(amount)) {
      return 'Contact us';
    }

    return `KES ${amount.toLocaleString('en-KE')}`;
  };

  const isCurrentPlan = (plan) => (
    hasActiveMembership &&
    currentMembership?.type === plan.type
  );

  const isSelectedPlan = (plan) => (
    selectedPlan === plan.type
  );

  // =========================================================
  // SUBSCRIPTION
  // =========================================================

  const handleSubscribe = async (type) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to activate a membership.');
      navigate('/login', {
        state: { from: { pathname: '/membership' } },
      });
      return;
    }

    if (loading) return;

    const plan = plans.find((item) => item.type === type);

    if (!plan) {
      toast.error('The selected membership plan is unavailable.');
      return;
    }

    if (isCurrentPlan(plan)) {
      toast.success('You already have this membership.');
      return;
    }

    setLoading(type);

    try {
      // Existing endpoint and payload preserved.
      const { data } = await api.post('/users/membership', {
        type,
      });

      const membership = data?.membership;

      if (membership) {
        toast.success(
          `${type} membership activated! ${
            membership.memberNumber
              ? `Member #${membership.memberNumber}`
              : ''
          }`
        );
      } else {
        toast.success(`${type} membership activated successfully!`);
      }

      navigate('/dashboard');
    } catch (err) {
      const message =
        err.response?.data?.message ||
        'Failed to activate membership. Please try again.';

      toast.error(message);
    } finally {
      setLoading(null);
    }
  };

  // =========================================================
  // FAQ TOGGLE
  // =========================================================

  const toggleFaq = (index) => {
    setOpenFaq((previous) => (
      previous === index ? null : index
    ));
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <MainLayout>
      <div className="min-h-screen bg-ems-dark">

        {/* =================================================
            HERO SECTION
        ================================================= */}

        <section className="
          relative isolate overflow-hidden
          px-4 py-20 text-center sm:py-24
        ">

          {/* Background grid */}

          <div
            aria-hidden="true"
            className="
              pointer-events-none absolute inset-0
              -z-10 opacity-[0.035]
            "
            style={{
              backgroundImage: `
                linear-gradient(rgba(255,59,48,1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,59,48,1) 1px, transparent 1px)
              `,
              backgroundSize: '50px 50px',
            }}
          />

          {/* Decorative glow */}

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

          <div className="mx-auto max-w-4xl">

            <div className="
              mb-5 inline-flex items-center
              gap-2 rounded-full
              border border-emergency-red/20
              bg-emergency-red/10 px-4 py-2
            ">
              <FiShield className="text-emergency-red" size={15} />

              <span className="
                text-xs font-bold uppercase
                tracking-widest text-emergency-red
              ">
                Membership Plans
              </span>
            </div>

            <h1 className="
              mb-6 font-display text-4xl
              leading-tight tracking-tight
              text-ems-white sm:text-5xl
              lg:text-6xl
            ">
              YOUR LIFE.
              <br />

              <span className="text-emergency-red">
                YOUR PROTECTION.
              </span>
            </h1>

            <p className="
              mx-auto max-w-2xl
              text-base leading-relaxed
              text-ems-muted sm:text-lg
            ">
              Choose a membership plan designed to support
              you when emergencies happen. Get access to
              the benefits and services included in your
              selected plan.
            </p>

            <div className="
              mt-8 flex flex-wrap
              items-center justify-center gap-4
            ">
              <a
                href="#membership-plans"
                className="
                  btn-emergency inline-flex
                  items-center gap-2 px-6 py-3
                "
              >
                Explore Plans
                <FiArrowRight size={16} />
              </a>

              <a
                href="#membership-faq"
                className="
                  btn-ghost inline-flex
                  items-center gap-2 px-6 py-3
                "
              >
                Learn More
                <FiInfo size={16} />
              </a>
            </div>

          </div>
        </section>

        {/* =================================================
            CURRENT MEMBERSHIP
        ================================================= */}

        {isAuthenticated && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

            <div className="
              rounded-2xl border
              border-ems-border bg-ems-card
              p-5 sm:p-6
            ">
              <div className="
                flex flex-col gap-4
                sm:flex-row sm:items-center
                sm:justify-between
              ">

                <div className="flex items-center gap-4">

                  <div className="
                    flex h-12 w-12 shrink-0
                    items-center justify-center
                    rounded-xl bg-emergency-red/10
                    text-emergency-red
                  ">
                    <FiShield size={22} />
                  </div>

                  <div>
                    <p className="
                      text-xs font-semibold
                      uppercase tracking-wider
                      text-ems-muted
                    ">
                      Your Membership
                    </p>

                    <h2 className="
                      mt-1 text-lg font-bold
                      text-ems-white
                    ">
                      {hasActiveMembership
                        ? activePlan?.label ||
                          currentMembership?.type ||
                          'Active Membership'
                        : 'No Active Membership'}
                    </h2>

                    <p className="
                      mt-1 text-xs text-ems-muted
                    ">
                      {hasActiveMembership
                        ? `Member number: ${
                            currentMembership?.memberNumber || 'Available in your account'
                          }`
                        : 'Choose a plan below to get started.'}
                    </p>
                  </div>
                </div>

                <div className="
                  flex items-center gap-2
                  self-start rounded-full
                  border px-3 py-2
                  sm:self-center
                ">
                  <span className={`
                    h-2 w-2 rounded-full
                    ${
                      hasActiveMembership
                        ? 'bg-green-400'
                        : 'bg-slate-400'
                    }
                  `} />

                  <span className={`
                    text-xs font-bold
                    ${
                      hasActiveMembership
                        ? 'text-green-400'
                        : 'text-ems-muted'
                    }
                  `}>
                    {hasActiveMembership ? 'ACTIVE' : 'NOT ENROLLED'}
                  </span>
                </div>

              </div>
            </div>

          </section>
        )}

        {/* =================================================
            MEMBERSHIP PLANS
        ================================================= */}

        <section
          id="membership-plans"
          className="
            mx-auto max-w-7xl
            scroll-mt-24 px-4
            pb-20 pt-16 sm:px-6
            lg:px-8
          "
        >

          <div className="
            mb-10 flex flex-col
            gap-4 sm:flex-row
            sm:items-end sm:justify-between
          ">
            <div>
              <span className="
                text-xs font-bold uppercase
                tracking-widest text-emergency-red
              ">
                Find Your Cover
              </span>

              <h2 className="
                mt-2 font-display text-3xl
                text-ems-white sm:text-4xl
              ">
                CHOOSE YOUR PLAN
              </h2>

              <p className="
                mt-3 max-w-xl text-sm
                leading-relaxed text-ems-muted
              ">
                Compare available memberships and choose
                the option that best suits your needs.
              </p>
            </div>

            <div className="
              flex items-center gap-2
              text-xs text-ems-muted
            ">
              <FiLock className="text-green-400" size={14} />
              Secure account activation
            </div>
          </div>

          {plans.length === 0 ? (
            <div className="
              rounded-2xl border border-ems-border
              bg-ems-card p-10 text-center
            ">
              <FiInfo
                size={30}
                className="mx-auto mb-4 text-ems-muted"
              />

              <h3 className="
                text-lg font-bold text-ems-white
              ">
                No plans available
              </h3>

              <p className="
                mt-2 text-sm text-ems-muted
              ">
                Membership plans are currently unavailable.
                Please contact our support team.
              </p>
            </div>
          ) : (
            <div className="
              grid gap-6 sm:grid-cols-2
              lg:grid-cols-3 xl:grid-cols-4
            ">

              {plans.map((plan, index) => {
                const isActive = isCurrentPlan(plan);
                const isSelected = isSelectedPlan(plan);
                const isLoading = loading === plan.type;

                return (
                  <article
                    key={plan.type}
                    onClick={() => setSelectedPlan(plan.type)}
                    className={`
                      group relative flex cursor-pointer
                      flex-col rounded-2xl border
                      bg-ems-card p-6
                      transition-all duration-300
                      hover:-translate-y-1
                      hover:border-emergency-red/50
                      hover:shadow-xl hover:shadow-black/10
                      ${
                        isActive
                          ? 'border-green-500/50 bg-green-500/[0.04]'
                          : isSelected
                            ? 'border-emergency-red shadow-lg shadow-emergency-red/10'
                            : 'border-ems-border'
                      }
                    `}
                  >

                    {/* Plan status */}

                    <div className="
                      mb-5 flex min-h-7
                      items-center justify-between gap-2
                    ">

                      {isActive ? (
                        <span className="
                          inline-flex items-center
                          gap-1.5 rounded-full
                          border border-green-500/30
                          bg-green-500/10 px-3 py-1
                          text-[10px] font-bold
                          uppercase tracking-wider
                          text-green-400
                        ">
                          <FiCheckCircle size={12} />
                          Your Plan
                        </span>
                      ) : index === 0 ? (
                        <span className="
                          inline-flex items-center
                          gap-1.5 rounded-full
                          border border-emergency-red/30
                          bg-emergency-red/10 px-3 py-1
                          text-[10px] font-bold
                          uppercase tracking-wider
                          text-emergency-red
                        ">
                          <FiStar size={12} />
                          Get Started
                        </span>
                      ) : (
                        <span className="
                          text-[10px] font-semibold
                          uppercase tracking-wider
                          text-ems-muted
                        ">
                          Membership
                        </span>
                      )}

                      {isSelected && !isActive && (
                        <span className="
                          flex h-6 w-6 items-center
                          justify-center rounded-full
                          bg-emergency-red text-white
                        ">
                          <FiCheck size={13} />
                        </span>
                      )}
                    </div>

                    {/* Plan icon */}

                    <div className="
                      mb-4 flex h-14 w-14
                      items-center justify-center
                      rounded-2xl border
                      border-emergency-red/20
                      bg-emergency-red/10
                      text-3xl
                    ">
                      {plan.icon || '🛡️'}
                    </div>

                    {/* Plan title */}

                    <h3 className="
                      text-lg font-bold text-ems-white
                    ">
                      {plan.label}
                    </h3>

                    {plan.description && (
                      <p className="
                        mt-2 min-h-10 text-xs
                        leading-relaxed text-ems-muted
                      ">
                        {plan.description}
                      </p>
                    )}

                    {/* Price */}

                    <div className="
                      mb-6 mt-5 border-b
                      border-ems-border pb-5
                    ">
                      <p className="
                        font-display text-3xl
                        font-bold text-emergency-red
                      ">
                        {formatPrice(plan.price)}
                      </p>

                      <p className="
                        mt-1 text-xs text-ems-muted
                      ">
                        Per year
                      </p>
                    </div>

                    {/* Features */}

                    <div className="flex-1">

                      <p className="
                        mb-4 text-xs font-bold
                        uppercase tracking-wider
                        text-ems-muted
                      ">
                        Plan Benefits
                      </p>

                      {Array.isArray(plan.features) &&
                      plan.features.length > 0 ? (
                        <ul className="space-y-3">
                          {plan.features.map((feature, featureIndex) => (
                            <li
                              key={`${plan.type}-${featureIndex}`}
                              className="
                                flex items-start gap-2.5
                                text-sm leading-relaxed
                              "
                            >
                              <FiCheckCircle
                                size={15}
                                className="
                                  mt-0.5 shrink-0
                                  text-green-400
                                "
                              />

                              <span className="text-ems-muted">
                                {feature}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="
                          text-xs text-ems-muted
                        ">
                          Contact us for plan details.
                        </p>
                      )}

                    </div>

                    {/* Select plan */}

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedPlan(plan.type);
                        handleSubscribe(plan.type);
                      }}
                      disabled={Boolean(loading) || isActive}
                      className={`
                        mt-8 flex w-full
                        items-center justify-center
                        gap-2 rounded-xl py-3
                        text-sm font-bold
                        transition-all duration-200
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-emergency-red
                        focus-visible:ring-offset-2
                        focus-visible:ring-offset-ems-dark
                        disabled:cursor-not-allowed
                        ${
                          isActive
                            ? 'border border-green-500/30 bg-green-500/10 text-green-400'
                            : 'btn-emergency'
                        }
                        ${
                          loading && !isLoading
                            ? 'opacity-50'
                            : ''
                        }
                      `}
                    >
                      {isLoading ? (
                        <>
                          <FiRefreshCw className="animate-spin" size={15} />
                          Activating...
                        </>
                      ) : isActive ? (
                        <>
                          <FiCheckCircle size={16} />
                          Current Plan
                        </>
                      ) : hasActiveMembership ? (
                        <>
                          <span>Change Plan</span>
                          <FiArrowRight size={15} />
                        </>
                      ) : (
                        <>
                          <span>Activate Now</span>
                          <FiArrowRight size={15} />
                        </>
                      )}
                    </button>

                  </article>
                );
              })}

            </div>
          )}

          {/* Selection helper */}

          {selectedPlan && (
            <p className="
              mt-6 text-center text-xs
              text-ems-muted
            ">
              Selected plan:{' '}
              <span className="font-bold text-ems-white">
                {plans.find((plan) => plan.type === selectedPlan)?.label}
              </span>
            </p>
          )}

        </section>

        {/* =================================================
            SHA INFORMATION
        ================================================= */}

        <section className="
          mx-auto max-w-7xl
          px-4 pb-20 sm:px-6 lg:px-8
        ">

          <div className="
            relative overflow-hidden
            rounded-2xl border
            border-ems-border bg-ems-card
            p-6 sm:p-8 lg:p-10
          ">

            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute
                -right-20 -top-20 h-64 w-64
                rounded-full bg-emergency-red/5 blur-3xl
              "
            />

            <div className="
              relative grid gap-10
              lg:grid-cols-2 lg:items-center
            ">

              <div>

                <div className="
                  mb-4 inline-flex items-center
                  gap-2 rounded-full
                  border border-emergency-red/20
                  bg-emergency-red/10 px-3 py-2
                ">
                  <FiHeart
                    className="text-emergency-red"
                    size={15}
                  />

                  <span className="
                    text-xs font-bold uppercase
                    tracking-wider text-emergency-red
                  ">
                    Healthcare Coverage
                  </span>
                </div>

                <h2 className="
                  mb-4 font-display text-2xl
                  text-ems-white sm:text-3xl
                ">
                  ALREADY COVERED BY SHA?
                </h2>

                <p className="
                  text-sm leading-relaxed
                  text-ems-muted
                ">
                  The Social Health Authority (SHA) provides
                  healthcare coverage under applicable
                  programmes, including emergency-care
                  arrangements. Eligibility, benefits and
                  payment conditions depend on current SHA
                  guidelines and your individual status.
                </p>

                <p className="
                  mt-4 text-sm leading-relaxed
                  text-ems-muted
                ">
                  Keep your SHA information up to date in
                  your profile where supported. Confirm
                  specific emergency benefits with SHA
                  before relying on them.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">

                  <a
                    href="https://sha.go.ke/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      btn-emergency inline-flex
                      items-center gap-2 px-5 py-3
                      text-sm
                    "
                  >
                    Visit SHA
                    <FiArrowRight size={14} />
                  </a>

                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="
                      btn-ghost inline-flex
                      items-center gap-2 px-5 py-3
                      text-sm
                    "
                  >
                    My Dashboard
                    <FiArrowRight size={14} />
                  </button>

                </div>

              </div>

              {/* SHA highlights */}

              <div className="
                grid grid-cols-1 gap-4
                sm:grid-cols-2
              ">

                {[
                  {
                    icon: <FiShield size={20} />,
                    title: 'Eligibility',
                    description:
                      'Coverage depends on your SHA registration and eligibility.',
                  },
                  {
                    icon: <FiHeart size={20} />,
                    title: 'Emergency Care',
                    description:
                      'Check applicable emergency-care benefits and conditions.',
                  },
                  {
                    icon: <FiUsers size={20} />,
                    title: 'Beneficiaries',
                    description:
                      'Confirm who is covered under your healthcare arrangement.',
                  },
                  {
                    icon: <FiInfo size={20} />,
                    title: 'Verification',
                    description:
                      'Keep your details updated and verify your cover when needed.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="
                      rounded-xl border
                      border-ems-border
                      bg-ems-dark p-5
                    "
                  >
                    <div className="
                      mb-3 flex h-10 w-10
                      items-center justify-center
                      rounded-lg bg-emergency-red/10
                      text-emergency-red
                    ">
                      {item.icon}
                    </div>

                    <h3 className="
                      mb-2 text-sm font-bold
                      text-ems-white
                    ">
                      {item.title}
                    </h3>

                    <p className="
                      text-xs leading-relaxed
                      text-ems-muted
                    ">
                      {item.description}
                    </p>
                  </div>
                ))}

              </div>

            </div>

            <div className="
              relative mt-8 flex items-start
              gap-3 rounded-xl border
              border-amber-500/20
              bg-amber-500/5 p-4
            ">
              <FiInfo
                size={17}
                className="mt-0.5 shrink-0 text-amber-400"
              />

              <p className="
                text-xs leading-relaxed
                text-ems-muted
              ">
                EMS membership and SHA healthcare coverage
                are not automatically interchangeable.
                Review your membership terms and verify
                SHA benefits separately.
              </p>
            </div>

          </div>
        </section>

        {/* =================================================
            HOW IT WORKS
        ================================================= */}

        <section className="
          mx-auto max-w-7xl
          px-4 pb-20 sm:px-6 lg:px-8
        ">

          <div className="mb-10 text-center">

            <span className="
              text-xs font-bold uppercase
              tracking-widest text-emergency-red
            ">
              Getting Started
            </span>

            <h2 className="
              mt-2 font-display text-3xl
              text-ems-white sm:text-4xl
            ">
              HOW IT WORKS
            </h2>

            <p className="
              mx-auto mt-3 max-w-xl
              text-sm text-ems-muted
            ">
              Get started with your membership in a few simple steps.
            </p>

          </div>

          <div className="
            grid gap-6 sm:grid-cols-3
          ">

            {[
              {
                number: '01',
                icon: <FiUsers size={22} />,
                title: 'Choose a Plan',
                description:
                  'Compare the available options and select the membership that suits your needs.',
              },
              {
                number: '02',
                icon: <FiShield size={22} />,
                title: 'Activate Membership',
                description:
                  'Sign in to your account and activate your selected membership plan.',
              },
              {
                number: '03',
                icon: <FiCheckCircle size={22} />,
                title: 'Access Your Account',
                description:
                  'View your membership information and available services from your dashboard.',
              },
            ].map((step) => (
              <div
                key={step.number}
                className="
                  rounded-2xl border
                  border-ems-border bg-ems-card
                  p-6 transition-colors
                  hover:border-emergency-red/30
                "
              >
                <div className="
                  mb-5 flex items-center
                  justify-between
                ">
                  <div className="
                    flex h-12 w-12
                    items-center justify-center
                    rounded-xl bg-emergency-red/10
                    text-emergency-red
                  ">
                    {step.icon}
                  </div>

                  <span className="
                    font-display text-3xl
                    font-bold text-ems-muted/30
                  ">
                    {step.number}
                  </span>
                </div>

                <h3 className="
                  mb-2 font-bold text-ems-white
                ">
                  {step.title}
                </h3>

                <p className="
                  text-sm leading-relaxed
                  text-ems-muted
                ">
                  {step.description}
                </p>
              </div>
            ))}

          </div>
        </section>

        {/* =================================================
            FAQ
        ================================================= */}

        <section
          id="membership-faq"
          className="
            mx-auto max-w-4xl
            scroll-mt-24 px-4
            pb-20 sm:px-6
          "
        >

          <div className="mb-10 text-center">

            <span className="
              text-xs font-bold uppercase
              tracking-widest text-emergency-red
            ">
              Need Help?
            </span>

            <h2 className="
              mt-2 font-display text-3xl
              text-ems-white sm:text-4xl
            ">
              FREQUENTLY ASKED
            </h2>

            <p className="
              mt-3 text-sm text-ems-muted
            ">
              Answers to common membership questions.
            </p>

          </div>

          <div className="space-y-3">

            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.question}
                  className={`
                    overflow-hidden rounded-xl
                    border bg-ems-card
                    transition-colors
                    ${
                      isOpen
                        ? 'border-emergency-red/40'
                        : 'border-ems-border'
                    }
                  `}
                >

                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    aria-expanded={isOpen}
                    aria-controls={`membership-faq-${index}`}
                    className="
                      flex w-full items-center
                      justify-between gap-4
                      p-5 text-left
                      transition-colors
                      hover:bg-white/[0.02]
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-inset
                      focus-visible:ring-emergency-red
                    "
                  >

                    <span className="
                      text-sm font-semibold
                      leading-relaxed text-ems-white
                    ">
                      {faq.question}
                    </span>

                    <span className="
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-lg bg-emergency-red/10
                      text-emergency-red
                    ">
                      {isOpen ? (
                        <FiChevronUp size={17} />
                      ) : (
                        <FiChevronDown size={17} />
                      )}
                    </span>

                  </button>

                  {isOpen && (
                    <div
                      id={`membership-faq-${index}`}
                      className="
                        border-t border-ems-border
                        px-5 pb-5 pt-4
                      "
                    >
                      <p className="
                        text-sm leading-relaxed
                        text-ems-muted
                      ">
                        {faq.answer}
                      </p>
                    </div>
                  )}

                </div>
              );
            })}

          </div>

        </section>

        {/* =================================================
            CONTACT CTA
        ================================================= */}

        <section className="
          mx-auto max-w-7xl
          px-4 pb-20 sm:px-6 lg:px-8
        ">

          <div className="
            relative overflow-hidden
            rounded-2xl border
            border-emergency-red/20
            bg-emergency-red/5
            px-6 py-10 text-center
            sm:px-10 sm:py-12
          ">

            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute
                -right-16 -top-20
                h-56 w-56 rounded-full
                bg-emergency-red/10 blur-3xl
              "
            />

            <div className="relative">

              <div className="
                mx-auto mb-5 flex h-14 w-14
                items-center justify-center
                rounded-2xl bg-emergency-red/10
                text-emergency-red
              ">
                <FiHeart size={25} />
              </div>

              <h2 className="
                mb-3 font-display text-2xl
                text-ems-white sm:text-3xl
              ">
                NEED HELP CHOOSING?
              </h2>

              <p className="
                mx-auto mb-7 max-w-xl
                text-sm leading-relaxed
                text-ems-muted
              ">
                Our team can help you understand the
                available membership options and
                answer your questions.
              </p>

              <div className="
                flex flex-wrap
                justify-center gap-3
              ">

                <a
                  href="tel:0757751980"
                  className="
                    btn-emergency inline-flex
                    items-center gap-2
                    px-6 py-3 text-sm
                  "
                >
                  <FiPhone size={16} />
                  Call 0757 751 980
                </a>

                <a
                  href="mailto:jbrolex42@gmail.com"
                  className="
                    btn-ghost inline-flex
                    items-center gap-2
                    px-6 py-3 text-sm
                  "
                >
                  <FiMail size={16} />
                  Email Us
                </a>

              </div>

            </div>

          </div>

        </section>

      </div>
    </MainLayout>
  );
}