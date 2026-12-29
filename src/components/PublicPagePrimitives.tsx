import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Globe, Mail, MessageSquare } from 'lucide-react';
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
        <p className="font-mono text-xs tracking-[0.08em] text-[var(--accent)]">{eyebrow}</p>
        <h1
          className="font-display font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]"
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
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-8 sm:p-12 max-w-2xl space-y-4">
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
      className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-transparent pointer-events-none"
    >
      <div
        className="h-full bg-amber-600 dark:bg-amber-400 origin-left transition-transform duration-75"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}

export interface SocialBrandStyle {
  tintClass: string;
  hoverBorderClass: string;
  hoverTextClass: string;
  shadowClass: string;
}

export function resolveSocialPlatformKey(
  platformKey: string,
  profileUrl?: string,
  displayName?: string
): string {
  const rawKey = (platformKey || '').toLowerCase().trim();
  const KNOWN_KEYS = new Set([
    'instagram',
    'facebook',
    'youtube',
    'spotify',
    'x',
    'twitter',
    'threads',
    'tiktok',
    'github',
    'linkedin',
    'letterboxd',
    'reddit',
    'discord',
    'telegram',
    'whatsapp',
    'pinterest',
    'snapchat',
    'twitch',
    'medium',
    'substack',
    'behance',
    'dribbble',
    'vimeo',
    'soundcloud',
    'email',
  ]);
  if (KNOWN_KEYS.has(rawKey)) return rawKey;

  const urlText = (profileUrl || '').toLowerCase().trim();
  if (urlText.startsWith('mailto:')) return 'email';
  const domainMatches: Array<[RegExp, string]> = [
    [/instagram\.com|instagr\.am/, 'instagram'],
    [/facebook\.com|fb\.com|fb\.me/, 'facebook'],
    [/youtube\.com|youtu\.be/, 'youtube'],
    [/spotify\.com|spoti\.fi/, 'spotify'],
    [/(^|\/\/|\.)(x|twitter)\.com/, 'x'],
    [/threads\.net/, 'threads'],
    [/tiktok\.com/, 'tiktok'],
    [/github\.com|github\.io/, 'github'],
    [/linkedin\.com|lnkd\.in/, 'linkedin'],
    [/letterboxd\.com|boxd\.it/, 'letterboxd'],
    [/reddit\.com|redd\.it/, 'reddit'],
    [/discord\.(gg|com)/, 'discord'],
    [/t\.me|telegram\.(me|org)/, 'telegram'],
    [/wa\.me|whatsapp\.com/, 'whatsapp'],
    [/pinterest\.com|pin\.it/, 'pinterest'],
    [/snapchat\.com/, 'snapchat'],
    [/twitch\.tv/, 'twitch'],
    [/medium\.com/, 'medium'],
    [/substack\.com/, 'substack'],
    [/behance\.net/, 'behance'],
    [/dribbble\.com/, 'dribbble'],
    [/vimeo\.com/, 'vimeo'],
    [/soundcloud\.com/, 'soundcloud'],
  ];
  for (const [pattern, matchedKey] of domainMatches) {
    if (pattern.test(urlText)) return matchedKey;
  }

  const labelText = (displayName || '').toLowerCase().trim();
  for (const candidate of KNOWN_KEYS) {
    if (candidate.length >= 3 && labelText.includes(candidate)) return candidate;
  }
  if (labelText === 'x' || labelText.includes('twitter')) return 'x';
  if (labelText.includes('mail') || labelText.includes('contact')) return 'email';
  return rawKey;
}

