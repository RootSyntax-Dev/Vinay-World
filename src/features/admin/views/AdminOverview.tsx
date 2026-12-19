import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { fetchAdminDashboardSnapshot, formatAdminDate } from '@/lib/adminRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialButton } from '@/components/EditorialButton';
import { AdminSectionHeader, VisibilityLabel } from '../components/AdminPrimitives';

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

  const metrics = [
    { label: 'Published Entries', value: data.publishedPostsCount, to: '/admin/posts', note: 'Posts, Journal & Travels' },
    { label: 'Draft Content', value: data.draftCount, to: '/admin/journal', note: 'Default private workspace' },
    { label: 'Private Content', value: data.privateCount, to: '/admin/privacy', note: 'Hidden from visitors' },
    { label: 'Media Items', value: data.mediaCount, to: '/admin/media', note: 'Active archive assets' },
    { label: 'Travel Entries', value: data.travelCount, to: '/admin/travels', note: 'Active chapters' },
    { label: 'Journal Entries', value: data.journalCount, to: '/admin/journal', note: 'Active writing' },
  ];

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Overview"
        title="Archive Studio"
        description="Live database totals across your private vault and published pages. New entries always begin as drafts."
        actions={
          <EditorialButton variant="secondary" size="sm" onClick={retry}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </EditorialButton>
        }
      />

      {/* Real Firestore counts */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-8 border-b border-[var(--border)] pb-10">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            to={metric.to}
            className="group space-y-1.5 border-t border-[var(--border)] pt-5 hover:border-[var(--accent)] transition-colors"
          >
            <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
              {metric.label}
            </p>
            <p className="font-display text-5xl font-medium tracking-[-0.03em] text-[var(--text)] tabular-nums group-hover:text-[var(--accent)] transition-colors">
              {metric.value}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{metric.note}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'New Journal Entry', to: '/admin/journal' },
          { label: 'New Travel Chapter', to: '/admin/travels' },
          { label: 'Upload Media', to: '/admin/media' },
          { label: 'Edit Currently Strip', to: '/admin/site' },
        ].map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="flex items-center justify-between gap-3 px-4 py-3.5 border border-[var(--border)] bg-[var(--bg-subtle)] text-sm text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
          >
            <span>{action.label}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        ))}
      </div>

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
            Your database is currently empty. Create your first draft entry from the sidebar.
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
                    <td className="py-3 font-mono text-xs text-[var(--text-muted)] text-right whitespace-nowrap">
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
