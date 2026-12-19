import {
  getSiteConfigPrivate,
  getSiteConfigPublic,
  listCollectionItems,
  listCollections,
  listCultureItems,
  listDeletionJobs,
  listJournalEntries,
  listMediaAssets,
  listPosts,
  listProfileChapters,
  listSocials,
  listTravelBlocks,
  listTravels,
  saveSiteConfigPrivate,
} from './adminRepository';

export interface ExportBundleSummary {
  exportedAt: string;
  counts: {
    profile: number;
    posts: number;
    journal: number;
    travels: number;
    culture: number;
    collections: number;
    media: number;
    socials: number;
  };
}

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

async function markExportTimestamp(ownerUid: string): Promise<void> {
  try {
    const priv = await getSiteConfigPrivate();
    await saveSiteConfigPrivate(
      ownerUid,
      {
        stripExifGpsDefault: priv?.stripExifGpsDefault ?? true,
        requireServerExifVerify: priv?.requireServerExifVerify ?? true,
        integrationFlags: priv?.integrationFlags ?? {},
        markExportedNow: true,
      },
      Boolean(priv)
    );
  } catch {
    // Non-fatal: still complete the local download even if timestamp update fails.
  }
}

export async function exportFullJsonArchive(ownerUid: string): Promise<ExportBundleSummary> {
  const [
    siteConfigPublic,
    siteConfigPrivate,
    profile,
    posts,
    journal,
    travels,
    culture,
    collections,
    media,
    socials,
    deletionQueue,
  ] = await Promise.all([
    getSiteConfigPublic(),
    getSiteConfigPrivate(),
    listProfileChapters(),
    listPosts(),
    listJournalEntries(),
    listTravels(),
    listCultureItems(),
    listCollections(),
    listMediaAssets(),
    listSocials(),
    listDeletionJobs(),
  ]);

  const travelsWithBlocks = await Promise.all(
    travels.map(async (travel) => ({
      ...travel,
      blocks: await listTravelBlocks(travel.id),
    }))
  );

  const collectionsWithItems = await Promise.all(
    collections.map(async (shelf) => ({
      ...shelf,
      items: await listCollectionItems(shelf.id),
    }))
  );

  const exportedAt = new Date().toISOString();
  const payload = {
    schema: 'vinay.world.export.v1',
    exportedAt,
    siteConfig: {
      public: siteConfigPublic,
      private: siteConfigPrivate,
    },
    profile,
    posts,
    journal,
    travels: travelsWithBlocks,
    culture,
    collections: collectionsWithItems,
    media,
    socials,
    deletionQueue,
  };

  downloadTextFile(
    `vinay-world-archive-${dateStamp()}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );

  await markExportTimestamp(ownerUid);

  return {
    exportedAt,
    counts: {
      profile: profile.length,
      posts: posts.length,
      journal: journal.length,
      travels: travels.length,
      culture: culture.length,
      collections: collections.length,
      media: media.length,
      socials: socials.length,
    },
  };
}

export async function exportMarkdownBundle(ownerUid: string): Promise<number> {
  const [profile, posts, journal, travels] = await Promise.all([
    listProfileChapters(),
    listPosts(),
    listJournalEntries(),
    listTravels(),
  ]);

  const sections: string[] = [
    `# Vinay.World — Markdown Export`,
    ``,
    `Exported: ${new Date().toISOString()}`,
    ``,
  ];

  sections.push(`## About Chapters (${profile.length})`);
  for (const ch of profile) {
    sections.push(
      ``,
      `---`,
      `### ${ch.title}`,
      `- Slug: \`${ch.slug}\``,
      `- Visibility: \`${ch.visibility}\` · Status: \`${ch.status}\``,
      ``,
      ch.body,
      ``
    );
  }

  sections.push(`## Featured Posts (${posts.length})`);
  for (const p of posts) {
    sections.push(
      ``,
      `---`,
      `### ${p.title}`,
      `- Slug: \`${p.slug}\``,
      `- Visibility: \`${p.visibility}\` · Status: \`${p.status}\``,
      `- Tags: ${p.tags.join(', ') || 'none'}`,
      ``,
      p.summary ? `> ${p.summary}\n` : '',
      p.bodyMarkdown,
      ``
    );
  }

  sections.push(`## Journal Entries (${journal.length})`);
  for (const j of journal) {
    sections.push(
      ``,
      `---`,
      `### ${j.title}`,
      `- Slug: \`${j.slug}\` · Category: \`${j.category}\``,
      `- Visibility: \`${j.visibility}\` · Status: \`${j.status}\``,
      `- Tags: ${j.tags.join(', ') || 'none'}`,
      ``,
      j.excerpt ? `> ${j.excerpt}\n` : '',
      j.bodyMarkdown,
      ``
    );
  }

  sections.push(`## Travel Chapters (${travels.length})`);
  for (const t of travels) {
    const blocks = await listTravelBlocks(t.id);
    sections.push(
      ``,
      `---`,
      `### ${t.title}`,
      `- Slug: \`${t.slug}\` · ${[t.regionLabel, t.countryLabel, t.year].filter(Boolean).join(' / ')}`,
      `- Visibility: \`${t.visibility}\` · Status: \`${t.status}\``,
      ``,
      t.summary,
      ``
    );
    for (const b of blocks) {
      sections.push(`#### [${b.type}]`, b.content || b.mediaIds.join(', '), b.caption ? `*${b.caption}*` : '', ``);
    }
  }

  downloadTextFile(
    `vinay-world-writing-${dateStamp()}.md`,
    sections.join('\n'),
    'text/markdown;charset=utf-8'
  );

  await markExportTimestamp(ownerUid);
  return profile.length + posts.length + journal.length + travels.length;
}

export async function exportMediaManifest(ownerUid: string): Promise<number> {
  const media = await listMediaAssets();
  const manifest = {
    schema: 'vinay.world.media-manifest.v1',
    exportedAt: new Date().toISOString(),
    note: 'Private items omit public download URLs. Back up raw objects from gs://<bucket>/private/<uid>/ using gcloud storage cp.',
    count: media.length,
    items: media.map((m) => ({
      id: m.id,
      title: m.title,
      series: m.series,
      mediaType: m.mediaType,
      mimeType: m.mimeType,
      byteSize: m.byteSize,
      checksumSha256: m.checksumSha256,
      storageBucketArea: m.storageBucketArea,
      storagePath: m.storagePath,
      publicUrl: m.storageBucketArea === 'public' ? m.publicUrl : null,
      secure_url: m.storageBucketArea === 'public' ? (m.secure_url ?? null) : null,
      public_id: m.public_id ?? null,
      exifGpsStripped: m.exifGpsStripped,
      exifGpsVerified: m.exifGpsVerified,
      visibility: m.visibility,
      status: m.status,
      updatedAt: m.updatedAtIso ?? null,
    })),
  };

  downloadTextFile(
    `vinay-world-media-manifest-${dateStamp()}.json`,
    JSON.stringify(manifest, null, 2),
    'application/json;charset=utf-8'
  );

  await markExportTimestamp(ownerUid);
  return media.length;
}
