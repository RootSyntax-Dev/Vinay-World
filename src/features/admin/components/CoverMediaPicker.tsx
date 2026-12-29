import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { createMediaAssetRecord, generateDocId } from '@/lib/adminRepository';
import { getCloudinaryConfigStatus, uploadToCloudinaryUnsigned } from '@/lib/cloudinaryUpload';
import { inspectImageBlobForGps, stripExifGpsClientSide } from '@/lib/exifUtils';
import { promoteCloudinaryToPublic } from '@/lib/mediaStorageAdapter';
import { EDITORIAL_EASE } from '@/components/EditorialPrimitives';
import type { AdminMediaRecord } from '@/types/admin';

interface CoverMediaPickerProps {
  media: AdminMediaRecord[];
  mediaId: string | null;
  publicUrl: string | null;
  onChange: (nextMediaId: string | null, nextPublicUrl: string | null) => void;
  onMediaUploaded?: (record: AdminMediaRecord) => void;
  defaultSeries?: string;
  label?: string;
  hint?: string;
  emptyLabel?: string;
  noneOptionTitle?: string;
  noneOptionDescription?: string;
  showPreview?: boolean;
}

/**
 * Reusable searchable Cover Media picker used across all Admin Studio editors.
 * Supports:
 * 1. Filtering active, published image assets by search query and album/series.
 * 2. One-step "+ Upload New Image" directly inside the picker: strips EXIF GPS
 *    on client canvas, uploads to Cloudinary, verifies zero GPS metadata, publishes
 *    to the Media Library, and attaches it immediately as the active cover.
 */
