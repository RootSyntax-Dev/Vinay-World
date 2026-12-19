import { useEffect, useState } from 'react';
import {
  Camera,
  Film,
  Globe,
  Headphones,
  MessageSquare,
  PlaySquare,
  Share2,
  Code2,
  AtSign,
} from 'lucide-react';
import { EditorialLinkButton } from './EditorialButton';

export function PublicPageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 md:pt-20 pb-12 border-b border-[var(--border)]">
      <div className="max-w-3xl space-y-4">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--accent)]">{eyebrow}</p>
        <h1
          className="font-display font-medium tracking-[-0.025em] leading-[1.02] text-[var(--text)]"
          style={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.75rem)' }}
        >
          {title}
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          {description}
        </p>
      </div>
    </header>
  );
}

export function EditorialEmptyState({
  label = 'Archive',
  title,
  description,
  actionLabel,
  actionTo,
}: {
  label?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <div className="border border-[var(--border)] bg-[var(--bg-subtle)] p-8 sm:p-12 max-w-2xl space-y-4">
      <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">{label}</p>
      <h2 className="font-display text-3xl font-medium text-[var(--text)]">{title}</h2>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
      {actionLabel && actionTo && (
        <div className="pt-2">
          <EditorialLinkButton to={actionTo} variant="secondary" size="sm">
            {actionLabel}
          </EditorialLinkButton>
        </div>
      )}
    </div>
  );
}

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-16 left-0 right-0 h-[2px] z-30 bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-[var(--accent)] origin-left transition-transform duration-75"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}

export function SocialPlatformIcon({
  platformKey,
  className = 'w-5 h-5',
}: {
  platformKey: string;
  className?: string;
}) {
  switch (platformKey.toLowerCase()) {
    case 'youtube':
      return <PlaySquare className={className} aria-hidden="true" />;
    case 'spotify':
      return <Headphones className={className} aria-hidden="true" />;
    case 'instagram':
      return <Camera className={className} aria-hidden="true" />;
    case 'facebook':
      return <Share2 className={className} aria-hidden="true" />;
    case 'x':
    case 'threads':
      return <AtSign className={className} aria-hidden="true" />;
    case 'tiktok':
      return <Film className={className} aria-hidden="true" />;
    case 'letterboxd':
      return <Film className={className} aria-hidden="true" />;
    case 'github':
      return <Code2 className={className} aria-hidden="true" />;
    default:
      return platformKey.includes('blog') ? (
        <MessageSquare className={className} aria-hidden="true" />
      ) : (
        <Globe className={className} aria-hidden="true" />
      );
  }
}
