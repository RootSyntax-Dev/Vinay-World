import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { db, storage } from './firebase';
import { handleFirestoreError, OperationType } from './firebaseErrors';
import {
  isSafeCoarseLocationLabel,
  isValidHttpsUrl,
  isValidId,
  isValidSlug,
  sanitizeTags,
} from './validators';
import { demoteCloudinaryToPrivate, demotePublicToPrivate } from './mediaStorageAdapter';
import type {
  AdminAttentionItem,
  AdminCollectionItemRecord,
  AdminCollectionRecord,
  AdminCultureRecord,
  AdminDashboardSnapshot,
  AdminDeletionJobRecord,
  AdminJournalRecord,
  AdminMediaRecord,
  AdminPostRecord,
  AdminProfileRecord,
  AdminRecentItem,
  AdminSectionSummary,
  AdminSiteConfigPrivate,
  AdminSiteConfigPublic,
  AdminSocialRecord,
  AdminTimelineRecord,
  AdminTrashedItem,
  AdminTravelBlockRecord,
  AdminTravelRecord,
  RecordStatus,
  SoftDeletableCollection,
  Visibility,
} from '@/types/admin';

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asOptString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
}

function asVisibility(value: unknown): Visibility {
  if (value === 'private' || value === 'published') return value;
  return 'draft';
}

function asStatus(value: unknown): RecordStatus {
  return value === 'trashed' ? 'trashed' : 'active';
}

function sortByUpdatedDesc<T extends { updatedAtIso?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.updatedAtIso ? Date.parse(a.updatedAtIso) : 0;
    const tb = b.updatedAtIso ? Date.parse(b.updatedAtIso) : 0;
    return tb - ta;
  });
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
  return cleaned || `entry-${Date.now().toString(36)}`;
}

export function generateDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${rand}`;
}

export function formatAdminDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function daysRemainingInTrash(trashedAtIso?: string): number {
  if (!trashedAtIso) return 30;
  const trashedMs = Date.parse(trashedAtIso);
  if (Number.isNaN(trashedMs)) return 30;
  const elapsedDays = (Date.now() - trashedMs) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(30 - elapsedDays));
}

function assertSlugOrThrow(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  if (!isValidSlug(normalized)) {
    throw new Error('Slug must use lowercase letters, numbers, hyphens, or underscores only.');
  }
  return normalized;
}

function assertOptionalHttps(url: string | null | undefined, label: string): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (!isValidHttpsUrl(trimmed)) {
    throw new Error(`${label} must start with https://`);
  }
  return trimmed;
}

// ---------------------------------------------------------------------------
// Site Config (Public & Private)
// ---------------------------------------------------------------------------
export async function getSiteConfigPublic(): Promise<AdminSiteConfigPublic | null> {
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'public'));
    if (!snap.exists()) return null;
    const d = snap.data();
    const cur = d.currently && typeof d.currently === 'object' ? d.currently : {};
    const loc = cur.location && typeof cur.location === 'object' ? cur.location : {};
    const precision =
      loc.precision === 'country' ||
      loc.precision === 'region' ||
      loc.precision === 'city' ||
      loc.precision === 'custom'
        ? loc.precision
        : 'hidden';
    const rawFeatured = asStringArray(d.featuredRefs);
    const heroMarker = rawFeatured.find((r) => r.startsWith('heroMedia:'));
    const featuredRefs = rawFeatured.filter((r) => !r.startsWith('heroMedia:'));
    const heroMediaId =
      asOptString(d.heroMediaId) ??
      (heroMarker ? heroMarker.slice('heroMedia:'.length).trim() || null : null);
    const heroPublicUrl = asOptString(d.heroPublicUrl);

    return {
      siteTitle: asString(d.siteTitle, 'Vinay.World'),
      tagline: asString(d.tagline),
      defaultTheme: d.defaultTheme === 'light' ? 'light' : 'dark',
      heroMediaId,
      heroPublicUrl,
      featuredRefs,
      currently: {
        listening: asString(cur.listening),
        watching: asString(cur.watching),
        reading: asString(cur.reading),
        mood: asString(cur.mood),
        updatedAtIso: toIso(cur.updatedAt),
        location: {
          visible: loc.visible === true && precision !== 'hidden',
          precision,
          label: asString(loc.label),
        },
      },
      ownerId: asString(d.ownerId),
      updatedAtIso: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteConfig/public');
  }
}

export async function saveSiteConfigPublic(
  ownerUid: string,
  input: Omit<AdminSiteConfigPublic, 'ownerId' | 'updatedAtIso'>,
  exists: boolean
): Promise<void> {
  const title = input.siteTitle.trim();
  if (!title || title.length > 80) throw new Error('Site title must be 1–80 characters.');
  if (input.tagline.length > 280) throw new Error('Tagline must be 280 characters or fewer.');
  if (!isSafeCoarseLocationLabel(input.currently.location.label)) {
    throw new Error('Location label must be coarse text (max 80 chars) without GPS coordinates.');
  }

  const precision = input.currently.location.precision;
  const visible = precision === 'hidden' ? false : input.currently.location.visible;
  const cleanHeroMediaId = input.heroMediaId?.trim() || null;
  const cleanHeroPublicUrl = assertOptionalHttps(input.heroPublicUrl, 'Hero cover URL');
  const cleanFeaturedRefs = input.featuredRefs
    .map((r) => r.trim())
    .filter((r) => Boolean(r) && !r.startsWith('heroMedia:'))
    .slice(0, 8);

  const basePayload = {
    siteTitle: title,
    tagline: input.tagline.trim(),
    defaultTheme: input.defaultTheme,
    currently: {
      listening: input.currently.listening.trim().slice(0, 160),
      watching: input.currently.watching.trim().slice(0, 160),
      reading: input.currently.reading.trim().slice(0, 160),
      mood: input.currently.mood.trim().slice(0, 100),
      updatedAt: serverTimestamp(),
      location: {
        visible,
        precision,
        label: input.currently.location.label.trim().slice(0, 80),
      },
    },
    updatedAt: serverTimestamp(),
  };

  const fullPayload = {
    ...basePayload,
    heroMediaId: cleanHeroMediaId,
    heroPublicUrl: cleanHeroPublicUrl,
    featuredRefs: cleanFeaturedRefs,
  };

  try {
    if (exists) {
      await updateDoc(doc(db, 'siteConfig', 'public'), fullPayload);
    } else {
      await setDoc(doc(db, 'siteConfig', 'public'), {
        ...fullPayload,
        ownerId: ownerUid,
      });
    }
  } catch (error) {
    // Graceful compatibility fallback if updated firestore.rules for heroMediaId/heroPublicUrl
    // have not been deployed yet: store the explicit hero selection inside existing featuredRefs.
    const isPermError =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'permission-denied';
    if (!isPermError) {
      handleFirestoreError(error, OperationType.WRITE, 'siteConfig/public');
    }

    const fallbackRefs = cleanHeroMediaId
      ? [`heroMedia:${cleanHeroMediaId}`, ...cleanFeaturedRefs].slice(0, 8)
      : cleanFeaturedRefs;
    const compatPayload = {
      ...basePayload,
      featuredRefs: fallbackRefs,
    };

    try {
      if (exists) {
        await updateDoc(doc(db, 'siteConfig', 'public'), compatPayload);
      } else {
        await setDoc(doc(db, 'siteConfig', 'public'), {
          ...compatPayload,
          ownerId: ownerUid,
        });
      }
    } catch (fallbackErr) {
      handleFirestoreError(fallbackErr, OperationType.WRITE, 'siteConfig/public');
    }
  }
}

