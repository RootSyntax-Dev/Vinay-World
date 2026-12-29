import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Columns2, PenLine, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createJournalEntry,
  formatAdminDate,
  listJournalEntries,
  listMediaAssets,
  setRecordVisibility,
  slugify,
  softDeleteRecord,
  updateJournalEntry,
} from '@/lib/adminRepository';
import { estimateReadTime } from '@/lib/publicRepository';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { SafeMarkdown } from '@/components/SafeMarkdown';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminBackToListButton,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  PublishedCoverPicker,
  ScheduleReadyNotice,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
  scrollAdminPanelToTop,
} from '../components/AdminPrimitives';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { useKeyboardSave } from '../hooks/useKeyboardSave';
import { MarkdownToolbar } from '../components/MarkdownToolbar';
import type { AdminJournalRecord, AdminMediaRecord, Visibility } from '@/types/admin';

interface JournalForm {
  title: string;
  slug: string;
  category: 'moment' | 'essay' | 'dispatch';
  excerpt: string;
  bodyMarkdown: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  tagsText: string;
}

const EMPTY: JournalForm = {
  title: '',
  slug: '',
  category: 'essay',
  excerpt: '',
  bodyMarkdown: '',
  coverMediaId: null,
  coverPublicUrl: null,
  tagsText: '',
};

