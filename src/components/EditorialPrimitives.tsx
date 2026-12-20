import React, { useEffect, useRef, useState } from 'react';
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
 * - Portrait / vertical images (`naturalHeight > naturalWidth`) shrink-wrap tightly
 *   around the image (`w-fit max-w-md sm:max-w-lg mx-auto rounded-xl overflow-hidden shadow-lg`)
 *   with zero empty side letterbox bars.
 * - Landscape / square images (`naturalWidth >= naturalHeight`) fill the container width
 *   (`w-full rounded-xl overflow-hidden`) with natural height capped at `max-h-[600px]`
 *   and upper-focal-point bias (`object-cover object-[50%_20%]`).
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
      setIsPortrait(img.naturalHeight > img.naturalWidth);
    }
  };

  if (failed) {
    return (
      <div
        className={`w-full aspect-[16/9] max-h-[520px] rounded-xl flex flex-col items-center justify-center gap-2 p-6 text-center bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)] ${className}`}
      >
        <ImageOff className="w-5 h-5" aria-hidden="true" />
        <span className="font-mono text-xs">{alt}</span>
      </div>
    );
  }

  return (
    <div
      className={
        isPortrait
          ? `w-fit max-w-md sm:max-w-lg mx-auto rounded-xl overflow-hidden shadow-lg ${className}`
          : `w-full rounded-xl overflow-hidden ${className}`
      }
    >
      <img
        key={src}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={() => setFailed(true)}
        className={
          isPortrait
            ? 'block w-auto max-w-full h-auto max-h-[75vh] object-contain'
            : 'block w-full h-auto max-h-[600px] object-cover object-[50%_20%]'
        }
      />
    </div>
  );
}

/**
 * Orientation-aware editorial detail hero for Journal, Story, and Travel pages:
 * - Landscape covers (`naturalWidth >= naturalHeight`): aligned `max-w-4xl` header with a
 *   full-width `aspect-[16/9] max-h-[560px] object-cover object-[50%_22%] rounded-xl` cover below.
 * - Portrait covers (`naturalHeight > naturalWidth`): balanced 2-column split hero (`max-w-5xl`,
 *   7-col typography / 5-col `aspect-[3/4] max-h-[560px] object-cover object-top rounded-xl shadow-lg`).
 */
export function EditorialDetailHero({
  backLink,
  actions,
  metadataItems,
  title,
  subtitle,
  coverUrl,
}: {
  backLink: React.ReactNode;
  actions?: React.ReactNode;
  metadataItems: (string | undefined | null)[];
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setIsPortrait(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setIsPortrait(el.naturalHeight > el.naturalWidth);
    }
  }, [coverUrl]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setIsPortrait(img.naturalHeight > img.naturalWidth);
    }
  };

  const hasCover = Boolean(coverUrl) && !failed;
  const showSplit = hasCover && isPortrait;

  return (
    <header
      className={`mx-auto px-6 sm:px-8 pt-12 md:pt-16 pb-10 transition-all duration-200 ${
        showSplit ? 'max-w-5xl' : 'max-w-4xl'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        {backLink}
        {actions}
      </div>

      {showSplit ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
          <div className="md:col-span-7 space-y-5">
            <MetadataLine items={metadataItems} />
            <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-tight text-[var(--text)]">
              {title}
            </h1>
            {subtitle && (
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
          <div className="md:col-span-5">
            <div className="w-full aspect-[3/4] max-h-[560px] rounded-xl overflow-hidden shadow-lg bg-[var(--surface)]">
              <img
                ref={imgRef}
                key={coverUrl}
                src={coverUrl!}
                alt={title}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onLoad={handleLoad}
                onError={() => setFailed(true)}
                className="block w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-5">
            <MetadataLine items={metadataItems} />
            <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-tight text-[var(--text)]">
              {title}
            </h1>
            {subtitle && (
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-3xl">
                {subtitle}
              </p>
            )}
          </div>

          {hasCover && (
            <div className="mt-8 w-full aspect-[16/9] max-h-[560px] rounded-xl overflow-hidden bg-[var(--surface)]">
              <img
                ref={imgRef}
                key={coverUrl}
                src={coverUrl!}
                alt={title}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onLoad={handleLoad}
                onError={() => setFailed(true)}
                className="block w-full h-full object-cover object-[50%_22%]"
              />
            </div>
          )}
        </>
      )}
    </header>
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