export function CoverMediaPicker({
  media,
  mediaId,
  publicUrl,
  onChange,
  onMediaUploaded,
  defaultSeries = 'Archive',
  label = 'Cover Media',
  hint = 'Published images or upload inline',
  emptyLabel = 'No cover image',
  noneOptionTitle = 'No cover image',
  noneOptionDescription = 'Leave unset for a clean typographic layout.',
  showPreview = true,
}: CoverMediaPickerProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [albumFilter, setAlbumFilter] = useState('All');
  const [localUploaded, setLocalUploaded] = useState<AdminMediaRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cloudinaryStatus = getCloudinaryConfigStatus();

  const publishedImages = useMemo(() => {
    const merged = new Map<string, AdminMediaRecord>();
    for (const item of media) {
      if (
        item.status === 'active' &&
        item.visibility === 'published' &&
        item.mediaType === 'image' &&
        Boolean(item.publicUrl || item.secure_url)
      ) {
        merged.set(item.id, item);
      }
    }
    for (const item of localUploaded) {
      merged.set(item.id, item);
    }
    return Array.from(merged.values());
  }, [media, localUploaded]);

  const albums = useMemo(() => {
    const names = Array.from(new Set(publishedImages.map((m) => m.series).filter(Boolean))).sort();
    return ['All', ...names];
  }, [publishedImages]);

  const selectedItem = useMemo(() => {
    if (mediaId) {
      const byId = publishedImages.find((m) => m.id === mediaId);
      if (byId) return byId;
    }
    if (publicUrl) {
      return publishedImages.find((m) => (m.publicUrl || m.secure_url) === publicUrl) ?? null;
    }
    return null;
  }, [mediaId, publicUrl, publishedImages]);

  const effectiveUrl = selectedItem
    ? selectedItem.publicUrl || selectedItem.secure_url || publicUrl
    : publicUrl;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedImages.filter((m) => {
      const matchAlbum = albumFilter === 'All' || m.series === albumFilter;
      if (!matchAlbum) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.series.toLowerCase().includes(q) ||
        m.caption.toLowerCase().includes(q)
      );
    });
  }, [publishedImages, query, albumFilter]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) {
        setOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (!uploading && containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, uploading]);

  const handleSelect = (item: AdminMediaRecord | null) => {
    if (item) {
      onChange(item.id, item.publicUrl || item.secure_url || null);
    } else {
      onChange(null, null);
    }
    setOpen(false);
    setQuery('');
  };

  const handleInlineUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file (JPEG, PNG, WebP, or AVIF).');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadStatus('Stripping EXIF GPS locally…');

    try {
      const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
        file.type === 'image/png'
          ? 'image/png'
          : file.type === 'image/webp' || file.type === 'image/avif'
            ? 'image/webp'
            : 'image/jpeg';

      const cleanBlob = await stripExifGpsClientSide(file, targetMime);
      const localCheck = await inspectImageBlobForGps(cleanBlob, cleanBlob.type);
      if (localCheck.gpsFound === true) {
        throw new Error(`Upload blocked: GPS metadata detected (${localCheck.reason}).`);
      }

      setUploadStatus('Uploading to Cloudinary…');
      const mediaIdNew = generateDocId('med');
      const uploaded = await uploadToCloudinaryUnsigned({
        mediaId: mediaIdNew,
        file: cleanBlob,
        mediaType: 'image',
      });

      const baseTitle =
        file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Cover image';
      const targetSeries = albumFilter !== 'All' ? albumFilter : defaultSeries;
      const privateStoragePath = `private/${user.uid}/${uploaded.public_id}`.slice(0, 512);

      setUploadStatus('Saving & verifying zero GPS…');
      await createMediaAssetRecord({
        ownerUid: user.uid,
        mediaId: mediaIdNew,
        title: baseTitle,
        mediaType: 'image',
        series: targetSeries,
        caption: '',
        altText: baseTitle,
        storagePath: privateStoragePath,
        secure_url: uploaded.secure_url,
        public_id: uploaded.public_id,
        mimeType: uploaded.mimeType,
        byteSize: uploaded.byteSize,
        checksumSha256: uploaded.checksumSha256,
        exifGpsStripped: true,
        exifGpsVerified: localCheck.verified && localCheck.gpsFree,
      });

      const promoted = await promoteCloudinaryToPublic({
        mediaId: mediaIdNew,
        secureUrl: uploaded.secure_url,
        publicId: uploaded.public_id,
        mediaType: 'image',
        exifGpsStripped: true,
        exifGpsVerified: localCheck.verified && localCheck.gpsFree,
      });

      const finalUrl = promoted.publicUrl || uploaded.secure_url;
      const newRecord: AdminMediaRecord = {
        id: mediaIdNew,
        ownerId: user.uid,
        title: baseTitle,
        mediaType: 'image',
        series: targetSeries,
        caption: '',
        altText: baseTitle,
        storageBucketArea: 'public',
        storagePath: promoted.storagePath,
        publicUrl: finalUrl,
        secure_url: uploaded.secure_url,
        public_id: uploaded.public_id,
        thumbnailPath: null,
        mimeType: uploaded.mimeType,
        byteSize: uploaded.byteSize,
        checksumSha256: promoted.checksumSha256 || uploaded.checksumSha256,
        exifGpsStripped: true,
        exifGpsVerified: promoted.exifGpsVerified,
        exifSafe: {},
        visibility: 'published',
        status: 'active',
        publishedAtIso: new Date().toISOString(),
        createdAtIso: new Date().toISOString(),
        updatedAtIso: new Date().toISOString(),
      };

      setLocalUploaded((prev) => [newRecord, ...prev]);
      onMediaUploaded?.(newRecord);
      onChange(mediaIdNew, finalUrl);
      setUploadStatus('Uploaded, verified & attached.');
      setOpen(false);
      setQuery('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Inline upload failed.');
      setUploadStatus(null);
    } finally {
      setUploading(false);
    }
  };

  const hasSelection = Boolean(mediaId || effectiveUrl);

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tracking-[0.04em] text-[var(--text-secondary)]">
        <span>{label}</span>
        <div className="flex items-center gap-3">
          {hint && <span className="text-[var(--text-muted)] font-normal hidden sm:inline">{hint}</span>}
          <button
            type="button"
            disabled={uploading || !user || !cloudinaryStatus.configured}
            onClick={() => fileInputRef.current?.click()}
            title={
              cloudinaryStatus.configured
                ? 'Strip EXIF GPS, upload, publish, and attach immediately'
                : 'Configure Cloudinary environment variables to enable inline upload'
            }
            className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--accent)] hover:underline disabled:opacity-45 disabled:no-underline cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{uploading ? 'Uploading…' : '+ Upload New Image'}</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => void handleInlineUpload(e)}
        className="hidden"
      />

      {uploadStatus && !uploadError && (
        <p className="font-mono text-[10px] text-[var(--accent)] flex items-center gap-1.5">
          {uploading ? (
            <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
          )}
          <span>{uploadStatus}</span>
        </p>
      )}

      {uploadError && (
        <div className="flex items-start justify-between gap-2 border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            aria-label="Dismiss upload error"
            className="shrink-0 cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Selected Cover Trigger */}
      <div className="relative">
        <div className="flex items-stretch rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)] transition-colors overflow-hidden">
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => setOpen((prev) => !prev)}
            className="flex-1 min-w-0 flex items-center gap-3 p-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {effectiveUrl ? (
              <img
                src={effectiveUrl}
                alt={selectedItem?.altText || selectedItem?.title || 'Selected cover'}
                referrerPolicy="no-referrer"
                className="w-11 h-11 shrink-0 rounded-lg object-cover object-[50%_20%] border border-[var(--border)] bg-[var(--surface)]"
              />
            ) : (
              <span className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]">
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
              </span>
            )}

            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium text-[var(--text)] truncate">
                {selectedItem?.title || (hasSelection ? 'Custom selected image' : emptyLabel)}
              </p>
              <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                {selectedItem
                  ? `${selectedItem.series}${selectedItem.caption ? ` · ${selectedItem.caption}` : ''}`
                  : hasSelection
                    ? effectiveUrl
                    : `${publishedImages.length} published image${publishedImages.length === 1 ? '' : 's'} available`}
              </p>
            </div>

            <ChevronDown
              className={`w-4 h-4 shrink-0 mr-1 text-[var(--text-muted)] transition-transform duration-200 ${
                open ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {hasSelection && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              aria-label={`Clear ${label}`}
              className="px-3 border-l border-[var(--border)] font-mono text-[10px] text-[var(--text-muted)] hover:text-red-500 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>

        {/* Inline Searchable Popover with Album Filter & Upload Action */}
        <AnimatePresence>
          {open && (
            <motion.div
              role="listbox"
              aria-label={label}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
              className="absolute left-0 right-0 z-40 mt-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] shadow-2xl overflow-hidden"
            >
              {/* Search, album filter & inline upload CTA */}
              <div className="p-3 border-b border-[var(--border)] bg-[var(--bg-subtle)] space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search by title, album, or caption..."
                      className="w-full rounded-lg bg-[var(--bg)] border border-[var(--border)] pl-8 pr-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={uploading || !user || !cloudinaryStatus.configured}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] disabled:opacity-45 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{uploading ? 'Uploading…' : 'Upload Image'}</span>
                  </button>
                </div>

                {albums.length > 2 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {albums.map((album) => {
                      const active = albumFilter === album;
                      return (
                        <button
                          key={album}
                          type="button"
                          onClick={() => setAlbumFilter(album)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--text)] text-[var(--bg)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface)]'
                          }`}
                        >
                          {album}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="font-mono text-[10px] text-[var(--text-muted)] px-0.5 tabular-nums">
                  Showing {filtered.length} of {publishedImages.length} published images
                  {!cloudinaryStatus.configured ? ' · Set Cloudinary env vars to upload inline' : ''}
                </p>
              </div>

              {/* Option list */}
              <div className="max-h-72 overflow-y-auto subtle-scrollbar divide-y divide-[var(--border)]">
                {/* None option */}
                <button
                  type="button"
                  role="option"
                  aria-selected={!hasSelection}
                  onClick={() => handleSelect(null)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    !hasSelection ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-subtle)]/70'
                  }`}
                >
                  <span className="w-11 h-11 shrink-0 flex items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)]">
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--text)]">{noneOptionTitle}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {noneOptionDescription}
                    </p>
                  </div>
                  {!hasSelection && (
                    <Check className="w-4 h-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  )}
                </button>

                {filtered.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    {publishedImages.length === 0
                      ? 'No published images yet. Click "+ Upload New Image" above to add, strip EXIF GPS, verify & attach in one step.'
                      : 'No published images match your filter.'}
                  </p>
                ) : (
                  filtered.map((item) => {
                    const thumb = item.publicUrl || item.secure_url || '';
                    const isSelected =
                      (mediaId && item.id === mediaId) ||
                      (!mediaId && Boolean(effectiveUrl) && thumb === effectiveUrl);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={Boolean(isSelected)}
                        onClick={() => handleSelect(item)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--bg-subtle)]'
                            : 'hover:bg-[var(--bg-subtle)]/70'
                        }`}
                      >
                        <img
                          src={thumb}
                          alt={item.altText || item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 shrink-0 object-cover object-[50%_20%] border border-[var(--border)] bg-[var(--surface)]"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <p className="text-sm font-medium text-[var(--text)] truncate">
                              {item.title}
                            </p>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                              {item.series}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {item.caption || item.altText || 'No caption'}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showPreview && effectiveUrl && (
        <div className="aspect-[16/9] max-w-xs overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <img
            src={effectiveUrl}
            alt={selectedItem?.altText || 'Selected cover preview'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_20%]"
          />
        </div>
      )}
    </div>
  );
}
