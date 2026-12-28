import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { EDITORIAL_EASE, MetadataLine } from './EditorialPrimitives';

export interface LightboxMediaItem {
  id: string;
  title: string;
  mediaType?: 'image' | 'video';
  src: string;
  alt: string;
  caption?: string;
  series?: string;
  dateLabel?: string | null;
  safeExif?: {
    camera?: string;
    lens?: string;
    focalLength?: string;
    aperture?: string;
    iso?: string;
  };
}

interface VisualLightboxProps {
  items: LightboxMediaItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function VisualLightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: VisualLightboxProps) {
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const active = isOpen && activeIndex !== null ? items[activeIndex] : null;
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onNavigate((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft') {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, items.length, onClose, onNavigate]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || activeIndex === null || items.length < 2) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) {
      onNavigate((activeIndex + 1) % items.length);
    } else {
      onNavigate((activeIndex - 1 + items.length) % items.length);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {active && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md text-[#f3f1ec] flex flex-col items-center justify-center p-4 sm:p-8"
        >
          {/* Fixed top-left counter */}
          <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-10 pointer-events-none">
            <span className="inline-flex items-center rounded-full bg-black/60 border border-white/15 px-3 py-1 font-mono text-xs tabular-nums text-neutral-200 backdrop-blur-sm">
              {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
          </div>

          {/* Fixed top-right close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 z-10 inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/60 border border-white/15 text-neutral-200 hover:text-white hover:bg-white/15 backdrop-blur-sm transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Previous / Next buttons visible on both desktop and mobile */}
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous media"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate((activeIndex - 1 + items.length) % items.length);
                }}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/60 border border-white/15 text-neutral-200 hover:text-white hover:bg-white/15 backdrop-blur-sm transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              <button
                type="button"
                aria-label="Next media"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate((activeIndex + 1) % items.length);
                }}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/60 border border-white/15 text-neutral-200 hover:text-white hover:bg-white/15 backdrop-blur-sm transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </>
          )}

          {/* Strictly viewport-contained media */}
          {active.mediaType === 'video' ? (
            <video
              key={active.id}
              src={active.src}
              controls
              playsInline
              className="max-h-[75vh] max-w-[90vw] w-auto h-auto object-contain rounded-lg bg-black shadow-2xl mx-auto"
            />
          ) : (
            <motion.img
              key={active.id}
              src={active.src}
              alt={active.alt}
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              className="max-h-[75vh] max-w-[90vw] w-auto h-auto object-contain rounded-lg shadow-2xl mx-auto select-none"
            />
          )}

          {/* Compact caption bar directly below image */}
          <div className="mt-4 max-w-2xl w-full text-center space-y-1.5 px-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <h3 className="font-display text-xl sm:text-2xl font-medium text-white leading-tight">
                {active.title}
              </h3>
              {active.series && (
                <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-neutral-200">
                  {active.series}
                </span>
              )}
            </div>
            {active.caption && (
              <p className="text-xs sm:text-sm leading-relaxed text-neutral-300">
                {active.caption}
              </p>
            )}
            {(() => {
              const exifItems = [
                active.safeExif?.camera,
                active.safeExif?.focalLength,
                active.safeExif?.aperture,
                active.safeExif?.iso ? `ISO ${active.safeExif.iso}` : undefined,
                active.dateLabel ?? undefined,
              ].filter((v): v is string => Boolean(v && v.trim()));
              if (exifItems.length === 0) return null;
              return (
                <MetadataLine
                  className="!justify-center !text-neutral-400 !text-[10px]"
                  items={exifItems}
                />
              );
            })()}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
