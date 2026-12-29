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
  const iconClass = 'w-4 h-4';
  const wrapClass =
    'w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center shrink-0 transition-colors group-hover:border-[var(--border-strong)]';

  switch (sectionKey) {
    case 'journal':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <BookOpen className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'posts':
      return (
        <span className={`${wrapClass} text-[var(--accent)]`}>
          <Sparkles className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'travels':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <Compass className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'collections':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <Layers className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'culture':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <Film className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'profile':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <User className={iconClass} aria-hidden="true" />
        </span>
      );
    case 'media':
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <Images className={iconClass} aria-hidden="true" />
        </span>
      );
    default:
      return (
        <span className={`${wrapClass} text-[var(--text-secondary)] group-hover:text-[var(--accent)]`}>
          <Home className={iconClass} aria-hidden="true" />
        </span>
      );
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

  const stats = [
    { label: 'Published Writing', value: data.publishedPostsCount, to: '/admin/journal' },
    { label: 'Drafts', value: data.draftCount, to: '/admin/posts' },
    { label: 'Private Vault', value: data.privateCount, to: '/admin/privacy' },
    { label: 'In Trash', value: data.trashCount, to: '/admin/trash' },
  ];

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Overview"
        title="Archive Studio"
        description="Manage live archive sections, drafts, media checks, and recent updates from one quiet workspace."
        actions={
          <EditorialButton variant="secondary" size="sm" onClick={retry}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </EditorialButton>
        }
      />

      {/* Modern Bento studio summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="group rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors space-y-2"
          >
            <p className="text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors">
              {stat.label}
            </p>
            <p className="font-display text-4xl font-medium tracking-[-0.03em] text-[var(--text)] tabular-nums leading-none">
              {stat.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Live Section Cards */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Workspace Sections
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Open any section to edit
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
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
                className="group flex flex-col justify-between gap-5 p-5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <SectionIcon sectionKey={sec.key} />
                    {missingCoverCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{missingCoverCount} cover</span>
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                      {sec.label}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {sec.description}
                    </p>
                  </div>
                </div>

                {sec.key === 'site' ? (
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border)]">
                    <span className="truncate">Title, hero & Currently</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border)] tabular-nums">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="text-[var(--text)] font-medium">{sec.published} live</span>
                      <span aria-hidden="true">·</span>
                      <span>{sec.draft} draft</span>
                    </div>
                    <ArrowRight
                      className="w-3.5 h-3.5 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Needs Attention Checklist */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Needs Attention
          </h2>
          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {attentionItems.length === 0 ? 'All clear' : `${attentionItems.length} item${attentionItems.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {attentionItems.length === 0 ? (
          <div className="flex items-center gap-3 p-5 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 text-sm text-[var(--text-secondary)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span>Every published entry has a cover image and your hero configuration is complete.</span>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden">
            {attentionItems.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.route}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 hover:bg-[var(--surface)]/70 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AlertTriangle
                      className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-[var(--text)] truncate group-hover:text-[var(--accent)] transition-colors">
                        {item.title}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">
                        {item.section} · {item.issue}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--accent)] shrink-0 pl-7 sm:pl-0">
                    Fix
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recently updated */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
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
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden">
            <div className="overflow-x-auto subtle-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] font-medium text-[var(--text-muted)] bg-[var(--bg-subtle)]">
                    <th className="py-3 px-5 font-medium">Title</th>
                    <th className="py-3 px-4 font-medium">Section</th>
                    <th className="py-3 px-4 font-medium">State</th>
                    <th className="py-3 px-5 font-medium text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-sm">
                  {data.recentlyUpdated.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--surface)]/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <Link
                          to={item.route}
                          className="font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                        >
                          {item.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--text-muted)] capitalize">
                        {item.collection}
                      </td>
                      <td className="py-3.5 px-4">
                        <VisibilityLabel
                          visibility={item.visibility}
                          trashed={item.status === 'trashed'}
                        />
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[var(--text-muted)] text-right whitespace-nowrap tabular-nums">
                        {formatAdminDate(item.updatedAtIso)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
