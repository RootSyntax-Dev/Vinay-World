import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  estimateReadTime,
  fetchPublicPostBySlug,
  fetchPublicPosts,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialHeroCover } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { AdjacentNav, EditorialEmptyState, ReadingProgressBar } from '@/components/PublicPagePrimitives';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { SafeMarkdown } from '@/components/SafeMarkdown';

export function StoryDetailPage() {
  const { slug = '' } = useParams();
  const { data, loading, error, retry } = useAsyncData(
    async () => {
      const [post, allPosts] = await Promise.all([
        fetchPublicPostBySlug(slug),
        fetchPublicPosts(30).catch(() => []),
      ]);
      const idx = post ? allPosts.findIndex((item) => item.slug === post.slug) : -1;
      return {
        post,
        prev: idx > 0 ? allPosts[idx - 1] : null,
        next: idx >= 0 && idx < allPosts.length - 1 ? allPosts[idx + 1] : null,
      };
    },
    [slug]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading featured story" rows={1} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load story"
        description={error}
        onRetry={retry}
      />
    );
  }

  const post = data?.post ?? null;
  if (!post) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
        <EditorialEmptyState
          label="Not found"
          title="Story unavailable"
          description="This story may not exist yet or remains private."
          actionLabel="Return Home"
          actionTo="/"
        />
      </section>
    );
  }

  return (
    <article className="w-full">
      <ReadingProgressBar />

      <EditorialHeroCover
        backLink={
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        }
        actions={<CopyLinkButton />}
        metadataItems={[
          'Featured Story',
          formatEditorialDate(post.publishedAtIso),
          estimateReadTime(post.bodyMarkdown || post.summary),
        ]}
        title={post.title}
        subtitle={post.summary}
        coverUrl={post.coverPublicUrl}
      />

      <div className="max-w-3xl mx-auto px-6 sm:px-8 pb-16 pt-10 border-t border-[var(--border)]">
        <SafeMarkdown content={post.bodyMarkdown || post.summary} />

        {post.tags.length > 0 && (
          <footer className="mt-14 pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="text-[var(--text-muted)] uppercase tracking-[0.12em] mr-1">Tags</span>
            {post.tags.map((tag) => (
              <Link
                key={tag}
                to={`/journal?tag=${encodeURIComponent(tag)}`}
                className="rounded-full border border-[var(--border)] bg-[var(--bg-subtle)]/70 px-3 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </footer>
        )}

        <AdjacentNav
          prev={
            data?.prev
              ? {
                  label: 'Previous',
                  title: data.prev.title,
                  subtitle: formatEditorialDate(data.prev.publishedAtIso) ?? undefined,
                  to: `/stories/${encodeURIComponent(data.prev.slug)}`,
                }
              : null
          }
          next={
            data?.next
              ? {
                  label: 'Next',
                  title: data.next.title,
                  subtitle: formatEditorialDate(data.next.publishedAtIso) ?? undefined,
                  to: `/stories/${encodeURIComponent(data.next.slug)}`,
                }
              : null
          }
        />
      </div>
    </article>
  );
}
