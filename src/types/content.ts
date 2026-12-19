export enum ContentVisibility {
  Draft = 'draft',
  Private = 'private',
  Published = 'published',
}

export enum ContentStatus {
  Active = 'active',
  Trashed = 'trashed',
}

export enum LocationPrecision {
  Hidden = 'hidden',
  Country = 'country',
  Region = 'region',
  City = 'city',
  Custom = 'custom',
}

export enum SocialIntegrationMode {
  LinkOnly = 'link_only',
  OfficialEmbed = 'official_embed',
  VerifiedApi = 'verified_api',
}

export enum VisualCategory {
  Photography = 'photography',
  Film = 'film',
  BehindTheScenes = 'behind_the_scenes',
}

export interface LocationSnapshot {
  /** Independent toggle — defaults false so general location is hidden unless approved. */
  visible: boolean;
  precision: LocationPrecision;
  label: string;
}

export interface CurrentlySnapshot {
  listening: string;
  watching: string;
  reading: string;
  mood: string;
  updatedAt: string;
  location: LocationSnapshot;
}

export interface EditorialVisual {
  id: string;
  title: string;
  category: VisualCategory;
  imageUrl: string;
  aspectClass: string;
  alt: string;
  caption: string;
  dateLabel: string;
  series: string;
  safeExif?: {
    camera: string;
    lens: string;
    focalLength: string;
    aperture: string;
  };
  visibility: ContentVisibility;
  status: ContentStatus;
}

export interface EditorialTravel {
  id: string;
  slug: string;
  indexLabel: string;
  title: string;
  regionLabel: string;
  year: string;
  excerpt: string;
  coverUrl: string;
  alt: string;
  durationLabel: string;
  visibility: ContentVisibility;
  status: ContentStatus;
}

export interface EditorialJournalEntry {
  id: string;
  slug: string;
  title: string;
  category: 'Essay' | 'Moment' | 'Dispatch';
  dateLabel: string;
  readTime: string;
  excerpt: string;
  coverUrl?: string;
  alt?: string;
  visibility: ContentVisibility;
  status: ContentStatus;
}

export interface EditorialCultureItem {
  id: string;
  type: 'Music' | 'Playlist' | 'Film' | 'Book' | 'Series';
  title: string;
  creator: string;
  year: string;
  reflection: string;
  coverUrl?: string;
  alt?: string;
  inRotation?: boolean;
  embedProvider?: 'youtube' | 'spotify' | 'none';
  visibility: ContentVisibility;
  status: ContentStatus;
}

export interface EditorialCollection {
  id: string;
  slug: string;
  indexLabel: string;
  title: string;
  itemCountLabel: string;
  description: string;
  coverUrl?: string;
  alt?: string;
  visibility: ContentVisibility;
  status: ContentStatus;
}

export interface SocialDirectoryEntry {
  id: string;
  platformKey:
    | 'instagram'
    | 'youtube'
    | 'spotify'
    | 'facebook'
    | 'x'
    | 'tiktok'
    | 'letterboxd'
    | 'github'
    | 'threads'
    | 'custom';
  displayName: string;
  handle: string;
  profileUrl: string;
  category: string;
  order: number;
  isVisible: boolean;
  integrationMode: SocialIntegrationMode;
  note: string;
}

export interface HomeSpreadData {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    imageUrl: string;
    alt: string;
    ctaLabel: string;
    ctaTo: string;
    caption: string;
  };
  currently: CurrentlySnapshot;
  featuredTravel: EditorialTravel;
  featuredVisual: EditorialVisual;
  featuredCulture: EditorialCultureItem;
  featuredJournal: EditorialJournalEntry;
  recentJournal: EditorialJournalEntry[];
  collectionsPreview: EditorialCollection[];
}
