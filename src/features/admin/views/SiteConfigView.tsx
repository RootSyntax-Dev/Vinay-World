import { useEffect, useState } from 'react';
import { useAuth } from '@/app/AuthContext';
import { getSiteConfigPublic, listMediaAssets, saveSiteConfigPublic } from '@/lib/adminRepository';
import { isSafeCoarseLocationLabel } from '@/lib/validators';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  ADMIN_INPUT_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminField,
  AdminSectionHeader,
  ConfirmDialog,
  ToastBanner,
  UnsavedIndicator,
} from '../components/AdminPrimitives';
import { CoverMediaPicker } from '../components/CoverMediaPicker';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { useKeyboardSave } from '../hooks/useKeyboardSave';
import type { AdminMediaRecord, LocationPrecision } from '@/types/admin';

interface SiteFormState {
  siteTitle: string;
  tagline: string;
  defaultTheme: 'dark' | 'light';
  heroMediaId: string | null;
  heroPublicUrl: string | null;
  featuredRefsText: string;
  listening: string;
  watching: string;
  reading: string;
  mood: string;
  locationVisible: boolean;
  locationPrecision: LocationPrecision;
  locationLabel: string;
}

const DEFAULT_FORM: SiteFormState = {
  siteTitle: 'Vinay.World',
  tagline: '',
  defaultTheme: 'dark',
  heroMediaId: null,
  heroPublicUrl: null,
  featuredRefsText: '',
  listening: '',
  watching: '',
  reading: '',
  mood: '',
  locationVisible: false,
  locationPrecision: 'hidden',
  locationLabel: '',
};

