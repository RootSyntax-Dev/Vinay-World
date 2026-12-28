import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Compass,
  Film,
  Layers,
  Milestone,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  fetchPublicCollectionBySlug,
  fetchPublicCollections,
  fetchPublicCulture,
  fetchPublicJournal,
  fetchPublicMedia,
  fetchPublicPosts,
  fetchPublicTravels,
} from '@/lib/publicRepository';
import { EDITORIAL_EASE } from './EditorialPrimitives';

interface PaletteItem {
  id: string;
  group: 'Pages' | 'Stories' | 'Journal' | 'Travels' | 'Visuals' | 'Collections' | 'Culture';
  title: string;
  subtitle?: string;
  to: string;
  thumbUrl?: string | null;
  keywords?: string;
}

const STATIC_PAGES: PaletteItem[] = [
  { id: 'page-home', group: 'Pages', title: 'Home', subtitle: 'Curated overview & Currently strip', to: '/' },
  { id: 'page-visuals', group: 'Pages', title: 'Visuals', subtitle: 'Photo Gallery & motion archive', to: '/visuals' },
  { id: 'page-travels', group: 'Pages', title: 'Travels', subtitle: 'Journey Chapters & field notes', to: '/travels' },
  { id: 'page-journal', group: 'Pages', title: 'Journal', subtitle: 'Essays, moments & dispatches', to: '/journal' },
  { id: 'page-collections', group: 'Pages', title: 'Collections', subtitle: 'Curated Lists & shelves', to: '/collections' },
  { id: 'page-culture', group: 'Pages', title: 'Culture', subtitle: 'Favorites & media rotation', to: '/culture' },
  { id: 'page-timeline', group: 'Pages', title: 'Timeline', subtitle: 'Footprints & milestones', to: '/timeline', keywords: 'history singrauli bhopal bengaluru' },
  { id: 'page-about', group: 'Pages', title: 'About', subtitle: 'Story & principles', to: '/about' },
  { id: 'page-socials', group: 'Pages', title: 'Socials', subtitle: 'Directory & official embeds', to: '/socials' },
];

// Session-scoped cache so opening the palette doesn't re-read Firestore every time.
let cachedDynamicItems: PaletteItem[] | null = null;
let inflightLoad: Promise<PaletteItem[]> | null = null;

