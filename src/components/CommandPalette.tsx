import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Film,
  Layers,
  Milestone,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  fetchPublicCollections,
  fetchPublicCulture,
  fetchPublicJournal,
  fetchPublicTravels,
} from '@/lib/publicRepository';
import { EDITORIAL_EASE } from './EditorialPrimitives';

interface PaletteItem {
  id: string;
  group: 'Pages' | 'Journal' | 'Travels' | 'Culture' | 'Collections';
  title: string;
  subtitle?: string;
  to: string;
  keywords?: string;
}

const STATIC_PAGES: PaletteItem[] = [
  { id: 'page-home', group: 'Pages', title: 'Home', subtitle: 'Curated overview & Currently strip', to: '/' },
  { id: 'page-visuals', group: 'Pages', title: 'Visuals', subtitle: 'Photography & motion archive', to: '/visuals' },
  { id: 'page-travels', group: 'Pages', title: 'Travels', subtitle: 'Destination chapters & stories', to: '/travels' },
  { id: 'page-culture', group: 'Pages', title: 'Culture', subtitle: 'Music, film, books & recommendations', to: '/culture' },
  { id: 'page-journal', group: 'Pages', title: 'Journal', subtitle: 'Essays, moments & dispatches', to: '/journal' },
  { id: 'page-collections', group: 'Pages', title: 'Collections', subtitle: 'Curated shelves & references', to: '/collections' },
  { id: 'page-timeline', group: 'Pages', title: 'Timeline', subtitle: 'Footprints & milestones', to: '/timeline', keywords: 'history singrauli bhopal bengaluru' },
  { id: 'page-about', group: 'Pages', title: 'About', subtitle: 'Personal chapters & background', to: '/about' },
  { id: 'page-socials', group: 'Pages', title: 'Socials', subtitle: 'Directory & official embeds', to: '/socials' },
];

// Session-scoped cache so opening the palette doesn't re-read Firestore every time.
let cachedDynamicItems: PaletteItem[] | null = null;
let inflightLoad: Promise<PaletteItem[]> | null = null;

async function loadPublicIndex(): Promise<PaletteItem[]> {
  if (cachedDynamicItems) return cachedDynamicItems;
  if (inflightLoad) return inflightLoad;

  inflightLoad = (async () => {
    const [journalRes, travelsRes, cultureRes, collectionsRes] = await Promise.allSettled([
      fetchPublicJournal(30),
      fetchPublicTravels(30),
      fetchPublicCulture(30),
      fetchPublicCollections(24),
    ]);

    const out: PaletteItem[] = [];

    if (journalRes.status === 'fulfilled') {
      for (const j of journalRes.value) {
        out.push({
          id: `journal-${j.id}`,
          group: 'Journal',
          title: j.title,
          subtitle: j.category,
          to: `/journal/${j.slug}`,
          keywords: [j.excerpt, ...j.tags].join(' '),
        });
      }
    }

    if (travelsRes.status === 'fulfilled') {
      for (const t of travelsRes.value) {
        out.push({
          id: `travel-${t.id}`,
          group: 'Travels',
          title: t.title,
          subtitle: [t.regionLabel, t.countryLabel, t.year].filter(Boolean).join(' · '),
          to: `/travels/${t.slug}`,
          keywords: t.summary,
        });
      }
    }

    if (cultureRes.status === 'fulfilled') {
      for (const c of cultureRes.value) {
        out.push({
          id: `culture-${c.id}`,
          group: 'Culture',
          title: c.title,
          subtitle: [c.type, c.creator, c.year].filter(Boolean).join(' · '),
          to: '/culture',
          keywords: c.reflection,
        });
      }
    }

    if (collectionsRes.status === 'fulfilled') {
      for (const col of collectionsRes.value) {
        out.push({
          id: `collection-${col.id}`,
          group: 'Collections',
          title: col.title,
          subtitle: col.description ? col.description.slice(0, 70) : 'Collection shelf',
          to: `/collections/${col.slug}`,
          keywords: col.description,
        });
      }
    }

    cachedDynamicItems = out;
    inflightLoad = null;
    return out;
  })();

  return inflightLoad;
}

function GroupIcon({ group }: { group: PaletteItem['group'] }) {
  switch (group) {
    case 'Journal':
      return <BookOpen className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Travels':
      return <Compass className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Culture':
      return <Film className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Collections':
      return <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    default:
      return <Sparkles className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
  }
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [queryText, setQueryText] = useState('');
  const [dynamicItems, setDynamicItems] = useState<PaletteItem[]>(cachedDynamicItems ?? []);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQueryText('');
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());

    if (!cachedDynamicItems) {
      setLoadingIndex(true);
      void loadPublicIndex()
        .then((items) => setDynamicItems(items))
        .finally(() => setLoadingIndex(false));
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const all = [...STATIC_PAGES, ...dynamicItems];
    if (!q) {
      return [...STATIC_PAGES, ...dynamicItems.slice(0, 12)];
    }
    return all.filter((item) => {
      const hay = `${item.title} ${item.subtitle ?? ''} ${item.group} ${item.keywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [queryText, dynamicItems]);

  useEffect(() => {
    if (activeIndex >= results.length) {
      setActiveIndex(Math.max(0, results.length - 1));
    }
  }, [results.length, activeIndex]);

  const handleSelect = (item: PaletteItem) => {
    onClose();
    navigate(item.to);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((idx) => (results.length === 0 ? 0 : (idx + 1) % results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((idx) =>
          results.length === 0 ? 0 : (idx - 1 + results.length) % results.length
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        handleSelect(results[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, results, activeIndex]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick jump search"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-xs px-4 pt-[12vh] pb-8"
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[var(--bg-subtle)]/98 border border-black/15 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[72vh]"
          >
            {/* Search bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/10 dark:border-white/10">
              <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to pages, journal essays, travels, culture, collections..."
                aria-label="Search Vinay.World"
                aria-controls="command-palette-list"
                className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results list */}
            <div
              id="command-palette-list"
              role="listbox"
              className="overflow-y-auto py-2 divide-y divide-black/5 dark:divide-white/5"
            >
              {results.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-2">
                  <Milestone className="w-5 h-5 text-[var(--text-muted)] mx-auto" aria-hidden="true" />
                  <p className="text-sm text-[var(--text-secondary)]">
                    No matches for “{queryText}”
                  </p>
                </div>
              ) : (
                results.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full px-4 py-3 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-black/[0.05] dark:bg-white/[0.06] text-[var(--text)]'
                          : 'text-[var(--text-secondary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GroupIcon group={item.group} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text)] truncate">
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="font-mono text-[10px] tracking-[0.03em] text-[var(--text-muted)] truncate">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                          {item.group}
                        </span>
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-transform ${
                            isActive ? 'text-[var(--accent)] translate-x-0.5' : 'text-[var(--text-muted)] opacity-50'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer key hints */}
            <div className="px-4 py-2.5 border-t border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
              {loadingIndex && <span>Indexing archive…</span>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
