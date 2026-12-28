export type Visibility = 'draft' | 'private' | 'published';
export type RecordStatus = 'active' | 'trashed';
export type LocationPrecision = 'hidden' | 'country' | 'region' | 'city' | 'custom';

export type SoftDeletableCollection =
  | 'profile'
  | 'posts'
  | 'media'
  | 'travels'
  | 'culture'
  | 'journal'
  | 'collections'
  | 'timeline';

export interface AdminSiteConfigPublic {
  siteTitle: string;
  tagline: string;
  defaultTheme: 'dark' | 'light';
  heroMediaId?: string | null;
  heroPublicUrl?: string | null;
  featuredRefs: string[];
  currently: {
    listening: string;
    watching: string;
    reading: string;
    mood: string;
    updatedAtIso?: string;
    location: {
      visible: boolean;
      precision: LocationPrecision;
      label: string;
    };
  };
  ownerId: string;
  updatedAtIso?: string;
}

export interface AdminSiteConfigPrivate {
  ownerId: string;
  stripExifGpsDefault: boolean;
  requireServerExifVerify: boolean;
  integrationFlags: Record<string, boolean>;
  lastExportAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminSocialRecord {
  id: string;
  ownerId: string;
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
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminProfileRecord {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  body: string;
  order: number;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminPostRecord {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  tags: string[];
  featured: boolean;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminMediaRecord {
  id: string;
  ownerId: string;
  title: string;
  mediaType: 'image' | 'video';
  series: string;
  caption: string;
  altText: string;
  storageBucketArea: 'private' | 'public';
  storagePath: string;
  publicUrl: string | null;
  secure_url?: string | null;
  public_id?: string | null;
  thumbnailPath: string | null;
  mimeType: string;
  byteSize: number;
  checksumSha256: string | null;
  exifGpsStripped: boolean;
  exifGpsVerified: boolean;
  exifSafe: {
    camera?: string;
    lens?: string;
    focalLength?: string;
    aperture?: string;
    iso?: string;
  };
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminTravelRecord {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  regionLabel: string;
  countryLabel: string;
  year: string;
  summary: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  featured: boolean;
  order: number;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminTravelBlockRecord {
  id: string;
  ownerId: string;
  order: number;
  type: 'prose' | 'image' | 'gallery' | 'quote' | 'note';
  content: string;
  caption: string | null;
  mediaIds: string[];
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminCultureRecord {
  id: string;
  ownerId: string;
  type: 'music' | 'playlist' | 'film' | 'series' | 'book' | 'game';
  title: string;
  creator: string;
  year: string;
  reflection: string;
  externalUrl: string | null;
  embedProvider: 'youtube' | 'spotify' | 'none';
  embedId: string | null;
  inRotation: boolean;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminJournalRecord {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  category: 'moment' | 'essay' | 'dispatch';
  excerpt: string;
  bodyMarkdown: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  tags: string[];
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminCollectionRecord {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string;
  coverMediaId: string | null;
  coverPublicUrl: string | null;
  order: number;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminCollectionItemRecord {
  id: string;
  ownerId: string;
  title: string;
  note: string;
  externalUrl: string | null;
  mediaId: string | null;
  publicUrl: string | null;
  year: string | null;
  order: number;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminTimelineRecord {
  id: string;
  ownerId: string;
  yearLabel: string;
  period: string;
  locationLabel: string;
  title: string;
  summary: string;
  order: number;
  visibility: Visibility;
  status: RecordStatus;
  trashedAtIso?: string;
  publishedAtIso?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminDeletionJobRecord {
  id: string;
  ownerId: string;
  entityType: string;
  entityId: string;
  storagePaths: string[];
  status: 'pending' | 'completed' | 'failed';
  lastError: string | null;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface AdminRecentItem {
  id: string;
  collection: SoftDeletableCollection | 'socials';
  title: string;
  visibility: Visibility | 'visible' | 'hidden';
  status: RecordStatus;
  updatedAtIso?: string;
  route: string;
}

export interface AdminTrashedItem {
  id: string;
  collection: SoftDeletableCollection;
  title: string;
  trashedAtIso?: string;
  updatedAtIso?: string;
  storagePath?: string;
  publicUrl?: string | null;
  public_id?: string | null;
}

export interface AdminSectionSummary {
  key: string;
  label: string;
  description: string;
  route: string;
  published: number;
  draft: number;
  privateCount: number;
  total: number;
}

export interface AdminAttentionItem {
  id: string;
  section: string;
  title: string;
  issue: string;
  route: string;
}

export interface AdminDashboardSnapshot {
  publishedPostsCount: number;
  draftCount: number;
  privateCount: number;
  mediaCount: number;
  travelCount: number;
  journalCount: number;
  trashCount: number;
  recentlyUpdated: AdminRecentItem[];
  sectionSummaries?: AdminSectionSummary[];
  needsAttention?: AdminAttentionItem[];
}