export async function getSiteConfigPrivate(): Promise<AdminSiteConfigPrivate | null> {
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'private'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ownerId: asString(d.ownerId),
      stripExifGpsDefault: d.stripExifGpsDefault !== false,
      requireServerExifVerify: d.requireServerExifVerify !== false,
      integrationFlags:
        d.integrationFlags && typeof d.integrationFlags === 'object'
          ? (d.integrationFlags as Record<string, boolean>)
          : {},
      lastExportAtIso: toIso(d.lastExportAt),
      updatedAtIso: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteConfig/private');
  }
}

export async function saveSiteConfigPrivate(
  ownerUid: string,
  input: {
    stripExifGpsDefault: boolean;
    requireServerExifVerify: boolean;
    integrationFlags?: Record<string, boolean>;
    markExportedNow?: boolean;
  },
  exists: boolean
): Promise<void> {
  const payloadFields: Record<string, unknown> = {
    stripExifGpsDefault: input.stripExifGpsDefault,
    requireServerExifVerify: input.requireServerExifVerify,
    integrationFlags: input.integrationFlags ?? {},
    updatedAt: serverTimestamp(),
  };
  if (input.markExportedNow) {
    payloadFields.lastExportAt = serverTimestamp();
  }
  try {
    if (exists) {
      await updateDoc(doc(db, 'siteConfig', 'private'), payloadFields);
    } else {
      await setDoc(doc(db, 'siteConfig', 'private'), {
        ...payloadFields,
        ownerId: ownerUid,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteConfig/private');
  }
}

// ---------------------------------------------------------------------------
// Generic owner list helper
// ---------------------------------------------------------------------------
async function listAll(colName: string, maxItems = 200) {
  try {
    return await getDocs(query(collection(db, colName), limit(maxItems)));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

// ---------------------------------------------------------------------------
// Profile Chapters (/profile)
// ---------------------------------------------------------------------------
function mapProfile(id: string, d: DocumentData): AdminProfileRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    slug: asString(d.slug, id),
    title: asString(d.title),
    body: asString(d.body),
    order: asNumber(d.order, 0),
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listProfileChapters(): Promise<AdminProfileRecord[]> {
  const snap = await listAll('profile');
  return snap.docs.map((d) => mapProfile(d.id, d.data())).sort((a, b) => a.order - b.order);
}

export async function createProfileChapter(
  ownerUid: string,
  input: { slug: string; title: string; body: string; order: number }
): Promise<string> {
  const id = generateDocId('prof');
  const slug = assertSlugOrThrow(input.slug || slugify(input.title));
  if (!input.title.trim()) throw new Error('Title is required.');
  try {
    await setDoc(doc(db, 'profile', id), {
      ownerId: ownerUid,
      slug,
      title: input.title.trim().slice(0, 160),
      body: input.body.slice(0, 20000),
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `profile/${id}`);
  }
}

export async function updateProfileChapter(
  id: string,
  input: {
    slug: string;
    title: string;
    body: string;
    order: number;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  const slug = assertSlugOrThrow(input.slug);
  if (!input.title.trim()) throw new Error('Title is required.');
  const patch: Record<string, unknown> = {
    slug,
    title: input.title.trim().slice(0, 160),
    body: input.body.slice(0, 20000),
    order: Math.max(0, Math.min(1000, Math.round(input.order))),
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'profile', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `profile/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Posts & Featured Memories (/posts)
// ---------------------------------------------------------------------------
function mapPost(id: string, d: DocumentData): AdminPostRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    slug: asString(d.slug, id),
    title: asString(d.title),
    summary: asString(d.summary),
    bodyMarkdown: asString(d.bodyMarkdown),
    coverMediaId: asOptString(d.coverMediaId),
    coverPublicUrl: asOptString(d.coverPublicUrl),
    tags: asStringArray(d.tags),
    featured: d.featured === true,
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listPosts(): Promise<AdminPostRecord[]> {
  const snap = await listAll('posts');
  return sortByUpdatedDesc(snap.docs.map((d) => mapPost(d.id, d.data())));
}

export async function createPost(
  ownerUid: string,
  input: {
    slug: string;
    title: string;
    summary: string;
    bodyMarkdown: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    tags: string[];
    featured: boolean;
  }
): Promise<string> {
  const id = generateDocId('post');
  const slug = assertSlugOrThrow(input.slug || slugify(input.title));
  if (!input.title.trim()) throw new Error('Title is required.');
  try {
    await setDoc(doc(db, 'posts', id), {
      ownerId: ownerUid,
      slug,
      title: input.title.trim().slice(0, 180),
      summary: input.summary.trim().slice(0, 600),
      bodyMarkdown: input.bodyMarkdown.slice(0, 30000),
      coverMediaId: input.coverMediaId || null,
      coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
      tags: sanitizeTags(input.tags),
      featured: input.featured,
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${id}`);
  }
}

export async function updatePost(
  id: string,
  input: {
    slug: string;
    title: string;
    summary: string;
    bodyMarkdown: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    tags: string[];
    featured: boolean;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  const slug = assertSlugOrThrow(input.slug);
  if (!input.title.trim()) throw new Error('Title is required.');
  const patch: Record<string, unknown> = {
    slug,
    title: input.title.trim().slice(0, 180),
    summary: input.summary.trim().slice(0, 600),
    bodyMarkdown: input.bodyMarkdown.slice(0, 30000),
    coverMediaId: input.coverMediaId || null,
    coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
    tags: sanitizeTags(input.tags),
    featured: input.featured,
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'posts', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Journal Entries (/journal)
// ---------------------------------------------------------------------------
function mapJournal(id: string, d: DocumentData): AdminJournalRecord {
  const category = d.category === 'essay' || d.category === 'dispatch' ? d.category : 'moment';
  return {
    id,
    ownerId: asString(d.ownerId),
    slug: asString(d.slug, id),
    title: asString(d.title),
    category,
    excerpt: asString(d.excerpt),
    bodyMarkdown: asString(d.bodyMarkdown),
    coverMediaId: asOptString(d.coverMediaId),
    coverPublicUrl: asOptString(d.coverPublicUrl),
    tags: asStringArray(d.tags),
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listJournalEntries(): Promise<AdminJournalRecord[]> {
  const snap = await listAll('journal');
  return sortByUpdatedDesc(snap.docs.map((d) => mapJournal(d.id, d.data())));
}

export async function createJournalEntry(
  ownerUid: string,
  input: {
    slug: string;
    title: string;
    category: 'moment' | 'essay' | 'dispatch';
    excerpt: string;
    bodyMarkdown: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    tags: string[];
  }
): Promise<string> {
  const id = generateDocId('jrnl');
  const slug = assertSlugOrThrow(input.slug || slugify(input.title));
  if (!input.title.trim()) throw new Error('Title is required.');
  try {
    await setDoc(doc(db, 'journal', id), {
      ownerId: ownerUid,
      slug,
      title: input.title.trim().slice(0, 180),
      category: input.category,
      excerpt: input.excerpt.trim().slice(0, 600),
      bodyMarkdown: input.bodyMarkdown.slice(0, 50000),
      coverMediaId: input.coverMediaId || null,
      coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
      tags: sanitizeTags(input.tags),
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `journal/${id}`);
  }
}

export async function updateJournalEntry(
  id: string,
  input: {
    slug: string;
    title: string;
    category: 'moment' | 'essay' | 'dispatch';
    excerpt: string;
    bodyMarkdown: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    tags: string[];
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  const slug = assertSlugOrThrow(input.slug);
  if (!input.title.trim()) throw new Error('Title is required.');
  const patch: Record<string, unknown> = {
    slug,
    title: input.title.trim().slice(0, 180),
    category: input.category,
    excerpt: input.excerpt.trim().slice(0, 600),
    bodyMarkdown: input.bodyMarkdown.slice(0, 50000),
    coverMediaId: input.coverMediaId || null,
    coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
    tags: sanitizeTags(input.tags),
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'journal', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `journal/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Travels (/travels + /blocks)
// ---------------------------------------------------------------------------
function mapTravel(id: string, d: DocumentData): AdminTravelRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    slug: asString(d.slug, id),
    title: asString(d.title),
    regionLabel: asString(d.regionLabel),
    countryLabel: asString(d.countryLabel),
    year: asString(d.year),
    summary: asString(d.summary),
    coverMediaId: asOptString(d.coverMediaId),
    coverPublicUrl: asOptString(d.coverPublicUrl),
    featured: d.featured === true,
    order: asNumber(d.order, 0),
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listTravels(): Promise<AdminTravelRecord[]> {
  const snap = await listAll('travels');
  return snap.docs
    .map((d) => mapTravel(d.id, d.data()))
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      const ta = a.createdAtIso ? Date.parse(a.createdAtIso) : 0;
      const tb = b.createdAtIso ? Date.parse(b.createdAtIso) : 0;
      return tb - ta;
    });
}

export async function createTravel(
  ownerUid: string,
  input: {
    slug: string;
    title: string;
    regionLabel: string;
    countryLabel: string;
    year: string;
    summary: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    featured: boolean;
    order?: number;
  }
): Promise<string> {
  const id = generateDocId('trv');
  const slug = assertSlugOrThrow(input.slug || slugify(input.title));
  if (!input.title.trim()) throw new Error('Title is required.');
  if (!isSafeCoarseLocationLabel(input.regionLabel) || !isSafeCoarseLocationLabel(input.countryLabel)) {
    throw new Error('Travel regions must be coarse names without GPS coordinates.');
  }
  const normalizedOrder = Math.max(0, Math.min(1000, Math.round(Number(input.order ?? 0) || 0)));
  try {
    await setDoc(doc(db, 'travels', id), {
      ownerId: ownerUid,
      slug,
      title: input.title.trim().slice(0, 180),
      regionLabel: input.regionLabel.trim().slice(0, 100),
      countryLabel: input.countryLabel.trim().slice(0, 80),
      year: input.year.trim().slice(0, 10),
      summary: input.summary.trim().slice(0, 800),
      coverMediaId: input.coverMediaId || null,
      coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
      featured: input.featured,
      order: normalizedOrder,
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `travels/${id}`);
  }
}

export async function updateTravel(
  id: string,
  input: {
    slug: string;
    title: string;
    regionLabel: string;
    countryLabel: string;
    year: string;
    summary: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    featured: boolean;
    order?: number;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  const slug = assertSlugOrThrow(input.slug);
  if (!input.title.trim()) throw new Error('Title is required.');
  if (!isSafeCoarseLocationLabel(input.regionLabel) || !isSafeCoarseLocationLabel(input.countryLabel)) {
    throw new Error('Travel regions must be coarse names without GPS coordinates.');
  }
  const normalizedOrder = Math.max(0, Math.min(1000, Math.round(Number(input.order ?? 0) || 0)));
  const patch: Record<string, unknown> = {
    slug,
    title: input.title.trim().slice(0, 180),
    regionLabel: input.regionLabel.trim().slice(0, 100),
    countryLabel: input.countryLabel.trim().slice(0, 80),
    year: input.year.trim().slice(0, 10),
    summary: input.summary.trim().slice(0, 800),
    coverMediaId: input.coverMediaId || null,
    coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
    featured: input.featured,
    order: normalizedOrder,
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'travels', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `travels/${id}`);
  }
}

export async function listTravelBlocks(travelId: string): Promise<AdminTravelBlockRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'travels', travelId, 'blocks'), limit(100)));
    const validTypes = ['prose', 'image', 'gallery', 'quote', 'note'] as const;
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: asString(data.ownerId),
          order: asNumber(data.order, 0),
          type: validTypes.includes(data.type) ? data.type : 'prose',
          content: asString(data.content),
          caption: asOptString(data.caption),
          mediaIds: asStringArray(data.mediaIds),
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: toIso(data.updatedAt),
        } satisfies AdminTravelBlockRecord;
      })
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `travels/${travelId}/blocks`);
  }
}

export async function saveTravelBlock(
  ownerUid: string,
  travelId: string,
  blockId: string | null,
  input: {
    order: number;
    type: 'prose' | 'image' | 'gallery' | 'quote' | 'note';
    content: string;
    caption: string | null;
    mediaIds: string[];
  }
): Promise<string> {
  const id = blockId || generateDocId('blk');
  const cleanMediaIds = input.mediaIds.filter((m) => isValidId(m)).slice(0, 20);
  try {
    if (blockId) {
      await updateDoc(doc(db, 'travels', travelId, 'blocks', id), {
        order: Math.max(0, Math.min(500, Math.round(input.order))),
        type: input.type,
        content: input.content.slice(0, 15000),
        caption: input.caption ? input.caption.trim().slice(0, 400) : null,
        mediaIds: cleanMediaIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'travels', travelId, 'blocks', id), {
        ownerId: ownerUid,
        order: Math.max(0, Math.min(500, Math.round(input.order))),
        type: input.type,
        content: input.content.slice(0, 15000),
        caption: input.caption ? input.caption.trim().slice(0, 400) : null,
        mediaIds: cleanMediaIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `travels/${travelId}/blocks/${id}`);
  }
}

export async function deleteTravelBlock(travelId: string, blockId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'travels', travelId, 'blocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `travels/${travelId}/blocks/${blockId}`);
  }
}

// ---------------------------------------------------------------------------
// Culture (/culture)
// ---------------------------------------------------------------------------
function mapCulture(id: string, d: DocumentData): AdminCultureRecord {
  const validTypes = ['music', 'playlist', 'film', 'series', 'book', 'game'] as const;
  return {
    id,
    ownerId: asString(d.ownerId),
    type: validTypes.includes(d.type) ? d.type : 'music',
    title: asString(d.title),
    creator: asString(d.creator),
    year: asString(d.year),
    reflection: asString(d.reflection),
    externalUrl: asOptString(d.externalUrl),
    embedProvider: d.embedProvider === 'youtube' || d.embedProvider === 'spotify' ? d.embedProvider : 'none',
    embedId: asOptString(d.embedId),
    inRotation: d.inRotation === true,
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listCultureItems(): Promise<AdminCultureRecord[]> {
  const snap = await listAll('culture');
  return sortByUpdatedDesc(snap.docs.map((d) => mapCulture(d.id, d.data())));
}

export async function createCultureItem(
  ownerUid: string,
  input: {
    type: 'music' | 'playlist' | 'film' | 'series' | 'book' | 'game';
    title: string;
    creator: string;
    year: string;
    reflection: string;
    externalUrl: string | null;
    embedProvider: 'youtube' | 'spotify' | 'none';
    embedId: string | null;
    inRotation: boolean;
  }
): Promise<string> {
  const id = generateDocId('cult');
  if (!input.title.trim()) throw new Error('Title is required.');
  try {
    await setDoc(doc(db, 'culture', id), {
      ownerId: ownerUid,
      type: input.type,
      title: input.title.trim().slice(0, 180),
      creator: input.creator.trim().slice(0, 120),
      year: input.year.trim().slice(0, 10),
      reflection: input.reflection.trim().slice(0, 4000),
      externalUrl: assertOptionalHttps(input.externalUrl, 'External URL'),
      embedProvider: input.embedProvider,
      embedId: input.embedId ? input.embedId.trim().slice(0, 200) : null,
      inRotation: input.inRotation,
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `culture/${id}`);
  }
}

export async function updateCultureItem(
  id: string,
  input: {
    type: 'music' | 'playlist' | 'film' | 'series' | 'book' | 'game';
    title: string;
    creator: string;
    year: string;
    reflection: string;
    externalUrl: string | null;
    embedProvider: 'youtube' | 'spotify' | 'none';
    embedId: string | null;
    inRotation: boolean;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  if (!input.title.trim()) throw new Error('Title is required.');
  const patch: Record<string, unknown> = {
    type: input.type,
    title: input.title.trim().slice(0, 180),
    creator: input.creator.trim().slice(0, 120),
    year: input.year.trim().slice(0, 10),
    reflection: input.reflection.trim().slice(0, 4000),
    externalUrl: assertOptionalHttps(input.externalUrl, 'External URL'),
    embedProvider: input.embedProvider,
    embedId: input.embedId ? input.embedId.trim().slice(0, 200) : null,
    inRotation: input.inRotation,
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'culture', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `culture/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Collections (/collections + /items)
// ---------------------------------------------------------------------------
function mapCollection(id: string, d: DocumentData): AdminCollectionRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    slug: asString(d.slug, id),
    title: asString(d.title),
    description: asString(d.description),
    coverMediaId: asOptString(d.coverMediaId),
    coverPublicUrl: asOptString(d.coverPublicUrl),
    order: asNumber(d.order, 0),
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listCollections(): Promise<AdminCollectionRecord[]> {
  const snap = await listAll('collections');
  return snap.docs.map((d) => mapCollection(d.id, d.data())).sort((a, b) => a.order - b.order);
}

export async function createCollectionShelf(
  ownerUid: string,
  input: {
    slug: string;
    title: string;
    description: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    order: number;
  }
): Promise<string> {
  const id = generateDocId('col');
  const slug = assertSlugOrThrow(input.slug || slugify(input.title));
  if (!input.title.trim()) throw new Error('Title is required.');
  try {
    await setDoc(doc(db, 'collections', id), {
      ownerId: ownerUid,
      slug,
      title: input.title.trim().slice(0, 160),
      description: input.description.trim().slice(0, 800),
      coverMediaId: input.coverMediaId || null,
      coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `collections/${id}`);
  }
}

export async function updateCollectionShelf(
  id: string,
  input: {
    slug: string;
    title: string;
    description: string;
    coverMediaId: string | null;
    coverPublicUrl: string | null;
    order: number;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  const slug = assertSlugOrThrow(input.slug);
  if (!input.title.trim()) throw new Error('Title is required.');
  const patch: Record<string, unknown> = {
    slug,
    title: input.title.trim().slice(0, 160),
    description: input.description.trim().slice(0, 800),
    coverMediaId: input.coverMediaId || null,
    coverPublicUrl: assertOptionalHttps(input.coverPublicUrl, 'Cover URL'),
    order: Math.max(0, Math.min(1000, Math.round(input.order))),
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'collections', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `collections/${id}`);
  }
}

export async function listCollectionItems(collectionId: string): Promise<AdminCollectionItemRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'collections', collectionId, 'items'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: asString(data.ownerId),
          title: asString(data.title),
          note: asString(data.note),
          externalUrl: asOptString(data.externalUrl),
          mediaId: asOptString(data.mediaId),
          publicUrl: asOptString(data.publicUrl),
          year: asOptString(data.year),
          order: asNumber(data.order, 0),
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: toIso(data.updatedAt),
        } satisfies AdminCollectionItemRecord;
      })
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `collections/${collectionId}/items`);
  }
}

export async function saveCollectionItem(
  ownerUid: string,
  collectionId: string,
  itemId: string | null,
  input: {
    title: string;
    note: string;
    externalUrl: string | null;
    mediaId: string | null;
    publicUrl: string | null;
    year: string | null;
    order: number;
  }
): Promise<string> {
  const id = itemId || generateDocId('item');
  if (!input.title.trim()) throw new Error('Item title is required.');
  try {
    const fields = {
      title: input.title.trim().slice(0, 160),
      note: input.note.trim().slice(0, 2000),
      externalUrl: assertOptionalHttps(input.externalUrl, 'External URL'),
      mediaId: input.mediaId || null,
      publicUrl: assertOptionalHttps(input.publicUrl, 'Image URL'),
      year: input.year ? input.year.trim().slice(0, 10) : null,
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      updatedAt: serverTimestamp(),
    };
    if (itemId) {
      await updateDoc(doc(db, 'collections', collectionId, 'items', id), fields);
    } else {
      await setDoc(doc(db, 'collections', collectionId, 'items', id), {
        ownerId: ownerUid,
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `collections/${collectionId}/items/${id}`);
  }
}

export async function deleteCollectionItem(collectionId: string, itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'collections', collectionId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `collections/${collectionId}/items/${itemId}`);
  }
}

// ---------------------------------------------------------------------------
// Footprints / Milestones Timeline (/timeline) — optional collection
// ---------------------------------------------------------------------------
function mapTimeline(id: string, d: DocumentData): AdminTimelineRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    yearLabel: asString(d.yearLabel),
    period: asString(d.period),
    locationLabel: asString(d.locationLabel),
    title: asString(d.title),
    summary: asString(d.summary),
    order: asNumber(d.order, 0),
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listTimelineEntries(): Promise<AdminTimelineRecord[]> {
  const snap = await listAll('timeline');
  return snap.docs.map((d) => mapTimeline(d.id, d.data())).sort((a, b) => a.order - b.order);
}

export async function createTimelineEntry(
  ownerUid: string,
  input: {
    yearLabel: string;
    period: string;
    locationLabel: string;
    title: string;
    summary: string;
    order: number;
  }
): Promise<string> {
  const id = generateDocId('tml');
  if (!input.yearLabel.trim()) throw new Error('Year label is required.');
  if (!input.title.trim()) throw new Error('Title is required.');
  if (!isSafeCoarseLocationLabel(input.locationLabel)) {
    throw new Error('Use a coarse city or region name without GPS coordinates.');
  }
  try {
    await setDoc(doc(db, 'timeline', id), {
      ownerId: ownerUid,
      yearLabel: input.yearLabel.trim().slice(0, 24),
      period: input.period.trim().slice(0, 40),
      locationLabel: input.locationLabel.trim().slice(0, 80),
      title: input.title.trim().slice(0, 160),
      summary: input.summary.trim().slice(0, 2000),
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `timeline/${id}`);
  }
}

export async function updateTimelineEntry(
  id: string,
  input: {
    yearLabel: string;
    period: string;
    locationLabel: string;
    title: string;
    summary: string;
    order: number;
    visibility?: Visibility;
    setPublishedAt?: boolean;
  }
): Promise<void> {
  if (!input.yearLabel.trim()) throw new Error('Year label is required.');
  if (!input.title.trim()) throw new Error('Title is required.');
  if (!isSafeCoarseLocationLabel(input.locationLabel)) {
    throw new Error('Use a coarse city or region name without GPS coordinates.');
  }
  const patch: Record<string, unknown> = {
    yearLabel: input.yearLabel.trim().slice(0, 24),
    period: input.period.trim().slice(0, 40),
    locationLabel: input.locationLabel.trim().slice(0, 80),
    title: input.title.trim().slice(0, 160),
    summary: input.summary.trim().slice(0, 2000),
    order: Math.max(0, Math.min(1000, Math.round(input.order))),
    updatedAt: serverTimestamp(),
  };
  if (input.visibility) patch.visibility = input.visibility;
  if (input.setPublishedAt) patch.publishedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'timeline', id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `timeline/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Socials Directory (/socials)
// ---------------------------------------------------------------------------
function mapSocial(id: string, d: DocumentData): AdminSocialRecord {
  return {
    id,
    ownerId: asString(d.ownerId),
    platformKey: asString(d.platformKey, 'custom'),
    displayName: asString(d.displayName),
    handle: asString(d.handle),
    profileUrl: asString(d.profileUrl),
    category: asString(d.category, 'Directory'),
    order: asNumber(d.order, 0),
    isVisible: d.isVisible === true,
    integrationMode:
      d.integrationMode === 'official_embed' || d.integrationMode === 'verified_api'
        ? d.integrationMode
        : 'link_only',
    embedId: asOptString(d.embedId),
    note: asOptString(d.note),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listSocials(): Promise<AdminSocialRecord[]> {
  const snap = await listAll('socials');
  return snap.docs.map((d) => mapSocial(d.id, d.data())).sort((a, b) => a.order - b.order);
}

export async function createSocial(
  ownerUid: string,
  input: {
    platformKey: string;
    displayName: string;
    handle: string;
    profileUrl: string;
    category: string;
    order: number;
    integrationMode: 'link_only' | 'official_embed' | 'verified_api';
    embedId: string | null;
    note: string | null;
  }
): Promise<string> {
  const id = generateDocId('soc');
  const platformKey = input.platformKey.trim().toLowerCase();
  if (!/^[a-z0-9_\-]+$/.test(platformKey)) {
    throw new Error('Platform key must use lowercase letters, numbers, hyphens, or underscores.');
  }
  const profileUrl = assertOptionalHttps(input.profileUrl, 'Profile URL');
  if (!profileUrl) throw new Error('A valid https:// profile URL is required.');
  if (!input.displayName.trim()) throw new Error('Display name is required.');
  try {
    // Rules enforce isVisible: false on create (privacy-first default).
    await setDoc(doc(db, 'socials', id), {
      ownerId: ownerUid,
      platformKey: platformKey.slice(0, 40),
      displayName: input.displayName.trim().slice(0, 80),
      handle: input.handle.trim().slice(0, 120),
      profileUrl,
      category: input.category.trim().slice(0, 60) || 'Directory',
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      isVisible: false,
      integrationMode: input.integrationMode,
      embedId: input.embedId ? input.embedId.trim().slice(0, 200) : null,
      note: input.note ? input.note.trim().slice(0, 280) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `socials/${id}`);
  }
}

export async function updateSocial(
  id: string,
  input: {
    platformKey: string;
    displayName: string;
    handle: string;
    profileUrl: string;
    category: string;
    order: number;
    isVisible: boolean;
    integrationMode: 'link_only' | 'official_embed' | 'verified_api';
    embedId: string | null;
    note: string | null;
  }
): Promise<void> {
  const platformKey = input.platformKey.trim().toLowerCase();
  if (!/^[a-z0-9_\-]+$/.test(platformKey)) {
    throw new Error('Platform key must use lowercase letters, numbers, hyphens, or underscores.');
  }
  const profileUrl = assertOptionalHttps(input.profileUrl, 'Profile URL');
  if (!profileUrl) throw new Error('A valid https:// profile URL is required.');
  if (!input.displayName.trim()) throw new Error('Display name is required.');
  try {
    await updateDoc(doc(db, 'socials', id), {
      platformKey: platformKey.slice(0, 40),
      displayName: input.displayName.trim().slice(0, 80),
      handle: input.handle.trim().slice(0, 120),
      profileUrl,
      category: input.category.trim().slice(0, 60) || 'Directory',
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      isVisible: input.isVisible,
      integrationMode: input.integrationMode,
      embedId: input.embedId ? input.embedId.trim().slice(0, 200) : null,
      note: input.note ? input.note.trim().slice(0, 280) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `socials/${id}`);
  }
}

export async function deleteSocial(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'socials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `socials/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Media Library (/media)
// ---------------------------------------------------------------------------
function mapMedia(id: string, d: DocumentData): AdminMediaRecord {
  const exifRaw = d.exifSafe && typeof d.exifSafe === 'object' ? d.exifSafe : {};
  return {
    id,
    ownerId: asString(d.ownerId),
    title: asString(d.title),
    mediaType: d.mediaType === 'video' ? 'video' : 'image',
    series: asString(d.series, 'Archive'),
    caption: asString(d.caption),
    altText: asString(d.altText),
    storageBucketArea: d.storageBucketArea === 'public' ? 'public' : 'private',
    storagePath: asString(d.storagePath),
    publicUrl: asOptString(d.publicUrl),
    secure_url: asOptString(d.secure_url),
    public_id: asOptString(d.public_id),
    thumbnailPath: asOptString(d.thumbnailPath),
    mimeType: asString(d.mimeType),
    byteSize: asNumber(d.byteSize, 0),
    checksumSha256: asOptString(d.checksumSha256),
    exifGpsStripped: d.exifGpsStripped === true,
    exifGpsVerified: d.exifGpsVerified === true,
    exifSafe: {
      camera: asOptString(exifRaw.camera) ?? undefined,
      lens: asOptString(exifRaw.lens) ?? undefined,
      focalLength: asOptString(exifRaw.focalLength) ?? undefined,
      aperture: asOptString(exifRaw.aperture) ?? undefined,
      iso: asOptString(exifRaw.iso) ?? undefined,
    },
    visibility: asVisibility(d.visibility),
    status: asStatus(d.status),
    trashedAtIso: toIso(d.trashedAt),
    publishedAtIso: toIso(d.publishedAt),
    createdAtIso: toIso(d.createdAt),
    updatedAtIso: toIso(d.updatedAt),
  };
}

export async function listMediaAssets(): Promise<AdminMediaRecord[]> {
  const snap = await listAll('media');
  return sortByUpdatedDesc(snap.docs.map((d) => mapMedia(d.id, d.data())));
}

export async function createMediaAssetRecord(params: {
  ownerUid: string;
  mediaId: string;
  title: string;
  mediaType: 'image' | 'video';
  series: string;
  caption: string;
  altText: string;
  storagePath: string;
  secure_url?: string | null;
  public_id?: string | null;
  mimeType: string;
  byteSize: number;
  checksumSha256: string;
  exifGpsStripped: boolean;
  exifGpsVerified?: boolean;
  exifSafe?: AdminMediaRecord['exifSafe'];
}): Promise<void> {
  const safeSecureUrl = assertOptionalHttps(params.secure_url, 'Cloudinary secure_url');
  const cleanPublicId = params.public_id?.trim() ? params.public_id.trim().slice(0, 512) : null;
  try {
    // Rules strictly enforce private/draft/publicUrl=null on create.
    // Cloudinary secure_url & public_id are stored separately for owner-only preview & publishing.
    const docData: Record<string, unknown> = {
      ownerId: params.ownerUid,
      title: params.title.trim().slice(0, 160) || 'Untitled frame',
      mediaType: params.mediaType,
      series: params.series.trim().slice(0, 100) || 'Archive',
      caption: params.caption.trim().slice(0, 600),
      altText: params.altText.trim().slice(0, 400) || params.title.trim().slice(0, 160),
      storageBucketArea: 'private',
      storagePath: params.storagePath,
      publicUrl: null,
      mimeType: params.mimeType,
      byteSize: params.byteSize,
      checksumSha256: params.checksumSha256,
      exifGpsStripped: params.exifGpsStripped,
      exifGpsVerified: params.exifGpsVerified === true,
      exifSafe: params.exifSafe ?? {},
      visibility: 'draft',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeSecureUrl !== null) docData.secure_url = safeSecureUrl;
    if (cleanPublicId !== null) docData.public_id = cleanPublicId;
    await setDoc(doc(db, 'media', params.mediaId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${params.mediaId}`);
  }
}

export async function updateMediaMetadata(
  id: string,
  input: {
    title: string;
    series: string;
    caption: string;
    altText: string;
    exifSafe: AdminMediaRecord['exifSafe'];
  }
): Promise<void> {
  if (!input.title.trim()) throw new Error('Title is required.');
  const cleanExif: Record<string, string> = {};
  if (input.exifSafe.camera?.trim()) cleanExif.camera = input.exifSafe.camera.trim().slice(0, 80);
  if (input.exifSafe.lens?.trim()) cleanExif.lens = input.exifSafe.lens.trim().slice(0, 80);
  if (input.exifSafe.focalLength?.trim()) cleanExif.focalLength = input.exifSafe.focalLength.trim().slice(0, 30);
  if (input.exifSafe.aperture?.trim()) cleanExif.aperture = input.exifSafe.aperture.trim().slice(0, 20);
  if (input.exifSafe.iso?.trim()) cleanExif.iso = input.exifSafe.iso.trim().slice(0, 20);

  try {
    await updateDoc(doc(db, 'media', id), {
      title: input.title.trim().slice(0, 160),
      series: input.series.trim().slice(0, 100) || 'Archive',
      caption: input.caption.trim().slice(0, 600),
      altText: input.altText.trim().slice(0, 400),
      exifSafe: cleanExif,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Lifecycle: Visibility, Soft Delete (Trash), Restore as Draft, Permanent Delete
// ---------------------------------------------------------------------------
export async function setRecordVisibility(
  col: Exclude<SoftDeletableCollection, 'media'>,
  id: string,
  visibility: Visibility
): Promise<void> {
  const patch: Record<string, unknown> = {
    visibility,
    updatedAt: serverTimestamp(),
  };
  if (visibility === 'published') {
    patch.publishedAt = serverTimestamp();
  }
  try {
    await updateDoc(doc(db, col, id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${col}/${id}`);
  }
}

export async function softDeleteRecord(
  ownerUid: string,
  col: SoftDeletableCollection,
  id: string,
  mediaInfo?: {
    storageBucketArea: 'private' | 'public';
    storagePath: string;
    publicUrl: string | null;
    public_id?: string | null;
  }
): Promise<void> {
  if (col === 'media' && mediaInfo?.storageBucketArea === 'public') {
    if (mediaInfo.public_id) {
      await demoteCloudinaryToPrivate({
        ownerUid,
        mediaId: id,
        publicId: mediaInfo.public_id,
        targetVisibility: 'private',
        targetStatus: 'trashed',
      });
      return;
    }
    // Legacy Firebase Storage media revokes public URL and moves to private vault when trashed.
    await demotePublicToPrivate({
      ownerUid,
      mediaId: id,
      publicStoragePath: mediaInfo.storagePath,
      previousPublicUrl: mediaInfo.publicUrl,
      targetVisibility: 'private',
      targetStatus: 'trashed',
    });
    return;
  }

  try {
    await updateDoc(doc(db, col, id), {
      visibility: 'private',
      status: 'trashed',
      trashedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${col}/${id}`);
  }
}

export async function restoreFromTrashAsDraft(
  col: SoftDeletableCollection,
  id: string
): Promise<void> {
  try {
    await updateDoc(doc(db, col, id), {
      visibility: 'draft',
      status: 'active',
      trashedAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${col}/${id}`);
  }
}

export async function queueDeletionJob(
  ownerUid: string,
  entityType: string,
  entityId: string,
  storagePaths: string[],
  lastError?: string | null
): Promise<string> {
  const jobId = generateDocId('del');
  try {
    await setDoc(doc(db, 'deletionQueue', jobId), {
      ownerId: ownerUid,
      entityType: entityType.slice(0, 40),
      entityId,
      storagePaths: storagePaths.slice(0, 20),
      status: lastError ? 'failed' : 'pending',
      lastError: lastError ? lastError.slice(0, 480) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return jobId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `deletionQueue/${jobId}`);
  }
}

export async function permanentlyDeleteRecord(
  ownerUid: string,
  col: SoftDeletableCollection,
  id: string,
  storagePaths: string[] = []
): Promise<{ storageCleaned: boolean; queuedJob: boolean }> {
  // Cascade subcollections for travels and collections before removing parent doc.
  if (col === 'travels') {
    const blocks = await listTravelBlocks(id);
    await Promise.all(blocks.map((b) => deleteDoc(doc(db, 'travels', id, 'blocks', b.id))));
  }
  if (col === 'collections') {
    const items = await listCollectionItems(id);
    await Promise.all(items.map((i) => deleteDoc(doc(db, 'collections', id, 'items', i.id))));
  }

  let storageCleaned = true;
  let queuedJob = false;
  const failedPaths: string[] = [];

  for (const path of storagePaths.filter(Boolean)) {
    // Cloudinary assets cannot be deleted with an unsigned client preset; remove Firestore record cleanly.
    if (path.startsWith('cloudinary:') || path.startsWith('public/cloudinary/')) {
      continue;
    }
    try {
      await deleteObject(ref(storage, path));
    } catch {
      storageCleaned = false;
      failedPaths.push(path);
    }
  }

  if (failedPaths.length > 0) {
    await queueDeletionJob(
      ownerUid,
      col,
      id,
      failedPaths,
      'One or more Storage objects could not be deleted immediately.'
    );
    queuedJob = true;
  } else if (col === 'media' && storagePaths.length > 0) {
    // Log completed cleanup audit entry so owner can trace cascading removals.
    await setDoc(doc(db, 'deletionQueue', generateDocId('del')), {
      ownerId: ownerUid,
      entityType: col,
      entityId: id,
      storagePaths: storagePaths.slice(0, 20),
      status: 'completed',
      lastError: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }

  try {
    await deleteDoc(doc(db, col, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${col}/${id}`);
  }

  return { storageCleaned, queuedJob };
}

export async function listDeletionJobs(): Promise<AdminDeletionJobRecord[]> {
  const snap = await listAll('deletionQueue', 100);
  return sortByUpdatedDesc(
    snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: asString(data.ownerId),
        entityType: asString(data.entityType),
        entityId: asString(data.entityId),
        storagePaths: asStringArray(data.storagePaths),
        status:
          data.status === 'completed' || data.status === 'failed' ? data.status : 'pending',
        lastError: asOptString(data.lastError),
        createdAtIso: toIso(data.createdAt),
        updatedAtIso: toIso(data.updatedAt),
      } satisfies AdminDeletionJobRecord;
    })
  );
}

export async function retryDeletionJob(job: AdminDeletionJobRecord): Promise<'completed' | 'failed'> {
  const remaining: string[] = [];
  let lastErr: string | null = null;
  for (const path of job.storagePaths) {
    try {
      await deleteObject(ref(storage, path));
    } catch (err) {
      remaining.push(path);
      lastErr = err instanceof Error ? err.message : 'delete_failed';
    }
  }
  const nextStatus = remaining.length === 0 ? 'completed' : 'failed';
  try {
    await updateDoc(doc(db, 'deletionQueue', job.id), {
      status: nextStatus,
      storagePaths: nextStatus === 'completed' ? job.storagePaths : remaining,
      lastError: nextStatus === 'completed' ? null : (lastErr ?? 'delete_failed').slice(0, 480),
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `deletionQueue/${job.id}`);
  }
}

export async function deleteDeletionJob(jobId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'deletionQueue', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `deletionQueue/${jobId}`);
  }
}

// ---------------------------------------------------------------------------
// Aggregated Dashboard & Trash Snapshots (100% Real Firestore Reads)
// ---------------------------------------------------------------------------
const ROUTE_FOR_COL: Record<SoftDeletableCollection, string> = {
  profile: '/admin/about',
  posts: '/admin/posts',
  media: '/admin/media',
  travels: '/admin/travels',
  culture: '/admin/culture',
  journal: '/admin/journal',
  collections: '/admin/collections',
  timeline: '/admin/timeline',
};

export async function fetchAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const [siteConfig, profile, posts, media, travels, culture, journal, collections, socials, timeline] =
    await Promise.all([
      getSiteConfigPublic().catch(() => null),
      listProfileChapters(),
      listPosts(),
      listMediaAssets(),
      listTravels(),
      listCultureItems(),
      listJournalEntries(),
      listCollections(),
      listSocials(),
      listTimelineEntries().catch(() => []),
    ]);

  const groups: Array<{ col: SoftDeletableCollection; items: Array<{ id: string; title: string; visibility: Visibility; status: RecordStatus; updatedAtIso?: string }> }> = [
    { col: 'profile', items: profile },
    { col: 'posts', items: posts },
    { col: 'media', items: media },
    { col: 'travels', items: travels },
    { col: 'culture', items: culture },
    { col: 'journal', items: journal },
    { col: 'collections', items: collections },
    { col: 'timeline', items: timeline },
  ];

  let draftCount = 0;
  let privateCount = 0;
  let trashCount = 0;
  const recent: AdminRecentItem[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.status === 'trashed') {
        trashCount += 1;
      } else {
        if (item.visibility === 'draft') draftCount += 1;
        if (item.visibility === 'private') privateCount += 1;
      }
      recent.push({
        id: `${group.col}:${item.id}`,
        collection: group.col,
        title: item.title || item.id,
        visibility: item.visibility,
        status: item.status,
        updatedAtIso: item.updatedAtIso,
        route: ROUTE_FOR_COL[group.col],
      });
    }
  }

  for (const soc of socials) {
    recent.push({
      id: `socials:${soc.id}`,
      collection: 'socials',
      title: soc.displayName,
      visibility: soc.isVisible ? 'visible' : 'hidden',
      status: 'active',
      updatedAtIso: soc.updatedAtIso,
      route: '/admin/socials',
    });
  }

  const countByVis = (list: Array<{ status: RecordStatus; visibility: Visibility }>) => {
    const active = list.filter((x) => x.status === 'active');
    return {
      total: active.length,
      published: active.filter((x) => x.visibility === 'published').length,
      draft: active.filter((x) => x.visibility === 'draft').length,
      privateCount: active.filter((x) => x.visibility === 'private').length,
    };
  };

  const journalStats = countByVis(journal);
  const postStats = countByVis(posts);
  const travelStats = countByVis(travels);
  const collectionStats = countByVis(collections);
  const cultureStats = countByVis(culture);
  const profileStats = countByVis(profile);
  const mediaStats = countByVis(media);

  const sectionSummaries: AdminSectionSummary[] = [
    {
      key: 'journal',
      label: 'Journal',
      description: 'Essays, moments & dispatches',
      route: '/admin/journal',
      ...journalStats,
    },
    {
      key: 'posts',
      label: 'Featured Stories',
      description: 'Homepage highlighted writing',
      route: '/admin/posts',
      ...postStats,
    },
    {
      key: 'travels',
      label: 'Travels',
      description: 'Ordered chapters & story blocks',
      route: '/admin/travels',
      ...travelStats,
    },
    {
      key: 'collections',
      label: 'Collections',
      description: 'Curated shelves & nested items',
      route: '/admin/collections',
      ...collectionStats,
    },
    {
      key: 'culture',
      label: 'Culture',
      description: 'Music, films, books & rotation',
      route: '/admin/culture',
      ...cultureStats,
    },
    {
      key: 'profile',
      label: 'About',
      description: 'Ordered personal chapters',
      route: '/admin/about',
      ...profileStats,
    },
    {
      key: 'media',
      label: 'Media Library',
      description: 'Verified photos & video assets',
      route: '/admin/media',
      ...mediaStats,
    },
    {
      key: 'site',
      label: 'Site & Hero Settings',
      description: siteConfig?.heroPublicUrl || siteConfig?.heroMediaId ? 'Hero cover attached' : 'No hero cover set',
      route: '/admin/site',
      published: siteConfig ? 1 : 0,
      draft: 0,
      privateCount: 0,
      total: siteConfig ? 1 : 0,
    },
  ];

  const needsAttention: AdminAttentionItem[] = [];
  if (!siteConfig?.heroPublicUrl && !siteConfig?.heroMediaId) {
    needsAttention.push({
      id: 'site-missing-hero',
      section: 'Site & Hero',
      title: 'Homepage Hero Cover',
      issue: 'No hero image selected yet',
      route: '/admin/site',
    });
  }
  for (const p of posts) {
    if (p.status === 'active' && p.visibility === 'published' && !p.coverPublicUrl && !p.coverMediaId) {
      needsAttention.push({
        id: `post-cover-${p.id}`,
        section: 'Featured Story',
        title: p.title || p.slug,
        issue: 'Published without a cover image',
        route: '/admin/posts',
      });
    }
  }
  for (const j of journal) {
    if (j.status === 'active' && j.visibility === 'published' && !j.coverPublicUrl && !j.coverMediaId) {
      needsAttention.push({
        id: `journal-cover-${j.id}`,
        section: 'Journal',
        title: j.title || j.slug,
        issue: 'Published without a cover image',
        route: '/admin/journal',
      });
    }
  }
  for (const t of travels) {
    if (t.status === 'active' && t.visibility === 'published' && !t.coverPublicUrl && !t.coverMediaId) {
      needsAttention.push({
        id: `travel-cover-${t.id}`,
        section: 'Travel Chapter',
        title: t.title || t.slug,
        issue: 'Published without a cover image',
        route: '/admin/travels',
      });
    }
  }
  for (const col of collections) {
    if (col.status === 'active' && col.visibility === 'published' && !col.coverPublicUrl && !col.coverMediaId) {
      needsAttention.push({
        id: `col-cover-${col.id}`,
        section: 'Collection',
        title: col.title || col.slug,
        issue: 'Published without a cover image',
        route: '/admin/collections',
      });
    }
  }
  const unverifiedPublishedImages = media.filter(
    (m) => m.status === 'active' && m.visibility === 'published' && m.mediaType === 'image' && !m.exifGpsVerified
  );
  for (const m of unverifiedPublishedImages) {
    needsAttention.push({
      id: `media-exif-${m.id}`,
      section: 'Media',
      title: m.title || m.id,
      issue: 'Published image missing EXIF GPS verification',
      route: '/admin/media',
    });
  }

  const publishedPostsCount = postStats.published + journalStats.published + travelStats.published;

  return {
    publishedPostsCount,
    draftCount,
    privateCount,
    mediaCount: mediaStats.total,
    travelCount: travelStats.total,
    journalCount: journalStats.total,
    trashCount,
    recentlyUpdated: sortByUpdatedDesc(recent).slice(0, 12),
    sectionSummaries,
    needsAttention: needsAttention.slice(0, 10),
  };
}

export async function fetchAllTrashedItems(): Promise<AdminTrashedItem[]> {
  const [profile, posts, media, travels, culture, journal, collections, timeline] = await Promise.all([
    listProfileChapters(),
    listPosts(),
    listMediaAssets(),
    listTravels(),
    listCultureItems(),
    listJournalEntries(),
    listCollections(),
    listTimelineEntries().catch(() => []),
  ]);

  const out: AdminTrashedItem[] = [];
  const push = (
    col: SoftDeletableCollection,
    items: Array<{
      id: string;
      title: string;
      status: RecordStatus;
      trashedAtIso?: string;
      updatedAtIso?: string;
      storagePath?: string;
      publicUrl?: string | null;
      public_id?: string | null;
    }>
  ) => {
    for (const item of items) {
      if (item.status !== 'trashed') continue;
      out.push({
        id: item.id,
        collection: col,
        title: item.title || item.id,
        trashedAtIso: item.trashedAtIso,
        updatedAtIso: item.updatedAtIso,
        storagePath: item.storagePath,
        publicUrl: item.publicUrl,
        public_id: item.public_id,
      });
    }
  };

  push('profile', profile);
  push('posts', posts);
  push('media', media);
  push('travels', travels);
  push('culture', culture);
  push('journal', journal);
  push('collections', collections);
  push('timeline', timeline);

  return out.sort((a, b) => {
    const ta = a.trashedAtIso ? Date.parse(a.trashedAtIso) : 0;
    const tb = b.trashedAtIso ? Date.parse(b.trashedAtIso) : 0;
    return tb - ta;
  });
}
