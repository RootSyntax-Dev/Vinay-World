import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Film,
  Home,
  Images,
  Layers,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react';
import { fetchAdminDashboardSnapshot, formatAdminDate } from '@/lib/adminRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialButton } from '@/components/EditorialButton';
import { AdminSectionHeader, VisibilityLabel } from '../components/AdminPrimitives';

function SectionIcon({ sectionKey }: { sectionKey: string }) {
  switch (sectionKey) {
    case 'journal':
      return <BookOpen className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'posts':
      return <Sparkles className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />;
    case 'travels':
      return <Compass className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'collections':
      return <Layers className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'culture':
      return <Film className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'profile':
      return <User className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'media':
      return <Images className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
    default:
      return <Home className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />;
  }
}

export function AdminOverview() {
  const { data, loading, error, retry } = useAsyncData(fetchAdminDashboardSnapshot, []);

  if (loading) {
    return <EditorialLoadingState label="Loading studio overview" rows={3} />;
  }

  if (error || !data) {
    return (
      <EditorialErrorState
        title="Unable to load dashboard"
        description={error ?? 'Please try again shortly.'}
        onRetry={retry}
      />
    );
  }

  const sections = data.sectionSummaries ?? [];
  const attentionItems = data.needsAttention ?? [];

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Overview"
        title="Archive Studio"
        description="A calm workspace overview across all live archive sections, drafts, and missing cover checks."
        actions={
          <EditorialButton variant="secondary" size="sm" onClick={retry}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </EditorialButton>
        }
      />

      {/* Compact studio summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-b border-[var(--border)] pb-8">
        <div className="space-y-1">
          <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
            Published Writing
          </p>
          <p className="font-display text-4xl font-medium tracking-[-0.03em] text-[var(--text)] tabular-nums">
            {data.publishedPostsCount}
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
            Drafts
          </p>
          <p className="font-display text-4xl font-medium tracking-[-0.03em] text-[var(--text)] tabular-nums">
            {data.draftCount}
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
            Private Vault
          </p>
          <p className="font-display text-4xl font-medium tracking-[-0.03em] text-[var(--text)] tabular-nums">
            {data.privateCount}
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
            In Trash
          </p>
          <Link
            to="/admin/trash"
            className="inline-block font-display text-4xl font-medium tracking-[-0.03em] text-[var(--text)] hover:text-[var(--accent)] transition-colors tabular-nums"
          >
            {data.trashCount}
          </Link>
        </div>
      </div>

      {/* Live Section Cards */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Workspace Sections
          </h2>
          <p className="font-mono text-[11px] text-[var(--text-muted)]">
            Click any card to open its editor
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sections.map((sec) => {
            const missingCoverCount = attentionItems.filter(
              (a) =>
                a.route === sec.route &&
                (a.issue.toLowerCase().includes('cover') || a.issue.toLowerCase().includes('hero'))
            ).length;

            return (
              <Link
                key={sec.key}
                to={sec.route}
                className="group flex flex-col justify-between gap-5 p-5 border border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--accent)] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <SectionIcon sectionKey={sec.key} />
                    {missingCoverCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 whitespace-nowrap">
                        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Needs Cover Image</span>
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                      {sec.label}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      {sec.description}
                    </p>
                  </div>
                </div>

                {sec.key === 'site' ? (
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-muted)] pt-3 border-t border-[var(--border)]">
                    <span className="truncate">Title, hero & Currently</span>
                    <span className="text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0">
                      Edit →
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-muted)] pt-3 border-t border-[var(--border)] tabular-nums">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="text-[var(--text)] font-medium">{sec.published} Published</span>
                      <span aria-hidden="true">·</span>
                      <span>{sec.draft} Draft</span>
                    </div>
                    <span className="text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0">
                      Edit →
                    </span>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Needs Attention Checklist */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Needs Attention
          </h2>
          <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {attentionItems.length === 0 ? 'All clear' : `${attentionItems.length} item${attentionItems.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {attentionItems.length === 0 ? (
          <div className="flex items-center gap-3 p-5 border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text-secondary)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>Every published entry has a cover image and your hero configuration is complete.</span>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg-subtle)]">
            {attentionItems.map((item) => {
              const isMissingCover =
                item.issue.toLowerCase().includes('cover') ||
                item.issue.toLowerCase().includes('hero');
              return (
                <li key={item.id}>
                  <Link
                    to={item.route}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3.5 hover:bg-[var(--surface)] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <AlertTriangle
                        className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-[var(--text)] truncate group-hover:text-[var(--accent)] transition-colors">
                            {item.title}
                          </p>
                          {isMissingCover && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 whitespace-nowrap">
                              Needs Cover Image
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {item.section} · {item.issue}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0 pl-7 sm:pl-0">
                      Edit
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Recently updated */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Recently Updated
          </h2>
          {data.trashCount > 0 && (
            <Link
              to="/admin/trash"
              className="font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
            >
              {data.trashCount} in Trash
            </Link>
          )}
        </div>

        {data.recentlyUpdated.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-6">
            Your database is currently empty. Create your first draft entry from any section card above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
                  <th className="py-3 pr-4 font-normal">Title</th>
                  <th className="py-3 pr-4 font-normal">Section</th>
                  <th className="py-3 pr-4 font-normal">State</th>
                  <th className="py-3 font-normal text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-sm">
                {data.recentlyUpdated.map((item) => (
                  <tr key={item.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td className="py-3 pr-4">
                      <Link
                        to={item.route}
                        className="font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                      >
                        {item.title}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[var(--text-muted)] capitalize">
                      {item.collection}
                    </td>
                    <td className="py-3 pr-4">
                      <VisibilityLabel
                        visibility={item.visibility}
                        trashed={item.status === 'trashed'}
                      />
                    </td>
                    <td className="py-3 font-mono text-xs text-[var(--text-muted)] text-right whitespace-nowrap tabular-nums">
                      {formatAdminDate(item.updatedAtIso)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
