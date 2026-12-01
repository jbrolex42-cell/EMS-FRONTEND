import {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from 'react';

import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { timeAgo } from '../../utils/formatTime';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Loader from '../../components/Loader';

import {
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiX,
  FiImage,
  FiVideo,
  FiFileText,
  FiRefreshCw,
  FiEye,
  FiUpload,
  FiLink,
  FiAlertTriangle,
  FiCheck,
  FiSearch,
  FiFilter,
  FiFile,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiNewspaper,
  FiLayers,
  FiExternalLink,
  FiClock,
  FiUser,
  FiAlertCircle,
} from 'react-icons/fi';

// ======================================================
// CONSTANTS
// ======================================================

const LIMIT = 15;

const TYPE_OPTIONS = [
  {
    value: 'news',
    label: 'News',
    icon: FiNewspaper,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
  },
  {
    value: 'article',
    label: 'Article',
    icon: FiFileText,
    color: 'text-green-400',
    bg: 'bg-green-500/10',
    border: 'border-green-500/20',
  },
  {
    value: 'photo',
    label: 'Photo',
    icon: FiImage,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
  },
  {
    value: 'video',
    label: 'Video',
    icon: FiVideo,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
  },
];

const EMPTY_FORM = {
  title: '',
  summary: '',
  body: '',
  mediaUrl: '',
};

const formatNumber = (number) =>
  Number(number || 0).toLocaleString('en-KE');

const getTypeConfig = (type) =>
  TYPE_OPTIONS.find((item) => item.value === type) ||
  TYPE_OPTIONS[0];

const getAuthorName = (author) => {
  if (!author) return 'Unknown';

  return [
    author.firstName,
    author.lastName,
  ].filter(Boolean).join(' ') || 'Unknown';
};

// ======================================================
// STAT CARD
// ======================================================

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}) {
  return (
    <div className="ems-card group hover:border-ems-primary/30 transition-all">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ems-muted text-xs font-medium mb-2">
            {title}
          </p>

          <h3 className="text-ems-white text-2xl font-bold">
            {formatNumber(value)}
          </h3>

          <p className="text-ems-muted text-[11px] mt-2">
            {subtitle}
          </p>
        </div>

        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ======================================================
// CONTENT TYPE BADGE
// ======================================================

function TypeBadge({ type }) {
  const config = getTypeConfig(type);
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border ${config.bg} ${config.color} ${config.border}`}
    >
      <Icon size={11} />
      {config.label}
    </span>
  );
}

// ======================================================
// DELETE MODAL
// ======================================================

function DeleteModal({
  post,
  onConfirm,
  onCancel,
  deleting,
}) {
  if (!post) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={!deleting ? onCancel : undefined}
      />

      <div className="relative w-full max-w-md ems-card border border-red-500/20 shadow-2xl animate-in fade-in zoom-in duration-200">

        <div className="flex items-start gap-3 mb-6">

          <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
            <FiAlertTriangle className="text-red-400" size={20} />
          </div>

          <div className="flex-1">
            <h3 className="text-ems-white font-semibold">
              Delete Post
            </h3>

            <p className="text-ems-muted text-sm mt-1 leading-relaxed">
              Are you sure you want to permanently delete this post?
            </p>
          </div>

          {!deleting && (
            <button
              onClick={onCancel}
              className="text-ems-muted hover:text-white"
            >
              <FiX size={18} />
            </button>
          )}

        </div>

        <div className="p-3 rounded-xl bg-ems-dark border border-ems-border mb-5">
          <p className="text-ems-white text-sm font-medium line-clamp-2">
            {post.title}
          </p>

          <div className="mt-2">
            <TypeBadge type={post.type} />
          </div>
        </div>

        <p className="text-red-400 text-xs mb-5">
          This action cannot be undone. Uploaded media may also be removed.
        </p>

        <div className="flex gap-3">

          <button
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white text-sm disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {deleting ? (
              <>
                <Loader size="sm" />
                Deleting...
              </>
            ) : (
              <>
                <FiTrash2 size={14} />
                Delete Post
              </>
            )}
          </button>

        </div>

      </div>
    </div>
  );
}

// ======================================================
// MEDIA PREVIEW
// ======================================================

function MediaPreview({
  url,
  isVideo,
  onClear,
}) {
  if (!url) return null;

  return (
    <div className="relative mt-3 rounded-xl overflow-hidden border border-ems-border bg-ems-black">

      {isVideo ? (
        <video
          src={url}
          controls
          preload="metadata"
          className="w-full max-h-64 object-contain"
        >
          Your browser does not support video playback.
        </video>
      ) : (
        <img
          src={url}
          alt="Media preview"
          className="w-full max-h-64 object-contain"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}

      <div className="absolute top-2 right-2 flex gap-2">

        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="w-8 h-8 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-black"
          title="Open media"
        >
          <FiExternalLink size={13} />
        </a>

        <button
          type="button"
          onClick={onClear}
          className="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
          title="Remove media"
        >
          <FiX size={14} />
        </button>

      </div>

    </div>
  );
}

// ======================================================
// POST EDITOR
// ======================================================

function PostPanel({
  editing,
  onClose,
  onSuccess,
}) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedType, setSelectedType] = useState(
    editing?.type || 'news'
  );

  const [mediaMode, setMediaMode] = useState('url');
  const [preview, setPreview] = useState(
    editing?.mediaUrl || ''
  );

  const [stagedPublicId, setStagedPublicId] = useState(null);
  const [stagedResourceType, setStagedResourceType] = useState('image');

  const fileRef = useRef(null);
  const xhrRef = useRef(null);
  const stagedRef = useRef(null);
  const mountedRef = useRef(true);
  const submittedRef = useRef(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: editing
      ? {
          title: editing.title || '',
          summary: editing.summary || '',
          body: editing.body || '',
          mediaUrl: editing.mediaUrl || '',
        }
      : EMPTY_FORM,
  });

  const mediaUrl = watch('mediaUrl');

  const isVideo = selectedType === 'video';

  useEffect(() => {
    setPreview(mediaUrl || '');
  }, [mediaUrl]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      xhrRef.current?.abort();
    };
  }, []);

  // ----------------------------------------------------
  // Cloudinary cleanup
  // ----------------------------------------------------

  const deleteCloudinaryAsset = async (
    publicId,
    resourceType = 'image'
  ) => {
    if (!publicId) return;

    try {
      await api.delete('/uploads/media', {
        data: {
          publicId,
          resourceType,
        },
      });
    } catch (error) {
      console.warn(
        'Cloudinary cleanup failed:',
        error.message
      );
    }
  };

  // ----------------------------------------------------
  // Clear media
  // ----------------------------------------------------

  const handleClearMedia = async () => {
    const staged = stagedRef.current;

    if (staged?.publicId) {
      stagedRef.current = null;
      setStagedPublicId(null);

      await deleteCloudinaryAsset(
        staged.publicId,
        staged.resourceType
      );
    }

    setValue('mediaUrl', '');
    setPreview('');

    if (fileRef.current) {
      fileRef.current.value = '';
    }
  };

  // ----------------------------------------------------
  // Upload file
  // ----------------------------------------------------

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const validTypes = isVideo
      ? ['video/mp4', 'video/quicktime', 'video/webm']
      : [
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif',
        ];

    if (!validTypes.includes(file.type)) {
      toast.error(
        `Unsupported ${isVideo ? 'video' : 'image'} format`
      );

      event.target.value = '';
      return;
    }

    // 100 MB frontend limit.
    if (file.size > 100 * 1024 * 1024) {
      toast.error('File size must not exceed 100MB');
      event.target.value = '';
      return;
    }

    const previous = stagedRef.current;

    stagedRef.current = null;
    setStagedPublicId(null);

    if (previous?.publicId) {
      await deleteCloudinaryAsset(
        previous.publicId,
        previous.resourceType
      );
    }

    if (!mountedRef.current) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await api.post(
        '/uploads/media',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },

          onUploadProgress: (event) => {
            if (
              event.total &&
              mountedRef.current
            ) {
              setUploadProgress(
                Math.round(
                  (event.loaded / event.total) * 100
                )
              );
            }
          },
        }
      );

      const {
        url,
        publicId,
        resourceType,
      } = response.data || {};

      if (!url) {
        throw new Error('Upload did not return a media URL');
      }

      const staged = publicId
        ? {
            publicId,
            resourceType: resourceType || 'image',
          }
        : null;

      if (!mountedRef.current) {
        if (staged) {
          await deleteCloudinaryAsset(
            staged.publicId,
            staged.resourceType
          );
        }
        return;
      }

      stagedRef.current = staged;
      setStagedPublicId(publicId || null);
      setStagedResourceType(resourceType || 'image');

      setValue('mediaUrl', url, {
        shouldDirty: true,
      });

      setPreview(url);

      toast.success('Media uploaded successfully');

    } catch (error) {
      if (error.code !== 'ERR_CANCELED') {
        console.error('Upload error:', error);

        toast.error(
          error.response?.data?.message ||
          error.message ||
          'Media upload failed'
        );
      }
    } finally {
      if (mountedRef.current) {
        setUploading(false);
        setUploadProgress(0);
      }
    }
  };

  // ----------------------------------------------------
  // Change content type
  // ----------------------------------------------------

  const handleTypeChange = (type) => {
    if (uploading || loading) return;

    setSelectedType(type);

    if (fileRef.current) {
      fileRef.current.value = '';
    }
  };

  // ----------------------------------------------------
  // Submit
  // ----------------------------------------------------

  const onSubmit = async (data) => {
    if (submittedRef.current) return;

    submittedRef.current = true;
    setLoading(true);

    const staged = stagedRef.current;

    const payload = {
      ...data,
      type: selectedType,

      ...(staged?.publicId && {
        mediaPublicId: staged.publicId,
        mediaResourceType: staged.resourceType,
      }),
    };

    try {
      if (editing) {
        // Existing endpoint preserved.
        await api.put(
          `/updates/${editing._id}`,
          payload
        );

        toast.success('Post updated successfully');
      } else {
        // Existing endpoint preserved.
        await api.post('/updates', payload);

        toast.success('Post published successfully');
      }

      // The post now owns the uploaded media.
      stagedRef.current = null;

      onSuccess();
      onClose();

    } catch (error) {
      console.error('Save post error:', error);

      toast.error(
        error.response?.data?.message ||
        'Failed to save post'
      );
    } finally {
      submittedRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  // ----------------------------------------------------
  // Close editor
  // ----------------------------------------------------

  const handleClose = async () => {
    if (loading || uploading) return;

    const staged = stagedRef.current;

    stagedRef.current = null;

    if (staged?.publicId) {
      await deleteCloudinaryAsset(
        staged.publicId,
        staged.resourceType
      );
    }

    onClose();
  };

  const titleLength = watch('title')?.length || 0;
  const summaryLength = watch('summary')?.length || 0;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">

      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-2xl bg-ems-dark border-l border-ems-border h-full flex flex-col shadow-2xl">

        {/* HEADER */}
        <div className="shrink-0 sticky top-0 bg-ems-dark border-b border-ems-border px-5 sm:px-7 py-5 flex items-center justify-between z-10">

          <div>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emergency-red/10 text-emergency-red flex items-center justify-center">
                {editing ? (
                  <FiEdit2 size={17} />
                ) : (
                  <FiPlus size={18} />
                )}
              </div>

              <div>
                <h2 className="text-ems-white font-semibold">
                  {editing ? 'Edit Post' : 'Create New Post'}
                </h2>

                <p className="text-ems-muted text-xs mt-0.5">
                  EMS Public Updates
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleClose}
            disabled={loading || uploading}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-ems-muted hover:text-white hover:bg-ems-border/30 disabled:opacity-40"
          >
            <FiX size={19} />
          </button>

        </div>

        {/* FORM */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6"
        >

          {/* CONTENT TYPE */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Content Type
              </label>

              <span className="text-[10px] text-ems-muted">
                Select a category
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">

              {TYPE_OPTIONS.map((item) => {
                const Icon = item.icon;
                const active = selectedType === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={loading || uploading}
                    onClick={() => handleTypeChange(item.value)}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                      active
                        ? `${item.bg} ${item.border} ${item.color}`
                        : 'border-ems-border text-ems-muted hover:text-white hover:border-ems-muted'
                    }`}
                  >
                    <Icon size={19} />

                    <span className="text-xs font-medium">
                      {item.label}
                    </span>

                    {active && (
                      <FiCheck size={12} />
                    )}
                  </button>
                );
              })}

            </div>
          </section>

          {/* TITLE */}
          <section>
            <div className="flex justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Post Title *
              </label>

              <span className="text-[10px] text-ems-muted">
                {titleLength} characters
              </span>
            </div>

            <input
              {...register('title', {
                required: 'A title is required',
                minLength: {
                  value: 5,
                  message: 'Title must have at least 5 characters',
                },
                maxLength: {
                  value: 150,
                  message: 'Title cannot exceed 150 characters',
                },
              })}
              placeholder="Write an engaging headline..."
              className={`ems-input w-full text-sm ${
                errors.title ? 'border-red-500' : ''
              }`}
            />

            {errors.title && (
              <p className="text-red-400 text-xs mt-1">
                {errors.title.message}
              </p>
            )}
          </section>

          {/* SUMMARY */}
          <section>
            <div className="flex justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Summary
              </label>

              <span className="text-[10px] text-ems-muted">
                {summaryLength}/300
              </span>
            </div>

            <textarea
              {...register('summary', {
                maxLength: {
                  value: 300,
                  message: 'Summary cannot exceed 300 characters',
                },
              })}
              rows={3}
              maxLength={300}
              placeholder="Write a short description for the public updates card..."
              className="ems-input w-full text-sm resize-none"
            />

            {errors.summary && (
              <p className="text-red-400 text-xs mt-1">
                {errors.summary.message}
              </p>
            )}
          </section>

          {/* BODY */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ems-muted mb-2">
              Full Content
            </label>

            <textarea
              {...register('body')}
              rows={8}
              placeholder="Write your full article, announcement, news report or caption..."
              className="ems-input w-full text-sm resize-y min-h-32 leading-relaxed"
            />

            <p className="text-ems-muted text-[10px] mt-1">
              You can include the complete details of your announcement here.
            </p>
          </section>

          {/* MEDIA */}
          <section className="border border-ems-border rounded-2xl p-4 sm:p-5">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">

              <div>
                <h3 className="text-ems-white text-sm font-semibold">
                  Featured Media
                </h3>

                <p className="text-ems-muted text-xs mt-1">
                  Add an image or video to your post.
                </p>
              </div>

              <div className="flex p-1 rounded-xl bg-ems-black border border-ems-border">

                <button
                  type="button"
                  onClick={() => setMediaMode('url')}
                  className={`px-3 py-2 rounded-lg text-xs flex items-center gap-1.5 ${
                    mediaMode === 'url'
                      ? 'bg-ems-border text-white'
                      : 'text-ems-muted'
                  }`}
                >
                  <FiLink size={13} />
                  URL
                </button>

                <button
                  type="button"
                  onClick={() => setMediaMode('upload')}
                  className={`px-3 py-2 rounded-lg text-xs flex items-center gap-1.5 ${
                    mediaMode === 'upload'
                      ? 'bg-ems-border text-white'
                      : 'text-ems-muted'
                  }`}
                >
                  <FiUpload size={13} />
                  Upload
                </button>

              </div>

            </div>

            <input
              ref={fileRef}
              type="file"
              accept={
                isVideo
                  ? 'video/mp4,video/quicktime,video/webm'
                  : 'image/jpeg,image/png,image/webp,image/gif'
              }
              onChange={handleFileChange}
              className="hidden"
            />

            {mediaMode === 'url' ? (

              <div>
                <label className="block text-xs text-ems-muted mb-2">
                  {isVideo ? 'Video URL' : 'Image URL'}
                </label>

                <input
                  {...register('mediaUrl')}
                  type="url"
                  placeholder={
                    isVideo
                      ? 'https://example.com/video.mp4'
                      : 'https://example.com/image.jpg'
                  }
                  className="ems-input w-full text-sm"
                />
              </div>

            ) : (

              <div>

                {uploading ? (

                  <div className="rounded-xl border border-ems-border p-6 text-center">

                    <FiUpload className="mx-auto text-emergency-red mb-3" size={24} />

                    <p className="text-ems-white text-sm font-medium">
                      Uploading media...
                    </p>

                    <div className="w-full bg-ems-border rounded-full h-2 mt-4 overflow-hidden">
                      <div
                        className="bg-emergency-red h-full rounded-full transition-all"
                        style={{
                          width: `${uploadProgress}%`,
                        }}
                      />
                    </div>

                    <p className="text-ems-muted text-xs mt-2">
                      {uploadProgress}% completed
                    </p>

                  </div>

                ) : (

                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full rounded-xl border-2 border-dashed border-ems-border hover:border-emergency-red/50 py-8 px-4 flex flex-col items-center gap-3 text-ems-muted hover:text-white transition-all"
                  >
                    <div className="w-12 h-12 rounded-xl bg-ems-dark flex items-center justify-center">
                      <FiUpload size={22} />
                    </div>

                    <div className="text-center">
                      <p className="text-sm font-medium">
                        Click to upload {isVideo ? 'video' : 'image'}
                      </p>

                      <p className="text-xs mt-1 opacity-60">
                        {isVideo
                          ? 'MP4, MOV, WebM'
                          : 'JPG, PNG, WebP, GIF'}
                      </p>

                      <p className="text-[10px] mt-2">
                        Maximum file size: 100MB
                      </p>
                    </div>
                  </button>

                )}

              </div>

            )}

            <MediaPreview
              url={preview}
              isVideo={isVideo}
              onClear={handleClearMedia}
            />

          </section>

          {/* PREVIEW SUMMARY */}
          <section className="p-4 rounded-xl bg-ems-black border border-ems-border">

            <div className="flex items-center gap-2 mb-3">
              <FiEye className="text-emergency-red" size={15} />

              <h3 className="text-ems-white text-xs font-semibold">
                Content Preview
              </h3>
            </div>

            <TypeBadge type={selectedType} />

            <h4 className="text-ems-white text-sm font-semibold mt-3">
              {watch('title') || 'Your post title will appear here'}
            </h4>

            <p className="text-ems-muted text-xs mt-2 leading-relaxed">
              {watch('summary') || 'Your post summary will appear here.'}
            </p>

          </section>

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={loading || uploading}
            className="w-full py-3.5 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader size="sm" />
                Saving Post...
              </>
            ) : editing ? (
              <>
                <FiCheck size={16} />
                Save Changes
              </>
            ) : (
              <>
                <FiPlus size={16} />
                Publish Post
              </>
            )}
          </button>

        </form>

      </div>
    </div>
  );
}

