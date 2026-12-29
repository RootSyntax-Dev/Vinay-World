import { useEffect, useState } from 'react';
import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createTimelineEntry,
  listTimelineEntries,
  setRecordVisibility,
  softDeleteRecord,
  updateTimelineEntry,
} from '@/lib/adminRepository';
import { isSafeCoarseLocationLabel } from '@/lib/validators';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  ADMIN_VIEW_LIVE_CLASS,
  AdminBackToListButton,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  ScheduleReadyNotice,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
  scrollAdminPanelToTop,
} from '../components/AdminPrimitives';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import type { AdminTimelineRecord, Visibility } from '@/types/admin';

interface TimelineForm {
  yearLabel: string;
  period: string;
  locationLabel: string;
  title: string;
  summary: string;
  order: number;
}

const EMPTY: TimelineForm = {
  yearLabel: String(new Date().getUTCFullYear()),
  period: '',
  locationLabel: '',
  title: '',
  summary: '',
  order: 0,
};

export function TimelineAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminTimelineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<TimelineForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
  const coarseOk = isSafeCoarseLocationLabel(form.locationLabel);

  useUnsavedChangesGuard(dirty);

  const applySelection = (item: AdminTimelineRecord) => {
    const next: TimelineForm = {
      yearLabel: item.yearLabel,
      period: item.period,
      locationLabel: item.locationLabel,
      title: item.title,
      summary: item.summary,
      order: item.order,
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const applyNew = () => {
    const next: TimelineForm = { ...EMPTY, order: items.length * 10 };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const requestSwitch = (action: () => void) => {
    if (dirty) {
      setPendingAction(() => action);
      return;
    }
    action();
  };

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const records = await listTimelineEntries();
      const active = records.filter((x) => x.status === 'active');
      setItems(active);
      if (keepId) {
        const found = active.find((x) => x.id === keepId);
        if (found) applySelection(found);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Deploy updated firebase/firestore.rules to enable the optional timeline collection.)`
          : 'Unable to load timeline milestones.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    if (!user) return;
    if (!coarseOk) {
      setNotice({ kind: 'error', message: 'Use coarse city/region labels without coordinates.' });
      return;
    }
    setBusy(true);
    try {
      if (selectedId) {
        await updateTimelineEntry(selectedId, form);
        setNotice({ kind: 'success', message: 'Milestone saved.' });
        await load(selectedId);
      } else {
        const id = await createTimelineEntry(user.uid, form);
        setNotice({ kind: 'success', message: 'Milestone created as draft.' });
        await load(id);
      }
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleVisibility = async (next: Visibility) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await setRecordVisibility('timeline', selectedId, next);
      setPublishOpen(false);
      setNotice({
        kind: 'success',
        message: next === 'published' ? 'Published to /timeline.' : `Milestone moved to ${next}.`,
      });
      await load(selectedId);
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleTrash = async () => {
    if (!user || !selectedId) return;
    setBusy(true);
    try {
      await softDeleteRecord(user.uid, 'timeline', selectedId);
      setTrashOpen(false);
      applyNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Milestone moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading timeline milestones" rows={2} />;
  if (error) return <EditorialErrorState title="Timeline collection unavailable" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Timeline"
        title="Footprints & Milestones"
        description="Manage the vertical life timeline on /timeline. Until entries are published, /timeline shows curated overview milestones."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/timeline"
              target="_blank"
              rel="noopener noreferrer"
              className={ADMIN_VIEW_LIVE_CLASS}
            >
              <span>View Live</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <EditorialButton
              size="sm"
              onClick={() =>
                requestSwitch(() => {
                  applyNew();
                  setMobileEditorOpen(true);
                  scrollAdminPanelToTop();
                })
              }
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Milestone</span>
            </EditorialButton>
          </div>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <ul className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar`}>
          {items.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No milestones yet. Create your first milestone to replace the curated overview.</li>
          ) : (
            items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    requestSwitch(() => {
                      applySelection(item);
                      setMobileEditorOpen(true);
                      scrollAdminPanelToTop();
                    })
                  }
                  className={`w-full text-left p-4 space-y-1.5 cursor-pointer transition-colors ${
                    selectedId === item.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <VisibilityLabel visibility={item.visibility} />
                    <span className="font-mono text-[10px] text-[var(--accent)]">
                      {item.yearLabel}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{item.title}</p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                    {[item.locationLabel, `Order ${item.order}`].filter(Boolean).join(' · ')}
                  </p>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-6`}>
          <AdminBackToListButton label="Back to Timeline" onClick={() => setMobileEditorOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <VisibilityLabel visibility={selected?.visibility ?? 'draft'} />
              <UnsavedIndicator dirty={dirty} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EditorialButton
                size="sm"
                disabled={busy || !form.title.trim() || !form.yearLabel.trim() || !coarseOk}
                onClick={() => void handleSave()}
              >
                {selectedId ? 'Save Changes' : 'Save Draft'}
              </EditorialButton>
              {selected && selected.visibility !== 'published' && (
                <EditorialButton variant="secondary" size="sm" disabled={busy || dirty} onClick={() => setPublishOpen(true)}>
                  Publish...
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <>
                  <a
                    href="/timeline"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ADMIN_VIEW_LIVE_CLASS}
                  >
                    <span>View Live</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <EditorialButton variant="secondary" size="sm" disabled={busy} onClick={() => void handleVisibility('draft')}>
                    Unpublish
                  </EditorialButton>
                </>
              )}
              {selected && selected.visibility !== 'private' && (
                <EditorialButton variant="ghost" size="sm" disabled={busy} onClick={() => void handleVisibility('private')}>
                  Make Private
                </EditorialButton>
              )}
              {selected && (
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => setTrashOpen(true)}
                  className="hover:!text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trash</span>
                </EditorialButton>
              )}
            </div>
          </div>

          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <AdminField label="Year / Marker" hint="e.g. 2024 or Roots">
                <input
                  type="text"
                  maxLength={24}
                  value={form.yearLabel}
                  onChange={(e) => setForm({ ...form, yearLabel: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Period" hint="e.g. Early Years">
                <input
                  type="text"
                  maxLength={40}
                  value={form.period}
                  onChange={(e) => setForm({ ...form, period: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Sort Order">
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 0 })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>

            <AdminField
              label="Location (Coarse)"
              hint="City / region only"
              error={!coarseOk ? 'No GPS coordinates allowed' : undefined}
            >
              <input
                type="text"
                maxLength={80}
                value={form.locationLabel}
                onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
                placeholder="Bengaluru, Karnataka"
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Milestone Title">
              <input
                type="text"
                maxLength={160}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>

            <AdminField label="Summary">
              <textarea
                rows={4}
                maxLength={2000}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className={ADMIN_TEXTAREA_CLASS}
              />
            </AdminField>

            <ScheduleReadyNotice />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish timeline milestone?"
        description="This milestone will appear live on /timeline immediately."
        confirmLabel="Publish now"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
      />

      <ConfirmDialog
        open={trashOpen}
        title="Move milestone to Trash?"
        description="Hidden from public view immediately with a 30-day recovery window."
        confirmLabel="Move to Trash"
        variant="danger"
        busy={busy}
        onCancel={() => setTrashOpen(false)}
        onConfirm={() => void handleTrash()}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title="Discard unsaved changes?"
        description="You have unsaved edits in the current milestone. Switching now will discard them."
        confirmLabel="Discard changes"
        variant="danger"
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          const fn = pendingAction;
          setPendingAction(null);
          fn?.();
        }}
      />
    </div>
  );
}
