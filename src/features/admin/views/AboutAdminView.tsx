import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createProfileChapter,
  formatAdminDate,
  listProfileChapters,
  setRecordVisibility,
  slugify,
  softDeleteRecord,
  updateProfileChapter,
} from '@/lib/adminRepository';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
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
import type { AdminProfileRecord, Visibility } from '@/types/admin';

interface ProfileForm {
  title: string;
  slug: string;
  order: number;
  body: string;
}

const EMPTY: ProfileForm = { title: '', slug: '', order: 0, body: '' };

export function AboutAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const list = (await listProfileChapters()).filter((i) => i.status === 'active');
      setItems(list);
      if (keepId) {
        const found = list.find((x) => x.id === keepId);
        if (found) selectItem(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load About chapters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectItem = (item: AdminProfileRecord) => {
    const next: ProfileForm = {
      title: item.title,
      slug: item.slug,
      order: item.order,
      body: item.body,
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const startNew = () => {
    const next: ProfileForm = { title: '', slug: '', order: items.length * 10, body: '' };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;

  const handleSave = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const slug = form.slug.trim() || slugify(form.title);
      if (selectedId) {
        await updateProfileChapter(selectedId, { ...form, slug });
        setNotice({ kind: 'success', message: 'Chapter saved.' });
        await load(selectedId);
      } else {
        const id = await createProfileChapter(user.uid, { ...form, slug });
        setNotice({ kind: 'success', message: 'Chapter created as draft.' });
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
      await setRecordVisibility('profile', selectedId, next);
      setPublishOpen(false);
      setNotice({ kind: 'success', message: `Chapter moved to ${next}.` });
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
      await softDeleteRecord(user.uid, 'profile', selectedId);
      setTrashOpen(false);
      startNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Chapter moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading About chapters" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load About" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="About"
        title="Profile Chapters"
        description="Edit ordered identity chapters shown on /about. New chapters start as drafts."
        actions={
          <EditorialButton
            size="sm"
            onClick={() => {
              startNew();
              setMobileEditorOpen(true);
              scrollAdminPanelToTop();
            }}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Chapter</span>
          </EditorialButton>
        }
      />
      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <ul className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar`}>
          {items.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No chapters yet.</li>
          ) : (
            items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    selectItem(item);
                    setMobileEditorOpen(true);
                    scrollAdminPanelToTop();
                  }}
                  className={`w-full text-left p-4 space-y-1 cursor-pointer transition-colors ${
                    selectedId === item.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <VisibilityLabel visibility={item.visibility} />
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      Order {item.order}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{item.title}</p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)]">
                    {formatAdminDate(item.updatedAtIso)}
                  </p>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-5`}>
          <AdminBackToListButton label="Back to Chapters" onClick={() => setMobileEditorOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <VisibilityLabel visibility={selected?.visibility ?? 'draft'} />
              <UnsavedIndicator dirty={dirty} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EditorialButton size="sm" disabled={busy || !form.title.trim()} onClick={() => void handleSave()}>
                {selectedId ? 'Save Changes' : 'Save Draft'}
              </EditorialButton>
              {selected && selected.visibility !== 'published' && (
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  disabled={busy || dirty}
                  onClick={() => setPublishOpen(true)}
                >
                  Publish...
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleVisibility('draft')}
                >
                  Unpublish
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <AdminField label="Chapter Title">
                <input
                  type="text"
                  maxLength={160}
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                      slug: selectedId ? form.slug : slugify(e.target.value),
                    })
                  }
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <div className="grid grid-cols-2 gap-4">
                <AdminField label="Slug">
                  <input
                    type="text"
                    maxLength={120}
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  />
                </AdminField>
                <AdminField label="Order">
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
              <AdminField label="Body (Markdown)">
                <textarea
                  rows={12}
                  maxLength={20000}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs`}
                />
              </AdminField>
              <ScheduleReadyNotice />
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
              <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
                Live preview
              </p>
              <h3 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)]">
                {form.title || 'Chapter title'}
              </h3>
              <SafeMarkdown content={form.body || '_Markdown preview appears here._'} className="!text-sm" />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish About chapter?"
        description="This chapter will be visible on /about to all visitors."
        confirmLabel="Publish now"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
        preview={<SafeMarkdown content={form.body || form.title} className="!text-sm" />}
      />

      <ConfirmDialog
        open={trashOpen}
        title="Move chapter to Trash?"
        description="This removes it from /about immediately with a 30-day recovery window."
        confirmLabel="Move to Trash"
        variant="danger"
        busy={busy}
        onCancel={() => setTrashOpen(false)}
        onConfirm={() => void handleTrash()}
      />
    </div>
  );
}