async function loadPublicIndex(): Promise<PaletteItem[]> {
  if (cachedDynamicItems) return cachedDynamicItems;
  if (inflightLoad) return inflightLoad;

  inflightLoad = (async () => {
    const [postsRes, journalRes, travelsRes, mediaRes, collectionsRes, cultureRes] =
      await Promise.allSettled([
        fetchPublicPosts(24),
        fetchPublicJournal(36),
        fetchPublicTravels(36),
        fetchPublicMedia(36),
        fetchPublicCollections(24),
        fetchPublicCulture(30),
      ]);

    const out: PaletteItem[] = [];

    if (postsRes.status === 'fulfilled') {
      for (const p of postsRes.value) {
        out.push({
          id: `story-${p.id}`,
          group: 'Stories',
          title: p.title,
          subtitle: p.summary ? p.summary.slice(0, 72) : 'Featured Story',
          to: `/stories/${encodeURIComponent(p.slug)}`,
          thumbUrl: p.coverPublicUrl,
          keywords: [p.summary, ...p.tags].join(' '),
        });
      }
    }

    if (journalRes.status === 'fulfilled') {
      for (const j of journalRes.value) {
        out.push({
          id: `journal-${j.id}`,
          group: 'Journal',
          title: j.title,
          subtitle: j.category,
          to: `/journal/${encodeURIComponent(j.slug)}`,
          thumbUrl: j.coverPublicUrl,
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
          to: `/travels/${encodeURIComponent(t.slug)}`,
          thumbUrl: t.coverPublicUrl,
          keywords: t.summary,
        });
      }
    }

    if (mediaRes.status === 'fulfilled') {
      for (const m of mediaRes.value) {
        out.push({
          id: `visual-${m.id}`,
          group: 'Visuals',
          title: m.title,
          subtitle: [m.series, m.mediaType === 'video' ? 'Video' : 'Photo'].filter(Boolean).join(' · '),
          to: `/visuals?series=${encodeURIComponent(m.series)}`,
          thumbUrl: m.mediaType === 'image' ? m.publicUrl : null,
          keywords: [m.series, m.caption, m.altText].join(' '),
        });
      }
    }

    if (collectionsRes.status === 'fulfilled') {
      const shelves = collectionsRes.value;
      for (const col of shelves) {
        out.push({
          id: `collection-${col.id}`,
          group: 'Collections',
          title: col.title,
          subtitle: col.description ? col.description.slice(0, 72) : 'Collection shelf',
          to: `/collections/${encodeURIComponent(col.slug)}`,
          thumbUrl: col.coverPublicUrl,
          keywords: col.description,
        });
      }

      const itemLists = await Promise.allSettled(
        shelves.slice(0, 12).map((col) => fetchPublicCollectionBySlug(col.slug))
      );
      for (const res of itemLists) {
        if (res.status !== 'fulfilled' || !res.value) continue;
        const { shelf, items } = res.value;
        for (const it of items) {
          out.push({
            id: `collection-item-${shelf.id}-${it.id}`,
            group: 'Collections',
            title: it.title,
            subtitle: [shelf.title, it.year].filter(Boolean).join(' · '),
            to: `/collections/${encodeURIComponent(shelf.slug)}`,
            thumbUrl: it.publicUrl || shelf.coverPublicUrl,
            keywords: [shelf.title, it.note, it.year].filter(Boolean).join(' '),
          });
        }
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

    cachedDynamicItems = out;
    inflightLoad = null;
    return out;
  })();

  return inflightLoad;
}

function GroupIcon({ group }: { group: PaletteItem['group'] }) {
  switch (group) {
    case 'Stories':
      return <Sparkles className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
    case 'Journal':
      return <BookOpen className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Travels':
      return <Compass className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Visuals':
      return <Camera className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Culture':
      return <Film className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    case 'Collections':
      return <Layers className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />;
    default:
      return <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />;
  }
}

const FILTER_TABS: Array<'All' | PaletteItem['group']> = [
  'All',
  'Stories',
  'Journal',
  'Travels',
  'Visuals',
  'Collections',
  'Culture',
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRowRef = useRef<HTMLButtonElement | null>(null);
  const [queryText, setQueryText] = useState('');
  const [activeGroup, setActiveGroup] = useState<'All' | PaletteItem['group']>('All');
  const [dynamicItems, setDynamicItems] = useState<PaletteItem[]>(cachedDynamicItems ?? []);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQueryText('');
    setActiveGroup('All');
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
    const pool = activeGroup === 'All' ? all : all.filter((item) => item.group === activeGroup);
    if (!q) {
      return activeGroup === 'All' ? [...STATIC_PAGES, ...dynamicItems.slice(0, 18)] : pool.slice(0, 30);
    }
    return pool.filter((item) => {
      const hay = `${item.title} ${item.subtitle ?? ''} ${item.group} ${item.keywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [queryText, activeGroup, dynamicItems]);

  const groupedResults = useMemo(() => {
    const order: PaletteItem['group'][] = [
      'Stories',
      'Journal',
      'Travels',
      'Visuals',
      'Collections',
      'Culture',
      'Pages',
    ];
    const buckets = new Map<PaletteItem['group'], Array<{ item: PaletteItem; flatIndex: number }>>();
    results.forEach((item, flatIndex) => {
      const list = buckets.get(item.group) ?? [];
      list.push({ item, flatIndex });
      buckets.set(item.group, list);
    });
    const ordered: Array<{ group: PaletteItem['group']; items: Array<{ item: PaletteItem; flatIndex: number }> }> = [];
    for (const g of order) {
      const entries = buckets.get(g);
      if (entries && entries.length > 0) {
        ordered.push({ group: g, items: entries });
      }
    }
    return ordered;
  }, [results]);

  const flatOrderedResults = useMemo(
    () => groupedResults.flatMap((g) => g.items.map((x) => x.item)),
    [groupedResults]
  );

  useEffect(() => {
    if (activeIndex >= results.length) {
      setActiveIndex(Math.max(0, results.length - 1));
    }
  }, [results.length, activeIndex]);

  useEffect(() => {
    if (!open) return;
    activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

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
        setActiveIndex((idx) => (flatOrderedResults.length === 0 ? 0 : (idx + 1) % flatOrderedResults.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((idx) =>
          flatOrderedResults.length === 0 ? 0 : (idx - 1 + flatOrderedResults.length) % flatOrderedResults.length
        );
      } else if (e.key === 'Enter' && flatOrderedResults[activeIndex]) {
        e.preventDefault();
        handleSelect(flatOrderedResults[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, flatOrderedResults, activeIndex]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Quick search across archive"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-xs px-4 pt-[10vh] pb-8"
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--bg-subtle)] border border-[var(--border-strong)] shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
          >
            {/* Search bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)] bg-[var(--bg)]">
              <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search stories, journal, travels, visuals, collections..."
                aria-label="Search Vinay.World"
                aria-controls="command-palette-list"
                className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive section filter bar */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-[var(--border)] overflow-x-auto bg-[var(--bg-subtle)]">
              {FILTER_TABS.map((tab) => {
                const isSelected = activeGroup === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveGroup(tab);
                      setActiveIndex(0);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Results list */}
            <div
              id="command-palette-list"
              role="listbox"
              className="overflow-y-auto py-1 divide-y divide-[var(--border)]/60"
            >
              {groupedResults.length === 0 ? (
                <div className="px-5 py-12 text-center space-y-2">
                  <Milestone className="w-5 h-5 text-[var(--text-muted)] mx-auto" aria-hidden="true" />
                  <p className="text-sm text-[var(--text-secondary)]">
                    {loadingIndex ? 'Searching archive…' : `No matches for “${queryText || activeGroup}”`}
                  </p>
                </div>
              ) : (
                (() => {
                  let runningIdx = 0;
                  return groupedResults.map(({ group, items }) => (
                    <div key={group} className="pb-1">
                      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-1.5 bg-[var(--bg)]/95 backdrop-blur-xs border-y border-[var(--border)]/60 font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
                        <span>{group}</span>
                        <span className="tabular-nums">{items.length}</span>
                      </div>
                      <div className="divide-y divide-[var(--border)]/40">
                        {items.map(({ item }) => {
                          const visualIdx = runningIdx++;
                          const isActive = visualIdx === activeIndex;
                          return (
                            <button
                              key={item.id}
                              ref={isActive ? activeRowRef : null}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              onMouseEnter={() => setActiveIndex(visualIdx)}
                              onClick={() => handleSelect(item)}
                              className={`w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-[var(--surface)] text-[var(--text)]'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface)]/60'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {item.thumbUrl ? (
                                  <img
                                    src={item.thumbUrl}
                                    alt=""
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 rounded object-cover object-[50%_20%] shrink-0 bg-[var(--surface)] border border-[var(--border)]"
                                  />
                                ) : (
                                  <span className="w-9 h-9 rounded shrink-0 flex items-center justify-center bg-[var(--bg)] border border-[var(--border)]">
                                    <GroupIcon group={item.group} />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-[var(--text)] truncate">
                                    {item.title}
                                  </p>
                                  {item.subtitle && (
                                    <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                                      {item.subtitle}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <ArrowRight
                                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                                  isActive ? 'text-[var(--accent)] translate-x-0.5' : 'text-[var(--text-muted)] opacity-50'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ));
                })()
              )}
            </div>

            {/* Footer key hints */}
            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg)] flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              <div className="flex items-center gap-3">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
              <span>
                {loadingIndex ? 'Indexing archive…' : `${results.length} result${results.length === 1 ? '' : 's'}`}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
