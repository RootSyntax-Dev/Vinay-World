import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Image as ImageIcon, Search, X } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialPrimitives';
import type { AdminMediaRecord } from '@/types/admin';

interface CoverMediaPickerProps {
  media: AdminMediaRecord[];
  mediaId: string | null;
  publicUrl: string | null;
  onChange: (nextMediaId: string | null, nextPublicUrl: string | null) => void;
  label?: string;
  hint?: string;
  emptyLabel?: string;
  noneOptionTitle?: string;
  noneOptionDescription?: string;
  showPreview?: boolean;
}

/**
 * Reusable searchable Cover Media picker used across all Admin Studio editors.
 * Filters active, published image assets in real time by title, album/series, or caption.
 */
export function CoverMediaPicker({
  media,
  mediaId,
  publicUrl,
  onChange,
  label = 'Cover Media',
  hint = 'Published images only',
  emptyLabel = 'No cover image',
  noneOptionTitle = 'No cover image',
  noneOptionDescription = 'Leave unset for a clean typographic layout.',
  showPreview = true,
}: CoverMediaPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const publishedImages = useMemo(
    () =>
      media.filter(
        (m) =>
          m.status === 'active' &&
          m.visibility === 'published' &&
          m.mediaType === 'image' &&
          Boolean(m.publicUrl || m.secure_url)
      ),
    [media]
  );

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

  const effectiveUrl = selectedItem ? selectedItem.publicUrl || selectedItem.secure_url || publicUrl : publicUrl;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return publishedImages;
    return publishedImages.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.series.toLowerCase().includes(q) ||
        m.caption.toLowerCase().includes(q)
    );
  }, [publishedImages, query]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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
  }, [open]);

  const handleSelect = (item: AdminMediaRecord | null) => {
    if (item) {
      onChange(item.id, item.publicUrl || item.secure_url || null);
    } else {
      onChange(null, null);
    }
    setOpen(false);
    setQuery('');
  };

  const hasSelection = Boolean(mediaId || effectiveUrl);

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] tracking-[0.04em] text-[var(--text-secondary)]">
        <span>{label}</span>
        {hint && <span className="text-[var(--text-muted)] font-normal">{hint}</span>}
      </div>

      {/* Selected Cover Trigger */}
      <div className="relative">
        <div className="flex items-stretch border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)] transition-colors">
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => setOpen((prev) => !prev)}
            className="flex-1 min-w-0 flex items-center gap-3 p-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {effectiveUrl ? (
              <img
                src={effectiveUrl}
                alt={selectedItem?.altText || selectedItem?.title || 'Selected cover'}
                referrerPolicy="no-referrer"
                className="w-11 h-11 shrink-0 object-cover object-[50%_20%] border border-[var(--border)] bg-[var(--surface)]"
              />
            ) : (
              <span className="w-11 h-11 shrink-0 flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]">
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
              className="px-3 border-l border-[var(--border)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>

        {/* Inline Searchable Popover */}
        <AnimatePresence>
          {open && (
            <motion.div
              role="listbox"
              aria-label={label}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
              className="absolute left-0 right-0 z-40 mt-1.5 border border-[var(--border-strong)] bg-[var(--bg)] shadow-2xl overflow-hidden"
            >
              {/* Search bar */}
              <div className="p-2.5 border-b border-[var(--border)] bg-[var(--bg-subtle)] space-y-2">
                <div className="relative">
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
                    className="w-full bg-[var(--bg)] border border-[var(--border)] pl-8 pr-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <p className="font-mono text-[10px] text-[var(--text-muted)] px-0.5">
                  Showing {filtered.length} of {publishedImages.length} published images
                </p>
              </div>

              {/* Option list */}
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border)]">
                {/* None option */}
                <button
                  type="button"
                  role="option"
                  aria-selected={!hasSelection}
                  onClick={() => handleSelect(null)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    !hasSelection
                      ? 'bg-[var(--bg-subtle)]'
                      : 'hover:bg-[var(--bg-subtle)]/70'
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
                      ? 'No published images available yet. Verify & publish photos in Media Vault first.'
                      : 'No published images match your search.'}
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
                          <div className="flex items-center gap-2 min-w-0">
                            <p className="text-sm font-medium text-[var(--text)] truncate">
                              {item.title}
                            </p>
                            <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.06em] px-1.5 py-0.5 border border-[var(--border)] text-[var(--text-secondary)] bg-[var(--bg)]">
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
        <div className="aspect-[16/9] max-w-xs overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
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