export function SiteConfigView() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exists, setExists] = useState(false);
  const [media, setMedia] = useState<AdminMediaRecord[]>([]);
  const [form, setForm] = useState<SiteFormState>(DEFAULT_FORM);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(DEFAULT_FORM));
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cfg, mediaList] = await Promise.all([
        getSiteConfigPublic(),
        listMediaAssets(),
      ]);
      setMedia(mediaList);
      if (cfg) {
        const matchedHero =
          cfg.heroMediaId
            ? mediaList.find(
                (m) =>
                  m.id === cfg.heroMediaId &&
                  m.status === 'active' &&
                  m.visibility === 'published' &&
                  m.mediaType === 'image'
              )
            : null;
        const resolvedHeroUrl =
          cfg.heroPublicUrl || matchedHero?.publicUrl || matchedHero?.secure_url || null;

        const next: SiteFormState = {
          siteTitle: cfg.siteTitle,
          tagline: cfg.tagline,
          defaultTheme: cfg.defaultTheme,
          heroMediaId: cfg.heroMediaId ?? null,
          heroPublicUrl: resolvedHeroUrl,
          featuredRefsText: cfg.featuredRefs.join('\n'),
          listening: cfg.currently.listening,
          watching: cfg.currently.watching,
          reading: cfg.currently.reading,
          mood: cfg.currently.mood,
          locationVisible: cfg.currently.location.visible,
          locationPrecision: cfg.currently.location.precision,
          locationLabel: cfg.currently.location.label,
        };
        setExists(true);
        setForm(next);
        setSavedSnapshot(JSON.stringify(next));
      } else {
        setExists(false);
        setForm(DEFAULT_FORM);
        setSavedSnapshot(JSON.stringify(DEFAULT_FORM));
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load site configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const dirty = JSON.stringify(form) !== savedSnapshot;
  const locationSafe = isSafeCoarseLocationLabel(form.locationLabel);
  useUnsavedChangesGuard(dirty);

  const handleSave = async () => {
    if (!user) return;
    if (!locationSafe) {
      setNotice({
        kind: 'error',
        message: 'Remove precise GPS coordinates from the location label before saving.',
      });
      return;
    }
    setSaving(true);
    try {
      const featuredRefs = form.featuredRefsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 8);
      await saveSiteConfigPublic(
        user.uid,
        {
          siteTitle: form.siteTitle,
          tagline: form.tagline,
          defaultTheme: form.defaultTheme,
          heroMediaId: form.heroMediaId,
          heroPublicUrl: form.heroPublicUrl,
          featuredRefs,
          currently: {
            listening: form.listening,
            watching: form.watching,
            reading: form.reading,
            mood: form.mood,
            location: {
              visible: form.locationPrecision === 'hidden' ? false : form.locationVisible,
              precision: form.locationPrecision,
              label: form.locationLabel,
            },
          },
        },
        exists
      );
      setExists(true);
      setSavedSnapshot(JSON.stringify(form));
      setConfirmOpen(false);
      setNotice({ kind: 'success', message: 'Homepage & Currently settings updated live.' });
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to save site settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  useKeyboardSave(
    () => {
      void handleSave();
    },
    !saving && locationSafe && dirty
  );

  if (loading) return <EditorialLoadingState label="Loading site settings" rows={2} />;
  if (loadError) {
    return (
      <EditorialErrorState
        title="Unable to load site configuration"
        description={loadError}
        onRetry={() => void load()}
      />
    );
  }

  return (
    <div className="space-y-8">
      <AdminSectionHeader
        eyebrow="Homepage & Currently"
        title="Public Front Page"
        description="Configure your site title, tagline, featured references, and manually entered Currently strip. Live GPS is never collected."
        actions={
          <div className="flex items-center gap-4">
            <UnsavedIndicator dirty={dirty} saving={saving} />
            <EditorialButton
              size="sm"
              disabled={saving || !locationSafe}
              onClick={() => setConfirmOpen(true)}
            >
              Review & Save
            </EditorialButton>
          </div>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        {/* Editor */}
        <div className="xl:col-span-7 space-y-6">
          <div className="space-y-4 border-b border-[var(--border)] pb-6">
            <h2 className="font-display text-2xl font-medium text-[var(--text)]">Identity</h2>
            <AdminField label="Site Title" hint="Max 80 chars">
              <input
                type="text"
                maxLength={80}
                value={form.siteTitle}
                onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
                className={ADMIN_INPUT_CLASS}
              />
            </AdminField>
            <AdminField label="Tagline" hint="Max 280 chars">
              <textarea
                rows={3}
                maxLength={280}
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className={ADMIN_TEXTAREA_CLASS}
                placeholder="Short introduction shown on the homepage hero"
              />
            </AdminField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminField label="Default Theme">
                <select
                  value={form.defaultTheme}
                  onChange={(e) =>
                    setForm({ ...form, defaultTheme: e.target.value === 'light' ? 'light' : 'dark' })
                  }
                  className={ADMIN_SELECT_CLASS}
                >
                  <option value="dark">Obsidian Dark (default)</option>
                  <option value="light">Warm Paper Light</option>
                </select>
              </AdminField>
            </div>
            <CoverMediaPicker
              media={media}
              mediaId={form.heroMediaId}
              publicUrl={form.heroPublicUrl}
              label="Homepage Hero Cover Media"
              hint="Explicit only · never auto-switches"
              emptyLabel="None / Default Minimal Backdrop"
              noneOptionTitle="None / Default Minimal Backdrop"
              noneOptionDescription="Render a clean typographic Paper (light) or Obsidian (dark) hero."
              defaultSeries="Hero"
              showPreview={false}
              onMediaUploaded={(record) => setMedia((prev) => [record, ...prev])}
              onChange={(heroMediaId, heroPublicUrl) =>
                setForm({ ...form, heroMediaId, heroPublicUrl })
              }
            />
            <AdminField
              label="Featured References"
              hint="Up to 8 lines (e.g., travels/my-slug)"
            >
              <textarea
                rows={3}
                value={form.featuredRefsText}
                onChange={(e) => setForm({ ...form, featuredRefsText: e.target.value })}
                className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs`}
                placeholder="travels/coastal-winter&#10;journal/notes-on-light"
              />
            </AdminField>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl font-medium text-[var(--text)]">
              Currently Strip
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminField label="Listening">
                <input
                  type="text"
                  maxLength={160}
                  value={form.listening}
                  onChange={(e) => setForm({ ...form, listening: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Optional album or track"
                />
              </AdminField>
              <AdminField label="Watching">
                <input
                  type="text"
                  maxLength={160}
                  value={form.watching}
                  onChange={(e) => setForm({ ...form, watching: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Optional film or series"
                />
              </AdminField>
              <AdminField label="Reading">
                <input
                  type="text"
                  maxLength={160}
                  value={form.reading}
                  onChange={(e) => setForm({ ...form, reading: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Optional book or essay"
                />
              </AdminField>
              <AdminField label="State / Mood">
                <input
                  type="text"
                  maxLength={100}
                  value={form.mood}
                  onChange={(e) => setForm({ ...form, mood: e.target.value })}
                  className={ADMIN_INPUT_CLASS}
                  placeholder="Optional note"
                />
              </AdminField>
            </div>

            {/* Coarse Location Privacy Controls */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text)]">
                    Manual Coarse Location
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Hidden by default. Raw GPS coordinates are automatically blocked.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-mono text-[var(--text)] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={form.locationPrecision !== 'hidden' && form.locationVisible}
                    disabled={form.locationPrecision === 'hidden'}
                    onChange={(e) => setForm({ ...form, locationVisible: e.target.checked })}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                  <span>Show publicly</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminField label="Precision Level">
                  <select
                    value={form.locationPrecision}
                    onChange={(e) => {
                      const next = e.target.value as LocationPrecision;
                      setForm({
                        ...form,
                        locationPrecision: next,
                        locationVisible: next === 'hidden' ? false : form.locationVisible,
                      });
                    }}
                    className={ADMIN_SELECT_CLASS}
                  >
                    <option value="hidden">Hidden (do not expose)</option>
                    <option value="country">Country only</option>
                    <option value="region">Region / State</option>
                    <option value="city">City level</option>
                    <option value="custom">Custom coarse label</option>
                  </select>
                </AdminField>
                <AdminField
                  label="Public Label"
                  error={!locationSafe ? 'GPS coordinates detected. Use a broad place name.' : undefined}
                >
                  <input
                    type="text"
                    maxLength={80}
                    value={form.locationLabel}
                    onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
                    className={ADMIN_INPUT_CLASS}
                    placeholder="e.g., Northern Coast"
                  />
                </AdminField>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <aside className="xl:col-span-5">
          <div className="xl:sticky xl:top-24 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-5">
            <p className="font-mono text-[11px] tracking-[0.06em] text-[var(--text-muted)]">
              Live Homepage Preview
            </p>
            <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[#f6f4ef] text-[#141413] dark:bg-[#070709] dark:text-[#f3f1ec] min-h-[200px] flex items-end p-6">
              {form.heroPublicUrl && (
                <>
                  <img
                    src={form.heroPublicUrl}
                    alt="Hero preview"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-[50%_25%] opacity-85 dark:opacity-75"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#f6f4ef] via-[#f6f4ef]/80 to-[#f6f4ef]/35 dark:from-[#0a0a0a] dark:via-black/60 dark:to-black/45"
                  />
                </>
              )}
              <div className="relative z-10 space-y-2">
                <p className="font-mono text-[10px] tracking-[0.08em] text-[#4c4841] dark:text-neutral-300">
                  Personal Archive
                  {form.locationVisible && form.locationPrecision !== 'hidden' && form.locationLabel
                    ? ` · ${form.locationLabel}`
                    : ''}
                </p>
                <h3 className="font-display text-4xl font-medium tracking-[-0.03em]">
                  {form.siteTitle || 'Vinay.World'}
                </h3>
                <p className="text-sm leading-relaxed text-[#322f2a] dark:text-neutral-300">
                  {form.tagline || 'Your homepage tagline will appear here.'}
                </p>
              </div>
            </div>
            <p className="font-mono text-[10px] text-[var(--text-muted)]">
              Hero backdrop: {form.heroPublicUrl ? 'Explicitly selected image' : 'Minimal typographic backdrop'}
            </p>

            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <p className="font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
                Currently Strip Preview
              </p>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="font-mono text-[10px] text-[var(--text-muted)]">Listening</dt>
                  <dd className="text-[var(--text)]">{form.listening || '—'}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[var(--text-muted)]">Watching</dt>
                  <dd className="text-[var(--text)]">{form.watching || '—'}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[var(--text-muted)]">Reading</dt>
                  <dd className="text-[var(--text)]">{form.reading || '—'}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[var(--text-muted)]">State</dt>
                  <dd className="text-[var(--text)]">{form.mood || '—'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="font-mono text-[10px] text-[var(--text-muted)]">Location</dt>
                  <dd className="text-[var(--text)]">
                    {form.locationVisible && form.locationPrecision !== 'hidden' && form.locationLabel
                      ? `${form.locationLabel} (${form.locationPrecision})`
                      : 'Hidden from public'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Publish homepage settings?"
        description="These values update your public siteConfig/public document immediately. Verify that no private details or exact locations appear below."
        confirmLabel="Save live settings"
        busy={saving}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleSave()}
        preview={
          <div className="space-y-1.5 text-xs font-mono text-[var(--text-secondary)]">
            <p>Title: {form.siteTitle}</p>
            <p>Theme: {form.defaultTheme}</p>
            <p>Hero Cover: {form.heroMediaId || form.heroPublicUrl ? 'Selected image' : 'Minimal backdrop (none)'}</p>
            <p>
              Location:{' '}
              {form.locationVisible && form.locationPrecision !== 'hidden'
                ? `${form.locationLabel} (${form.locationPrecision})`
                : 'Hidden'}
            </p>
          </div>
        }
      />
    </div>
  );
}
