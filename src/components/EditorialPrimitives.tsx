import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ImageOff } from 'lucide-react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HairlineRule({ className = '' }: { className?: string }) {
  return <hr className={`border-0 border-t border-[var(--border)] ${className}`} />;
}

export function MetadataLine({
  items,
  className = '',
}: {
  items: (string | undefined | null)[];
  className?: string;
}) {
  const clean = items.filter((item): item is string => Boolean(item && item.trim().length > 0));
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tracking-[0.04em] text-[var(--text-muted)] tabular-nums ${className}`}
    >
      {clean.map((item, idx) => (
        <React.Fragment key={`${item}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
          )}
          <span>{item}</span>
        </React.Fragment>
      ))}
    </div>
  );
}

export function SectionHeader({
  indexLabel,
  title,
  action,
  className = '',
}: {
  indexLabel?: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)] ${className}`}
    >
      <div className="space-y-1.5">
        {indexLabel && (
          <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)] tabular-nums">
            {indexLabel}
          </p>
        )}
        <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
          {title}
        </h2>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CinematicFrame({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  imgClassName = '',
  priority = false,
  scrim = false,
  children,
}: {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  scrim?: boolean;
  children?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[var(--surface)] ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${imgClassName}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[var(--surface)] text-[var(--text-muted)]">
          <ImageOff className="w-5 h-5" aria-hidden="true" />
          <span className="font-mono text-xs">{alt}</span>
        </div>
      )}
      {scrim && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15 pointer-events-none"
        />
      )}
      {children}
    </div>
  );
}

/**
 * Adaptive article/story cover frame:
 * - Portrait or tall images (height/width > 1.05) display uncropped inside a balanced
 *   framed container (`max-h-[72vh] w-auto mx-auto object-contain`) so faces/subjects are never cut off.
 * - Landscape and square images use a responsive wide frame (`aspect-[16/10] sm:aspect-[16/9] max-h-[620px]`)
 *   with upper-focal-point bias (`object-cover object-[50%_18%]`).
 */
export function AdaptiveCoverImage({
  src,
  alt,
  className = '',
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setIsPortrait(img.naturalHeight / img.naturalWidth > 1.05);
    }
  };

  if (failed) {
    return (
      <div
        className={`w-full aspect-[16/9] max-h-[520px] flex flex-col items-center justify-center gap-2 p-6 text-center bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)] ${className}`}
      >
        <ImageOff className="w-5 h-5" aria-hidden="true" />
        <span className="font-mono text-xs">{alt}</span>
      </div>
    );
  }

  if (isPortrait) {
    return (
      <div
        className={`w-full bg-[var(--bg-subtle)] border border-[var(--border)] p-3 sm:p-5 flex items-center justify-center ${className}`}
      >
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={() => setFailed(true)}
          className="max-h-[72vh] w-auto max-w-full mx-auto object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[620px] overflow-hidden bg-[var(--surface)] border border-[var(--border)] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-[50%_18%]"
      />
    </div>
  );
}

export function FigureCaption({ text, className = '' }: { text: string; className?: string }) {
  return (
    <figcaption
      className={`mt-3 font-display italic text-sm text-[var(--text-muted)] leading-snug ${className}`}
    >
      {text}
    </figcaption>
  );
}

export function EditorialReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.42, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
