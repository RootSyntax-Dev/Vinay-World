import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Compass,
  Download,
  Film,
  FolderArchive,
  Home,
  Images,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Milestone,
  Shield,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { EDITORIAL_EASE } from '@/components/EditorialPrimitives';

const ADMIN_NAV_GROUPS = [
  {
    label: 'Studio',
    items: [
      { label: 'Overview', to: '/admin', end: true, icon: LayoutDashboard },
      { label: 'Homepage & Currently', to: '/admin/site', end: false, icon: Home },
      { label: 'Featured Posts', to: '/admin/posts', end: false, icon: Sparkles },
    ],
  },
  {
    label: 'Archive',
    items: [
      { label: 'About', to: '/admin/about', end: false, icon: User },
      { label: 'Journal', to: '/admin/journal', end: false, icon: BookOpen },
      { label: 'Travels', to: '/admin/travels', end: false, icon: Compass },
      { label: 'Culture', to: '/admin/culture', end: false, icon: Film },
      { label: 'Collections', to: '/admin/collections', end: false, icon: Layers },
      { label: 'Timeline', to: '/admin/timeline', end: false, icon: Milestone },
      { label: 'Media Library', to: '/admin/media', end: false, icon: Images },
      { label: 'Socials', to: '/admin/socials', end: false, icon: Link2 },
    ],
  },
  {
    label: 'Safety',
    items: [
      { label: 'Privacy', to: '/admin/privacy', end: false, icon: Shield },
      { label: 'Trash & Recovery', to: '/admin/trash', end: false, icon: Trash2 },
      { label: 'Export & Backup', to: '/admin/export', end: false, icon: Download },
    ],
  },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, signOutOwner } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const activeMeta = useMemo(() => {
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        const matched = item.end
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        if (matched) {
          return { group: group.label, label: item.label };
        }
      }
    }
    return { group: 'Studio', label: 'Overview' };
  }, [location.pathname]);

  const navContent = (
    <div className="flex flex-col h-full justify-between px-3">
      <div className="space-y-6">
        <Link
          to="/admin"
          className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--surface)]/70 transition-colors"
        >
          <span className="w-9 h-9 rounded-lg bg-[var(--text)] text-[var(--bg)] flex items-center justify-center shrink-0">
            <FolderArchive className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-xl font-medium leading-none text-[var(--text)] truncate">
              Vinay.World
            </p>
            <p className="font-mono text-[10px] tracking-[0.04em] text-[var(--text-muted)] mt-1">
              Studio Workspace
            </p>
          </div>
        </Link>

        <nav aria-label="Admin navigation" className="space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `group flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[var(--surface)] text-[var(--text)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)]/60'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)] group-hover:text-[var(--text)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-5 mt-6 border-t border-[var(--border)] space-y-3.5">
        <div className="rounded-xl border border-[var(--border)]/80 bg-[var(--bg)]/55 backdrop-blur-sm p-3 space-y-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] text-[var(--text-muted)]">Owner account</p>
            <p className="font-mono text-[11px] text-[var(--text)] truncate">
              {user?.email ?? 'Owner'}
            </p>
          </div>
          <ThemeToggle className="w-full" />
        </div>

        <div className="flex items-center justify-between gap-2 px-1 text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Public site</span>
          </Link>
          <button
            type="button"
            onClick={() => void signOutOwner()}
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-red-500 dark:hover:text-red-400 transition-colors py-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[var(--bg)] flex flex-col lg:flex-row">
      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 border-r border-[var(--border)] bg-[var(--bg-subtle)]/75 py-5">
        <div className="sticky top-5 max-h-[calc(100vh-2.5rem)] overflow-y-auto subtle-scrollbar">
          {navContent}
        </div>
      </aside>

      {/* Main studio column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual studio top bar (breadcrumbs + quick public link + mobile drawer trigger) */}
        <div className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
          <div className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 h-13 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                aria-label={drawerOpen ? 'Close studio menu' : 'Open studio menu'}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text)] cursor-pointer shrink-0"
              >
                {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              <nav aria-label="Studio breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
                <span className="text-[var(--text-muted)] truncate hidden sm:inline">
                  {activeMeta.group}
                </span>
                <span className="text-[var(--border-strong)] hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-[var(--text)] truncate">
                  {activeMeta.label}
                </span>
              </nav>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View site</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Mobile floating translucent popup menu (overlays current section without shifting content) */}
        <AnimatePresence>
          {drawerOpen && (
            <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Studio navigation menu">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                onClick={() => setDrawerOpen(false)}
                className="fixed inset-0 glass-backdrop"
                aria-hidden="true"
              />
              <motion.aside
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                className="fixed top-3 left-3 right-3 sm:left-5 sm:right-auto sm:w-[320px] max-h-[calc(100dvh-1.5rem)] rounded-2xl border glass-popup flex flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]/65 shrink-0">
                  <span className="font-mono text-[11px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
                    Studio Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close studio menu"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--border)]/70 glass-surface text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="overflow-y-auto subtle-scrollbar py-4">
                  {navContent}
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main workspace viewport */}
        <div className="flex-1 px-5 sm:px-8 lg:px-10 py-8 lg:py-10">
          <div className="max-w-[1220px] mx-auto space-y-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
