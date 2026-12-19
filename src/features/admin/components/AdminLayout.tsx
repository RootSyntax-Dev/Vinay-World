import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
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

  const navContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-7">
        <div className="space-y-1 px-3">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.08em] text-[var(--accent)] uppercase">
            <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Admin Studio</span>
          </div>
          <p className="font-display text-2xl font-medium text-[var(--text)]">Vinay.World</p>
        </div>

        <nav aria-label="Admin navigation" className="space-y-6">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 pb-1 font-mono text-[10px] tracking-[0.08em] text-[var(--text-muted)] uppercase">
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
                      `flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                        isActive
                          ? 'bg-[var(--surface)] text-[var(--text)] font-medium border-r-2 border-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-6 mt-6 border-t border-[var(--border)] px-3 space-y-4">
        <div className="space-y-0.5 min-w-0">
          <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--text-muted)] uppercase">
            Signed in as owner
          </p>
          <p className="font-mono text-xs text-[var(--text)] truncate">
            {user?.email ?? 'Owner'}
          </p>
        </div>
        <ThemeToggle className="w-full justify-center" />
        <div className="flex flex-col gap-2 text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View public site</span>
          </Link>
          <button
            type="button"
            onClick={() => void signOutOwner()}
            className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors py-1 cursor-pointer text-left"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[var(--bg)] flex flex-col lg:flex-row">
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-subtle)]">
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--text)]">
          <FolderArchive className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Admin Studio</span>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label={drawerOpen ? 'Close studio menu' : 'Open studio menu'}
          className="inline-flex items-center justify-center w-10 h-10 text-[var(--text)] cursor-pointer"
        >
          {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {drawerOpen && (
        <aside className="lg:hidden border-b border-[var(--border)] bg-[var(--bg-subtle)] py-6 px-3">
          {navContent}
        </aside>
      )}

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] bg-[var(--bg-subtle)] py-8 px-2">
        <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {/* Main studio workspace */}
      <div className="flex-1 min-w-0 px-5 sm:px-8 lg:px-12 py-8 lg:py-10">
        <div className="max-w-[1180px] mx-auto space-y-8">{children}</div>
      </div>
    </div>
  );
}
