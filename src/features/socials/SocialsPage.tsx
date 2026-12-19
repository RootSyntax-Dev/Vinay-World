import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { fetchPublicSocials } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine, SectionHeader } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  EditorialEmptyState,
  PublicPageIntro,
  SocialPlatformIcon,
} from '@/components/PublicPagePrimitives';
import {
  OfficialMediaEmbed,
  VerifiedSocialMetadataCard,
} from '@/components/OfficialMediaEmbed';

function embedProviderForPlatform(platformKey: string): 'youtube' | 'spotify' | 'none' {
  const key = platformKey.toLowerCase();
  if (key === 'youtube') return 'youtube';
  if (key === 'spotify') return 'spotify';
  return 'none';
}

export function SocialsPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicSocials(40), []);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const socials = data ?? [];

  const categories = useMemo(() => {
    const names = Array.from(new Set(socials.map((s) => s.category || 'Directory')));
    return ['All', ...names];
  }, [socials]);

  const grouped = useMemo(() => {
    const filtered =
      selectedCategory === 'All'
        ? socials
        : socials.filter((s) => (s.category || 'Directory') === selectedCategory);
    const map = new Map<string, typeof socials>();
    for (const item of filtered) {
      const cat = item.category || 'Directory';
      const bucket = map.get(cat) ?? [];
      bucket.push(item);
      map.set(cat, bucket);
    }
    return Array.from(map.entries());
  }, [socials, selectedCategory]);

  if (loading) {
    return <EditorialLoadingState label="Loading social directory" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Socials"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Socials"
        title="Directory & official embeds"
        description="Verified links across YouTube, Spotify, Instagram, Facebook, X, TikTok, and beyond. No scraping, no fabricated follower counts, and official embeds only where supported."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-20 space-y-14">
        {socials.length === 0 ? (
          <EditorialEmptyState
            label="Directory"
            title="No visible profiles published yet"
            description="Social links appear here once added and enabled in the directory."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            {categories.length > 2 && (
              <div
                role="tablist"
                aria-label="Filter social profiles by category"
                className="flex flex-wrap items-center gap-6 border-b border-[var(--border)]"
              >
                {categories.map((cat) => {
                  const active = cat === selectedCategory;
                  return (
                    <button
                      key={cat}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`pb-3.5 text-sm cursor-pointer transition-colors border-b-2 -mb-[1px] ${
                        active
                          ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {grouped.map(([category, items]) => (
              <div key={category} className="space-y-8">
                <SectionHeader title={category} />
                <div className="divide-y divide-[var(--border)]">
                  {items.map((social, idx) => {
                    const provider = embedProviderForPlatform(social.platformKey);
                    const canEmbed =
                      (social.integrationMode === 'official_embed' ||
                        social.integrationMode === 'verified_api') &&
                      provider !== 'none' &&
                      Boolean(social.embedId);
                    return (
                      <EditorialReveal key={social.id} delay={Math.min(idx * 0.04, 0.2)}>
                        <div className="py-7 space-y-5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-4 min-w-0">
                              <div className="w-10 h-10 shrink-0 border border-[var(--border)] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)]">
                                <SocialPlatformIcon platformKey={social.platformKey} className="w-4 h-4" />
                              </div>
                              <div className="space-y-1 min-w-0">
                                <MetadataLine
                                  items={[
                                    social.platformKey,
                                    social.handle || undefined,
                                  ]}
                                />
                                <h3 className="font-display text-2xl sm:text-3xl font-medium text-[var(--text)]">
                                  {social.displayName}
                                </h3>
                                {social.note && (
                                  <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
                                    {social.note}
                                  </p>
                                )}
                              </div>
                            </div>

                            <a
                              href={social.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--border-strong)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              Visit profile
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          </div>

                          {canEmbed && (
                            <div className="max-w-2xl space-y-4">
                              {social.integrationMode === 'verified_api' && (
                                <VerifiedSocialMetadataCard
                                  provider={provider}
                                  embedId={social.embedId}
                                />
                              )}
                              <OfficialMediaEmbed
                                provider={provider}
                                embedId={social.embedId}
                                title={`${social.displayName} embed`}
                              />
                            </div>
                          )}
                        </div>
                      </EditorialReveal>
                    );
                  })}
                </div>
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
