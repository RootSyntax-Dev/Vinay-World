import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface RouteSeoEntry {
  title: string;
  description: string;
  robots?: string;
}

function getSeoForPath(pathname: string): RouteSeoEntry {
  if (pathname.startsWith('/admin')) {
    return {
      title: 'Admin Studio — Vinay.World',
      description: 'Private owner-only archive studio.',
      robots: 'noindex, nofollow',
    };
  }
  if (pathname === '/') {
    return {
      title: 'Vinay.World — Personal Archive, Visuals & Travel Journal',
      description:
        'Explore photography, travel chapters, essays, curated culture, and collections inside the living personal archive of Vinay.World.',
    };
  }
  if (pathname.startsWith('/stories/')) {
    return {
      title: 'Featured Story — Vinay.World',
      description:
        'Read a featured personal story published inside the living archive of Vinay.World.',
    };
  }
  if (pathname === '/about') {
    return {
      title: 'About — Vinay.World',
      description:
        'Read personal chapters, interests, and evolving notes inside the living archive of Vinay.World.',
    };
  }
  if (pathname === '/timeline') {
    return {
      title: 'Timeline — Footprints & Milestones | Vinay.World',
      description:
        'A vertical life timeline tracing places lived, seasons turned, and key milestones on Vinay.World.',
    };
  }
  if (pathname === '/visuals') {
    return {
      title: 'Visuals — Photography & Motion Archive | Vinay.World',
      description:
        'Browse curated photography albums and motion frames published in the Vinay.World visual archive.',
    };
  }
  if (pathname.startsWith('/travels/')) {
    return {
      title: 'Travel Chapter — Vinay.World',
      description:
        'Read a curated travel chapter with story blocks and photography from the Vinay.World archive.',
    };
  }
  if (pathname === '/travels') {
    return {
      title: 'Travels — Destination Chapters & Stories | Vinay.World',
      description:
        'Explore destination chapters and photo stories organized by broad region and year on Vinay.World.',
    };
  }
  if (pathname === '/culture') {
    return {
      title: 'Culture — Music, Film, Books & Recommendations | Vinay.World',
      description:
        'Discover music, playlists, films, series, books, and games curated on Vinay.World.',
    };
  }
  if (pathname.startsWith('/journal/')) {
    return {
      title: 'Journal Entry — Vinay.World',
      description:
        'Read a personal essay, moment, or dispatch published in the Vinay.World journal.',
    };
  }
  if (pathname === '/journal') {
    return {
      title: 'Journal — Essays, Moments & Dispatches | Vinay.World',
      description:
        'Browse chronological essays, moments, and dispatches filtered by category and tag on Vinay.World.',
    };
  }
  if (pathname.startsWith('/collections/')) {
    return {
      title: 'Collection — Vinay.World',
      description:
        'Inspect curated items and notes inside a published Vinay.World collection shelf.',
    };
  }
  if (pathname === '/collections') {
    return {
      title: 'Collections — Curated Shelves & Archives | Vinay.World',
      description:
        'Explore themed collections of references, keepsakes, and notes on Vinay.World.',
    };
  }
  if (pathname === '/socials') {
    return {
      title: 'Socials — Directory & Official Embeds | Vinay.World',
      description:
        'Find verified profile links across platforms and official YouTube and Spotify embeds on Vinay.World.',
    };
  }
  if (pathname === '/privacy') {
    return {
      title: 'Privacy Policy — Vinay.World',
      description:
        'Plain-language privacy practices for Vinay.World covering local theme preferences, media metadata checks, owner-only auth, and official embeds.',
    };
  }
  if (pathname === '/terms') {
    return {
      title: 'Terms of Use — Vinay.World',
      description:
        'Terms governing reading, sharing, original photography ownership, and respectful use of the Vinay.World archive.',
    };
  }
  return {
    title: 'Page Not Found — Vinay.World',
    description: 'This page does not exist in Vinay.World.',
    robots: 'noindex, nofollow',
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Updates page-specific title, meta description, OpenGraph, Twitter, robots,
 * and canonical URL tags on client-side navigation without exposing any private data.
 */
export function RouteSeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = getSeoForPath(pathname);
    const canonicalUrl = `${window.location.origin}${pathname}`;

    document.title = seo.title;
    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots ?? 'index, follow');
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertCanonical(canonicalUrl);
  }, [pathname]);

  return null;
}
