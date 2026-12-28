import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firebaseErrors';
import { isValidHttpsUrl } from './validators';
import type {
  HomePagePayload,
  PublicCollectionItem,
  PublicCollectionShelf,
  PublicCultureItem,
  PublicJournalEntry,
  PublicMedia,
  PublicPost,
  PublicProfileChapter,
  PublicSiteConfig,
  PublicSocialLink,
  PublicTimelineEntry,
  PublicTravelBlock,
  PublicTravelChapter,
} from '@/types/publicData';

/**
 * Converts Firestore Timestamp / string values safely into an ISO date string.
 */
function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const ts = value as Timestamp;
    try {
      return ts.toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function safeUrl(value: unknown): string | null {
  if (typeof value === 'string' && isValidHttpsUrl(value)) return value;
  return null;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function sortByDateDesc<T extends { publishedAtIso?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.publishedAtIso ? Date.parse(a.publishedAtIso) : 0;
    const tb = b.publishedAtIso ? Date.parse(b.publishedAtIso) : 0;
    return tb - ta;
  });
}

function sortTravelsByOrder(items: PublicTravelChapter[]): PublicTravelChapter[] {
  return [...items].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    const ta = a.createdAtIso ? Date.parse(a.createdAtIso) : a.publishedAtIso ? Date.parse(a.publishedAtIso) : 0;
    const tb = b.createdAtIso ? Date.parse(b.createdAtIso) : b.publishedAtIso ? Date.parse(b.publishedAtIso) : 0;
    return tb - ta;
  });
}

