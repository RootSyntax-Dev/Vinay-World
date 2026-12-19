import { useEffect, useState } from 'react';
import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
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
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  PublishedCoverPicker,
  ScheduleReadyNotice,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
} from '../components/AdminPrimitives';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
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
  const [form, setForm] = useState<ShelfForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Add item inline form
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
    setShelfItems(await listCollectionItems(shelf.id).catch(() => []));
  };

  const startNew = () => {
    const next: ShelfForm = { ...EMPTY, order: shelves.length * 10 };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setShelfItems([]);
  };

  const selected = shelves.find((s) => s.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
  useUnsavedChangesGuard(dirty);

  const requestSwitch = (action: () => void) => {
    if (dirty) {
      setPendingAction(() => action);
      return;
    }
    action();
  };

  const handleSave = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const slug = form.slug.trim() || slugify(form.title);
      if (selectedId) {
        await updateCollectionShelf(selectedId, { ...form, slug });
        setNotice({ kind: 'success', message: 'Collection saved.' });
        await load(selectedId);
      } else {
        const id = await createCollectionShelf(user.uid, { ...form, slug });
        setNotice({ kind: 'success', message: 'Created as draft.' });
        await load(id);
      }
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddItem = async () => {
    if (!user || !selectedId || !itemTitle.trim()) return;
    setBusy(true);
    try {
      await saveCollectionItem(user.uid, selectedId, null, {
        title: itemTitle,
        note: itemNote,
        year: itemYear || null,
        externalUrl: itemUrl || null,
        mediaId: null,
        publicUrl: null,
        order: shelfItems.length * 10,
      });
      setItemTitle('');
      setItemNote('');
      setItemYear('');
      setItemUrl('');
      setShelfItems(await listCollectionItems(selectedId));
      setNotice({ kind: 'success', message: 'Item added to collection.' });
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to add item.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await deleteCollectionItem(selectedId, itemId);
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
          <EditorialButton size="sm" onClick={() => requestSwitch(startNew)}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Shelf</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <ul className="xl:col-span-4 divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg-subtle)]">
          {shelves.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No collections yet.</li>
          ) : (
            shelves.map((shelf) => (
              <li key={shelf.id}>
                <button
                  type="button"
                  onClick={() => requestSwitch(() => void selectShelf(shelf))}
                  className={`w-full text-left p-4 space-y-1 cursor-pointer transition-colors ${
                    selectedId === shelf.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <VisibilityLabel visibility={shelf.visibility} />
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      Order {shelf.order}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{shelf.title}</p>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="xl:col-span-8 space-y-8">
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
                <EditorialButton variant="secondary" size="sm" disabled={busy || dirty} onClick={() => setPublishOpen(true)}>
                  Publish...
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <>
                  <a
                    href={`/collections/${encodeURIComponent(selected.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-mono border border-black/15 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.02] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)]/40 transition-colors"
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
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg-subtle)]">
                {shelfItems.length === 0 ? (
                  <p className="p-5 text-xs text-[var(--text-muted)]">No items added yet.</p>
                ) : (
                  shelfItems.map((it) => (
                    <div key={it.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-medium text-[var(--text)]">
                          {it.title} {it.year ? <span className="font-mono text-xs text-[var(--text-muted)]">· {it.year}</span> : null}
                        </p>
                        {it.note && <p className="text-xs text-[var(--text-secondary)]">{it.note}</p>}
                      </div>
                      <button
                        type="button"
                        aria-label="Delete item"
                        disabled={busy}
                        onClick={() => void handleDeleteItem(it.id)}
                        className="p-2 text-[var(--text-muted)] hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="border border-[var(--border)] bg-[var(--bg-subtle)] p-5 space-y-4">
                <p className="font-mono text-[11px] text-[var(--text-secondary)]">Add Item</p>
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
                    <input
                      type="text"
                      maxLength={10}
                      value={itemYear}
                      onChange={(e) => setItemYear(e.target.value)}
                      className={ADMIN_INPUT_CLASS}
                    />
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
                <EditorialButton size="sm" variant="secondary" disabled={busy || !itemTitle.trim()} onClick={() => void handleAddItem()}>
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Item</span>
                </EditorialButton>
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
