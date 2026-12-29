import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createCollectionShelf,
  deleteCollectionItem,
  listCollectionItems,
  listCollections,
  listMediaAssets,
  saveCollectionItem,
  setRecordVisibility,
  slugify,
  softDeleteRecord,
  updateCollectionShelf,
} from '@/lib/adminRepository';
import { estimateReadTime } from '@/lib/publicRepository';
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
  PublishedCoverPicker,
  ScheduleReadyNotice,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
  scrollAdminPanelToTop,
} from '../components/AdminPrimitives';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { useKeyboardSave } from '../hooks/useKeyboardSave';
import type {
  AdminCollectionItemRecord,
  AdminCollectionRecord,
  AdminMediaRecord,
  Visibility,
} from '@/types/admin';

interface ShelfForm {
  title: string;
  slug: string;
  description: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  order: number;
}

const EMPTY: ShelfForm = {
  title: '',
  slug: '',
  description: '',
  coverMediaId: null,
  coverPublicUrl: null,
  order: 0,
};

export function CollectionsAdminView() {
  const { user } = useAuth();
  const [shelves, setShelves] = useState<AdminCollectionRecord[]>([]);
  const [media, setMedia] = useState<AdminMediaRecord[]>([]);
  const [shelfItems, setShelfItems] = useState<AdminCollectionItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<ShelfForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [slugCustom, setSlugCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Add / edit item inline form
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState('');
  const [itemNote, setItemNote] = useState('');
  const [itemYear, setItemYear] = useState('');
  const [itemUrl, setItemUrl] = useState('');

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [c, m] = await Promise.all([listCollections(), listMediaAssets()]);
      const active = c.filter((x) => x.status === 'active');
      setShelves(active);
      setMedia(m);
      if (keepId) {
        const found = active.find((x) => x.id === keepId);
        if (found) await selectShelf(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectShelf = async (shelf: AdminCollectionRecord) => {
    const next: ShelfForm = {
      title: shelf.title,
      slug: shelf.slug,
      description: shelf.description,
      coverMediaId: shelf.coverMediaId,
      coverPublicUrl: shelf.coverPublicUrl,
      order: shelf.order,
    };
    setSelectedId(shelf.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setSlugCustom(true);
    setEditingItemId(null);
    setItemTitle('');
    setItemNote('');
    setItemYear('');
    setItemUrl('');
    setShelfItems(await listCollectionItems(shelf.id).catch(() => []));
  };

  const startNew = () => {
    const next: ShelfForm = { ...EMPTY, order: shelves.length * 10 };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setSlugCustom(false);
    setEditingItemId(null);
    setItemTitle('');
    setItemNote('');
    setItemYear('');
    setItemUrl('');
    setShelfItems([]);
  };

  const selected = shelves.find((s) => s.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
  const combinedText = useMemo(
    () =>
      [form.description, ...shelfItems.map((it) => `${it.title} ${it.note}`)]
        .filter(Boolean)
        .join(' '),
    [form.description, shelfItems]
  );
  const wordCount = useMemo(
    () => combinedText.trim().split(/\s+/).filter(Boolean).length,
    [combinedText]
  );
  const readTimeLabel = useMemo(() => estimateReadTime(combinedText), [combinedText]);
  useUnsavedChangesGuard(dirty);

  const requestSwitch = (action: () => void) => {
    if (dirty) {
      setPendingAction(() => action);
      return;
    }
    action();
  };

  const handleSave = async (): Promise<string | null> => {
    if (!user) return null;
    setBusy(true);
    try {
      const slug = form.slug.trim() || slugify(form.title);
      if (selectedId) {
        await updateCollectionShelf(selectedId, { ...form, slug });
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(selectedId);
        return selectedId;
      } else {
        const id = await createCollectionShelf(user.uid, { ...form, slug });
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(id);
        return id;
      }
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
      return null;
    } finally {
      setBusy(false);
    }
  };

  useKeyboardSave(
    () => {
      void handleSave();
    },
    !busy && Boolean(form.title.trim())
  );

  const handleSaveAndPublish = async () => {
    if (dirty || !selectedId) {
      const savedId = await handleSave();
      if (!savedId) return;
    }
    setPublishOpen(true);
  };

  const handleMoveShelf = async (shelfId: string, delta: -1 | 1) => {
    const idx = shelves.findIndex((s) => s.id === shelfId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= shelves.length) return;
    const reordered = [...shelves];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const a = reordered[idx];
    const b = reordered[targetIdx];
    const needsNormalize =
      reordered.some((s, i) => !Number.isFinite(s.order) || (i > 0 && s.order === reordered[i - 1].order));
    const toShelfUpdate = (s: AdminCollectionRecord, order: number) => ({
      slug: s.slug,
      title: s.title,
      description: s.description,
      coverMediaId: s.coverMediaId,
      coverPublicUrl: s.coverPublicUrl,
      order,
    });
    setBusy(true);
    try {
      if (needsNormalize) {
        await Promise.all(
          reordered.map((s, i) => {
            const nextOrder = i * 10;
            if (s.order === nextOrder) return Promise.resolve();
            return updateCollectionShelf(s.id, toShelfUpdate(s, nextOrder));
          })
        );
      } else {
        await Promise.all([
          updateCollectionShelf(a.id, toShelfUpdate(a, b.order)),
          updateCollectionShelf(b.id, toShelfUpdate(b, a.order)),
        ]);
      }
      await load(selectedId);
      setNotice({ kind: 'success', message: 'Shelf order updated.' });
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Reorder failed.' });
    } finally {
      setBusy(false);
    }
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setItemTitle('');
    setItemNote('');
    setItemYear('');
    setItemUrl('');
  };

  const startEditItem = (it: AdminCollectionItemRecord) => {
    setEditingItemId(it.id);
    setItemTitle(it.title);
    setItemNote(it.note);
    setItemYear(it.year ?? '');
    setItemUrl(it.externalUrl ?? '');
  };

  const handleSaveItem = async () => {
    if (!user || !selectedId || !itemTitle.trim()) return;
    const existing = editingItemId ? shelfItems.find((x) => x.id === editingItemId) : null;
    setBusy(true);
    try {
      await saveCollectionItem(user.uid, selectedId, editingItemId, {
        title: itemTitle,
        note: itemNote,
        year: itemYear || null,
        externalUrl: itemUrl || null,
        mediaId: existing?.mediaId ?? null,
        publicUrl: existing?.publicUrl ?? null,
        order: existing ? existing.order : shelfItems.length * 10,
      });
      resetItemForm();
      setShelfItems(await listCollectionItems(selectedId));
      setNotice({ kind: 'success', message: existing ? 'Item updated.' : 'Item added to collection.' });
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to save item.' });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveItem = async (index: number, delta: -1 | 1) => {
    if (!user || !selectedId) return;
    const target = index + delta;
    if (target < 0 || target >= shelfItems.length) return;
    const a = shelfItems[index];
    const b = shelfItems[target];
    setBusy(true);
    try {
      await Promise.all([
        saveCollectionItem(user.uid, selectedId, a.id, {
          title: a.title,
          note: a.note,
          year: a.year,
          externalUrl: a.externalUrl,
          mediaId: a.mediaId,
          publicUrl: a.publicUrl,
          order: target * 10,
        }),
        saveCollectionItem(user.uid, selectedId, b.id, {
          title: b.title,
          note: b.note,
          year: b.year,
          externalUrl: b.externalUrl,
          mediaId: b.mediaId,
          publicUrl: b.publicUrl,
          order: index * 10,
        }),
      ]);
      setShelfItems(await listCollectionItems(selectedId));
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Reorder failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await deleteCollectionItem(selectedId, itemId);
      if (editingItemId === itemId) resetItemForm();
      setShelfItems(await listCollectionItems(selectedId));
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleVisibility = async (next: Visibility) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await setRecordVisibility('collections', selectedId, next);
      setPublishOpen(false);
      setNotice({ kind: 'success', message: `Collection moved to ${next}.` });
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
      await softDeleteRecord(user.uid, 'collections', selectedId);
      setTrashOpen(false);
      startNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Collection moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading collections" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load collections" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Collections"
        title="Curated Shelves & Items"
        description="Organize themed collections and manage their nested items."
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
            <span>New Shelf</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <ul className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar`}>
          {shelves.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No collections yet.</li>
          ) : (
            shelves.map((shelf, idx) => (
              <li key={shelf.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    requestSwitch(() => {
                      void selectShelf(shelf);
                      setMobileEditorOpen(true);
                      scrollAdminPanelToTop();
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      requestSwitch(() => {
                        void selectShelf(shelf);
                        setMobileEditorOpen(true);
                        scrollAdminPanelToTop();
                      });
                    }
                  }}
                  className={`w-full text-left p-4 space-y-1 cursor-pointer transition-colors ${
                    selectedId === shelf.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <VisibilityLabel visibility={shelf.visibility} />
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        #{shelf.order}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${shelf.title} up`}
                        title="Move up"
                        disabled={busy || idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleMoveShelf(shelf.id, -1);
                        }}
                        className="rounded-md p-1 border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-25 cursor-pointer transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${shelf.title} down`}
                        title="Move down"
                        disabled={busy || idx === shelves.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleMoveShelf(shelf.id, 1);
                        }}
                        className="rounded-md p-1 border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-25 cursor-pointer transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{shelf.title}</p>
                </div>
              </li>
            ))
          )}
        </ul>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-8`}>
          <AdminBackToListButton label="Back to Collections" onClick={() => setMobileEditorOpen(false)} />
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
              {(!selected || selected.visibility !== 'published') && (
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  disabled={busy || !form.title.trim()}
                  onClick={() => void handleSaveAndPublish()}
                >
                  {dirty || !selectedId ? 'Save & Publish' : 'Publish…'}
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <>
                  <a
                    href={`/collections/${encodeURIComponent(selected.slug)}`}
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
              {selected && (
                <EditorialButton variant="ghost" size="sm" disabled={busy} onClick={() => setTrashOpen(true)} className="hover:!text-red-400">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trash</span>
                </EditorialButton>
              )}
            </div>
          </div>

          <div className="space-y-4 max-w-2xl">
            <AdminField label="Shelf Title">
              <input
                type="text"
                maxLength={160}
                value={form.title}
                onChange={(e) =>
                  setForm({
                    ...form,
                    title: e.target.value,
                    slug: slugCustom ? form.slug : slugify(e.target.value),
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
                  onChange={(e) => {
                    setSlugCustom(true);
                    setForm({ ...form, slug: e.target.value });
                  }}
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
            <AdminField label="Description">
              <textarea
                rows={3}
                maxLength={800}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={ADMIN_TEXTAREA_CLASS}
              />
            </AdminField>
            <PublishedCoverPicker
              media={media}
              mediaId={form.coverMediaId}
              publicUrl={form.coverPublicUrl}
              defaultSeries="Collections"
              onMediaUploaded={(record) => setMedia((prev) => [record, ...prev])}
              onChange={(coverMediaId, coverPublicUrl) =>
                setForm({ ...form, coverMediaId, coverPublicUrl })
              }
            />
            <ScheduleReadyNotice />
          </div>

          {selectedId && (
            <section className="border-t border-[var(--border)] pt-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-[var(--text)]">
                Items in Shelf ({shelfItems.length})
              </h2>
              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden">
                {shelfItems.length === 0 ? (
                  <p className="p-5 text-xs text-[var(--text-muted)]">No items added yet.</p>
                ) : (
                  shelfItems.map((it, idx) => (
                    <div
                      key={it.id}
                      className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                        editingItemId === it.id ? 'bg-[var(--surface)]' : ''
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--text)]">
                          {it.title}{' '}
                          {it.year ? (
                            <span className="font-mono text-xs text-[var(--text-muted)]">· {it.year}</span>
                          ) : null}
                        </p>
                        {it.note && <p className="text-xs text-[var(--text-secondary)]">{it.note}</p>}
                        {it.externalUrl && (
                          <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                            {it.externalUrl}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Move item up"
                          disabled={busy || idx === 0}
                          onClick={() => void handleMoveItem(idx, -1)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move item down"
                          disabled={busy || idx === shelfItems.length - 1}
                          onClick={() => void handleMoveItem(idx, 1)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Edit item"
                          disabled={busy}
                          onClick={() => startEditItem(it)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete item"
                          disabled={busy}
                          onClick={() => void handleDeleteItem(it.id)}
                          className="p-1.5 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {editingItemId ? 'Edit Item' : 'Add Item'}
                  </p>
                  {editingItemId && (
                    <button
                      type="button"
                      onClick={resetItemForm}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cancel edit</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AdminField label="Item Title">
                    <input
                      type="text"
                      maxLength={160}
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </AdminField>
                  <AdminField label="Year (optional)">
                    <div className="space-y-2">
                      <input
                        type="text"
                        maxLength={10}
                        value={itemYear}
                        onChange={(e) => setItemYear(e.target.value)}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {['2026', '2025', '2024', 'Classic'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setItemYear(preset)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-mono border transition-colors cursor-pointer ${
                              itemYear === preset
                                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)] font-medium'
                                : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </AdminField>
                </div>
                <AdminField label="Note">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={itemNote}
                    onChange={(e) => setItemNote(e.target.value)}
                    className={ADMIN_TEXTAREA_CLASS}
                  />
                </AdminField>
                <AdminField label="External URL (optional)" hint="https:// only">
                  <input
                    type="url"
                    value={itemUrl}
                    onChange={(e) => setItemUrl(e.target.value)}
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  />
                </AdminField>
                <div className="flex items-center gap-2">
                  <EditorialButton size="sm" variant="secondary" disabled={busy || !itemTitle.trim()} onClick={() => void handleSaveItem()}>
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{editingItemId ? 'Update Item' : 'Add Item'}</span>
                  </EditorialButton>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish collection shelf?"
        description="This collection and its items will appear publicly on /collections."
        confirmLabel="Publish shelf"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
      />
      <ConfirmDialog
        open={trashOpen}
        title="Move collection to Trash?"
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
        description="You have unsaved edits in the current collection shelf. Switching now will discard them."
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
