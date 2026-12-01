import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { timeAgo } from '../utils/formatTime';
import {
  FiSearch,
  FiPlay,
  FiFileText,
  FiCalendar,
  FiUser,
  FiArrowRight,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiAlertCircle,
  FiImage,
  FiFilter,
  FiClock
} from 'react-icons/fi';

const PAGE_SIZE = 9;
const SEARCH_DELAY = 400;

const TYPE_CONFIG = {
  news: {
    label: 'News',
    color: 'bg-blue-500/20 text-blue-400 border-blue-500/20',
    dot: 'bg-blue-400'
  },
  article: {
    label: 'Article',
    color: 'bg-green-500/20 text-green-400 border-green-500/20',
    dot: 'bg-green-400'
  },
  photo: {
    label: 'Photo',
    color: 'bg-amber-500/20 text-amber-400 border-amber-500/20',
    dot: 'bg-amber-400'
  },
  video: {
    label: 'Video',
    color: 'bg-red-500/20 text-red-400 border-red-500/20',
    dot: 'bg-red-400'
  }
};

const FILTERS = [
  { value: '', label: 'All Updates' },
  ...Object.entries(TYPE_CONFIG).map(([value, config]) => ({
    value,
    label: config.label
  }))
];

const getPostType = (post) => TYPE_CONFIG[post?.type]
  ? post.type
  : 'news';

const getTypeConfig = (post) => TYPE_CONFIG[getPostType(post)];

const formatDate = (date) => {
  if (!date) return '';

  try {
    return timeAgo(date);
  } catch {
    return '';
  }
};

