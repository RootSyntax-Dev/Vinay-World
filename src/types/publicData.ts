export interface PublicSiteConfig {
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
    updatedAt?: string;
    location: {
      visible: boolean;
      precision: 'hidden' | 'country' | 'region' | 'city' | 'custom';
      label: string;
    };
  };
}

export interface PublicProfileChapter {
  id: string;
  slug: string;
  title: string;
  body: string;
  order: number;
  updatedAtIso?: string;
}

export interface PublicPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyMarkdown: string;
  coverMediaId?: string | null;
  coverPublicUrl?: string | null;
  tags: string[];
  featured: boolean;
  publishedAtIso?: string;
}

export interface PublicMedia {
  id: string;
  title: string;
  mediaType: 'image' | 'video';
  series: string;
  caption: string;
  altText: string;
  publicUrl: string;
  exifSafe?: {
    camera?: string;
    lens?: string;
    focalLength?: string;
    aperture?: string;
    iso?: string;
  };
  publishedAtIso?: string;
}

export interface PublicTravelChapter {
  id: string;
  slug: string;
  title: string;
  regionLabel: string;
  countryLabel: string;
  year: string;
  summary: string;
  coverMediaId?: string | null;
  coverPublicUrl?: string | null;
  featured: boolean;
  order: number;
  createdAtIso?: string;
  publishedAtIso?: string;
}

export interface PublicTravelBlock {
  id: string;
  order: number;
  type: 'prose' | 'image' | 'gallery' | 'quote' | 'note';
  content: string;
  caption?: string | null;
  mediaIds: string[];
}

export interface PublicCultureItem {
  id: string;
  type: 'music' | 'playlist' | 'film' | 'series' | 'book' | 'game';
  title: string;
  creator: string;
  year: string;
  reflection: string;
  externalUrl?: string | null;
  embedProvider: 'youtube' | 'spotify' | 'none';
  embedId?: string | null;
  inRotation: boolean;
  publishedAtIso?: string;
}

export interface PublicJournalEntry {
  id: string;
  slug: string;
  title: string;
  category: 'moment' | 'essay' | 'dispatch';
  excerpt: string;
  bodyMarkdown: string;
  coverMediaId?: string | null;
  coverPublicUrl?: string | null;
  tags: string[];
  publishedAtIso?: string;
}

export interface PublicCollectionShelf {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverMediaId?: string | null;
  coverPublicUrl?: string | null;
  order: number;
  publishedAtIso?: string;
}

export interface PublicCollectionItem {
  id: string;
  title: string;
  note: string;
  externalUrl?: string | null;
  mediaId?: string | null;
  publicUrl?: string | null;
  year?: string | null;
  order: number;
}

export interface PublicSocialLink {
  id: string;
  platformKey: string;
  displayName: string;
  handle: string;
  profileUrl: string;
  category: string;
  order: number;
  integrationMode: 'link_only' | 'official_embed' | 'verified_api';
  embedId?: string | null;
  note?: string | null;
}

export interface PublicTimelineEntry {
  id: string;
  yearLabel: string;
  period: string;
  locationLabel: string;
  title: string;
  summary: string;
  order: number;
  publishedAtIso?: string;
}

export interface HomePagePayload {
  siteConfig: PublicSiteConfig | null;
  featuredPosts: PublicPost[];
  featuredMedia: PublicMedia[];
  featuredTravels: PublicTravelChapter[];
  recentJournal: PublicJournalEntry[];
  cultureRotation: PublicCultureItem[];
  collections: PublicCollectionShelf[];
  socials: PublicSocialLink[];
  counts?: {
    posts: number;
    media: number;
    travels: number;
    journal: number;
    culture: number;
    collections: number;
    socials: number;
  };
}
