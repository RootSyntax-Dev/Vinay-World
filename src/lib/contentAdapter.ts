import {
  PLACEHOLDER_COLLECTIONS,
  PLACEHOLDER_CULTURE,
  PLACEHOLDER_HOME_SPREAD,
  PLACEHOLDER_JOURNAL,
  PLACEHOLDER_SOCIALS,
  PLACEHOLDER_TRAVELS,
  PLACEHOLDER_VISUALS,
} from '@/data/placeholders';
import {
  ContentStatus,
  ContentVisibility,
  EditorialCollection,
  EditorialCultureItem,
  EditorialJournalEntry,
  EditorialTravel,
  EditorialVisual,
  HomeSpreadData,
  SocialDirectoryEntry,
} from '@/types/content';

/**
 * Phase 1 Frontend-Only Content Adapter.
 * Enforces the same visibility/status contract planned for Cloud Firestore in Phase 2+
 * without importing or configuring any backend/Firebase SDK.
 */
function isPubliclyReadable<T extends { visibility: ContentVisibility; status: ContentStatus }>(
  item: T
): boolean {
  return item.visibility === ContentVisibility.Published && item.status === ContentStatus.Active;
}

export const contentAdapter = {
  getHomeSpread(): HomeSpreadData {
    return PLACEHOLDER_HOME_SPREAD;
  },
  getVisuals(): EditorialVisual[] {
    return PLACEHOLDER_VISUALS.filter(isPubliclyReadable);
  },
  getTravels(): EditorialTravel[] {
    return PLACEHOLDER_TRAVELS.filter(isPubliclyReadable);
  },
  getJournalEntries(): EditorialJournalEntry[] {
    return PLACEHOLDER_JOURNAL.filter(isPubliclyReadable);
  },
  getCultureItems(): EditorialCultureItem[] {
    return PLACEHOLDER_CULTURE.filter(isPubliclyReadable);
  },
  getCollections(): EditorialCollection[] {
    return PLACEHOLDER_COLLECTIONS.filter(isPubliclyReadable);
  },
  getSocialDirectory(): SocialDirectoryEntry[] {
    return PLACEHOLDER_SOCIALS.filter((entry) => entry.isVisible).sort(
      (a, b) => a.order - b.order
    );
  },
};
