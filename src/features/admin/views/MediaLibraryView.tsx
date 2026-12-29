import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Lock, Search, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createMediaAssetRecord,
  formatAdminDate,
  generateDocId,
  listMediaAssets,
  softDeleteRecord,
  updateMediaMetadata,
} from '@/lib/adminRepository';
import { inspectImageBlobForGps, stripExifGpsClientSide } from '@/lib/exifUtils';
import { getCloudinaryConfigStatus, uploadToCloudinaryUnsigned } from '@/lib/cloudinaryUpload';
import {
  demoteCloudinaryToPrivate,
  demotePublicToPrivate,
  fetchPrivatePreviewBlobUrl,
  promoteCloudinaryToPublic,
  promotePrivateToPublic,
  verifyPublicUrlRevoked,
  type PrivatePreviewHandle,
} from '@/lib/mediaStorageAdapter';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminBackToListButton,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
  scrollAdminPanelToTop,
} from '../components/AdminPrimitives';
import type { AdminMediaRecord, Visibility } from '@/types/admin';

interface MediaForm {
  title: string;
  series: string;
  caption: string;
  altText: string;
  camera: string;
  lens: string;
  focalLength: string;
  aperture: string;
  iso: string;
}

const EMPTY_FORM: MediaForm = {
  title: '',
  series: 'Archive',
  caption: '',
  altText: '',
  camera: '',
  lens: '',
  focalLength: '',
  aperture: '',
  iso: '',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryView() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewHandleRef = useRef<PrivatePreviewHandle | null>(null);
  const cloudinaryStatus = getCloudinaryConfigStatus();

  const [items, setItems] = useState<AdminMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [seriesFilter, setSeriesFilter] = useState('All');
  const [visFilter, setVisFilter] = useState<'all' | Visibility>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<MediaForm>(EMPTY_FORM);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY_FORM));

  const [uploadSeries, setUploadSeries] = useState('Archive');
  const [stripOnUpload, setStripOnUpload] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewType, setPreviewType] = useState<'image' | 'video'>('image');
  const [previewLoading, setPreviewLoading] = useState(false);

  const [publishOpen, setPublishOpen] = useState(false);
  const [demoteOpen, setDemoteOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const revokePreview = () => {
    if (previewHandleRef.current) {
      previewHandleRef.current.revoke();
      previewHandleRef.current = null;
    }
    setPreviewUrl(null);
  };

  useEffect(() => {
    return () => {
      if (previewHandleRef.current) {
        previewHandleRef.current.revoke();
        previewHandleRef.current = null;
      }
    };
  }, []);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const list = (await listMediaAssets()).filter((m) => m.status === 'active');
      setItems(list);
      if (keepId) {
        const found = list.find((m) => m.id === keepId);
        if (found) selectItem(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectItem = (item: AdminMediaRecord) => {
    const next: MediaForm = {
      title: item.title,
      series: item.series,
      caption: item.caption,
      altText: item.altText,
      camera: item.exifSafe.camera ?? '',
      lens: item.exifSafe.lens ?? '',
      focalLength: item.exifSafe.focalLength ?? '',
      aperture: item.exifSafe.aperture ?? '',
      iso: item.exifSafe.iso ?? '',
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;

  const seriesList = useMemo(() => {
    const names = Array.from(new Set(items.map((m) => m.series).filter(Boolean))).sort();
    return ['All', ...names];
  }, [items]);

  const filtered = useMemo(
    () =>
      items.filter((m) => {
        const q = search.trim().toLowerCase();
        const matchQ = !q || m.title.toLowerCase().includes(q) || m.caption.toLowerCase().includes(q);
        const matchS = seriesFilter === 'All' || m.series === seriesFilter;
        const matchV = visFilter === 'all' || m.visibility === visFilter;
        return matchQ && matchS && matchV;
      }),
    [items, search, seriesFilter, visFilter]
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    const isVideo = file.type.startsWith('video/');
    const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image';
    setUploading(true);
    setNotice(null);

    try {
      let uploadBlob: Blob = file;
      let stripped = false;
      let verifiedOnUpload = false;

      if (mediaType === 'image') {
        if (stripOnUpload) {
          const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
            file.type === 'image/png'
              ? 'image/png'
              : file.type === 'image/webp' || file.type === 'image/avif'
                ? 'image/webp'
                : 'image/jpeg';
          uploadBlob = await stripExifGpsClientSide(file, targetMime);
          stripped = true;
        }

        const localCheck = await inspectImageBlobForGps(uploadBlob, uploadBlob.type);
        if (localCheck.gpsFound === true) {
          throw new Error(
            `Upload blocked: GPS location metadata detected (${localCheck.reason}). Enable "Strip EXIF GPS locally on upload" and try again.`
          );
        }
        verifiedOnUpload = localCheck.verified && localCheck.gpsFree;
      }

      const mediaId = generateDocId('med');
      const uploaded = await uploadToCloudinaryUnsigned({
        mediaId,
        file: uploadBlob,
        mediaType,
      });

      const baseTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      const privateStoragePath = `private/${user.uid}/${uploaded.public_id}`.slice(0, 512);
      await createMediaAssetRecord({
        ownerUid: user.uid,
        mediaId,
        title: baseTitle || 'Untitled frame',
        mediaType,
        series: uploadSeries.trim() || 'Archive',
        caption: '',
        altText: baseTitle || 'Archive media',
        storagePath: privateStoragePath,
        secure_url: uploaded.secure_url,
        public_id: uploaded.public_id,
        mimeType: uploaded.mimeType,
        byteSize: uploaded.byteSize,
        checksumSha256: uploaded.checksumSha256,
        exifGpsStripped: stripped,
        exifGpsVerified: verifiedOnUpload,
      });

      setNotice({
        kind: 'success',
        message:
          mediaType === 'image' && verifiedOnUpload
            ? 'EXIF/GPS stripped & verified clean. Saved as a private Draft until published.'
            : 'Uploaded to Cloudinary and saved as a private Draft (hidden from public site until verified & published).',
      });
      await load(mediaId);
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMeta = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await updateMediaMetadata(selectedId, {
        title: form.title,
        series: form.series,
        caption: form.caption,
        altText: form.altText,
        exifSafe: {
          camera: form.camera,
          lens: form.lens,
          focalLength: form.focalLength,
          aperture: form.aperture,
          iso: form.iso,
        },
      });
      setNotice({ kind: 'success', message: 'Media metadata saved.' });
      await load(selectedId);
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async (item: AdminMediaRecord) => {
    revokePreview();
    setPreviewTitle(item.title);
    setPreviewType(item.mediaType);

    const directUrl = item.secure_url || item.publicUrl;
    if (directUrl) {
      setPreviewUrl(directUrl);
      return;
    }

    setPreviewLoading(true);
    try {
      const handle = await fetchPrivatePreviewBlobUrl(item.storagePath);
      previewHandleRef.current = handle;
      setPreviewUrl(handle.objectUrl);
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Private preview failed.',
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePromotePublish = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      if (selected.secure_url && selected.public_id) {
        await promoteCloudinaryToPublic({
          mediaId: selected.id,
          secureUrl: selected.secure_url,
          publicId: selected.public_id,
          mediaType: selected.mediaType,
          exifGpsStripped: selected.exifGpsStripped,
          exifGpsVerified: selected.exifGpsVerified,
        });
      } else {
        await promotePrivateToPublic({
          mediaId: selected.id,
          privateStoragePath: selected.storagePath,
          mediaType: selected.mediaType,
          exifGpsStripped: selected.exifGpsStripped,
          exifGpsVerified: selected.exifGpsVerified,
        });
      }
      setPublishOpen(false);
      setNotice({
        kind: 'success',
        message:
          selected.mediaType === 'image'
            ? 'Verified EXIF GPS-free and published to /visuals.'
            : 'Video published to /visuals.',
      });
      await load(selected.id);
    } catch (err) {
      setPublishOpen(false);
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Publish blocked by verification.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDemotePrivate = async () => {
    if (!user || !selected) return;
    setBusy(true);
    try {
      if (selected.secure_url && selected.public_id) {
        await demoteCloudinaryToPrivate({
          ownerUid: user.uid,
          mediaId: selected.id,
          publicId: selected.public_id,
          targetVisibility: 'private',
          targetStatus: 'active',
        });
        setDemoteOpen(false);
        setNotice({
          kind: 'success',
          message:
            'Moved back to private and hidden from all public pages. (To revoke the Cloudinary CDN file itself, delete it in your Cloudinary dashboard.)',
        });
        await load(selected.id);
        return;
      }

      const previousUrl = selected.publicUrl;
      const res = await demotePublicToPrivate({
        ownerUid: user.uid,
        mediaId: selected.id,
        publicStoragePath: selected.storagePath,
        previousPublicUrl: previousUrl,
        targetVisibility: 'private',
        targetStatus: 'active',
      });
      setDemoteOpen(false);

      let revokeNote = '';
      if (previousUrl && res.publicObjectDeleted) {
        const check = await verifyPublicUrlRevoked(previousUrl);
        revokeNote = check.revoked
          ? ' Old public URL confirmed revoked.'
          : ' Old public URL deleted from bucket.';
      } else if (res.queuedForRetry) {
        revokeNote = ' Deletion retry queued in Trash & Recovery.';
      }

      setNotice({
        kind: 'success',
        message: `Moved back to private vault.${revokeNote}`,
      });
      await load(selected.id);
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Transition failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleTrash = async () => {
    if (!user || !selected) return;
    setBusy(true);
    try {
      await softDeleteRecord(user.uid, 'media', selected.id, {
        storageBucketArea: selected.storageBucketArea,
        storagePath: selected.storagePath,
        publicUrl: selected.publicUrl,
        public_id: selected.public_id,
      });
      setTrashOpen(false);
      setSelectedId(null);
      setMobileEditorOpen(false);
      revokePreview();
      setNotice({ kind: 'success', message: 'Media moved to Trash and hidden from public.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading media library" rows={3} />;
  if (error) return <EditorialErrorState title="Unable to load media" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Media Library"
        title="Private Vault & Public Releases"
        description="Uploads strip EXIF GPS client-side and go to Cloudinary as Drafts first. Images must pass server-side EXIF GPS verification before public publishing."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
              onChange={(e) => void handleUpload(e)}
              className="hidden"
            />
            <EditorialButton
              size="sm"
              disabled={uploading || !cloudinaryStatus.configured}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload Media'}</span>
            </EditorialButton>
          </div>
        }
      />

      {!cloudinaryStatus.configured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-[var(--text)]">
          Cloudinary unsigned upload is not configured yet. Add{' '}
          <code className="font-mono">VITE_CLOUDINARY_CLOUD_NAME</code> and{' '}
          <code className="font-mono">VITE_CLOUDINARY_UPLOAD_PRESET</code> to your environment before uploading media.
        </div>
      )}

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Upload preferences bar */}
      <div className={`${mobileEditorOpen ? 'hidden lg:flex' : 'flex'} flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-4`}>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
            <span>Target Album</span>
            <input
              type="text"
              maxLength={100}
              value={uploadSeries}
              onChange={(e) => setUploadSeries(e.target.value)}
              className="rounded-lg bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1.5 text-xs text-[var(--text)] w-36 focus:outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer">
            <input
              type="checkbox"
              checked={stripOnUpload}
              onChange={(e) => setStripOnUpload(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4"
            />
            <span>Strip EXIF GPS locally on upload (verified again on publish)</span>
          </label>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          Images ≤15MB · Videos ≤100MB
        </span>
      </div>

      {/* Filters */}
      <div className={`${mobileEditorOpen ? 'hidden lg:flex' : 'flex'} flex-wrap items-center gap-3`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or caption..."
            className={`${ADMIN_INPUT_CLASS} pl-9`}
          />
        </div>
        <select
          aria-label="Filter by album"
          value={seriesFilter}
          onChange={(e) => setSeriesFilter(e.target.value)}
          className={`${ADMIN_SELECT_CLASS} !w-40`}
        >
          {seriesList.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by visibility"
          value={visFilter}
          onChange={(e) => setVisFilter(e.target.value as 'all' | Visibility)}
          className={`${ADMIN_SELECT_CLASS} !w-36`}
        >
          <option value="all">All states</option>
          <option value="draft">Draft</option>
          <option value="private">Private</option>
          <option value="published">Published</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Grid */}
        <div className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-7 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1`}>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-10 text-center space-y-2">
              <p className="font-display text-2xl text-[var(--text)]">No media uploaded yet</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Upload photos or videos via Cloudinary Unsigned Upload. Images have EXIF GPS stripped locally before upload and remain hidden from the public site until verified and published.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filtered.map((item) => {
                const thumbUrl = item.secure_url || item.publicUrl;
                return (
                <div
                  key={item.id}
                  className={`rounded-xl overflow-hidden border transition-colors bg-[var(--bg-subtle)]/70 ${
                    selectedId === item.id
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/25'
                      : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      selectItem(item);
                      setMobileEditorOpen(true);
                      scrollAdminPanelToTop();
                    }}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] bg-[var(--surface)] overflow-hidden flex items-center justify-center">
                      {thumbUrl && item.mediaType === 'image' ? (
                        <img
                          src={thumbUrl}
                          alt={item.altText}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : thumbUrl && item.mediaType === 'video' ? (
                        <video
                          src={thumbUrl}
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[var(--text-muted)]">
                          <Lock className="w-4 h-4" aria-hidden="true" />
                          <span className="font-mono text-[10px]">
                            {item.storageBucketArea === 'private' ? 'Private vault' : item.mediaType}
                          </span>
                        </div>
                      )}
                      {thumbUrl && item.storageBucketArea === 'private' && (
                        <span
                          aria-label="Private — hidden from public site"
                          className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 backdrop-blur-sm text-[#f3f1ec] px-2 py-0.5 font-mono text-[10px]"
                        >
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Private</span>
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <VisibilityLabel visibility={item.visibility} />
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          {item.exifGpsVerified ? 'GPS verified free' : item.mediaType}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--text)] truncate">{item.title}</p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        {item.series} · {formatBytes(item.byteSize)}
                      </p>
                    </div>
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Metadata & Security Transitions */}
        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-5 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-3`}>
          <AdminBackToListButton label="Back to Media" onClick={() => setMobileEditorOpen(false)} />
          {!selected ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 text-xs text-[var(--text-muted)]">
              Select a media item to edit metadata, run an authenticated private preview, or manage public publishing.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-3">
                  <VisibilityLabel visibility={selected.visibility} />
                  <UnsavedIndicator dirty={dirty} />
                </div>
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  onClick={() => void handlePreview(selected)}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{selected.storageBucketArea === 'private' ? 'Private Preview' : 'Preview'}</span>
                </EditorialButton>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-[11px] font-mono border-b border-[var(--border)] pb-4">
                <div>
                  <dt className="text-[var(--text-muted)]">Vault Area</dt>
                  <dd className="text-[var(--text)] uppercase">{selected.storageBucketArea}</dd>
                </div>
                <div>
                  <dt className="text-[var(--text-muted)]">GPS Verified</dt>
                  <dd className="text-[var(--text)]">{selected.exifGpsVerified ? 'Yes (verified free)' : 'No'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[var(--text-muted)]">ID / Updated</dt>
                  <dd className="text-[var(--text)] truncate">
                    {selected.id} · {formatAdminDate(selected.updatedAtIso)}
                  </dd>
                </div>
                {selected.public_id && (
                  <div className="col-span-2">
                    <dt className="text-[var(--text-muted)]">Cloudinary Public ID</dt>
                    <dd className="text-[var(--text)] truncate">{selected.public_id}</dd>
                  </div>
                )}
              </dl>

              <div className="space-y-3">
                <AdminField label="Title">
                  <input
                    type="text"
                    maxLength={160}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <AdminField label="Album / Series">
                  <input
                    type="text"
                    maxLength={100}
                    value={form.series}
                    onChange={(e) => setForm({ ...form, series: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <AdminField label="Caption">
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={form.caption}
                    onChange={(e) => setForm({ ...form, caption: e.target.value })}
                    className={ADMIN_TEXTAREA_CLASS}
                  />
                </AdminField>
                <AdminField label="Alt Text">
                  <input
                    type="text"
                    maxLength={400}
                    value={form.altText}
                    onChange={(e) => setForm({ ...form, altText: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <AdminField label="Camera (safe)">
                    <input
                      type="text"
                      value={form.camera}
                      onChange={(e) => setForm({ ...form, camera: e.target.value })}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </AdminField>
                  <AdminField label="Lens">
                    <input
                      type="text"
                      value={form.lens}
                      onChange={(e) => setForm({ ...form, lens: e.target.value })}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </AdminField>
                  <AdminField label="Focal Length">
                    <input
                      type="text"
                      value={form.focalLength}
                      onChange={(e) => setForm({ ...form, focalLength: e.target.value })}
                      className={ADMIN_INPUT_CLASS}
                      placeholder="35mm"
                    />
                  </AdminField>
                  <AdminField label="Aperture / ISO">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.aperture}
                        onChange={(e) => setForm({ ...form, aperture: e.target.value })}
                        className={ADMIN_INPUT_CLASS}
                        placeholder="f/2.8"
                      />
                      <input
                        type="text"
                        value={form.iso}
                        onChange={(e) => setForm({ ...form, iso: e.target.value })}
                        className={ADMIN_INPUT_CLASS}
                        placeholder="400"
                      />
                    </div>
                  </AdminField>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]">
                <EditorialButton size="sm" disabled={busy || !dirty} onClick={() => void handleSaveMeta()}>
                  Save Metadata
                </EditorialButton>

                {selected.storageBucketArea === 'private' ? (
                  <EditorialButton
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => setPublishOpen(true)}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Verify & Publish...</span>
                  </EditorialButton>
                ) : (
                  <EditorialButton
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => setDemoteOpen(true)}
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Move to Private</span>
                  </EditorialButton>
                )}

                <EditorialButton
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => setTrashOpen(true)}
                  className="hover:!text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trash</span>
                </EditorialButton>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Authenticated Preview Modal */}
      {(previewUrl || previewLoading) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Media preview"
          className="fixed inset-0 z-50 bg-black/76 backdrop-blur-xl flex flex-col p-4 sm:p-6"
          onClick={revokePreview}
        >
          <div className="flex items-center justify-between text-[#f3f1ec] pb-4">
            <p className="font-mono text-xs">{previewTitle}</p>
            <button
              type="button"
              onClick={revokePreview}
              aria-label="Close preview"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center border border-white/15 bg-white/10 text-neutral-200 hover:text-white hover:bg-white/20 backdrop-blur-sm transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            className="flex-1 min-h-0 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {previewLoading ? (
              <p className="font-mono text-xs text-neutral-300">Fetching authenticated blob...</p>
            ) : previewType === 'video' && previewUrl ? (
              <video src={previewUrl} controls className="max-h-full max-w-full rounded-lg" />
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={previewTitle}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={publishOpen}
        title="Verify EXIF GPS & publish publicly?"
        description="Images are checked for EXIF GPS and XMP location metadata before publishing. Clean PNG, WebP, and JPEG files with zero GPS tags pass automatically; files containing GPS coordinates are blocked."
        confirmLabel="Verify & Publish"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handlePromotePublish()}
      />

      <ConfirmDialog
        open={demoteOpen}
        title="Move media back to private?"
        description="This immediately clears the public URL and hides the asset from /visuals and all public pages. For Cloudinary uploads, remove the asset in your Cloudinary dashboard if you also want to invalidate its CDN URL."
        confirmLabel="Move to Private"
        busy={busy}
        onCancel={() => setDemoteOpen(false)}
        onConfirm={() => void handleDemotePrivate()}
      />

      <ConfirmDialog
        open={trashOpen}
        title="Move media to Trash?"
        description="If currently published, the public copy is deleted and revoked immediately. You can restore the record as a private draft for 30 days."
        confirmLabel="Move to Trash"
        variant="danger"
        busy={busy}
        onCancel={() => setTrashOpen(false)}
        onConfirm={() => void handleTrash()}
      />
    </div>
  );
}