// ======================================================
// MAIN ADMIN UPDATES
// ======================================================

export default function AdminUpdates() {
  const [posts, setPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showPanel, setShowPanel] = useState(false);
  const [editing, setEditing] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  // ----------------------------------------------------
  // Fetch posts
  // ----------------------------------------------------

  const fetchPosts = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
      });

      if (typeFilter) {
        params.append('type', typeFilter);
      }

      // Existing API endpoint preserved.
      const response = await api.get(
        `/updates?${params.toString()}`
      );

      const data = response.data || {};

      setPosts(
        Array.isArray(data.posts) ? data.posts : []
      );

      setTotal(Number(data.total) || 0);

    } catch (error) {
      console.error('Fetch posts error:', error);

      setError(
        error.response?.data?.message ||
        'Unable to load updates. Please try again.'
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, typeFilter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // ----------------------------------------------------
  // Statistics
  // ----------------------------------------------------

  const stats = useMemo(() => ({
    news: posts.filter((p) => p.type === 'news').length,
    articles: posts.filter((p) => p.type === 'article').length,
    photos: posts.filter((p) => p.type === 'photo').length,
    videos: posts.filter((p) => p.type === 'video').length,
  }), [posts]);

  // ----------------------------------------------------
  // Search current page
  // ----------------------------------------------------

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return posts;

    return posts.filter((post) => {
      const author = getAuthorName(post.author).toLowerCase();

      return (
        post.title?.toLowerCase().includes(query) ||
        post.summary?.toLowerCase().includes(query) ||
        post.body?.toLowerCase().includes(query) ||
        author.includes(query)
      );
    });
  }, [posts, search]);

  // ----------------------------------------------------
  // Delete post
  // ----------------------------------------------------

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      // Existing API endpoint preserved.
      await api.delete(
        `/updates/${deleteTarget._id}`
      );

      toast.success('Post deleted successfully');

      setDeleteTarget(null);

      // If deleting the last item on a page, go back.
      if (posts.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        fetchPosts(true);
      }

    } catch (error) {
      console.error('Delete post error:', error);

      toast.error(
        error.response?.data?.message ||
        'Failed to delete post'
      );

    } finally {
      setDeleting(false);
    }
  };

  // ----------------------------------------------------
  // Panel controls
  // ----------------------------------------------------

  const openEdit = (post) => {
    setEditing(post);
    setShowPanel(true);
  };

  const openCreate = () => {
    setEditing(null);
    setShowPanel(true);
  };

  const closePanel = () => {
    setShowPanel(false);
    setEditing(null);
  };

  // ----------------------------------------------------
  // Clear filters
  // ----------------------------------------------------

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('');
    setPage(1);
  };

  const hasFilters = Boolean(search || typeFilter);

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <AdminLayout title="EMS Updates">

      {/* MODALS */}
      {deleteTarget && (
        <DeleteModal
          post={deleteTarget}
          onConfirm={handleDelete}
          onCancel={() => !deleting && setDeleteTarget(null)}
          deleting={deleting}
        />
      )}

      {showPanel && (
        <PostPanel
          key={editing?._id || 'new-post'}
          editing={editing}
          onClose={closePanel}
          onSuccess={() => fetchPosts(true)}
        />
      )}

      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-7">

        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-ems-white text-xl font-bold">
              Content Management
            </h2>

            <span className="px-2 py-0.5 rounded-md text-[10px] bg-green-500/10 text-green-400 border border-green-500/20">
              CMS
            </span>
          </div>

          <p className="text-ems-muted text-sm">
            Create, edit and manage public EMS updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <a
            href="/updates"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white text-xs font-medium transition-colors"
          >
            <FiEye size={14} />
            Preview Website
            <FiExternalLink size={11} />
          </a>

          <button
            onClick={() => fetchPosts(true)}
            disabled={loading || refreshing}
            className="w-10 h-10 rounded-xl border border-ems-border flex items-center justify-center text-ems-muted hover:text-white transition-colors disabled:opacity-50"
            title="Refresh posts"
          >
            <FiRefreshCw
              size={15}
              className={refreshing ? 'animate-spin' : ''}
            />
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emergency-red hover:bg-emergency-red/90 text-white text-xs font-semibold shadow-lg shadow-emergency-red/20 transition-all"
          >
            <FiPlus size={15} />
            Create Post
          </button>

        </div>

      </div>

      {/* STATISTICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">

        <StatCard
          title="Total Posts"
          value={total}
          subtitle="All matching published records"
          icon={FiLayers}
          color="bg-blue-500/10 text-blue-400"
        />

        <StatCard
          title="News"
          value={stats.news}
          subtitle="News on current page"
          icon={FiNewspaper}
          color="bg-blue-500/10 text-blue-400"
        />

        <StatCard
          title="Articles"
          value={stats.articles}
          subtitle="Articles on current page"
          icon={FiFileText}
          color="bg-green-500/10 text-green-400"
        />

        <StatCard
          title="Media Posts"
          value={stats.photos + stats.videos}
          subtitle={`${stats.photos} photos · ${stats.videos} videos on current page`}
          icon={FiImage}
          color="bg-amber-500/10 text-amber-400"
        />

      </div>

      {/* FILTERS */}
      <div className="ems-card mb-6">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">

          <div className="flex items-center gap-2">
            <FiFilter className="text-emergency-red" size={16} />

            <h3 className="text-ems-white font-semibold text-sm">
              Search & Filters
            </h3>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
            >
              <FiX size={13} />
              Clear filters
            </button>
          )}

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

          {/* SEARCH */}
          <div className="relative">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              size={16}
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, summary or author..."
              className="ems-input w-full pl-10 text-sm"
            />
          </div>

          {/* TYPE */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="ems-input text-sm"
          >
            <option value="">All Content Types</option>

            {TYPE_OPTIONS.map((type) => (
              <option
                key={type.value}
                value={type.value}
              >
                {type.label}
              </option>
            ))}

          </select>

        </div>

        <div className="flex items-center gap-2 mt-3 text-[11px] text-ems-muted">
          <FiFile size={12} />

          Showing {filteredPosts.length} of {posts.length} loaded posts

          {hasFilters && (
            <span className="text-emergency-red">
              · Filters active
            </span>
          )}
        </div>

      </div>

      {/* CONTENT TABLE */}
      <div className="ems-card">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">

          <div>
            <h3 className="text-ems-white font-semibold">
              All Posts
            </h3>

            <p className="text-ems-muted text-xs mt-1">
              Manage your public announcements and media.
            </p>
          </div>

          <span className="text-xs text-ems-muted px-3 py-1.5 rounded-lg bg-ems-dark border border-ems-border">
            {formatNumber(total)} Posts
          </span>

        </div>

        {/* ERROR */}
        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 mb-4 rounded-xl bg-red-500/10 border border-red-500/20">

            <div className="flex items-center gap-2 text-red-400 text-sm">
              <FiAlertCircle size={17} />
              {error}
            </div>

            <button
              onClick={() => fetchPosts()}
              className="text-xs font-semibold text-red-400 hover:text-red-300"
            >
              Retry
            </button>

          </div>
        )}

        {loading ? (

          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader />

            <p className="text-ems-muted text-xs">
              Loading content...
            </p>
          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-sm">

              <thead>
                <tr className="text-ems-muted text-[10px] uppercase tracking-wider border-b border-ems-border">

                  <th className="text-left pb-4 pr-4 font-semibold">
                    Content
                  </th>

                  <th className="text-left pb-4 pr-4 font-semibold">
                    Type
                  </th>

                  <th className="text-left pb-4 pr-4 font-semibold">
                    Media
                  </th>

                  <th className="text-left pb-4 pr-4 font-semibold">
                    Author
                  </th>

                  <th className="text-left pb-4 pr-4 font-semibold">
                    Published
                  </th>

                  <th className="text-right pb-4 font-semibold">
                    Actions
                  </th>

                </tr>
              </thead>

              <tbody className="divide-y divide-ems-border">

                {filteredPosts.map((post) => {
                  const config = getTypeConfig(post.type);
                  const Icon = config.icon;

                  return (

                    <tr
                      key={post._id}
                      className="group hover:bg-ems-dark/60 transition-colors"
                    >

                      {/* CONTENT */}
                      <td className="py-4 pr-4 max-w-[300px]">

                        <div className="flex items-center gap-3">

                          {post.mediaUrl && post.type !== 'video' ? (

                            <img
                              src={post.mediaUrl}
                              alt=""
                              loading="lazy"
                              className="w-11 h-11 rounded-xl object-cover border border-ems-border shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />

                          ) : (

                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${config.bg}`}>
                              <Icon
                                size={17}
                                className={config.color}
                              />
                            </div>

                          )}

                          <div className="min-w-0">

                            <p className="text-ems-white font-semibold text-xs line-clamp-2">
                              {post.title || 'Untitled Post'}
                            </p>

                            <p className="text-ems-muted text-[10px] mt-1 line-clamp-1">
                              {post.summary || 'No summary provided'}
                            </p>

                          </div>

                        </div>

                      </td>

                      {/* TYPE */}
                      <td className="py-4 pr-4">
                        <TypeBadge type={post.type} />
                      </td>

                      {/* MEDIA */}
                      <td className="py-4 pr-4">

                        {post.mediaUrl ? (

                          <span className="inline-flex items-center gap-1.5 text-green-400 text-xs">
                            <FiCheck size={13} />
                            Attached
                          </span>

                        ) : (

                          <span className="text-ems-muted text-xs">
                            No media
                          </span>

                        )}

                      </td>

                      {/* AUTHOR */}
                      <td className="py-4 pr-4">

                        <div className="flex items-center gap-2">

                          <div className="w-7 h-7 rounded-lg bg-ems-dark flex items-center justify-center text-ems-muted">
                            <FiUser size={12} />
                          </div>

                          <span className="text-ems-muted text-xs">
                            {getAuthorName(post.author)}
                          </span>

                        </div>

                      </td>

                      {/* DATE */}
                      <td className="py-4 pr-4">

                        <div className="flex flex-col gap-1">
                          <span className="text-ems-muted text-xs">
                            {post.createdAt
                              ? timeAgo(post.createdAt)
                              : '—'}
                          </span>

                          {post.createdAt && (
                            <span className="text-ems-muted/60 text-[10px]">
                              {new Date(post.createdAt).toLocaleDateString('en-KE')}
                            </span>
                          )}
                        </div>

                      </td>

                      {/* ACTIONS */}
                      <td className="py-4">

                        <div className="flex items-center justify-end gap-1">

                          <button
                            onClick={() => openEdit(post)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-ems-muted hover:text-white hover:bg-ems-border/40 transition-colors"
                            title="Edit post"
                          >
                            <FiEdit2 size={14} />
                          </button>

                          <button
                            onClick={() => setDeleteTarget(post)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-ems-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Delete post"
                          >
                            <FiTrash2 size={14} />
                          </button>

                        </div>

                      </td>

                    </tr>

                  );
                })}

              </tbody>

            </table>

            {/* EMPTY STATE */}
            {filteredPosts.length === 0 && (

              <div className="py-16 text-center">

                <div className="w-14 h-14 rounded-2xl bg-ems-dark flex items-center justify-center mx-auto mb-4">
                  <FiFileText className="text-ems-muted" size={24} />
                </div>

                <h3 className="text-ems-white font-semibold text-sm">
                  {search || typeFilter
                    ? 'No matching posts'
                    : 'No posts published yet'}
                </h3>

                <p className="text-ems-muted text-xs mt-2">
                  {search || typeFilter
                    ? 'Try changing your search or filters.'
                    : 'Create your first public EMS update.'}
                </p>

                {hasFilters ? (

                  <button
                    onClick={clearFilters}
                    className="mt-4 text-emergency-red text-xs font-medium hover:underline"
                  >
                    Clear filters
                  </button>

                ) : (

                  <button
                    onClick={openCreate}
                    className="mt-4 text-emergency-red text-xs font-medium hover:underline"
                  >
                    Create your first post
                  </button>

                )}

              </div>

            )}

          </div>

        )}

        {/* PAGINATION */}
        {!loading && total > LIMIT && (

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5 pt-5 border-t border-ems-border">

            <div>
              <p className="text-ems-muted text-xs">
                Page <span className="text-ems-white font-semibold">{page}</span> of{' '}
                <span className="text-ems-white font-semibold">{totalPages}</span>
              </p>

              <p className="text-ems-muted text-[10px] mt-1">
                Showing {Math.min((page - 1) * LIMIT + 1, total)}–
                {Math.min(page * LIMIT, total)} of {formatNumber(total)} posts
              </p>
            </div>

            <div className="flex gap-2">

              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <FiChevronLeft size={14} />
                Previous
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Next
                <FiChevronRight size={14} />
              </button>

            </div>

          </div>

        )}

      </div>

    </AdminLayout>
  );
}