export function getSocialBrandStyle(
  platformKey: string,
  profileUrl?: string,
  displayName?: string
): SocialBrandStyle {
  switch (resolveSocialPlatformKey(platformKey, profileUrl, displayName)) {
    case 'instagram':
      return {
        tintClass: 'bg-pink-500/10 border-pink-500/25',
        hoverBorderClass: 'hover:border-[#E1306C]/60',
        hoverTextClass: 'group-hover:text-[#E1306C]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(225,48,108,0.45)]',
      };
    case 'facebook':
      return {
        tintClass: 'bg-[#1877F2]/10 border-[#1877F2]/25',
        hoverBorderClass: 'hover:border-[#1877F2]/60',
        hoverTextClass: 'group-hover:text-[#1877F2]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(24,119,242,0.45)]',
      };
    case 'youtube':
      return {
        tintClass: 'bg-[#FF0000]/10 border-[#FF0000]/25',
        hoverBorderClass: 'hover:border-[#FF0000]/60',
        hoverTextClass: 'group-hover:text-[#FF0000]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,0,0,0.42)]',
      };
    case 'spotify':
      return {
        tintClass: 'bg-[#1DB954]/10 border-[#1DB954]/25',
        hoverBorderClass: 'hover:border-[#1DB954]/60',
        hoverTextClass: 'group-hover:text-[#1DB954]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(29,185,84,0.45)]',
      };
    case 'x':
    case 'twitter':
    case 'threads':
    case 'github':
    case 'medium':
      return {
        tintClass: 'bg-[var(--text)]/8 border-[var(--border-strong)]/60',
        hoverBorderClass: 'hover:border-[var(--text)]/60',
        hoverTextClass: 'group-hover:text-[var(--text)]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.28)]',
      };
    case 'tiktok':
      return {
        tintClass: 'bg-[#FE2C55]/10 border-[#FE2C55]/25',
        hoverBorderClass: 'hover:border-[#FE2C55]/60',
        hoverTextClass: 'group-hover:text-[#FE2C55]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(254,44,85,0.4)]',
      };
    case 'linkedin':
      return {
        tintClass: 'bg-[#0A66C2]/10 border-[#0A66C2]/25',
        hoverBorderClass: 'hover:border-[#0A66C2]/60',
        hoverTextClass: 'group-hover:text-[#0A66C2]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(10,102,194,0.45)]',
      };
    case 'letterboxd':
      return {
        tintClass: 'bg-[#00E054]/10 border-[#00E054]/25',
        hoverBorderClass: 'hover:border-[#FF8000]/60',
        hoverTextClass: 'group-hover:text-[#FF8000]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,128,0,0.4)]',
      };
    case 'reddit':
      return {
        tintClass: 'bg-[#FF4500]/10 border-[#FF4500]/25',
        hoverBorderClass: 'hover:border-[#FF4500]/60',
        hoverTextClass: 'group-hover:text-[#FF4500]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,69,0,0.42)]',
      };
    case 'discord':
      return {
        tintClass: 'bg-[#5865F2]/10 border-[#5865F2]/25',
        hoverBorderClass: 'hover:border-[#5865F2]/60',
        hoverTextClass: 'group-hover:text-[#5865F2]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(88,101,242,0.45)]',
      };
    case 'telegram':
      return {
        tintClass: 'bg-[#26A5E4]/10 border-[#26A5E4]/25',
        hoverBorderClass: 'hover:border-[#26A5E4]/60',
        hoverTextClass: 'group-hover:text-[#26A5E4]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(38,165,228,0.45)]',
      };
    case 'whatsapp':
      return {
        tintClass: 'bg-[#25D366]/10 border-[#25D366]/25',
        hoverBorderClass: 'hover:border-[#25D366]/60',
        hoverTextClass: 'group-hover:text-[#25D366]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(37,211,102,0.45)]',
      };
    case 'pinterest':
      return {
        tintClass: 'bg-[#E60023]/10 border-[#E60023]/25',
        hoverBorderClass: 'hover:border-[#E60023]/60',
        hoverTextClass: 'group-hover:text-[#E60023]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(230,0,35,0.42)]',
      };
    case 'snapchat':
      return {
        tintClass: 'bg-[#FFFC00]/20 border-[#E5C100]/40',
        hoverBorderClass: 'hover:border-[#E5C100]/80',
        hoverTextClass: 'group-hover:text-[#B89900] dark:group-hover:text-[#FFFC00]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,220,0,0.45)]',
      };
    case 'twitch':
      return {
        tintClass: 'bg-[#9146FF]/10 border-[#9146FF]/25',
        hoverBorderClass: 'hover:border-[#9146FF]/60',
        hoverTextClass: 'group-hover:text-[#9146FF]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(145,70,255,0.45)]',
      };
    case 'substack':
      return {
        tintClass: 'bg-[#FF6719]/10 border-[#FF6719]/25',
        hoverBorderClass: 'hover:border-[#FF6719]/60',
        hoverTextClass: 'group-hover:text-[#FF6719]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,103,25,0.45)]',
      };
    case 'behance':
      return {
        tintClass: 'bg-[#1769FF]/10 border-[#1769FF]/25',
        hoverBorderClass: 'hover:border-[#1769FF]/60',
        hoverTextClass: 'group-hover:text-[#1769FF]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(23,105,255,0.45)]',
      };
    case 'dribbble':
      return {
        tintClass: 'bg-[#EA4C89]/10 border-[#EA4C89]/25',
        hoverBorderClass: 'hover:border-[#EA4C89]/60',
        hoverTextClass: 'group-hover:text-[#EA4C89]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(234,76,137,0.45)]',
      };
    case 'vimeo':
      return {
        tintClass: 'bg-[#1AB7EA]/10 border-[#1AB7EA]/25',
        hoverBorderClass: 'hover:border-[#1AB7EA]/60',
        hoverTextClass: 'group-hover:text-[#1AB7EA]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(26,183,234,0.45)]',
      };
    case 'soundcloud':
      return {
        tintClass: 'bg-[#FF5500]/10 border-[#FF5500]/25',
        hoverBorderClass: 'hover:border-[#FF5500]/60',
        hoverTextClass: 'group-hover:text-[#FF5500]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(255,85,0,0.45)]',
      };
    default:
      return {
        tintClass: 'bg-[var(--bg-subtle)]/80 border-[var(--border)]',
        hoverBorderClass: 'hover:border-[var(--accent)]/60',
        hoverTextClass: 'group-hover:text-[var(--accent)]',
        shadowClass: 'group-hover:shadow-[0_6px_18px_-6px_rgba(166,92,32,0.3)]',
      };
  }
}

