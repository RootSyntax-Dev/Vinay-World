import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  createCultureItem,
  listCultureItems,
  setRecordVisibility,
  softDeleteRecord,
  updateCultureItem,
} from '@/lib/adminRepository';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { OfficialMediaEmbed } from '@/components/OfficialMediaEmbed';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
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
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { useKeyboardSave } from '../hooks/useKeyboardSave';
import type { AdminCultureRecord, Visibility } from '@/types/admin';

interface CultureForm {
  type: AdminCultureRecord['type'];
  title: string;
  creator: string;
  year: string;
  reflection: string;
  externalUrl: string;
  embedProvider: AdminCultureRecord['embedProvider'];
  embedId: string;
  inRotation: boolean;
}

const EMPTY: CultureForm = {
  type: 'music',
  title: '',
  creator: '',
  year: String(new Date().getUTCFullYear()),
  reflection: '',
  externalUrl: '',
  embedProvider: 'none',
  embedId: '',
  inRotation: false,
};

export function CultureAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminCultureRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<CultureForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const list = (await listCultureItems()).filter((i) => i.status === 'active');
      setItems(list);
      if (keepId) {
        const found = list.find((x) => x.id === keepId);
        if (found) selectItem(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load culture archive.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectItem = (item: AdminCultureRecord) => {
    const next: CultureForm = {
      type: item.type,
      title: item.title,
      creator: item.creator,
      year: item.year,
      reflection: item.reflection,
      externalUrl: item.externalUrl ?? '',
      embedProvider: item.embedProvider,
      embedId: item.embedId ?? '',
      inRotation: item.inRotation,
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const startNew = () => {
    setSelectedId(null);
    setForm(EMPTY);
    setSavedSnap(JSON.stringify(EMPTY));
  };

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const dirty = JSON.stringify(form) !== savedSnap;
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
        return !q || i.title.toLowerCase().includes(q) || i.creator.toLowerCase().includes(q);
      }),
    [items, search]
  );

  const handleSave = async (): Promise<string | null> => {
    if (!user) return null;
    setBusy(true);
    try {
      const payload = {
        ...form,
        externalUrl: form.externalUrl.trim() || null,
        embedId: form.embedProvider === 'none' ? null : form.embedId.trim() || null,
      };
      if (selectedId) {
        await updateCultureItem(selectedId, payload);
        setNotice({ kind: 'success', message: 'Saved changes' });
        await load(selectedId);
        return selectedId;
      } else {
        const id = await createCultureItem(user.uid, payload);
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

  useKeyboardSave(() => {
    void handleSave();
  }, !busy && Boolean(form.title.trim()));

  const handleSaveAndPublish = async () => {
    if (dirty || !selectedId) {
      const savedId = await handleSave();
      if (!savedId) return;
    }
    setPublishOpen(true);
  };

  const handleVisibility = async (next: Visibility) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await setRecordVisibility('culture', selectedId, next);
      setPublishOpen(false);
      setNotice({ kind: 'success', message: `Moved to ${next}.` });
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
      await softDeleteRecord(user.uid, 'culture', selectedId);
      setTrashOpen(false);
      startNew();
      setMobileEditorOpen(false);
      setNotice({ kind: 'success', message: 'Moved to Trash.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading culture log" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load culture" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Culture"
        title="Music, Film, Books & Embeds"
        description="Curate personal recommendations and official YouTube or Spotify embeds."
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
            <span>New Item</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 space-y-4`}>
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or creator..."
              className={`${ADMIN_INPUT_CLASS} pl-9`}
            />
          </div>
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar">
            {filtered.length === 0 ? (
              <li className="p-5 text-xs text-[var(--text-muted)]">No culture entries yet.</li>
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
                    className={`w-full text-left p-4 space-y-1 cursor-pointer transition-colors ${
                      selectedId === item.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <VisibilityLabel visibility={item.visibility} />
                      <span className="font-mono text-[11px] capitalize text-[var(--text-muted)]">
                        {item.type}{item.inRotation ? ' · Rotation' : ''}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[var(--text)] truncate">{item.title}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{item.creator}</p>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-6`}>
          <AdminBackToListButton label="Back to Culture" onClick={() => setMobileEditorOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <VisibilityLabel visibility={selected?.visibility ?? 'draft'} />
              <UnsavedIndicator dirty={dirty} saving={busy} />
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
                <EditorialButton variant="secondary" size="sm" disabled={busy} onClick={() => void handleVisibility('draft')}>
                  Unpublish
                </EditorialButton>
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
              <div className="grid grid-cols-2 gap-4">
                <AdminField label="Medium">
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as CultureForm['type'] })}
                    className={ADMIN_SELECT_CLASS}
                  >
                    <option value="music">Music</option>
                    <option value="playlist">Playlist</option>
                    <option value="film">Film</option>
                    <option value="series">Series</option>
                    <option value="book">Book</option>
                    <option value="game">Game</option>
                  </select>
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
              </div>
              <AdminField label="Title">
                <input
                  type="text"
                  maxLength={180}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Creator / Artist / Director">
                <input
                  type="text"
                  maxLength={120}
                  value={form.creator}
                  onChange={(e) => setForm({ ...form, creator: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
              <AdminField label="Personal Reflection">
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={form.reflection}
                  onChange={(e) => setForm({ ...form, reflection: e.target.value })}
                  className={ADMIN_TEXTAREA_CLASS}
                />
              </AdminField>
              <AdminField label="External URL (optional)" hint="https:// only">
                <input
                  type="url"
                  value={form.externalUrl}
                  onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                  className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  placeholder="https://..."
                />
              </AdminField>
              <div className="grid grid-cols-2 gap-4">
                <AdminField label="Embed Provider">
                  <select
                    value={form.embedProvider}
                    onChange={(e) =>
                      setForm({ ...form, embedProvider: e.target.value as CultureForm['embedProvider'] })
                    }
                    className={ADMIN_SELECT_CLASS}
                  >
                    <option value="none">None</option>
                    <option value="youtube">YouTube</option>
                    <option value="spotify">Spotify</option>
                  </select>
                </AdminField>
                <AdminField
                  label="Embed ID"
                  hint={form.embedProvider === 'spotify' ? 'track/...' : '11-char ID'}
                >
                  <input
                    type="text"
                    disabled={form.embedProvider === 'none'}
                    value={form.embedId}
                    onChange={(e) => setForm({ ...form, embedId: e.target.value })}
                    className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  />
                </AdminField>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.inRotation}
                  onChange={(e) => setForm({ ...form, inRotation: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
                <span>Spotlight in Rotation</span>
              </label>
              <ScheduleReadyNotice />
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
              <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
                Live preview
              </p>
              <h3 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)]">
                {form.title || 'Untitled item'}
              </h3>
              <p className="font-mono text-[11px] capitalize text-[var(--text-muted)]">
                {[form.type, form.creator, form.year].filter(Boolean).join(' · ')}
              </p>
              {form.reflection && (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {form.reflection}
                </p>
              )}
              <OfficialMediaEmbed
                provider={form.embedProvider}
                embedId={form.embedId}
                title={form.title || 'Embed preview'}
              />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={publishOpen}
        title="Publish culture entry?"
        description="This recommendation will become visible on /culture."
        confirmLabel="Publish now"
        busy={busy}
        onCancel={() => setPublishOpen(false)}
        onConfirm={() => void handleVisibility('published')}
      />
      <ConfirmDialog
        open={trashOpen}
        title="Move culture item to Trash?"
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
        description="You have unsaved edits in the current culture entry. Switching now will discard them."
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