export function JournalAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminJournalRecord[]>([]);
  const [media, setMedia] = useState<AdminMediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<'all' | Visibility>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<JournalForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [slugCustom, setSlugCustom] = useState(false);
  const [viewMode, setViewMode] = useState<'edit' | 'split'>('split');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [entries, assets] = await Promise.all([listJournalEntries(), listMediaAssets()]);
      const active = entries.filter((e) => e.status === 'active');
      setItems(active);
      setMedia(assets);
      if (keepId) {
        const found = active.find((x) => x.id === keepId);
        if (found) selectItem(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load journal entries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectItem = (item: AdminJournalRecord) => {
    const next: JournalForm = {
      title: item.title,
      slug: item.slug,
      category: item.category,
      excerpt: item.excerpt,
      bodyMarkdown: item.bodyMarkdown,
      coverMediaId: item.coverMediaId,
      coverPublicUrl: item.coverPublicUrl,
      tagsText: item.tags.join(', '),
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setSlugCustom(true);
  };

  const startNew = () => {
    setSelectedId(null);
    setForm(EMPTY);
    setSavedSnap(JSON.stringify(EMPTY));
    setSlugCustom(false);
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
  const wordCount = useMemo(
    () => (form.bodyMarkdown || form.excerpt).trim().split(/\s+/).filter(Boolean).length,
    [form.bodyMarkdown, form.excerpt]
  );
  const readTimeLabel = useMemo(
    () => estimateReadTime(form.bodyMarkdown || form.excerpt),
    [form.bodyMarkdown, form.excerpt]
  );
  useUnsavedChangesGuard(dirty);

  const requestSwitch = (action: () => void) => {
    if (dirty) {
      setPendingAction(() => action);
      return;
    }
    action();
  };

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        const q = search.trim().toLowerCase();
        const matchQ = !q || i.title.toLowerCase().includes(q) || i.tags.some((t) => t.toLowerCase().includes(q));
        const matchV = visFilter === 'all' || i.visibility === visFilter;
        return matchQ && matchV;
      }),
    [items, search, visFilter]
  );

  const handleSave = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const tags = form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const slug = form.slug.trim() || slugify(form.title);
      if (selectedId) {
        await updateJournalEntry(selectedId, { ...form, slug, tags });
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(selectedId);
      } else {
        const id = await createJournalEntry(user.uid, { ...form, slug, tags });
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(id);
      }
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  useKeyboardSave(() => void handleSave(), !busy && Boolean(form.title.trim()));

  const handleVisibility = async (next: Visibility) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await setRecordVisibility('journal', selectedId, next);
      setPublishOpen(false);
      setNotice({ kind: 'success', message: `Entry moved to ${next}.` });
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
      await softDeleteRecord(user.uid, 'journal', selectedId);
      setTrashOpen(false);
      startNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Entry moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading journal" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load journal" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Journal"
        title="Essays, Moments & Dispatches"
        description="Write in Markdown with live reading preview. All new entries start private as Draft."
        actions={
          <EditorialButton
            size="sm"
            onClick={() =>
              requestSwitch(() => {
                startNew();
                setMobileEditorOpen(true);
                scrollAdminPanelToTop();
              })
            }
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Entry</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 space-y-4`}>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or tag..."
                className={`${ADMIN_INPUT_CLASS} pl-9`}
              />
            </div>
            <select
              aria-label="Filter by visibility"
              value={visFilter}
              onChange={(e) => setVisFilter(e.target.value as 'all' | Visibility)}
              className={`${ADMIN_SELECT_CLASS} !w-28 shrink-0`}
            >
              <option value="all">All</option>
              <option value="draft">Draft</option>
              <option value="private">Private</option>
              <option value="published">Published</option>
            </select>
          </div>

          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar">
            {filtered.length === 0 ? (
              <li className="p-5 text-xs text-[var(--text-muted)]">No journal entries found.</li>
            ) : (
              filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      requestSwitch(() => {
                        selectItem(item);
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
                      <span className="font-mono text-[10px] text-[var(--text-muted)] capitalize">
                        {item.category}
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
        </div>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-5`}>
          <AdminBackToListButton label="Back to Journal" onClick={() => setMobileEditorOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <VisibilityLabel visibility={selected?.visibility ?? 'draft'} />
              <UnsavedIndicator dirty={dirty} saving={busy} />
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {wordCount} words · {readTimeLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EditorialButton size="sm" disabled={busy || !form.title.trim()} onClick={() => void handleSave()}>
                {selectedId ? 'Save Changes' : 'Save Draft'}
              </EditorialButton>
              {selected && selected.visibility !== 'published' && (
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={async () => {
                    if (dirty) {
                      await handleSave();
                    }
                    setPublishOpen(true);
                  }}
                >
                  {dirty ? 'Save & Publish' : 'Publish…'}
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <>
                  <a
                    href={`/journal/${encodeURIComponent(selected.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
                  >
                    <span>View Live</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <EditorialButton
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleVisibility('draft')}
                  >
                    Unpublish
                  </EditorialButton>
                </>
              )}
              {selected && selected.visibility !== 'private' && (
                <EditorialButton
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleVisibility('private')}
                >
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)]">
            <div className="flex xl:hidden gap-4 text-sm">
              {(['edit', 'preview'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMobileTab(tab)}
                  className={`pb-2 capitalize cursor-pointer border-b-2 ${
                    mobileTab === tab
                      ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                      : 'border-transparent text-[var(--text-muted)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Editor layout mode"
              className="hidden xl:inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5 mb-3"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'edit'}
                onClick={() => setViewMode('edit')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'edit'
                    ? 'bg-[var(--bg)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'split'}
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-[var(--bg)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Split Preview</span>
              </button>
            </div>
          </div>

          <div className={`grid grid-cols-1 gap-6 ${viewMode === 'split' ? 'xl:grid-cols-2' : 'xl:grid-cols-1'}`}>
            <div className={`space-y-4 ${mobileTab === 'preview' ? 'hidden xl:block' : ''}`}>
              <AdminField label="Title">
                <input
                  type="text"
                  maxLength={180}
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm({
                      ...form,
                      title: nextTitle,
                      slug: !selectedId && !slugCustom ? slugify(nextTitle) : form.slug,
                    });
                  }}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <div className="grid grid-cols-2 gap-4">
                <AdminField label="Slug" hint={!selectedId && !slugCustom ? 'Auto' : 'Custom'}>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.slug}
                    onChange={(e) => {
                      setSlugCustom(true);
                      setForm({ ...form, slug: e.target.value });
                    }}
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  />
                </AdminField>
                <AdminField label="Category">
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as JournalForm['category'] })
                    }
                    className={ADMIN_SELECT_CLASS}
                  >
                    <option value="essay">Essay</option>
                    <option value="moment">Moment</option>
                    <option value="dispatch">Dispatch</option>
                  </select>
                </AdminField>
              </div>
              <AdminField label="Excerpt">
                <textarea
                  rows={2}
                  maxLength={600}
                  value={form.excerpt}
                  onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                  className={ADMIN_TEXTAREA_CLASS}
                />
              </AdminField>
              <AdminField label="Body (Markdown)">
                <div>
                  <MarkdownToolbar
                    textareaRef={bodyRef}
                    value={form.bodyMarkdown}
                    onChange={(next) => setForm({ ...form, bodyMarkdown: next })}
                    disabled={busy}
                  />
                  <textarea
                    ref={bodyRef}
                    rows={12}
                    maxLength={50000}
                    value={form.bodyMarkdown}
                    onChange={(e) => setForm({ ...form, bodyMarkdown: e.target.value })}
                    className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs !rounded-t-none`}
                  />
                </div>
              </AdminField>
              <AdminField label="Tags" hint="Comma-separated, max 12">
                <input
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <PublishedCoverPicker
                media={media}
                mediaId={form.coverMediaId}
                publicUrl={form.coverPublicUrl}
                defaultSeries="Journal"
                onMediaUploaded={(record) => setMedia((prev) => [record, ...prev])}
                onChange={(coverMediaId, coverPublicUrl) =>
                  setForm({ ...form, coverMediaId, coverPublicUrl })
                }
              />
              <ScheduleReadyNotice />
            </div>

            <div
              className={`rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4 ${
                viewMode === 'edit' ? 'xl:hidden' : ''
              } ${mobileTab === 'edit' ? 'hidden xl:block' : ''}`}
            >
              <p className="font-mono text-[11px] tracking-[0.06em] text-[var(--text-muted)]">
                Reading Preview · {readTimeLabel}
              </p>
              {form.coverPublicUrl && (
                <div className="aspect-[16/10] overflow-hidden rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                  <img
                    src={form.coverPublicUrl}
                    alt={form.title || 'Journal cover preview'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_20%]"
                  />
                </div>
              )}
              <p className="font-mono text-[11px] capitalize text-[var(--accent)]">
                {form.category}
              </p>
              <h3 className="font-display text-3xl font-medium text-[var(--text)]">
                {form.title || 'Untitled entry'}
              </h3>
              {form.excerpt && (
                <p className="font-display italic text-lg text-[var(--text-secondary)]">
                  {form.excerpt}
                </p>
              )}
              <SafeMarkdown
                content={form.bodyMarkdown || '_Write in Markdown to preview your essay here._'}
                className="!text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish journal entry?"
        description="This entry will appear live on /journal and its reading route immediately."
        confirmLabel="Publish now"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
        preview={
          <div className="space-y-2">
            <h4 className="font-display text-2xl text-[var(--text)]">{form.title}</h4>
            <p className="text-xs text-[var(--text-secondary)]">{form.excerpt}</p>
          </div>
        }
      />

      <ConfirmDialog
        open={trashOpen}
        title="Move journal entry to Trash?"
        description="Hidden immediately with a 30-day recovery window."
        confirmLabel="Move to Trash"
        variant="danger"
        busy={busy}
        onCancel={() => setTrashOpen(false)}
        onConfirm={() => void handleTrash()}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title="Discard unsaved changes?"
        description="You have unsaved edits in the current journal entry. Switching now will discard them."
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
