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
      className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)] tabular-nums ${className}`}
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
  subtitle,
  countLabel,
  action,
  className = '',
}: {
  indexLabel?: string;
  title: string;
  subtitle?: string;
  countLabel?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)] ${className}`}
    >
      <div className="space-y-1.5 max-w-2xl">
        {(indexLabel || countLabel) && (
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)] tabular-nums">
            {indexLabel && <span>{indexLabel}</span>}
            {countLabel && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] text-[10px] tracking-[0.08em] text-[var(--text-secondary)]">
                {countLabel}
              </span>
            )}
          </div>
        )}
        <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{subtitle}</p>
        )}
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
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    setLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [src]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg bg-[var(--bg-subtle)] ${aspectClass} ${className}`}
    >
      {!failed && !loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--bg-subtle)] animate-pulse"
        />
      )}
      {!failed ? (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover object-[50%_20%] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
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
 * Unified orientation-aware editorial cover hero used across Stories, Journal, Travels, and Collections:
 * - Landscape covers (`naturalWidth >= naturalHeight`): aligned `max-w-4xl` header with a
 *   full-width `aspect-[16/9] max-h-[560px] object-cover object-[50%_20%] rounded-xl` cover below.
 * - Portrait covers (`naturalHeight > naturalWidth`): balanced 2-column split hero (`max-w-5xl`,
 *   7-col typography / 5-col `aspect-[3/4] max-h-[560px] object-cover object-top rounded-xl shadow-lg`).
 */
export function EditorialHeroCover({
  backLink,
  actions,
  metadataItems,
  title,
  subtitle,
  coverUrl,
  className = '',
}: {
  backLink: React.ReactNode;
  actions?: React.ReactNode;
  metadataItems: (string | undefined | null)[];
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  className?: string;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setIsPortrait(false);
    const el = imgRef.current;
    const isComplete = Boolean(el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0);
    setLoaded(isComplete);
    if (isComplete && el) {
      setIsPortrait(el.naturalHeight > el.naturalWidth);
    }
  }, [coverUrl]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setLoaded(true);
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
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        {backLink}
        {actions}
      </div>

      {showSplit ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-7 space-y-5">
            <MetadataLine items={metadataItems} />
            <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-[-0.025em] text-[var(--text)]">
              {title}
            </h1>
            {subtitle && (
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
          <div className="md:col-span-5">
            <div className="relative w-full aspect-[3/4] max-h-[560px] rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-subtle)]">
              {!loaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[var(--bg-subtle)] animate-pulse"
                />
              )}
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
                className={`block w-full h-full object-cover object-top transition-opacity duration-500 ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-5">
            <MetadataLine items={metadataItems} />
            <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-[-0.025em] text-[var(--text)]">
              {title}
            </h1>
            {subtitle && (
              <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-3xl">
                {subtitle}
              </p>
            )}
          </div>

          {hasCover && (
            <div className="relative mt-8 w-full aspect-[16/9] max-h-[560px] rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-subtle)]">
              {!loaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[var(--bg-subtle)] animate-pulse"
                />
              )}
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
                className={`block w-full h-full object-cover object-[50%_20%] transition-opacity duration-500 ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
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
      transition={{ duration: 0.45, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