function TypeBadge({ post, className = '' }) {
  const config = getTypeConfig(post);

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium ${config.color} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

function PostMeta({ post, light = false }) {
  return (
    <div
      className={`flex items-center gap-2 text-xs ${
        light ? 'text-white/60' : 'text-ems-muted'
      }`}
    >
      <FiCalendar size={12} />
      <span>{formatDate(post.createdAt) || 'Recently published'}</span>

      {post.author && (
        <>
          <span className="opacity-40">•</span>
          <FiUser size={12} />
          <span>
            {post.author.firstName} {post.author.lastName}
          </span>
        </>
      )}
    </div>
  );
}

function MediaPlaceholder({ video = false, className = '' }) {
  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-ems-dark via-ems-black to-emergency-red/10 ${className}`}
    >
      {video ? (
        <FiPlay size={28} className="text-emergency-red/70" />
      ) : (
        <FiImage size={28} className="text-ems-muted/50" />
      )}
    </div>
  );
}

function Lightbox({ post, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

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

  const isVideo = post.type === 'video';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-lightbox-title"
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-ems-dark border border-ems-border rounded-2xl shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex justify-end h-0 overflow-visible">
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close post"
            className="m-3 w-9 h-9 rounded-full bg-black/70 border border-white/10 flex items-center justify-center text-white hover:bg-emergency-red transition-colors"
          >
            <FiX size={17} />
          </button>
        </div>

        {post.mediaUrl && (
          isVideo ? (
            <video
              src={post.mediaUrl}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="w-full max-h-[65vh] bg-black object-contain"
            />
          ) : (
            <img
              src={post.mediaUrl}
              alt={post.title || 'EMS update'}
              className="w-full max-h-[65vh] object-contain bg-black"
            />
          )
        )}

        {!post.mediaUrl && (
          <MediaPlaceholder className="h-48 sm:h-64" />
        )}

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <TypeBadge post={post} />
            <span className="text-xs text-ems-muted flex items-center gap-1.5">
              <FiClock size={12} />
              {formatDate(post.createdAt)}
            </span>
          </div>

          <h2
            id="post-lightbox-title"
            className="text-white text-xl sm:text-2xl font-bold leading-snug mb-3"
          >
            {post.title}
          </h2>

          {post.summary && (
            <p className="text-ems-muted text-sm sm:text-base leading-relaxed mb-4">
              {post.summary}
            </p>
          )}

          {post.body && (
            <div className="text-ems-muted text-sm leading-7 whitespace-pre-line break-words">
              {post.body}
            </div>
          )}

          {post.author && (
            <div className="flex items-center gap-3 mt-6 pt-5 border-t border-ems-border">
              <div className="w-9 h-9 rounded-full bg-emergency-red/15 flex items-center justify-center">
                <FiUser size={15} className="text-emergency-red" />
              </div>

              <div>
                <p className="text-white text-xs font-medium">
                  {post.author.firstName} {post.author.lastName}
                </p>
                <p className="text-ems-muted text-xs mt-0.5">
                  EMS Kenya
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PostCard({ post, onClick }) {
  const config = getTypeConfig(post);
  const isVideo = post.type === 'video';

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick(post);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Read ${post.title}`}
      onClick={() => onClick(post)}
      onKeyDown={handleKeyDown}
      className="group ems-card cursor-pointer flex flex-col hover:border-emergency-red/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-emergency-red/5 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-emergency-red/50"
    >
      {post.mediaUrl ? (
        <div className="relative -mx-5 -mt-5 mb-4 h-48 overflow-hidden rounded-t-2xl bg-ems-black">
          {isVideo ? (
            <>
              <video
                src={post.mediaUrl}
                preload="metadata"
                muted
                playsInline
                className="w-full h-full object-cover opacity-70 group-hover:scale-105 transition-transform duration-500"
              />

              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-emergency-red/90 flex items-center justify-center shadow-lg shadow-emergency-red/30 group-hover:scale-110 transition-transform">
                  <FiPlay size={19} className="text-white ml-0.5" />
                </div>
              </div>
            </>
          ) : (
            <img
              src={post.mediaUrl}
              alt={post.title || 'EMS update'}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-ems-dark/70 to-transparent pointer-events-none" />

          <TypeBadge
            post={post}
            className="absolute top-3 left-3"
          />
        </div>
      ) : (
        <div className="flex items-center justify-between mb-4">
          <TypeBadge post={post} />
          <div className="w-9 h-9 rounded-xl bg-ems-border/20 flex items-center justify-center">
            {isVideo ? (
              <FiPlay size={16} className="text-emergency-red" />
            ) : (
              <FiFileText size={16} className="text-ems-muted" />
            )}
          </div>
        </div>
      )}

      <h3 className="text-ems-white font-semibold text-sm leading-snug mb-2 line-clamp-2 group-hover:text-emergency-red transition-colors">
        {post.title}
      </h3>

      {post.summary && (
        <p className="text-ems-muted text-xs leading-relaxed line-clamp-3 mb-4">
          {post.summary}
        </p>
      )}

      <div className="flex items-center justify-between mt-auto pt-4 border-t border-ems-border">
        <PostMeta post={post} />

        <FiArrowRight
          size={15}
          className="text-ems-muted group-hover:text-emergency-red group-hover:translate-x-1 transition-all"
        />
      </div>
    </article>
  );
}

// --------------------------------------------------
// FEATURED POST
// --------------------------------------------------

function FeaturedPost({ post, onClick }) {
  if (!post) return null;

  const isVideo = post.type === 'video';

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Read featured post: ${post.title}`}
      onClick={() => onClick(post)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick(post);
        }
      }}
      className="group relative min-h-[340px] sm:min-h-[390px] rounded-2xl overflow-hidden cursor-pointer mb-9 border border-ems-border hover:border-emergency-red/40 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-emergency-red/50"
    >
      {post.mediaUrl ? (
        isVideo ? (
          <video
            src={post.mediaUrl}
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        ) : (
          <img
            src={post.mediaUrl}
            alt={post.title || 'Featured EMS update'}
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        )
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-emergency-red/30 via-ems-dark to-ems-black" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10" />

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {isVideo && (
          <div className="w-14 h-14 rounded-full bg-emergency-red/90 flex items-center justify-center shadow-xl">
            <FiPlay size={21} className="text-white ml-1" />
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs px-3 py-1 rounded-full bg-emergency-red text-white font-semibold">
            Featured
          </span>
          <TypeBadge post={post} />
        </div>

        <h2 className="text-white text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight mb-3 max-w-3xl group-hover:text-white/90 transition-colors">
          {post.title}
        </h2>

        {post.summary && (
          <p className="text-white/70 text-sm leading-relaxed max-w-2xl line-clamp-2">
            {post.summary}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 mt-5">
          <PostMeta post={post} light />

          <span className="inline-flex items-center gap-2 text-xs text-white font-medium group-hover:text-emergency-red transition-colors">
            Read update
            <FiArrowRight size={13} />
          </span>
        </div>
      </div>
    </article>
  );
}

// --------------------------------------------------
// LOADING SKELETON
// --------------------------------------------------

function PostSkeleton() {
  return (
    <div className="ems-card animate-pulse">
      <div className="h-48 -mx-5 -mt-5 mb-5 bg-ems-border/30 rounded-t-2xl" />
      <div className="h-3 bg-ems-border/30 rounded w-1/4 mb-4" />
      <div className="h-4 bg-ems-border/30 rounded w-4/5 mb-3" />
      <div className="h-3 bg-ems-border/20 rounded w-full mb-2" />
      <div className="h-3 bg-ems-border/20 rounded w-2/3 mb-5" />
      <div className="h-3 bg-ems-border/20 rounded w-1/3 mt-5" />
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, index) => (
        <PostSkeleton key={index} />
      ))}
    </div>
  );
}

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

function EmptyState({ hasFilters, onClear }) {
  return (
    <div className="text-center py-20 px-4">
      <div className="w-16 h-16 rounded-2xl bg-ems-dark border border-ems-border flex items-center justify-center mx-auto mb-5">
        <FiFileText size={25} className="text-ems-muted" />
      </div>

      <h3 className="text-white font-semibold text-base mb-2">
        No updates found
      </h3>

      <p className="text-ems-muted text-sm max-w-sm mx-auto leading-relaxed">
        {hasFilters
          ? 'We could not find any updates matching your search. Try changing your search or filters.'
          : 'There are no published updates available at the moment. Please check back soon.'}
      </p>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 px-5 py-2.5 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white text-xs font-medium transition-colors"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}

// --------------------------------------------------
// ERROR STATE
// --------------------------------------------------

function ErrorState({ onRetry }) {
  return (
    <div className="text-center py-20 px-4">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-5">
        <FiAlertCircle size={25} className="text-red-400" />
      </div>

      <h3 className="text-white font-semibold mb-2">
        Unable to load updates
      </h3>

      <p className="text-ems-muted text-sm mb-5">
        Something went wrong while loading EMS updates. Please try again.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white text-xs font-medium transition-colors"
      >
        <FiRefreshCw size={13} />
        Try again
      </button>
    </div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function EMSUpdates() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [activeType, setActiveType] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const requestRef = useRef(null);

  // ------------------------------------------------
  // DEBOUNCED SEARCH
  // ------------------------------------------------

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, SEARCH_DELAY);

    return () => clearTimeout(timeout);
  }, [search]);

  // ------------------------------------------------
  // FETCH UPDATES
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    requestRef.current = controller;

    const fetchPosts = async () => {
      setLoading(true);
      setError(false);

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE)
        });

        if (activeType) {
          params.set('type', activeType);
        }

        if (debouncedSearch) {
          params.set('search', debouncedSearch);
        }

        const response = await api.get(
          `/updates?${params.toString()}`,
          {
            signal: controller.signal
          }
        );

        if (controller.signal.aborted) return;

        const responsePosts = Array.isArray(response.data?.posts)
          ? response.data.posts
          : [];

        setPosts(responsePosts);
        setTotal(Number(response.data?.total) || 0);
      } catch (err) {
        if (
          err.name === 'CanceledError' ||
          err.code === 'ERR_CANCELED' ||
          controller.signal.aborted
        ) {
          return;
        }

        console.error('Failed to fetch EMS updates:', err);

        setPosts([]);
        setTotal(0);
        setError(true);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchPosts();

    return () => {
      controller.abort();
    };
  }, [page, activeType, debouncedSearch, refreshKey]);

  // ------------------------------------------------
  // FILTER ACTIONS
  // ------------------------------------------------

  const handleTypeChange = (type) => {
    setActiveType(type);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setActiveType('');
    setPage(1);
  };

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  const handleCloseLightbox = useCallback(() => {
    setSelected(null);
  }, []);

  // ------------------------------------------------
  // DERIVED DATA
  // ------------------------------------------------

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const featured = useMemo(() => {
    if (
      page === 1 &&
      !activeType &&
      !debouncedSearch &&
      posts.length > 0
    ) {
      return posts[0];
    }

    return null;
  }, [page, activeType, debouncedSearch, posts]);

  const gridPosts = useMemo(() => {
    return featured ? posts.slice(1) : posts;
  }, [posts, featured]);

  const hasFilters = Boolean(activeType || search.trim());

  const displayedStart = total === 0
    ? 0
    : (page - 1) * PAGE_SIZE + 1;

  const displayedEnd = Math.min(page * PAGE_SIZE, total);

  const hasContent = Boolean(featured || gridPosts.length > 0);

  // ------------------------------------------------
  // PAGINATION
  // ------------------------------------------------

  const handlePrevious = () => {
    setPage((current) => Math.max(1, current - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    setPage((current) => Math.min(totalPages, current + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-ems-black text-white">
      {selected && (
        <Lightbox
          post={selected}
          onClose={handleCloseLightbox}
        />
      )}

      {/* NAVIGATION */}

      <nav className="sticky top-0 z-40 bg-ems-black/90 backdrop-blur-xl border-b border-ems-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-3 group"
            aria-label="EMS Kenya home"
          >
            <div className="w-9 h-9 bg-emergency-red rounded-xl flex items-center justify-center shadow-lg shadow-emergency-red/20 group-hover:scale-105 transition-transform">
              <span className="text-white font-bold text-xs">
                EMS
              </span>
            </div>

            <div>
              <span className="text-white font-bold text-sm block">
                EMS Kenya
              </span>
              <span className="text-ems-muted text-[10px] block">
                Emergency Medical Services
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              to="/login"
              className="text-ems-muted hover:text-white text-xs sm:text-sm font-medium transition-colors"
            >
              Sign In
            </Link>

            <Link
              to="/register"
              className="px-4 py-2 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-emergency-red/10 transition-all"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12">

        {/* PAGE HEADER */}

        <section className="mb-9">
          <div className="flex items-center gap-2 mb-3">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emergency-red opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emergency-red" />
            </span>

            <span className="text-emergency-red text-[11px] font-bold uppercase tracking-[0.2em]">
              EMS Kenya Newsroom
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
                EMS Updates
              </h1>

              <p className="text-ems-muted text-sm sm:text-base max-w-xl leading-relaxed">
                Stay informed with the latest emergency response news,
                health articles, photos and videos from EMS Kenya.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border bg-ems-dark hover:border-emergency-red/40 text-ems-muted hover:text-white text-xs font-medium transition-all disabled:opacity-50"
            >
              <FiRefreshCw
                size={13}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh updates
            </button>
          </div>
        </section>

        {/* SEARCH AND FILTERS */}

        <section className="mb-8">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-center">

            {/* SEARCH */}

            <div className="relative flex-1">
              <FiSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-ems-muted"
                size={16}
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search news, articles, photos and videos..."
                aria-label="Search EMS updates"
                className="ems-input pl-11 pr-11 text-sm w-full h-12 rounded-xl"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-ems-muted hover:text-white hover:bg-ems-border/30 transition-colors"
                >
                  <FiX size={14} />
                </button>
              )}
            </div>

            {/* FILTER LABEL */}

            <div className="flex items-center gap-2 text-ems-muted text-xs font-medium shrink-0">
              <FiFilter size={14} />
              Filter by type
            </div>
          </div>

          {/* TYPE FILTERS */}

          <div className="flex gap-2 overflow-x-auto pb-2 mt-4 scrollbar-hide">
            {FILTERS.map((filter) => {
              const active = activeType === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => handleTypeChange(filter.value)}
                  aria-pressed={active}
                  className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                    active
                      ? 'bg-emergency-red border-emergency-red text-white shadow-lg shadow-emergency-red/10'
                      : 'bg-ems-dark border-ems-border text-ems-muted hover:text-white hover:border-ems-muted'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {/* RESULT INFORMATION */}

          <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
            <p className="text-ems-muted text-xs">
              {loading
                ? 'Loading updates...'
                : error
                  ? 'Updates could not be loaded'
                  : total > 0
                    ? `Showing ${displayedStart}–${displayedEnd} of ${total} updates`
                    : 'No updates available'}
            </p>

            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-emergency-red hover:text-red-400 text-xs font-medium transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>

        {/* CONTENT */}

        {loading ? (
          <LoadingGrid />
        ) : error ? (
          <ErrorState onRetry={handleRefresh} />
        ) : !hasContent ? (
          <EmptyState
            hasFilters={hasFilters}
            onClear={handleClearFilters}
          />
        ) : (
          <>
            {/* FEATURED */}

            {featured && (
              <FeaturedPost
                post={featured}
                onClick={setSelected}
              />
            )}

            {/* POST GRID */}

            {gridPosts.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-white text-lg font-bold">
                      {featured ? 'Latest Updates' : 'Updates'}
                    </h2>
                    <p className="text-ems-muted text-xs mt-1">
                      Discover what's happening at EMS Kenya
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {gridPosts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onClick={setSelected}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* PAGINATION */}

            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-12 pt-7 border-t border-ems-border">
                <p className="text-ems-muted text-xs">
                  Page {page} of {totalPages}
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={handlePrevious}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border text-ems-muted text-xs font-medium hover:text-white hover:border-ems-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiChevronLeft size={14} />
                    Previous
                  </button>

                  <span className="min-w-9 h-9 flex items-center justify-center rounded-lg bg-ems-dark border border-ems-border text-white text-xs font-semibold">
                    {page}
                  </span>

                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border text-ems-muted text-xs font-medium hover:text-white hover:border-ems-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                    <FiChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* FOOTER */}

      <footer className="border-t border-ems-border mt-16 bg-ems-dark/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start mb-2">
                <div className="w-7 h-7 bg-emergency-red rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-[10px]">
                    EMS
                  </span>
                </div>

                <span className="text-white font-semibold text-sm">
                  EMS Kenya
                </span>
              </div>

              <p className="text-ems-muted text-xs text-center sm:text-left">
                Keeping you informed. Saving lives.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-ems-muted">
              <Link
                to="/"
                className="hover:text-white transition-colors"
              >
                Home
              </Link>

              <Link
                to="/login"
                className="hover:text-white transition-colors"
              >
                Sign In
              </Link>

              <Link
                to="/register"
                className="hover:text-white transition-colors"
              >
                Register
              </Link>
            </div>
          </div>

          <div className="border-t border-ems-border mt-6 pt-5 text-center">
            <p className="text-ems-muted text-xs">
              © {new Date().getFullYear()} EMS Kenya. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}