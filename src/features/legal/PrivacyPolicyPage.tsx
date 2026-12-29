import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { EditorialReveal } from '@/components/EditorialPrimitives';
import { PublicPageIntro } from '@/components/PublicPagePrimitives';

const LAST_UPDATED = 'December 29, 2026';

const PRIVACY_SECTIONS = [
  {
    number: '01',
    title: 'Overview & Privacy-First Principle',
    body: [
      'Vinay.World is a personal digital archive showcasing photography, travel chapters, essays, culture notes, and curated collections. It is intentionally built without public user registration, advertising networks, behavioral tracking pixels, or data brokers.',
      'You can browse every published page on Vinay.World without creating an account, submitting forms, or sharing personal information.',
    ],
  },
  {
    number: '02',
    title: 'Information We Do Not Collect',
    body: [
      'Public visitors are never asked for their name, email address, phone number, payment details, or social sign-in. Vinay.World does not sell, rent, trade, or profile visitor activity, and does not run third-party advertising trackers.',
    ],
  },
  {
    number: '03',
    title: 'Local Browser Storage & Preferences',
    body: [
      'Vinay.World stores a single lightweight preference in your browser’s localStorage so the site remembers your chosen reading appearance (Light Paper or Obsidian Dark) between visits. This value remains strictly on your device and is never sent to a marketing service.',
      'You may clear this preference anytime through your browser’s site data settings.',
    ],
  },
  {
    number: '04',
    title: 'Infrastructure & Trusted Services',
    body: [
      'Published text entries and directory metadata are served from Google Firebase Firestore. Publicly approved images and videos are delivered via Firebase Cloud Storage and/or Cloudinary CDN so pages load quickly and reliably across devices.',
      'Like any standard website, hosting and CDN providers may temporarily process routine technical connection metadata (such as IP address, browser type, and requested URL) solely to deliver pages securely and prevent abuse.',
    ],
  },
  {
    number: '05',
    title: 'Owner Authentication Only',
    body: [
      'Firebase Authentication (Google Sign-In) is restricted strictly to the single verified archive owner to manage content inside the private /admin studio. All write operations and private drafts are enforced server-side by Firestore and Storage security rules. Public visitors cannot sign in or access private documents.',
    ],
  },
  {
    number: '06',
    title: 'Photograph Location & EXIF Safety',
    body: [
      'Before photographs are promoted to public pages such as Visuals or Travels, assets are checked for embedded EXIF GPS and XMP location metadata. Files containing exact GPS coordinates are blocked from public display. Only broad, owner-selected region labels (such as city, state, or country) appear alongside published chapters.',
    ],
  },
  {
    number: '07',
    title: 'Official Embeds & External Links',
    body: [
      'Where enabled in the Socials directory, YouTube videos load through privacy-enhanced youtube-nocookie.com embeds and Spotify items load through official open.spotify.com embedded players. When you play an embed or click external profile links (Instagram, Facebook, X, YouTube, Spotify, and others), those third-party platforms operate under their own privacy policies and cookie practices.',
    ],
  },
  {
    number: '08',
    title: 'Policy Updates & Questions',
    body: [
      'Because Vinay.World is an evolving personal archive, this Privacy Policy may be updated when new features or integrations are introduced. Any revisions will be reflected on this page with an updated effective date.',
    ],
  },
];

export function PrivacyPolicyPage() {
  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Legal · Privacy"
        title="Privacy Policy"
        description="A plain-language summary of how Vinay.World handles visitor privacy, local theme preferences, media metadata, and third-party services."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Sticky Summary Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.1em] text-[var(--accent)]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>At a Glance</span>
              </div>
              <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                <li>No visitor accounts or sign-ups</li>
                <li>No ads or cross-site tracking pixels</li>
                <li>Theme preference stored locally only</li>
                <li>EXIF GPS checked before publishing photos</li>
                <li>Privacy-enhanced embeds for YouTube & Spotify</li>
              </ul>
              <div className="pt-4 border-t border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)]">
                Effective: {LAST_UPDATED}
              </div>
            </div>

            <Link
              to="/terms"
              className="group inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
            >
              <span>Read Terms of Use</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </aside>

          {/* Editorial Clauses */}
          <div className="lg:col-span-8 divide-y divide-[var(--border)]">
            {PRIVACY_SECTIONS.map((section, idx) => (
              <EditorialReveal key={section.number} delay={Math.min(idx * 0.03, 0.18)}>
                <article className="py-8 first:pt-0 space-y-3.5 max-w-[68ch]">
                  <p className="font-mono text-[11px] tracking-[0.1em] text-[var(--accent)]">
                    {section.number}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text)]">
                    {section.title}
                  </h2>
                  <div className="space-y-3 text-sm sm:text-[15px] leading-[1.78] text-[var(--text-secondary)]">
                    {section.body.map((paragraph, pIdx) => (
                      <p key={pIdx}>{paragraph}</p>
                    ))}
                  </div>
                </article>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