export function SocialPlatformIcon({
  platformKey,
  profileUrl,
  displayName,
  className = 'w-5 h-5',
}: {
  platformKey: string;
  profileUrl?: string;
  displayName?: string;
  className?: string;
}) {
  const igGradId = useId();
  const key = resolveSocialPlatformKey(platformKey, profileUrl, displayName);

  switch (key) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
          <defs>
            <linearGradient id={igGradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="35%" stopColor="#DD2A7B" />
              <stop offset="70%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${igGradId})`} />
          <circle cx="12" cy="12" r="4.1" stroke="#fff" strokeWidth="1.8" />
          <circle cx="17.2" cy="6.8" r="1.2" fill="#fff" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            d="M15.4 12.8l.4-2.7h-2.6V8.4c0-.7.4-1.4 1.5-1.4h1.2V4.7s-1.1-.2-2.1-.2c-2.2 0-3.6 1.3-3.6 3.7v1.9H7.8v2.7h2.4v6.7a10.6 10.6 0 003 0v-6.7h2.2z"
            fill="#fff"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M22.5 7.2a2.8 2.8 0 00-2-2C18.8 4.7 12 4.7 12 4.7s-6.8 0-8.5.5a2.8 2.8 0 00-2 2A29.4 29.4 0 001 12a29.4 29.4 0 00.5 4.8 2.8 2.8 0 002 2c1.7.5 8.5.5 8.5.5s6.8 0 8.5-.5a2.8 2.8 0 002-2A29.4 29.4 0 0023 12a29.4 29.4 0 00-.5-4.8z"
            fill="#FF0000"
          />
          <path d="M9.75 15.2V8.8L15.5 12l-5.75 3.2z" fill="#fff" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1DB954" />
          <path
            d="M16.9 10.6c-2.8-1.7-7.4-1.8-10.1-1a.9.9 0 01-.5-1.7c3-.9 8.1-.8 11.4 1.2a.9.9 0 11-.8 1.5zm-.1 3c-.2.3-.7.4-1 .2-2.4-1.5-6-1.9-8.8-1a.7.7 0 11-.4-1.4c3.2-1 7.2-.5 9.9 1.2.4.2.5.7.3 1zm-1 2.9a.6.6 0 01-.8.2c-2.1-1.3-4.8-1.6-7.9-.9a.6.6 0 11-.2-1.2c3.4-.8 6.4-.4 8.7 1a.6.6 0 01.2.9z"
            fill="#fff"
          />
        </svg>
      );
    case 'x':
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[var(--text)]`} aria-hidden="true" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[var(--text)]`} aria-hidden="true" fill="currentColor">
          <path d="M12.2 2C6.9 2 3 5.7 3 11.9c0 6.3 3.9 10.1 9.4 10.1 4.1 0 7.1-1.9 8.1-5.2h-2.1c-.8 2.2-2.9 3.4-5.9 3.4-4.2 0-7.4-2.9-7.4-8.3S8.2 3.8 12.2 3.8c3.6 0 6.4 2.2 6.8 6.2-.9-.5-2-.8-3.3-.8-2.9 0-4.9 1.6-4.9 3.9 0 2.2 1.8 3.7 4.2 3.7 2.5 0 4.3-1.4 4.6-4.1l.1-1.5C19.6 5.4 16.6 2 12.2 2zm2.8 12.9c-1.3 0-2.3-.7-2.3-1.8 0-1.2 1-2 2.8-2 1 0 1.8.2 2.5.5-.2 2.1-1.3 3.3-3 3.3z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#010101" />
          <path
            d="M15.4 6.2c.4 1.3 1.4 2.2 2.7 2.4v2.1c-1 0-1.9-.3-2.7-.8v4.5a3.8 3.8 0 11-3.3-3.8v2.2a1.6 1.6 0 101.2 1.6V6.2h2.1z"
            fill="#25F4EE"
            transform="translate(-0.55,-0.35)"
          />
          <path
            d="M15.4 6.2c.4 1.3 1.4 2.2 2.7 2.4v2.1c-1 0-1.9-.3-2.7-.8v4.5a3.8 3.8 0 11-3.3-3.8v2.2a1.6 1.6 0 101.2 1.6V6.2h2.1z"
            fill="#FE2C55"
            transform="translate(0.55,0.35)"
          />
          <path
            d="M15.4 6.2c.4 1.3 1.4 2.2 2.7 2.4v2.1c-1 0-1.9-.3-2.7-.8v4.5a3.8 3.8 0 11-3.3-3.8v2.2a1.6 1.6 0 101.2 1.6V6.2h2.1z"
            fill="#fff"
          />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[var(--text)]`} aria-hidden="true" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.36 6.84 9.71.5.09.68-.22.68-.49v-1.73c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0112 6.84c.85 0 1.71.12 2.51.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.24 10.24 0 0022 12.23C22 6.58 17.52 2 12 2z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <path
            d="M8.1 10.2v7.2H5.7v-7.2h2.4zm.2-2.2c0 .7-.5 1.3-1.4 1.3-.8 0-1.4-.6-1.4-1.3 0-.8.6-1.3 1.4-1.3.9 0 1.4.5 1.4 1.3zm9.9 5.3v4.1h-2.4v-3.8c0-.9-.3-1.6-1.2-1.6-.7 0-1 .4-1.2.9-.1.2-.1.4-.1.6v3.9h-2.4v-7.2h2.4v1c.3-.5.9-1.2 2.2-1.2 1.6 0 2.7 1 2.7 3.3z"
            fill="#fff"
          />
        </svg>
      );
    case 'letterboxd':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#14181C" />
          <circle cx="7.4" cy="12" r="2.9" fill="#FF8000" />
          <circle cx="12" cy="12" r="2.9" fill="#00E054" fillOpacity="0.9" />
          <circle cx="16.6" cy="12" r="2.9" fill="#40BCF4" fillOpacity="0.9" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#FF4500" />
          <path
            d="M18.6 12.1c0-.8-.7-1.4-1.5-1.4-.4 0-.8.2-1 .4-1-.7-2.4-1.2-3.9-1.2l.7-3.1 2.2.5a1.1 1.1 0 102.2 0 1.1 1.1 0 00-1.9-.7l-2.5-.5a.4.4 0 00-.5.3l-.8 3.5c-1.5 0-2.9.5-4 1.2a1.5 1.5 0 00-2.5 1c0 .6.3 1.1.8 1.3v.5c0 2.3 2.7 4.2 6.1 4.2s6.1-1.9 6.1-4.2v-.5c.5-.2.8-.7.8-1.3zm-8.6.9a1.1 1.1 0 112.2 0 1.1 1.1 0 01-2.2 0zm5.3 2.8c-.7.7-2.1.8-2.8.8s-2.1-.1-2.8-.8a.4.4 0 01.5-.5c.5.5 1.5.6 2.3.6s1.8-.2 2.3-.6a.4.4 0 11.5.5zm-.2-1.7a1.1 1.1 0 110-2.2 1.1 1.1 0 010 2.2z"
            fill="#fff"
          />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#5865F2" />
          <path
            d="M17.2 8a12.5 12.5 0 00-3.1-1l-.4.8a11.3 11.3 0 00-3.4 0l-.4-.8a12.5 12.5 0 00-3.1 1c-2 2.9-2.5 5.8-2.2 8.6a12.7 12.7 0 003.8 1.9l.8-1.3a8.2 8.2 0 01-1.3-.6l.3-.2a9 9 0 007.6 0l.3.2c-.4.2-.8.4-1.3.6l.8 1.3a12.7 12.7 0 003.8-1.9c.3-3.2-.5-6.1-2.2-8.6zM9.7 14.9c-.8 0-1.4-.7-1.4-1.6s.6-1.6 1.4-1.6 1.4.7 1.4 1.6-.6 1.6-1.4 1.6zm4.6 0c-.8 0-1.4-.7-1.4-1.6s.6-1.6 1.4-1.6 1.4.7 1.4 1.6-.6 1.6-1.4 1.6z"
            fill="#fff"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#26A5E4" />
          <path
            d="M16.9 7.6l-1.8 8.7c-.1.6-.5.8-1 .5l-2.8-2-1.3 1.3c-.2.1-.3.2-.6.2l.2-2.9 5.2-4.7c.2-.2 0-.3-.3-.1l-6.4 4-2.8-.9c-.6-.2-.6-.6.1-.9l10.8-4.2c.5-.2.9.1.7 1.1z"
            fill="#fff"
          />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#25D366" />
          <path
            d="M17 14.3c-.3-.1-1.6-.8-1.9-.9-.2-.1-.4-.1-.6.1l-.8 1c-.2.2-.3.2-.6.1-1.6-.8-2.7-1.8-3.5-3.2-.2-.3 0-.4.1-.6l.5-.6c.1-.2.2-.3.3-.5v-.5l-.8-2c-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.8.8-1.1 1.9-.8 3.2.5 1.8 1.9 3.6 3.7 4.7 1.9 1.2 3.3 1.5 4.4 1.3.9-.2 1.8-.9 2-1.7.2-.6.2-1.1.1-1.2-.1-.2-.3-.2-.5-.3z"
            fill="#fff"
          />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#E60023" />
          <path
            d="M12.2 5.4c-3.7 0-5.6 2.5-5.6 5.2 0 1.2.7 2.8 1.8 3.3.2.1.3 0 .3-.2l.3-1c0-.1 0-.2-.1-.3-.4-.4-.7-1.2-.7-1.9 0-1.9 1.4-3.7 3.8-3.7 2.1 0 3.5 1.4 3.5 3.3 0 2.2-1.1 3.7-2.6 3.7-.8 0-1.4-.7-1.2-1.5.2-.9.7-1.9.7-2.6 0-.6-.3-1.1-1-1.1-.8 0-1.4.8-1.4 1.9 0 .7.2 1.2.2 1.2l-.9 3.8c-.2 1-.1 2.4 0 2.7h.2c.2-.2 1.1-1.6 1.4-2.7l.5-2c.3.6 1.1 1 2 1 2.6 0 4.5-2.4 4.5-5.4-.1-2.8-2.4-4.7-5.6-4.7z"
            fill="#fff"
          />
        </svg>
      );
    case 'snapchat':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#FFFC00" />
          <path
            d="M12 5.5c-2.2 0-3.7 1.6-3.7 4 0 .6.1 1.2.1 1.5-.3.1-.7.2-1 .1-.3-.1-.6.1-.6.4 0 .3.3.5.7.7.4.2.9.4.8.7-.2.7-.9 1.6-2.1 2-.3.1-.4.4-.3.6.2.4.9.6 1.8.8.1.2.2.6.5.6.3 0 .8-.2 1.4-.1.7.1 1.2.8 2.4.8s1.7-.7 2.4-.8c.6-.1 1.1.1 1.4.1.3 0 .4-.4.5-.6.9-.2 1.6-.4 1.8-.8.1-.2 0-.5-.3-.6-1.2-.4-1.9-1.3-2.1-2-.1-.3.4-.5.8-.7.4-.2.7-.4.7-.7 0-.3-.3-.5-.6-.4-.3.1-.7 0-1-.1 0-.3.1-.9.1-1.5 0-2.4-1.5-4-3.7-4z"
            fill="#fff"
            stroke="#111"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#9146FF" />
          <path
            d="M7 5.5L5.5 8v9.5h3.2V19l2-1.5h2.5L17.5 13V5.5H7zm9.2 6.8l-2 2h-3l-1.8 1.5v-1.5H7.2V7h9v5.3zm-2.3-3.2h1.3v3.2h-1.3V9.1zm-3.1 0h1.3v3.2h-1.3V9.1z"
            fill="#fff"
          />
        </svg>
      );
    case 'medium':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[var(--text)]`} aria-hidden="true" fill="currentColor">
          <ellipse cx="7" cy="12" rx="4.5" ry="5" />
          <ellipse cx="15" cy="12" rx="2.4" ry="4.7" />
          <ellipse cx="20" cy="12" rx="1" ry="4.2" />
        </svg>
      );
    case 'substack':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#FF6719" />
          <path d="M6.5 6.5h11v2h-11zm0 3.3h11v2h-11zm0 3.3h11v5.8L12 16l-5.5 2.9z" fill="#fff" />
        </svg>
      );
    case 'behance':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#1769FF" />
          <text x="12" y="15.2" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
            Bē
          </text>
        </svg>
      );
    case 'dribbble':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#EA4C89" />
          <path
            d="M8.5 3.3c3.2 4.1 5.3 8.1 6.7 15.8M21.2 10.6c-5.4-.1-10.3 1-14.4 5.2M3.2 10.4c5.1 0 9.6-.9 13.7-4.8"
            stroke="#fff"
            strokeWidth="1.5"
            fill="none"
          />
          <circle cx="12" cy="12" r="10.5" stroke="#C32361" strokeWidth="0.6" fill="none" />
        </svg>
      );
    case 'vimeo':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#1AB7EA" />
          <path
            d="M18.3 9.2c-.1 1.4-1 3.3-2.9 5.7-1.9 2.5-3.6 3.7-4.9 3.7-.8 0-1.5-.8-2.1-2.3l-1.1-4.2C6.9 10.6 6.4 9.8 5.9 9.8c-.1 0-.6.3-1.4.8l-.8-1c1-.9 2-1.8 3-2.7 1.3-1.1 2.3-1.7 3-1.8 1.5-.1 2.5.9 2.9 3.1.4 2.3.7 3.7.8 4.2.5 2 1 3 1.5 3 .4 0 1-.6 1.8-1.9.8-1.3 1.2-2.2 1.3-2.9.1-1.1-.3-1.6-1.3-1.6-.5 0-.9.1-1.4.3.9-3 2.7-4.4 5.3-4.3 1.9.1 2.8 1.3 2.7 3.7z"
            fill="#fff"
          />
        </svg>
      );
    case 'soundcloud':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#FF5500" />
          <path
            d="M11.6 15.8h5.3a2.3 2.3 0 00.3-4.6 3.4 3.4 0 00-5.6-1.8v6.4zm-1.6-5.2v5.2h.8v-5.7a2.6 2.6 0 00-.8.5zm-1.6.9v4.3h.8v-4.5c-.3 0-.6.1-.8.2zm-1.6.8v3.5h.8v-3.5h-.8zm-1.6 1.1v2.4h.8v-2.4h-.8z"
            fill="#fff"
          />
        </svg>
      );
    case 'email':
      return <Mail className={`${className} text-[var(--accent)]`} aria-hidden="true" />;
    default:
      return key.includes('blog') ? (
        <MessageSquare className={`${className} text-[var(--accent)]`} aria-hidden="true" />
      ) : (
        <Globe className={`${className} text-[var(--accent)]`} aria-hidden="true" />
      );
  }
}

