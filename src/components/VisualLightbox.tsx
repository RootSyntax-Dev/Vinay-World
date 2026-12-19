import React, { useEffect, useRef } from 'react';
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

  return (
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
          className="fixed inset-0 z-50 bg-black/95 text-[#f3f1ec] flex flex-col justify-between p-4 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <MetadataLine
              className="!text-neutral-400"
              items={[
                `${String(activeIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`,
                active.series,
                active.dateLabel,
              ]}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="inline-flex items-center justify-center w-11 h-11 text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center justify-center my-4">
            {items.length > 1 && (
              <button
                type="button"
                aria-label="Previous media"
                onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                className="hidden sm:inline-flex items-center justify-center w-12 h-12 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 mr-4"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {active.mediaType === 'video' ? (
              <video
                key={active.id}
                src={active.src}
                controls
                playsInline
                className="max-h-full max-w-full bg-black"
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
                className="max-h-full max-w-full object-contain select-none"
              />
            )}

            {items.length > 1 && (
              <button
                type="button"
                aria-label="Next media"
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
                className="hidden sm:inline-flex items-center justify-center w-12 h-12 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 ml-4"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          <div className="max-w-3xl mx-auto w-full border-t border-white/15 pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-medium">{active.title}</h3>
              {active.caption && <p className="text-xs text-neutral-400">{active.caption}</p>}
            </div>
            {active.safeExif && (
              <MetadataLine
                className="!text-neutral-400 shrink-0"
                items={[
                  active.safeExif.camera,
                  active.safeExif.focalLength,
                  active.safeExif.aperture,
                  active.safeExif.iso ? `ISO ${active.safeExif.iso}` : undefined,
                  'GPS removed',
                ]}
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