function mapMedia(id: string, data: DocumentData): PublicMedia | null {
  const publicUrl = safeUrl(data.publicUrl) || safeUrl(data.secure_url);
  if (!publicUrl || data.storageBucketArea !== 'public') return null;
  if (data.mediaType === 'image' && data.exifGpsVerified !== true) return null;
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Untitled',
    mediaType: data.mediaType === 'video' ? 'video' : 'image',
    series: typeof data.series === 'string' ? data.series : 'Archive',
    caption: typeof data.caption === 'string' ? data.caption : '',
    altText: typeof data.altText === 'string' ? data.altText : String(data.title || 'Archive media'),
    publicUrl,
    exifSafe:
      data.exifSafe && typeof data.exifSafe === 'object'
        ? {
            camera: typeof data.exifSafe.camera === 'string' ? data.exifSafe.camera : undefined,
            lens: typeof data.exifSafe.lens === 'string' ? data.exifSafe.lens : undefined,
            focalLength:
              typeof data.exifSafe.focalLength === 'string' ? data.exifSafe.focalLength : undefined,
            aperture: typeof data.exifSafe.aperture === 'string' ? data.exifSafe.aperture : undefined,
            iso: typeof data.exifSafe.iso === 'string' ? data.exifSafe.iso : undefined,
          }
        : undefined,
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapTravel(id: string, data: DocumentData): PublicTravelChapter {
  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled chapter',
    regionLabel: typeof data.regionLabel === 'string' ? data.regionLabel : '',
    countryLabel: typeof data.countryLabel === 'string' ? data.countryLabel : '',
    year: typeof data.year === 'string' ? data.year : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    coverMediaId: typeof data.coverMediaId === 'string' ? data.coverMediaId : null,
    coverPublicUrl: safeUrl(data.coverPublicUrl),
    featured: data.featured === true,
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : 0,
    createdAtIso: toIso(data.createdAt),
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapJournal(id: string, data: DocumentData): PublicJournalEntry {
  const category =
    data.category === 'essay' || data.category === 'dispatch' ? data.category : 'moment';
  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled entry',
    category,
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    bodyMarkdown: typeof data.bodyMarkdown === 'string' ? data.bodyMarkdown : '',
    coverMediaId: typeof data.coverMediaId === 'string' ? data.coverMediaId : null,
    coverPublicUrl: safeUrl(data.coverPublicUrl),
    tags: stringList(data.tags),
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapCollection(id: string, data: DocumentData): PublicCollectionShelf {
  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled collection',
    description: typeof data.description === 'string' ? data.description : '',
    coverMediaId: typeof data.coverMediaId === 'string' ? data.coverMediaId : null,
    coverPublicUrl: safeUrl(data.coverPublicUrl),
    order: typeof data.order === 'number' ? data.order : 0,
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapCulture(id: string, data: DocumentData): PublicCultureItem {
  const validTypes = ['music', 'playlist', 'film', 'series', 'book', 'game'] as const;
  const type = validTypes.includes(data.type) ? data.type : 'music';
  const embedProvider =
    data.embedProvider === 'youtube' || data.embedProvider === 'spotify'
      ? data.embedProvider
      : 'none';
  return {
    id,
    type,
    title: typeof data.title === 'string' ? data.title : 'Untitled',
    creator: typeof data.creator === 'string' ? data.creator : '',
    year: typeof data.year === 'string' ? data.year : '',
    reflection: typeof data.reflection === 'string' ? data.reflection : '',
    externalUrl: safeUrl(data.externalUrl),
    embedProvider,
    embedId: typeof data.embedId === 'string' ? data.embedId : null,
    inRotation: data.inRotation === true,
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapPost(id: string, data: DocumentData): PublicPost {
  return {
    id,
    slug: typeof data.slug === 'string' ? data.slug : id,
    title: typeof data.title === 'string' ? data.title : 'Untitled',
    summary: typeof data.summary === 'string' ? data.summary : '',
    bodyMarkdown: typeof data.bodyMarkdown === 'string' ? data.bodyMarkdown : '',
    coverMediaId: typeof data.coverMediaId === 'string' ? data.coverMediaId : null,
    coverPublicUrl: safeUrl(data.coverPublicUrl),
    tags: stringList(data.tags),
    featured: data.featured === true,
    publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
  };
}

function mapSocial(id: string, data: DocumentData): PublicSocialLink | null {
  const profileUrl = safeUrl(data.profileUrl);
  if (!profileUrl) return null;
  const mode =
    data.integrationMode === 'official_embed' || data.integrationMode === 'verified_api'
      ? data.integrationMode
      : 'link_only';
  return {
    id,
    platformKey: typeof data.platformKey === 'string' ? data.platformKey : 'custom',
    displayName: typeof data.displayName === 'string' ? data.displayName : 'Profile',
    handle: typeof data.handle === 'string' ? data.handle : '',
    profileUrl,
    category: typeof data.category === 'string' ? data.category : 'Directory',
    order: typeof data.order === 'number' ? data.order : 0,
    integrationMode: mode,
    embedId: typeof data.embedId === 'string' ? data.embedId : null,
    note: typeof data.note === 'string' ? data.note : null,
  };
}

/**
 * Queries strictly published + active documents with bounded limits.
 * Sorting runs client-side on the bounded page to avoid missing composite index failures.
 */
async function listPublicActive(colName: string, maxItems = 50) {
  try {
    const q = query(
      collection(db, colName),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      limit(maxItems)
    );
    return await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function fetchPublicSiteConfig(): Promise<PublicSiteConfig | null> {
  const path = 'siteConfig/public';
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const currently = data.currently && typeof data.currently === 'object' ? data.currently : {};
    const location =
      currently.location && typeof currently.location === 'object' ? currently.location : {};
    const precisionValues = ['hidden', 'country', 'region', 'city', 'custom'] as const;
    const precision = precisionValues.includes(location.precision)
      ? location.precision
      : 'hidden';
    const isLocVisible = location.visible === true && precision !== 'hidden';
    const rawFeatured = stringList(data.featuredRefs);
    const heroMarker = rawFeatured.find((r) => r.startsWith('heroMedia:'));
    const featuredRefs = rawFeatured.filter((r) => !r.startsWith('heroMedia:'));
    const explicitHeroId =
      typeof data.heroMediaId === 'string' && data.heroMediaId.trim()
        ? data.heroMediaId.trim()
        : heroMarker
          ? heroMarker.slice('heroMedia:'.length).trim() || null
          : null;
    const explicitHeroUrl = safeUrl(data.heroPublicUrl);

    return {
      siteTitle: typeof data.siteTitle === 'string' ? data.siteTitle : 'Vinay.World',
      tagline: typeof data.tagline === 'string' ? data.tagline : '',
      defaultTheme: data.defaultTheme === 'light' ? 'light' : 'dark',
      heroMediaId: explicitHeroId,
      heroPublicUrl: explicitHeroUrl,
      featuredRefs,
      currently: {
        listening: typeof currently.listening === 'string' ? currently.listening : '',
        watching: typeof currently.watching === 'string' ? currently.watching : '',
        reading: typeof currently.reading === 'string' ? currently.reading : '',
        mood: typeof currently.mood === 'string' ? currently.mood : '',
        updatedAt: toIso(currently.updatedAt ?? data.updatedAt),
        location: {
          visible: isLocVisible,
          precision,
          label: isLocVisible && typeof location.label === 'string' ? location.label : '',
        },
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicProfile(): Promise<PublicProfileChapter[]> {
  const snap = await listPublicActive('profile', 24);
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        slug: typeof data.slug === 'string' ? data.slug : d.id,
        title: typeof data.title === 'string' ? data.title : 'Untitled',
        body: typeof data.body === 'string' ? data.body : '',
        order: typeof data.order === 'number' ? data.order : 0,
        updatedAtIso: toIso(data.updatedAt ?? data.createdAt),
      } satisfies PublicProfileChapter;
    })
    .sort((a, b) => a.order - b.order);
}

export async function fetchPublicPosts(maxItems = 24): Promise<PublicPost[]> {
  const snap = await listPublicActive('posts', maxItems);
  return sortByDateDesc(snap.docs.map((d) => mapPost(d.id, d.data())));
}

export async function fetchPublicPostBySlug(slug: string): Promise<PublicPost | null> {
  const path = 'posts';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapPost(d.id, d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}/${slug}`);
  }
}

export async function fetchPublicMedia(maxItems = 60): Promise<PublicMedia[]> {
  const snap = await listPublicActive('media', maxItems);
  const mapped = snap.docs
    .map((d) => mapMedia(d.id, d.data()))
    .filter((item): item is PublicMedia => item !== null);
  return sortByDateDesc(mapped);
}

export async function fetchPublicTravels(maxItems = 40): Promise<PublicTravelChapter[]> {
  const snap = await listPublicActive('travels', maxItems);
  return sortTravelsByOrder(snap.docs.map((d) => mapTravel(d.id, d.data())));
}

export async function fetchPublicTravelBySlug(slug: string): Promise<{
  chapter: PublicTravelChapter;
  blocks: PublicTravelBlock[];
  mediaById: Record<string, PublicMedia>;
} | null> {
  const path = 'travels';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docSnap = snap.docs[0];
    const chapter = mapTravel(docSnap.id, docSnap.data());

    const blocksSnap = await getDocs(
      query(collection(db, 'travels', docSnap.id, 'blocks'), limit(100))
    );
    const blocks: PublicTravelBlock[] = blocksSnap.docs
      .map((b) => {
        const d = b.data();
        const validTypes = ['prose', 'image', 'gallery', 'quote', 'note'] as const;
        return {
          id: b.id,
          order: typeof d.order === 'number' ? d.order : 0,
          type: validTypes.includes(d.type) ? d.type : 'prose',
          content: typeof d.content === 'string' ? d.content : '',
          caption: typeof d.caption === 'string' ? d.caption : null,
          mediaIds: stringList(d.mediaIds),
        };
      })
      .sort((a, b) => a.order - b.order);

    const referencedIds = Array.from(new Set(blocks.flatMap((b) => b.mediaIds))).slice(0, 40);
    const mediaById: Record<string, PublicMedia> = {};
    if (referencedIds.length > 0) {
      const mediaSnap = await listPublicActive('media', 60);
      for (const mDoc of mediaSnap.docs) {
        if (!referencedIds.includes(mDoc.id)) continue;
        const parsed = mapMedia(mDoc.id, mDoc.data());
        if (parsed) mediaById[mDoc.id] = parsed;
      }
    }

    return { chapter, blocks, mediaById };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}/${slug}`);
  }
}

export async function fetchPublicCulture(maxItems = 50): Promise<PublicCultureItem[]> {
  const snap = await listPublicActive('culture', maxItems);
  return sortByDateDesc(snap.docs.map((d) => mapCulture(d.id, d.data())));
}

export async function fetchPublicJournal(maxItems = 50): Promise<PublicJournalEntry[]> {
  const snap = await listPublicActive('journal', maxItems);
  return sortByDateDesc(snap.docs.map((d) => mapJournal(d.id, d.data())));
}

export async function fetchPublicJournalBySlug(slug: string): Promise<PublicJournalEntry | null> {
  const path = 'journal';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return mapJournal(d.id, d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}/${slug}`);
  }
}

export async function fetchPublicCollections(maxItems = 40): Promise<PublicCollectionShelf[]> {
  const snap = await listPublicActive('collections', maxItems);
  return snap.docs
    .map((d) => mapCollection(d.id, d.data()))
    .sort((a, b) => a.order - b.order);
}

export async function fetchPublicCollectionBySlug(slug: string): Promise<{
  shelf: PublicCollectionShelf;
  items: PublicCollectionItem[];
} | null> {
  const path = 'collections';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const shelfDoc = snap.docs[0];
    const shelf = mapCollection(shelfDoc.id, shelfDoc.data());

    const itemsSnap = await getDocs(
      query(collection(db, 'collections', shelfDoc.id, 'items'), limit(100))
    );
    const items: PublicCollectionItem[] = itemsSnap.docs
      .map((i) => {
        const d = i.data();
        return {
          id: i.id,
          title: typeof d.title === 'string' ? d.title : 'Untitled item',
          note: typeof d.note === 'string' ? d.note : '',
          externalUrl: safeUrl(d.externalUrl),
          mediaId: typeof d.mediaId === 'string' ? d.mediaId : null,
          publicUrl: safeUrl(d.publicUrl),
          year: typeof d.year === 'string' ? d.year : null,
          order: typeof d.order === 'number' ? d.order : 0,
        };
      })
      .sort((a, b) => a.order - b.order);

    return { shelf, items };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${path}/${slug}`);
  }
}

export async function fetchPublicSocials(maxItems = 30): Promise<PublicSocialLink[]> {
  const path = 'socials';
  try {
    const q = query(
      collection(db, path),
      where('isVisible', '==', true),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSocial(d.id, d.data()))
      .filter((item): item is PublicSocialLink => item !== null)
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Queries optional published timeline milestones.
 * Gracefully returns [] if the optional `timeline` rules are not deployed yet.
 */
export async function fetchPublicTimeline(maxItems = 50): Promise<PublicTimelineEntry[]> {
  try {
    const q = query(
      collection(db, 'timeline'),
      where('visibility', '==', 'published'),
      where('status', '==', 'active'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          yearLabel: typeof data.yearLabel === 'string' ? data.yearLabel : '',
          period: typeof data.period === 'string' ? data.period : '',
          locationLabel: typeof data.locationLabel === 'string' ? data.locationLabel : '',
          title: typeof data.title === 'string' ? data.title : 'Untitled milestone',
          summary: typeof data.summary === 'string' ? data.summary : '',
          order: typeof data.order === 'number' ? data.order : 0,
          publishedAtIso: toIso(data.publishedAt ?? data.createdAt),
        } satisfies PublicTimelineEntry;
      })
      .sort((a, b) => a.order - b.order);
  } catch {
    return [];
  }
}

export async function fetchHomePayload(): Promise<HomePagePayload> {
  const [siteConfig, posts, media, travels, journal, culture, collections, socials] =
    await Promise.all([
      fetchPublicSiteConfig(),
      fetchPublicPosts(12),
      fetchPublicMedia(12),
      fetchPublicTravels(12),
      fetchPublicJournal(12),
      fetchPublicCulture(12),
      fetchPublicCollections(6),
      fetchPublicSocials(12),
    ]);

  let resolvedSiteConfig = siteConfig;
  if (siteConfig?.heroMediaId && !siteConfig.heroPublicUrl) {
    const inLoaded = media.find((m) => m.id === siteConfig.heroMediaId && m.mediaType === 'image');
    if (inLoaded) {
      resolvedSiteConfig = { ...siteConfig, heroPublicUrl: inLoaded.publicUrl };
    } else {
      try {
        const heroSnap = await getDoc(doc(db, 'media', siteConfig.heroMediaId));
        if (heroSnap.exists()) {
          const d = heroSnap.data();
          if (d.visibility === 'published' && d.status === 'active') {
            const mapped = mapMedia(heroSnap.id, d);
            if (mapped && mapped.mediaType === 'image') {
              resolvedSiteConfig = { ...siteConfig, heroPublicUrl: mapped.publicUrl };
            }
          }
        }
      } catch {
        // Leave heroPublicUrl unset if selected media is no longer public/accessible.
      }
    }
  }

  return {
    siteConfig: resolvedSiteConfig,
    featuredPosts: posts.filter((p) => p.featured).slice(0, 4).length > 0
      ? posts.filter((p) => p.featured).slice(0, 4)
      : posts.slice(0, 4),
    featuredMedia: media.slice(0, 6),
    featuredTravels: travels.filter((t) => t.featured).slice(0, 4).length > 0
      ? travels.filter((t) => t.featured).slice(0, 4)
      : travels.slice(0, 4),
    recentJournal: journal.slice(0, 4),
    cultureRotation: culture.filter((c) => c.inRotation).slice(0, 4).length > 0
      ? culture.filter((c) => c.inRotation).slice(0, 4)
      : culture.slice(0, 4),
    collections: collections.slice(0, 3),
    socials,
    counts: {
      posts: posts.length,
      media: media.length,
      travels: travels.length,
      journal: journal.length,
      culture: culture.length,
      collections: collections.length,
      socials: socials.length,
    },
  };
}

export function formatEditorialDate(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}
