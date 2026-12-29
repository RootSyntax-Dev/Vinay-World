import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { createSocial, deleteSocial, listSocials, updateSocial } from '@/lib/adminRepository';
import {
  fetchSocialProxyStatus,
  parseOfficialEmbed,
  SOCIAL_PLATFORM_PRESETS,
  type SocialProxyStatus,
} from '@/lib/socialEmbeds';
import { isValidHttpsUrl } from '@/lib/validators';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  OfficialMediaEmbed,
  VerifiedSocialMetadataCard,
} from '@/components/OfficialMediaEmbed';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminBackToListButton,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  ToastBanner,
  UnsavedIndicator,
  VisibilityLabel,
  scrollAdminPanelToTop,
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
  category: 'Visual & Social',
  order: 0,
  isVisible: false,
  integrationMode: 'link_only',
  embedId: '',
  note: '',
};

export function SocialsAdminView() {
  const { user } = useAuth();
  const [items, setItems] = useState<AdminSocialRecord[]>([]);
  const [proxyStatus, setProxyStatus] = useState<SocialProxyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [form, setForm] = useState<SocialForm>(EMPTY);
  const [savedSnap, setSavedSnap] = useState(JSON.stringify(EMPTY));
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async (keepId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [list, status] = await Promise.all([listSocials(), fetchSocialProxyStatus()]);
      setItems(list);
      setProxyStatus(status);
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

  const applyPreset = (preset: (typeof SOCIAL_PLATFORM_PRESETS)[number]) => {
    setForm((prev) => ({
      ...prev,
      platformKey: preset.key,
      displayName: prev.displayName || (preset.key === 'custom' ? '' : preset.displayName),
      category: preset.category,
      profileUrl:
        prev.profileUrl === 'https://' || !prev.profileUrl
          ? preset.placeholderUrl
          : prev.profileUrl,
      integrationMode: preset.supportsEmbed ? prev.integrationMode : 'link_only',
      embedId: preset.supportsEmbed ? prev.embedId : '',
    }));
  };

  const dirty = JSON.stringify(form) !== savedSnap;
  const urlValid = isValidHttpsUrl(form.profileUrl.trim());
  const embedProvider: 'youtube' | 'spotify' | 'none' =
    form.platformKey.toLowerCase() === 'youtube'
      ? 'youtube'
      : form.platformKey.toLowerCase() === 'spotify'
        ? 'spotify'
        : 'none';
  const parsedEmbed =
    form.integrationMode !== 'link_only' && embedProvider !== 'none'
      ? parseOfficialEmbed(embedProvider, form.embedId)
      : null;

  const handleSave = async () => {
    if (!user) return;
    if (!urlValid) {
      setNotice({ kind: 'error', message: 'Profile URL must be a valid https:// address.' });
      return;
    }
    if (form.integrationMode !== 'link_only' && embedProvider !== 'none' && form.embedId.trim() && !parsedEmbed) {
      setNotice({
        kind: 'error',
        message: 'Embed ID or URL is invalid for this platform. Paste a valid official URL or ID.',
      });
      return;
    }

    setBusy(true);
    try {
      const normalizedEmbedId =
        form.integrationMode === 'link_only'
          ? null
          : parsedEmbed?.canonicalEmbedId ?? (form.embedId.trim() || null);

      if (selectedId) {
        await updateSocial(selectedId, {
          ...form,
          embedId: normalizedEmbedId,
          note: form.note.trim() || null,
        });
        setNotice({ kind: 'success', message: 'Social profile updated.' });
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
          embedId: normalizedEmbedId,
          note: form.note.trim() || null,
        });
        setNotice({
          kind: 'success',
          message: 'Profile added as Hidden. Enable visibility and save to display it publicly.',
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
      setMobileEditorOpen(false);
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

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Socials & Integrations"
        title="Directory & Official Embeds"
        description="Manage YouTube, Spotify, Instagram, Facebook, X, TikTok, or any custom platform. Lower Order numbers appear first as featured links."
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
            <span>New Profile</span>
          </EditorialButton>
        }
      />

      {/* Server-side API connector availability */}
      {proxyStatus && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-4 text-xs font-mono">
          <div>
            <p className="text-[var(--text-muted)] text-[11px]">Official Embeds</p>
            <p className="text-[var(--accent)] mt-0.5">Always enabled (no API key)</p>
          </div>
          <div>
            <p className="text-[var(--text-muted)] text-[11px]">YouTube Data API</p>
            <p className={`mt-0.5 ${proxyStatus.youtubeApiConfigured ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
              {proxyStatus.youtubeApiConfigured ? 'Configured server-side' : 'Optional — not configured'}
            </p>
          </div>
          <div>
            <p className="text-[var(--text-muted)] text-[11px]">Spotify Web API</p>
            <p className={`mt-0.5 ${proxyStatus.spotifyApiConfigured ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
              {proxyStatus.spotifyApiConfigured ? 'Configured server-side' : 'Optional — not configured'}
            </p>
          </div>
        </div>
      )}

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <ul className={`${mobileEditorOpen ? 'hidden lg:block' : 'block'} lg:col-span-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto subtle-scrollbar`}>
          {items.length === 0 ? (
            <li className="p-5 text-xs text-[var(--text-muted)]">No social profiles yet.</li>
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
                    <VisibilityLabel visibility={item.isVisible ? 'visible' : 'hidden'} />
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {item.platformKey} · #{item.order}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--text)] truncate">{item.displayName}</p>
                  <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                    {item.integrationMode === 'link_only' ? 'Link only' : item.integrationMode}
                  </p>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className={`${mobileEditorOpen ? 'block' : 'hidden lg:block'} lg:col-span-8 lg:sticky lg:top-[4.75rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto subtle-scrollbar lg:pr-1 space-y-6`}>
          <AdminBackToListButton label="Back to Socials" onClick={() => setMobileEditorOpen(false)} />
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

          {/* Quick platform presets */}
          <div className="space-y-2.5">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Platform Presets
            </p>
            <div className="flex flex-wrap gap-2">
              {SOCIAL_PLATFORM_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`rounded-full px-3.5 py-1.5 text-xs border transition-colors cursor-pointer ${
                    form.platformKey === preset.key
                      ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)] font-medium'
                      : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {preset.displayName}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminField label="Platform Key" hint="lowercase">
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
            <AdminField
              label="Profile URL"
              hint="https:// required"
              error={form.profileUrl.length > 8 && !urlValid ? 'Enter a valid https:// URL.' : undefined}
            >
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
                  <option value="link_only">Link only (embed off)</option>
                  <option value="official_embed" disabled={embedProvider === 'none'}>
                    Official embed
                  </option>
                  <option value="verified_api" disabled={embedProvider === 'none'}>
                    Official embed + API card
                  </option>
                </select>
              </AdminField>
              <AdminField
                label="Order (Featured first)"
                hint="0 = top"
              >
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

            {embedProvider !== 'none' && form.integrationMode !== 'link_only' && (
              <AdminField
                label={
                  embedProvider === 'youtube'
                    ? 'YouTube Video / Playlist URL or ID'
                    : 'Spotify Track / Album / Playlist URL or ID'
                }
                hint="Auto-normalized on save"
                error={
                  form.embedId.trim() && !parsedEmbed
                    ? 'Paste a valid official URL or ID.'
                    : undefined
                }
              >
                <input
                  type="text"
                  value={form.embedId}
                  onChange={(e) => setForm({ ...form, embedId: e.target.value })}
                  className={`${ADMIN_INPUT_CLASS} font-mono text-xs`}
                  placeholder={
                    embedProvider === 'youtube'
                      ? 'https://www.youtube.com/playlist?list=PL... or video ID'
                      : 'https://open.spotify.com/playlist/... or playlist/...'
                  }
                />
              </AdminField>
            )}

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
                New profiles are saved hidden first (enforced by security rules). Enable visibility after saving.
              </p>
            )}

            {form.integrationMode !== 'link_only' && embedProvider !== 'none' && form.embedId.trim() && (
              <div className="pt-4 space-y-4">
                {form.integrationMode === 'verified_api' && (
                  <VerifiedSocialMetadataCard provider={embedProvider} embedId={form.embedId} />
                )}
                <OfficialMediaEmbed
                  provider={embedProvider}
                  embedId={form.embedId}
                  title={`${form.displayName || 'Social'} preview`}
                  showMetadataFallback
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
