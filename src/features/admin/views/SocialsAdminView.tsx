import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { createSocial, deleteSocial, listSocials, updateSocial } from '@/lib/adminRepository';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { OfficialMediaEmbed } from '@/components/OfficialMediaEmbed';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
} from '../components/AdminPrimitives';
import type { AdminSocialRecord } from '@/types/admin';

interface SocialForm {
  platformKey: string;
  displayName: string;
  handle: string;
  profileUrl: string;
  category: string;
  order: number;
  isVisible: boolean;
  integrationMode: AdminSocialRecord['integrationMode'];
  embedId: string;
  note: string;
}

const EMPTY: SocialForm = {
  platformKey: 'instagram',
  displayName: '',
  handle: '',
  profileUrl: 'https://',
  category: 'Directory',
  order: 0,
  isVisible: false,
  integrationMode: 'link_only',
  embedId: '',
  note: '',
};

export function SocialsAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminSocialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<SocialForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const list = await listSocials();
      setItems(list);
      if (keepId) {
        const found = list.find((x) => x.id === keepId);
        if (found) selectItem(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load social links.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const selectItem = (item: AdminSocialRecord) => {
    const next: SocialForm = {
      platformKey: item.platformKey,
      displayName: item.displayName,
      handle: item.handle,
      profileUrl: item.profileUrl,
      category: item.category,
      order: item.order,
      isVisible: item.isVisible,
      integrationMode: item.integrationMode,
      embedId: item.embedId ?? '',
      note: item.note ?? '',
    };
    setSelectedId(item.id);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const startNew = () => {
    const next = { ...EMPTY, order: items.length * 10 };
    setSelectedId(null);
    setForm(next);
    setSavedSnap(JSON.stringify(next));
  };

  const dirty = JSON.stringify(form) !== savedSnap;

  const handleSave = async () => {
    if (!user) return;
    setBusy(true);
    try {
      if (selectedId) {
        await updateSocial(selectedId, {
          ...form,
          embedId: form.embedId.trim() || null,
          note: form.note.trim() || null,
        });
        setNotice({ kind: 'success', message: 'Social link updated.' });
        await load(selectedId);
      } else {
        // Firestore rules require isVisible: false on create (privacy-first default).
        const id = await createSocial(user.uid, {
          platformKey: form.platformKey,
          displayName: form.displayName,
          handle: form.handle,
          profileUrl: form.profileUrl,
          category: form.category,
          order: form.order,
          integrationMode: form.integrationMode,
          embedId: form.embedId.trim() || null,
          note: form.note.trim() || null,
        });
        setNotice({
          kind: 'success',
          message: 'Profile added as Hidden. Toggle Visible and Save to show it publicly.',
        });
        await load(id);
      }
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await deleteSocial(selectedId);
      setDeleteOpen(false);
      startNew();
      setNotice({ kind: 'success', message: 'Social link removed.' });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading socials directory" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load socials" description={error} onRetry={() => void load()} />;

  const previewProvider =
    form.integrationMode === 'official_embed' && form.platformKey === 'youtube'
      ? 'youtube'
      : form.integrationMode === 'official_embed' && form.platformKey === 'spotify'
        ? 'spotify'
        : 'none';

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Socials"
        title="Extensible Social Directory"
        description="Add Instagram, YouTube, Spotify, X, Facebook, TikTok, or any future platform. New profiles always begin hidden."
        actions={
          <EditorialButton size="sm" onClick={startNew}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Profile</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <ul className="xl:col-span-4 divide-y divide-[var(--border)] border border-[var(--border)] bg-[var(--bg-subtle)]">
          {items.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No social profiles yet.</li>
          ) : (
            items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => selectItem(item)}
                  className={`w-full text-left p-4 space-y-1 cursor-pointer transition-colors ${
                    selectedId === item.id ? 'bg-[var(--surface)]' : 'hover:bg-[var(--surface)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <VisibilityLabel visibility={item.isVisible ? 'visible' : 'hidden'} />
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {item.platformKey}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{item.displayName}</p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">{item.handle || item.profileUrl}</p>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="xl:col-span-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <VisibilityLabel visibility={form.isVisible && selectedId ? 'visible' : 'hidden'} />
              <UnsavedIndicator dirty={dirty} />
            </div>
            <div className="flex items-center gap-2">
              <EditorialButton size="sm" disabled={busy || !form.displayName.trim()} onClick={() => void handleSave()}>
                {selectedId ? 'Save Changes' : 'Add Hidden Profile'}
              </EditorialButton>
              {selectedId && (
                <EditorialButton variant="ghost" size="sm" disabled={busy} onClick={() => setDeleteOpen(true)} className="hover:!text-red-400">
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </EditorialButton>
              )}
            </div>
          </div>

          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminField label="Platform Key" hint="e.g., instagram, youtube, custom">
                <input
                  type="text"
                  maxLength={40}
                  value={form.platformKey}
                  onChange={(e) => setForm({ ...form, platformKey: e.target.value })}
                  className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                />
              </AdminField>
              <AdminField label="Display Name">
                <input
                  type="text"
                  maxLength={80}
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminField label="Handle">
                <input
                  type="text"
                  maxLength={120}
                  value={form.handle}
                  onChange={(e) => setForm({ ...form, handle: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="@handle"
                />
              </AdminField>
              <AdminField label="Category">
                <input
                  type="text"
                  maxLength={60}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminField>
            </div>
            <AdminField label="Profile URL" hint="https:// required">
              <input
                type="url"
                value={form.profileUrl}
                onChange={(e) => setForm({ ...form, profileUrl: e.target.value })}
                className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
              />
            </AdminField>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <AdminField label="Integration Mode">
                <select
                  value={form.integrationMode}
                  onChange={(e) =>
                    setForm({ ...form, integrationMode: e.target.value as SocialForm['integrationMode'] })
                  }
                  className={ADMIN_SELECT_CLASS}
                >
                  <option value="link_only">Link only</option>
                  <option value="official_embed">Official embed</option>
                  <option value="verified_api">Verified API</option>
                </select>
              </AdminField>
              <AdminField label="Embed ID (optional)">
                <input
                  type="text"
                  value={form.embedId}
                  onChange={(e) => setForm({ ...form, embedId: e.target.value })}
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
            <AdminField label="Short Note (optional)">
              <textarea
                rows={2}
                maxLength={280}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={ADMIN_TEXTAREA_CLASS}
              />
            </AdminField>

            {selectedId ? (
              <label className="inline-flex items-center gap-2 text-sm text-[var(--text)] cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={form.isVisible}
                  onChange={(e) => setForm({ ...form, isVisible: e.target.checked })}
                  className="accent-[var(--accent)] w-4 h-4"
                />
                <span>Visible on public /socials & footer</span>
              </label>
            ) : (
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                New profiles are always saved hidden first (enforced by security rules). Enable visibility after saving.
              </p>
            )}

            {previewProvider !== 'none' && form.embedId && (
              <div className="pt-4">
                <OfficialMediaEmbed
                  provider={previewProvider}
                  embedId={form.embedId}
                  title={`${form.displayName || 'Social'} preview`}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete social profile?"
        description="This permanently removes the link from your directory."
        confirmLabel="Delete profile"
        variant="danger"
        busy={busy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