export interface AdjacentNavLink {
  label: string;
  title: string;
  subtitle?: string;
  to: string;
}

export function AdjacentNav({
  prev,
  next,
  className = '',
}: {
  prev?: AdjacentNavLink | null;
  next?: AdjacentNavLink | null;
  className?: string;
}) {
  if (!prev && !next) return null;
  return (
    <nav
      aria-label="Adjacent entries"
      className={`border-t border-[var(--border)] pt-10 mt-14 grid grid-cols-1 sm:grid-cols-2 gap-4 ${className}`}
    >
      <div>
        {prev && (
          <Link
            to={prev.to}
            className="group flex flex-col justify-between h-full gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-5 sm:p-6 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors duration-200"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden="true" />
              {prev.label}
            </span>
            <p className="font-display text-2xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
              {prev.title}
            </p>
            {prev.subtitle && (
              <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                {prev.subtitle}
              </p>
            )}
          </Link>
        )}
      </div>

      <div>
        {next && (
          <Link
            to={next.to}
            className="group flex flex-col justify-between sm:items-end sm:text-right h-full gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-5 sm:p-6 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors duration-200"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors">
              {next.label}
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </span>
            <p className="font-display text-2xl font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors leading-snug">
              {next.title}
            </p>
            {next.subtitle && (
              <p className="font-mono text-[11px] text-[var(--text-muted)] truncate max-w-full">
                {next.subtitle}
              </p>
            )}
          </Link>
        )}
      </div>
    </nav>
  );
}
