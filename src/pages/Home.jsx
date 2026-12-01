import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import HeroSection from '../components/HeroSection';
import api from '../services/api';
import { timeAgo } from '../utils/formatTime';
import {
  FiArrowRight,
  FiCheckCircle,
  FiActivity,
  FiShield,
  FiMapPin,
  FiClock,
  FiZap,
  FiPlay,
  FiImage,
  FiCalendar,
  FiX,
  FiRefreshCw,
  FiAlertCircle,
  FiVideo,
  FiCamera,
  FiHeart,
  FiPhone,
  FiUsers,
  FiChevronRight,
} from 'react-icons/fi';
import { MEMBERSHIP_PLANS } from '../utils/constants';

// ============================================================
// SHARED HELPERS
// ============================================================

const getPosts = (response) => {
  return Array.isArray(response?.data?.posts)
    ? response.data.posts
    : [];
};

const formatDate = (date) => {
  if (!date) return 'Recently';

  try {
    return timeAgo(date);
  } catch {
    return 'Recently';
  }
};

const getErrorMessage = (error) => {
  return (
    error?.response?.data?.message ||
    'Unable to load content. Please try again.'
  );
};

// ============================================================
// LOADING CARD
// ============================================================

function ContentSkeleton({ count = 3, type = 'card' }) {
  return (
    <div
      className={
        type === 'gallery'
          ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
          : 'grid gap-6 md:grid-cols-3'
      }
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white ${
            type === 'gallery' ? 'aspect-square' : 'p-5'
          }`}
        >
          {type === 'gallery' ? (
            <div className="h-full w-full bg-slate-200" />
          ) : (
            <>
              <div className="mb-5 h-40 rounded-xl bg-slate-100" />
              <div className="mb-3 h-4 w-3/4 rounded bg-slate-100" />
              <div className="mb-3 h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

function ContentError({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50 px-6 py-10 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
        <FiAlertCircle size={22} className="text-red-600" />
      </div>

      <h3 className="mb-2 font-bold text-slate-900">
        Unable to load content
      </h3>

      <p className="mx-auto mb-5 max-w-md text-sm text-slate-600">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
      >
        <FiRefreshCw size={14} />
        Try Again
      </button>
    </div>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({
  eyebrow,
  title,
  description,
  link,
  linkText = 'View all',
  centered = false,
}) {
  return (
    <div
      className={`mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${
        centered ? 'text-center sm:flex-col sm:items-center' : ''
      }`}
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
          {eyebrow}
        </span>

        <h2 className="mt-2 text-3xl font-display text-slate-900 sm:text-4xl">
          {title}
        </h2>

        {description && (
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>

      {link && (
        <Link
          to={link}
          className="group inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-red-600"
        >
          {linkText}
          <FiArrowRight
            size={15}
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      )}
    </div>
  );
}

// ============================================================
// LIGHTBOX
// ============================================================

function Lightbox({ post, onClose }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!post) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={post.title || 'Media viewer'}
        className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close media viewer"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-red-600"
        >
          <FiX size={19} />
        </button>

        <div className="flex max-h-[90vh] flex-col">
          {post.mediaUrl && post.type === 'video' ? (
            <video
              src={post.mediaUrl}
              controls
              autoPlay
              playsInline
              className="max-h-[65vh] w-full bg-black object-contain"
            />
          ) : post.mediaUrl ? (
            <img
              src={post.mediaUrl}
              alt={post.title || 'Gallery image'}
              className="max-h-[65vh] w-full bg-black object-contain"
            />
          ) : (
            <div className="flex h-64 items-center justify-center bg-slate-100">
              <FiImage size={48} className="text-slate-400" />
            </div>
          )}

          <div className="overflow-y-auto p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold capitalize text-red-600">
                {post.type || 'Media'}
              </span>

              <span className="flex items-center gap-1 text-xs text-slate-500">
                <FiCalendar size={12} />
                {formatDate(post.createdAt)}
              </span>
            </div>

            <h3 className="mb-2 text-lg font-bold text-slate-900">
              {post.title || 'Untitled'}
            </h3>

            {post.summary && (
              <p className="text-sm leading-7 text-slate-600">
                {post.summary}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LatestNews() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNews = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/updates?limit=3&type=news');
      let news = getPosts(response);

      // Use the existing general updates endpoint to fill
      // the section if fewer than three news posts are available.
      if (news.length < 3) {
        try {
          const fallbackResponse = await api.get('/updates?limit=6');
          const fallbackPosts = getPosts(fallbackResponse);

          const combined = [...news, ...fallbackPosts].filter(
            (post, index, array) =>
              array.findIndex((item) => item._id === post._id) === index
          );

          news = combined
            .filter(
              (post) =>
                post.type === 'news' || post.type === 'article'
            )
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            )
            .slice(0, 3);
        } catch {
          // Keep the successfully fetched news posts.
        }
      }

      setPosts(news.slice(0, 3));
    } catch (err) {
      setError(getErrorMessage(err));
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  if (!loading && !error && posts.length === 0) {
    return null;
  }

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Latest"
          title="EMS NEWS & UPDATES"
          description="Stay informed with the latest emergency response news, announcements, and healthcare updates."
          link="/updates"
        />

        {loading ? (
          <ContentSkeleton count={3} />
        ) : error ? (
          <ContentError message={error} onRetry={fetchNews} />
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {posts.map((post) => (
              <Link
                to="/updates"
                key={post._id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-lg"
              >
                {post.mediaUrl && (
                  <div className="-mx-5 -mt-5 mb-5 h-48 overflow-hidden bg-slate-100">
                    <img
                      src={post.mediaUrl}
                      alt={post.title || 'EMS news'}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}

                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                    {post.type || 'News'}
                  </span>

                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <FiCalendar size={12} />
                    {formatDate(post.createdAt)}
                  </span>
                </div>

                <h3 className="mb-2 flex-1 text-sm font-bold leading-relaxed text-slate-900 transition-colors group-hover:text-red-600 line-clamp-2">
                  {post.title || 'Untitled update'}
                </h3>

                {post.summary && (
                  <p className="text-xs leading-relaxed text-slate-600 line-clamp-3">
                    {post.summary}
                  </p>
                )}

                <div className="mt-5 flex items-center gap-2 text-xs font-bold text-red-600">
                  Read more
                  <FiArrowRight
                    size={13}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Gallery() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');

  const fetchGallery = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [photos, videos] = await Promise.all([
        api.get('/updates?limit=6&type=photo'),
        api.get('/updates?limit=6&type=video'),
      ]);

      const allItems = [
        ...getPosts(photos),
        ...getPosts(videos),
      ]
        .filter(
          (item, index, array) =>
            array.findIndex((entry) => entry._id === item._id) === index
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 8);

      setItems(allItems);
    } catch (err) {
      setError(getErrorMessage(err));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;

    return items.filter((item) => item.type === filter);
  }, [items, filter]);

  if (!loading && !error && items.length === 0) {
    return null;
  }

  return (
    <section className="bg-slate-50 py-20 sm:py-24">
      {selected && (
        <Lightbox
          post={selected}
          onClose={() => setSelected(null)}
        />
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Media"
          title="PHOTOS & VIDEOS"
          description="Explore moments from our emergency response teams, community activities, and healthcare initiatives."
          link="/updates?type=photo"
          linkText="View gallery"
        />

        {/* Gallery filters */}
        {!loading && !error && items.length > 0 && (
          <div className="mb-7 flex flex-wrap items-center gap-2">
            {[
              { value: 'all', label: 'All media', icon: FiImage },
              { value: 'photo', label: 'Photos', icon: FiCamera },
              { value: 'video', label: 'Videos', icon: FiVideo },
            ].map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                  filter === value
                    ? 'border-red-600 bg-red-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-red-300 hover:text-red-600'
                }`}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}

            <span className="ml-auto text-xs text-slate-500">
              {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
            </span>
          </div>
        )}

        {loading ? (
          <ContentSkeleton count={8} type="gallery" />
        ) : error ? (
          <ContentError message={error} onRetry={fetchGallery} />
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <FiImage size={30} className="mx-auto mb-3 text-slate-400" />
            <p className="font-semibold text-slate-800">
              No {filter === 'all' ? 'media' : `${filter}s`} available
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try selecting another gallery category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {filteredItems.map((item, index) => (
              <button
                type="button"
                key={item._id}
                onClick={() => setSelected(item)}
                aria-label={`View ${item.type}: ${item.title || 'Media item'}`}
                className={`group relative block aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all duration-300 hover:border-red-400 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 ${
                  index === 0 && filter === 'all'
                    ? 'col-span-2 row-span-2'
                    : ''
                }`}
              >
                {item.mediaUrl ? (
                  <img
                    src={item.mediaUrl}
                    alt={item.title || 'Gallery image'}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-100">
                    <FiImage size={28} className="text-slate-400" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-100" />

                {item.type === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white shadow-lg shadow-red-900/30 transition-transform group-hover:scale-110">
                      <FiPlay size={18} className="ml-0.5" />
                    </div>
                  </div>
                )}

                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="translate-y-1 opacity-100 transition-all duration-200 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
                    <span className="mb-1 inline-block rounded-full bg-white/20 px-2 py-1 text-[10px] font-bold uppercase text-white backdrop-blur-sm">
                      {item.type}
                    </span>

                    <p className="text-xs font-semibold leading-relaxed text-white line-clamp-2">
                      {item.title || 'View media'}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      step: '01',
      title: 'Tap SOS or Call',
      description:
        'One tap on the app, USSD *888#, or call 0700 395 395. Works on any phone, any network.',
      icon: FiPhone,
    },
    {
      step: '02',
      title: 'AI Triage & Dispatch',
      description:
        'Our AI assesses your emergency in Swahili or English and dispatches the closest, most equipped responder.',
      icon: FiZap,
    },
    {
      step: '03',
      title: 'Responder En Route',
      description:
        'Track your ambulance or motorcycle EMT live on the map. Get real-time ETA and responder details.',
      icon: FiMapPin,
    },
    {
      step: '04',
      title: 'SHA-Covered Care',
      description:
        'Our EMTs stabilize you on scene. Eligible SHA ECCIF coverage helps cover emergency care costs.',
      icon: FiHeart,
    },
  ];

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Process"
          title="HOW IT WORKS"
          description="Four steps from crisis to care. Designed for the Kenyan reality — urban congestion and rural distance alike."
          centered
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ step, title, description, icon: Icon }) => (
            <div
              key={step}
              className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-lg"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="font-display text-5xl text-red-200 transition-colors group-hover:text-red-500">
                  {step}
                </span>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 transition-colors group-hover:bg-red-100">
                  <Icon size={21} className="text-red-600" />
                </div>
              </div>

              <h3 className="mb-3 font-bold text-slate-900">
                {title}
              </h3>

              <p className="text-sm leading-7 text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      icon: FiZap,
      title: 'Sub-13 Minute Urban ETA',
      description:
        'GPS-optimized dispatch gets you the nearest available unit — not just the nearest provider.',
    },
    {
      icon: FiMapPin,
      title: '47-County Coverage',
      description:
        'ALS ambulances, BLS units, and motorcycle first responders across Kenya, including Turkana and Garissa.',
    },
    {
      icon: FiShield,
      title: 'KMPDC Certified EMTs',
      description:
        'Every responder holds active KMPDC registration and BLS/ALS certification. No gig-economy shortcuts.',
    },
    {
      icon: FiActivity,
      title: 'AI Voice Triage',
      description:
        'NLP triage in Swahili and English assesses severity and guides bystanders in real time before help arrives.',
    },
    {
      icon: FiCheckCircle,
      title: 'SHA ECCIF Integrated',
      description:
        'Seamlessly verify your SHA membership at dispatch. Eligible emergency cover can reduce out-of-pocket costs.',
    },
    {
      icon: FiClock,
      title: 'what3words Addressing',
      description:
        'In rural areas without street names, we pinpoint your exact location to a 3-metre square.',
    },
  ];

  return (
    <section className="bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Technology"
          title="BUILT FOR KENYA'S REALITY"
          description="Technology and emergency response infrastructure designed to help people access care when every second matters."
          centered
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-lg"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 transition-colors group-hover:bg-red-100">
                <Icon size={22} className="text-red-600" />
              </div>

              <h3 className="mb-3 font-bold text-slate-900">
                {title}
              </h3>

              <p className="text-sm leading-7 text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MembershipSection() {
  const plans = useMemo(() => {
    return Array.isArray(MEMBERSHIP_PLANS)
      ? MEMBERSHIP_PLANS.slice(0, 4)
      : [];
  }, []);

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Membership"
          title="FROM KES 4,000 / YEAR"
          description="Pre-pay for peace of mind. No payment at the scene of a crisis. SHA ECCIF integrated."
          centered
        />

        {plans.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.type}
                className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-lg"
              >
                <div className="mb-4 text-3xl">
                  {plan.icon || '🛡️'}
                </div>

                <h3 className="mb-2 font-bold text-slate-900">
                  {plan.label || 'Membership Plan'}
                </h3>

                <div className="mb-5 font-display text-2xl text-red-600">
                  KES {Number(plan.price || 0).toLocaleString()}
                </div>

                <ul className="mb-6 flex-1 space-y-3">
                  {(Array.isArray(plan.features) ? plan.features : []).map(
                    (feature, index) => (
                      <li
                        key={`${plan.type}-${index}`}
                        className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                      >
                        <FiCheckCircle
                          size={14}
                          className="mt-0.5 shrink-0 text-green-600"
                        />

                        <span>{feature}</span>
                      </li>
                    )
                  )}
                </ul>

                <Link
                  to="/membership"
                  className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-3 text-xs font-bold text-red-600 transition-colors hover:bg-red-600 hover:text-white"
                >
                  Choose Plan
                  <FiChevronRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">
              Membership plans are currently unavailable.
            </p>
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            to="/membership"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition-all hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-xl"
          >
            View All Plans
            <FiArrowRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="bg-white px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-red-100 bg-red-50 px-6 py-16 text-center sm:px-12 sm:py-20">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-red-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-red-200/30 blur-3xl" />

        <div className="relative">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200 bg-white shadow-sm">
            <FiUsers size={25} className="text-red-600" />
          </div>

          <h2 className="mb-5 text-3xl font-display text-slate-900 sm:text-5xl">
            DON'T WAIT FOR A CRISIS
          </h2>

          <p className="mx-auto mb-9 max-w-xl text-base leading-7 text-slate-600">
            Join over 2 million Kenyans with guaranteed emergency cover.
            From KES 4,000 a year.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition-all hover:-translate-y-0.5 hover:bg-red-700"
            >
              Activate My Cover
              <FiArrowRight size={17} />
            </Link>

            <a
              href="tel:0757751980"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-8 py-4 text-sm font-bold text-slate-800 transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <FiPhone size={16} />
              Call 0757751980
            </a>
          </div>

          <p className="mt-6 text-xs text-slate-500">
            Emergency assistance should be requested through the
            appropriate emergency contact channels.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <MainLayout>
      <HeroSection />

      <HowItWorks />

      <Features />

      <LatestNews />

      <Gallery />

      <MembershipSection />

      <CallToAction />
    </MainLayout>
  );
}