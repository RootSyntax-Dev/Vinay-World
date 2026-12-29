import { Link } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { EditorialReveal } from '@/components/EditorialPrimitives';
import { PublicPageIntro } from '@/components/PublicPagePrimitives';

const LAST_UPDATED = 'December 29, 2026';

const TERMS_SECTIONS = [
  {
    number: '01',
    title: 'Acceptance of Terms',
    body: [
      'By accessing or reading Vinay.World, you agree to these Terms of Use. Vinay.World is a personal archive created and maintained for storytelling, photography, travel notes, culture curation, and personal reflection.',
    ],
  },
  {
    number: '02',
    title: 'Intellectual Property & Content Ownership',
    body: [
      'Unless otherwise credited, all original photographs, travel narratives, journal essays, visual compositions, curated notes, and site design elements published on Vinay.World belong to Vinay.World and are protected by applicable copyright laws.',
      'Third-party album covers, film references, book titles, platform logos, and embedded media belong to their respective owners and are used strictly for commentary, curation, or direct linking.',
    ],
  },
  {
    number: '03',
    title: 'Permitted Personal Use',
    body: [
      'You are welcome to browse the archive, read entries, share direct links to individual stories or pages, and quote brief excerpts with clear attribution back to Vinay.World.',
      'You may not copy entire essays or galleries, redistribute original photographs for commercial use without written permission, remove attribution, or represent any original archive content as your own work.',
    ],
  },
  {
    number: '04',
    title: 'Respectful & Automated Access',
    body: [
      'You agree not to attempt unauthorized access to the private /admin workspace, interfere with site availability, bypass security rules, or perform aggressive automated scraping of images, text, or backend endpoints.',
    ],
  },
  {
    number: '05',
    title: 'External Links & Embedded Media',
    body: [
      'Vinay.World links to external platforms including YouTube, Spotify, Instagram, Facebook, X, and other directory destinations. Vinay.World does not control the content, availability, or policies of external websites and is not responsible for third-party services once you leave this domain.',
    ],
  },
  {
    number: '06',
    title: 'Living Archive & Accuracy',
    body: [
      'All content is published “as is” for informational and personal creative purposes. Stories, reflections, travel chapters, recommendations, and links reflect personal experiences at the time of writing and may be edited, archived, or removed without notice.',
    ],
  },
  {
    number: '07',
    title: 'Limitation of Liability',
    body: [
      'To the fullest extent permitted by law, Vinay.World is not liable for any direct or indirect damages arising from your use of this website, reliance on personal notes or recommendations, or temporary interruptions in third-party hosting and embedded services.',
    ],
  },
  {
    number: '08',
    title: 'Updates to These Terms',
    body: [
      'These Terms of Use may be revised periodically as Vinay.World evolves. Continued use of the site after updates are published constitutes acceptance of the revised terms.',
    ],
  },
];

export function TermsOfUsePage() {
  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Legal · Terms"
        title="Terms of Use"
        description="Straightforward guidelines governing reading, sharing, original photography ownership, external links, and respectful use of Vinay.World."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Sticky Summary Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.1em] text-[var(--accent)]">
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Key Highlights</span>
              </div>
              <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                <li>Original photos & writing remain © Vinay.World</li>
                <li>Sharing links & brief credited quotes welcome</li>
                <li>No commercial reuse or bulk scraping</li>
                <li>External platforms carry their own terms</li>
                <li>Living archive updated as chapters evolve</li>
              </ul>
              <div className="pt-4 border-t border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)]">
                Effective: {LAST_UPDATED}
              </div>
            </div>

            <Link
              to="/privacy"
              className="group inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
            >
              <span>Read Privacy Policy</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </aside>

          {/* Editorial Clauses */}
          <div className="lg:col-span-8 divide-y divide-[var(--border)]">
            {TERMS_SECTIONS.map((section, idx) => (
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
