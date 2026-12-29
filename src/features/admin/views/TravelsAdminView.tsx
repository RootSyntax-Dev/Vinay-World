import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createTravel,
  deleteTravelBlock,
  formatAdminDate,
  listMediaAssets,
  listTravelBlocks,
  listTravels,
  saveTravelBlock,
  setRecordVisibility,
  slugify,
  softDeleteRecord,
  updateTravel,
} from '@/lib/adminRepository';
import { isSafeCoarseLocationLabel } from '@/lib/validators';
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
import type {
  AdminMediaRecord,
  AdminTravelBlockRecord,
  AdminTravelRecord,
  Visibility,
} from '@/types/admin';

interface TravelForm {
  title: string;
  slug: string;
  regionLabel: string;
  countryLabel: string;
  year: string;
  order: number;
  summary: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  featured: boolean;
}

const EMPTY: TravelForm = {
  title: '',
  slug: '',
  regionLabel: '',
  countryLabel: '',
  year: String(new Date().getUTCFullYear()),
  order: 0,
  summary: '',
  coverMediaId: null,
  coverPublicUrl: null,
  featured: false,
};

export function TravelsAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminTravelRecord[]>([]);
  const [media, setMedia] = useState<AdminMediaRecord[]>([]);
  const [blocks, setBlocks] = useState<AdminTravelBlockRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [visFilter, setVisFilter] = useState<'all' | Visibility>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<TravelForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [slugCustom, setSlugCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  // Add / edit block inline form
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockType, setBlockType] = useState<AdminTravelBlockRecord['type']>('prose');
  const [blockContent, setBlockContent] = useState('');
  const [blockCaption, setBlockCaption] = useState('');
  const [blockMediaIds, setBlockMediaIds] = useState('');
  const blockFormRef = useRef<HTMLDivElement | null>(null);
  const blockContentRef = useRef<HTMLTextAreaElement | null>(null);
  const blockMediaInputRef = useRef<HTMLInputElement | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [t, m] = await Promise.all([listTravels(), listMediaAssets()]);
      const active = t.filter((x) => x.status === 'active');
      setItems(active);
      setMedia(m);
      if (keepId) {
        const found = active.find((x) => x.id === keepId);
        if (found) {
          await selectItem(found);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load travels.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectItem = async (item: AdminTravelRecord) => {
    const next: TravelForm = {
      title: item.title,
      slug: item.slug,
      regionLabel: item.regionLabel,
      countryLabel: item.countryLabel,
      year: item.year,
      order: Number.isFinite(item.order) ? item.order : 0,
      summary: item.summary,
      coverMediaId: item.coverMediaId,
      coverPublicUrl: item.coverPublicUrl,
      featured: item.featured,
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setSlugCustom(true);
    setEditingBlockId(null);
    setBlockType('prose');
    setBlockContent('');
    setBlockCaption('');
    setBlockMediaIds('');
    const blks = await listTravelBlocks(item.id).catch(() => []);
    setBlocks(blks);
  };

  const startNew = () => {
    const nextOrder =
      items.length > 0 ? Math.max(...items.map((x) => (Number.isFinite(x.order) ? x.order : 0))) + 1 : 0;
    const next: TravelForm = { ...EMPTY, order: nextOrder };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
    setSlugCustom(false);
    setEditingBlockId(null);
    setBlockType('prose');
    setBlockContent('');
    setBlockCaption('');
    setBlockMediaIds('');
    setBlocks([]);
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
  const combinedText = useMemo(
    () =>
      [form.summary, ...blocks.map((b) => (b.type === 'prose' || b.type === 'quote' || b.type === 'note' ? b.content : ''))]
        .filter(Boolean)
        .join(' '),
    [form.summary, blocks]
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
  const coarseOk =
    isSafeCoarseLocationLabel(form.regionLabel) && isSafeCoarseLocationLabel(form.countryLabel);

  const filtered = useMemo(
    () =>
      items.filter((i) => {
        const q = search.trim().toLowerCase();
        const matchQ =
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.regionLabel.toLowerCase().includes(q) ||
          i.countryLabel.toLowerCase().includes(q);
        const matchV = visFilter === 'all' || i.visibility === visFilter;
        return matchQ && matchV;
      }),
    [items, search, visFilter]
  );

  const publishedImages = useMemo(
    () =>
      media.filter(
        (m) => m.status === 'active' && m.visibility === 'published' && m.mediaType === 'image'
      ),
    [media]
  );

  const handleSave = async (): Promise<string | null> => {
    if (!user) return null;
    if (!coarseOk) {
      setNotice({ kind: 'error', message: 'Use broad region/country names without coordinates.' });
      return null;
    }
    setBusy(true);
    try {
      const slug = form.slug.trim() || slugify(form.title);
      const order = Number(form.order ?? 0);
      if (selectedId) {
        await updateTravel(selectedId, { ...form, slug, order });
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(selectedId);
        return selectedId;
      } else {
        const id = await createTravel(user.uid, { ...form, slug, order });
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
    !busy && Boolean(form.title.trim()) && coarseOk
  );

  const handleSaveAndPublish = async () => {
    if (dirty || !selectedId) {
      const savedId = await handleSave();
      if (!savedId) return;
    }
    setPublishOpen(true);
  };

  const handleMoveChapter = async (chapterId: string, delta: -1 | 1) => {
    const idx = items.findIndex((i) => i.id === chapterId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const a = reordered[idx];
    const b = reordered[targetIdx];
    const needsFullNormalize =
      reordered.some((c, i) => !Number.isFinite(c.order) || (i > 0 && c.order === reordered[i - 1].order));
    const toTravelUpdate = (c: AdminTravelRecord, order: number) => ({
      slug: c.slug,
      title: c.title,
      regionLabel: c.regionLabel,
      countryLabel: c.countryLabel,
      year: c.year,
      summary: c.summary,
      coverMediaId: c.coverMediaId,
      coverPublicUrl: c.coverPublicUrl,
      featured: c.featured,
      order,
    });
    setBusy(true);
    try {
      if (needsFullNormalize) {
        await Promise.all(
          reordered.map((c, order) => {
            if (c.order === order) return Promise.resolve();
            return updateTravel(c.id, toTravelUpdate(c, order));
          })
        );
      } else {
        const orderA = b.order;
        const orderB = a.order;
        await Promise.all([
          updateTravel(a.id, toTravelUpdate(a, orderA)),
          updateTravel(b.id, toTravelUpdate(b, orderB)),
        ]);
      }
      await load(selectedId);
      setNotice({ kind: 'success', message: 'Chapter order updated.' });
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Reorder failed.' });
    } finally {
      setBusy(false);
    }
  };

  const selectBlockPreset = (type: AdminTravelBlockRecord['type']) => {
    setBlockType(type);
    requestAnimationFrame(() => {
      if (type === 'image' || type === 'gallery') {
        blockMediaInputRef.current?.focus();
      } else {
        blockContentRef.current?.focus();
      }
    });
  };

  const selectedBlockMediaIds = useMemo(
    () =>
      blockMediaIds
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    [blockMediaIds]
  );

  const toggleBlockMediaId = (id: string) => {
    if (blockType === 'image') {
      setBlockMediaIds(selectedBlockMediaIds[0] === id ? '' : id);
      return;
    }
    const exists = selectedBlockMediaIds.includes(id);
    const next = exists
      ? selectedBlockMediaIds.filter((x) => x !== id)
      : [...selectedBlockMediaIds, id];
    setBlockMediaIds(next.join(', '));
  };

  const resetBlockForm = () => {
    setEditingBlockId(null);
    setBlockType('prose');
    setBlockContent('');
    setBlockCaption('');
    setBlockMediaIds('');
  };

  const startEditBlock = (block: AdminTravelBlockRecord) => {
    setEditingBlockId(block.id);
    setBlockType(block.type);
    setBlockContent(block.content ?? '');
    setBlockCaption(block.caption ?? '');
    setBlockMediaIds((block.mediaIds ?? []).join(', '));
    requestAnimationFrame(() => {
      blockFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (block.type === 'image' || block.type === 'gallery') {
        blockMediaInputRef.current?.focus();
      } else {
        blockContentRef.current?.focus();
      }
    });
  };

  const handleSaveBlock = async () => {
    if (!user || !selectedId) return;
    const existing = editingBlockId ? blocks.find((x) => x.id === editingBlockId) : null;
    setBusy(true);
    try {
      const mediaIds = blockMediaIds
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      await saveTravelBlock(user.uid, selectedId, editingBlockId, {
        order: existing ? existing.order : blocks.length * 10,
        type: blockType,
        content: blockContent,
        caption: blockCaption.trim() || null,
        mediaIds,
      });
      resetBlockForm();
      setBlocks(await listTravelBlocks(selectedId));
      setNotice({ kind: 'success', message: existing ? 'Block updated.' : 'Block added.' });
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : existing ? 'Failed to update block.' : 'Failed to add block.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveBlock = async (index: number, delta: -1 | 1) => {
    if (!user || !selectedId) return;
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const a = blocks[index];
    const b = blocks[target];
    setBusy(true);
    try {
      await Promise.all([
        saveTravelBlock(user.uid, selectedId, a.id, {
          order: target * 10,
          type: a.type,
          content: a.content,
          caption: a.caption,
          mediaIds: a.mediaIds,
        }),
        saveTravelBlock(user.uid, selectedId, b.id, {
          order: index * 10,
          type: b.type,
          content: b.content,
          caption: b.caption,
          mediaIds: b.mediaIds,
        }),
      ]);
      setBlocks(await listTravelBlocks(selectedId));
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Reorder failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveBlock = async (blockId: string) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await deleteTravelBlock(selectedId, blockId);
      if (editingBlockId === blockId) resetBlockForm();
      setBlocks(await listTravelBlocks(selectedId));
      setNotice({ kind: 'success', message: 'Block deleted.' });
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
      await setRecordVisibility('travels', selectedId, next);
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
      await softDeleteRecord(user.uid, 'travels', selectedId);
      setTrashOpen(false);
      startNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Travel chapter moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading travel chapters" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load travels" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Travels"
        title="Travel Chapters & Blocks"
        description="Build destination chapters from ordered story blocks using coarse region labels only."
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
            <span>New Chapter</span>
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
                placeholder="Search chapter..."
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
              <li className="p-5 text-xs text-[var(--text-muted)]">No chapters yet.</li>
            ) : (
              filtered.map((item) => {
                const fullIdx = items.findIndex((i) => i.id === item.id);
                return (
                  <li key={item.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        requestSwitch(() => {
                          void selectItem(item);
                          setMobileEditorOpen(true);
                          scrollAdminPanelToTop();
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          requestSwitch(() => {
                            void selectItem(item);
                            setMobileEditorOpen(true);
                            scrollAdminPanelToTop();
                          });
                        }
                      }}
                      className={`w-full text-left p-4 space-y-1.5 cursor-pointer transition-colors ${
                        selectedId === item.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <VisibilityLabel visibility={item.visibility} />
                          <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                            #{item.order}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Move ${item.title} up`}
                            title="Move up"
                            disabled={busy || fullIdx <= 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveChapter(item.id, -1);
                            }}
                            className="p-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-25 cursor-pointer transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.title} down`}
                            title="Move down"
                            disabled={busy || fullIdx < 0 || fullIdx >= items.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveChapter(item.id, 1);
                            }}
                            className="p-1 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-25 cursor-pointer transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums pl-1">
                            {item.year}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-[var(--text)] truncate">{item.title}</p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        {[item.regionLabel, item.countryLabel].filter(Boolean).join(', ') || formatAdminDate(item.updatedAtIso)}
                      </p>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-8`}>
          <AdminBackToListButton label="Back to Travels" onClick={() => setMobileEditorOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <VisibilityLabel visibility={selected?.visibility ?? 'draft'} />
              <UnsavedIndicator dirty={dirty} saving={busy} />
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {wordCount} words · {readTimeLabel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EditorialButton size="sm" disabled={busy || !form.title.trim() || !coarseOk} onClick={() => void handleSave()}>
                {selectedId ? 'Save Changes' : 'Save Draft'}
              </EditorialButton>
              {(!selected || selected.visibility !== 'published') && (
                <EditorialButton
                  variant="secondary"
                  size="sm"
                  disabled={busy || !form.title.trim() || !coarseOk}
                  onClick={() => void handleSaveAndPublish()}
                >
                  {dirty || !selectedId ? 'Save & Publish' : 'Publish…'}
                </EditorialButton>
              )}
              {selected && selected.visibility === 'published' && (
                <>
                  <a
                    href={`/travels/${encodeURIComponent(selected.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <AdminField label="Chapter Title">
                <input
                  type="text"
                  maxLength={180}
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
              <div className="grid grid-cols-3 gap-4">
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
                <AdminField label="Year">
                  <input
                    type="text"
                    maxLength={10}
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <AdminField label="Order" hint="0 first">
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={1}
                    value={form.order}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        order: e.target.value === '' ? 0 : Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))),
                      })
                    }
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs tabular-nums`}
                  />
                </AdminField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <AdminField label="Region (Coarse)" error={!isSafeCoarseLocationLabel(form.regionLabel) ? 'No coordinates' : undefined}>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.regionLabel}
                    onChange={(e) => setForm({ ...form, regionLabel: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
                <AdminField label="Country" error={!isSafeCoarseLocationLabel(form.countryLabel) ? 'No coordinates' : undefined}>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.countryLabel}
                    onChange={(e) => setForm({ ...form, countryLabel: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                  />
                </AdminField>
              </div>
              <AdminField label="Summary">
                <textarea
                  rows={3}
                  maxLength={800}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className={ADMIN_TEXTAREA_CLASS}
                />
              </AdminField>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
                <span>Highlight on Homepage</span>
              </label>
              <PublishedCoverPicker
                media={media}
                mediaId={form.coverMediaId}
                publicUrl={form.coverPublicUrl}
                defaultSeries="Travels"
                onMediaUploaded={(record) => setMedia((prev) => [record, ...prev])}
                onChange={(coverMediaId, coverPublicUrl) =>
                  setForm({ ...form, coverMediaId, coverPublicUrl })
                }
              />
              <ScheduleReadyNotice />
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
              <p className="font-mono text-[11px] tracking-[0.06em] text-[var(--text-muted)]">
                Chapter Preview · {readTimeLabel}
              </p>
              {form.coverPublicUrl && (
                <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
                  <img
                    src={form.coverPublicUrl}
                    alt={form.title || 'Chapter cover'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_20%]"
                  />
                </div>
              )}
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                {[form.regionLabel, form.countryLabel, form.year].filter(Boolean).join(' · ') || 'Coarse metadata'}
              </p>
              <h3 className="font-display text-3xl font-medium text-[var(--text)]">
                {form.title || 'Untitled chapter'}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{form.summary}</p>
              {blocks.length > 0 && (
                <div className="border-t border-[var(--border)] pt-4 space-y-4">
                  {blocks.map((b) => {
                    const blockAssets =
                      b.type === 'image' || b.type === 'gallery'
                        ? b.mediaIds
                            .map((id) => media.find((m) => m.id === id))
                            .filter((m): m is AdminMediaRecord => Boolean(m))
                        : [];
                    return (
                      <div key={b.id} className="space-y-1.5">
                        <p className="font-mono text-[10px] uppercase text-[var(--accent)]">{b.type}</p>
                        {b.type === 'prose' ? (
                          <SafeMarkdown content={b.content} className="!text-xs" />
                        ) : b.type === 'quote' ? (
                          <blockquote className="pl-3 italic font-display text-lg text-[var(--text)] leading-snug border-l border-[var(--border-strong)]">
                            “{b.content}”
                          </blockquote>
                        ) : b.type === 'note' ? (
                          <p className="p-3 bg-[var(--bg)] border border-[var(--border)] font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {b.content}
                          </p>
                        ) : blockAssets.length > 0 ? (
                          <div className={`grid gap-2 ${b.type === 'gallery' && blockAssets.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {blockAssets.map((asset) => (
                              <img
                                key={asset.id}
                                src={asset.publicUrl || asset.secure_url || ''}
                                alt={asset.altText || b.caption || 'Travel block preview'}
                                referrerPolicy="no-referrer"
                                className="w-full aspect-[4/3] object-cover border border-[var(--border)] bg-[var(--bg)]"
                              />
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[var(--text-secondary)] font-mono">
                            {b.content || b.mediaIds.join(', ')}
                          </p>
                        )}
                        {b.caption && (
                          <p className="font-mono text-[10px] text-[var(--text-muted)]">{b.caption}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Ordered blocks subcollection manager */}
          {selectedId && (
            <section className="border-t border-[var(--border)] pt-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-[var(--text)]">
                Ordered Story Blocks ({blocks.length})
              </h2>

              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden">
                {blocks.length === 0 ? (
                  <p className="p-5 text-xs text-[var(--text-muted)]">No blocks yet. Add prose, images, quotes, or field notes below.</p>
                ) : (
                  blocks.map((b, idx) => (
                    <div
                      key={b.id}
                      className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                        editingBlockId === b.id
                          ? 'bg-[var(--surface)] ring-1 ring-inset ring-[var(--accent)]/40'
                          : ''
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="font-mono text-[10px] uppercase text-[var(--accent)]">
                          {String(idx + 1).padStart(2, '0')} · {b.type}
                          {editingBlockId === b.id ? ' · editing' : ''}
                        </p>
                        <p className="text-sm text-[var(--text)] truncate">
                          {b.content || b.mediaIds.join(', ') || '(empty)'}
                        </p>
                        {b.caption && (
                          <p className="text-xs text-[var(--text-muted)]">{b.caption}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Move block up"
                          title="Move up"
                          disabled={busy || idx === 0}
                          onClick={() => void handleMoveBlock(idx, -1)}
                          className="p-2 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer transition-colors"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move block down"
                          title="Move down"
                          disabled={busy || idx === blocks.length - 1}
                          onClick={() => void handleMoveBlock(idx, 1)}
                          className="p-2 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer transition-colors"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Edit block"
                          title="Edit block"
                          disabled={busy}
                          onClick={() => startEditBlock(b)}
                          className={`p-2 cursor-pointer transition-colors ${
                            editingBlockId === b.id
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete block"
                          title="Delete block"
                          disabled={busy}
                          onClick={() => void handleRemoveBlock(b.id)}
                          className="p-2 text-[var(--text-muted)] hover:text-red-400 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div
                ref={blockFormRef}
                className={`rounded-xl border p-5 space-y-4 transition-colors ${
                  editingBlockId
                    ? 'border-[var(--accent)]/50 bg-[var(--surface)]/60'
                    : 'border-[var(--border)] bg-[var(--bg-subtle)]/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <p className="text-xs font-medium text-[var(--text)]">
                      {editingBlockId
                        ? `Edit Block #${String(blocks.findIndex((b) => b.id === editingBlockId) + 1).padStart(2, '0')}`
                        : 'Add Block'}
                    </p>
                    {editingBlockId && (
                      <button
                        type="button"
                        onClick={resetBlockForm}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel edit</span>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { type: 'prose', label: 'Paragraph' },
                        { type: 'quote', label: 'Quote' },
                        { type: 'note', label: 'Field Note' },
                        { type: 'image', label: 'Photo' },
                        { type: 'gallery', label: 'Gallery' },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.type}
                        type="button"
                        onClick={() => selectBlockPreset(preset.type)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          blockType === preset.type
                            ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {editingBlockId ? preset.label : `+ ${preset.label}`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AdminField label="Type">
                    <select
                      value={blockType}
                      onChange={(e) => setBlockType(e.target.value as AdminTravelBlockRecord['type'])}
                      className={ADMIN_SELECT_CLASS}
                    >
                      <option value="prose">Prose (Markdown)</option>
                      <option value="quote">Quote</option>
                      <option value="note">Field Note</option>
                      <option value="image">Single Image</option>
                      <option value="gallery">Image Gallery</option>
                    </select>
                  </AdminField>
                  <AdminField label="Caption (optional)">
                    <input
                      type="text"
                      maxLength={400}
                      value={blockCaption}
                      onChange={(e) => setBlockCaption(e.target.value)}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </AdminField>
                </div>

                {blockType === 'image' || blockType === 'gallery' ? (
                  <div className="space-y-3">
                    <AdminField
                      label="Published Media IDs"
                      hint={blockType === 'image' ? 'Click one photo below or paste ID' : 'Click photos below to toggle selection'}
                    >
                      <input
                        ref={blockMediaInputRef}
                        type="text"
                        value={blockMediaIds}
                        onChange={(e) => setBlockMediaIds(e.target.value)}
                        className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                        placeholder={publishedImages[0]?.id ?? 'media-id-1, media-id-2'}
                      />
                    </AdminField>
                    {publishedImages.length > 0 && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto subtle-scrollbar p-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                        {publishedImages.map((img) => {
                          const isPicked = selectedBlockMediaIds.includes(img.id);
                          const thumb = img.publicUrl || img.secure_url || '';
                          return (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => toggleBlockMediaId(img.id)}
                              title={img.title || img.id}
                              className={`relative aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                isPicked
                                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                                  : 'border-transparent hover:border-[var(--border-strong)] opacity-80 hover:opacity-100'
                              }`}
                            >
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={img.altText || img.title || 'Media asset'}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-[9px] font-mono text-[var(--text-muted)] p-1 block truncate">
                                  {img.title || img.id}
                                </span>
                              )}
                              {isPicked && (
                                <span className="absolute top-1 right-1 bg-[var(--accent)] text-[var(--accent-contrast)] font-mono text-[9px] px-1 leading-tight">
                                  {selectedBlockMediaIds.indexOf(img.id) + 1}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <AdminField label="Content">
                    <textarea
                      ref={blockContentRef}
                      rows={4}
                      maxLength={15000}
                      value={blockContent}
                      onChange={(e) => setBlockContent(e.target.value)}
                      className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs`}
                    />
                  </AdminField>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <EditorialButton
                    size="sm"
                    variant={editingBlockId ? 'primary' : 'secondary'}
                    disabled={busy}
                    onClick={() => void handleSaveBlock()}
                  >
                    {editingBlockId ? (
                      <>
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Update Block</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Block</span>
                      </>
                    )}
                  </EditorialButton>
                  {editingBlockId && (
                    <EditorialButton size="sm" variant="ghost" disabled={busy} onClick={resetBlockForm}>
                      Cancel
                    </EditorialButton>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish travel chapter?"
        description="This chapter and its ordered blocks will appear live on /travels. Confirm that only coarse region names are shown."
        confirmLabel="Publish chapter"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
        preview={
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            {form.title} · {[form.regionLabel, form.countryLabel, form.year].filter(Boolean).join(', ')}
          </p>
        }
      />

      <ConfirmDialog
        open={trashOpen}
        title="Move travel chapter to Trash?"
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
        description="You have unsaved edits in the current travel chapter. Switching now will discard them."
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
