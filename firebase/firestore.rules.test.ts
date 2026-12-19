/**
 * Firestore Security Rules Unit Tests — The "Dirty Dozen"
 *
 * Run locally with Java + Firebase CLI installed:
 *   npm install --save-dev @firebase/rules-unit-testing vitest
 *   firebase emulators:exec --only firestore "npx vitest run firebase/firestore.rules.test.ts"
 */
import fs from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const OWNER_UID = 'owner-uid-001';
const NON_OWNER_UID = 'visitor-uid-999';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'vinay-world-rules-test',
    firestore: {
      rules: fs.readFileSync('firebase/firestore.rules', 'utf8'),
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'admins', OWNER_UID), {
      role: 'owner',
      email: 'owner@example.com',
      displayName: 'Owner',
      bootstrappedVia: 'console',
      createdAt: new Date(),
    });
  });
});

describe('Vinay.World Dirty Dozen Security Tests', () => {
  it('1. Blocks client-side self-admin creation', async () => {
    const attacker = testEnv.authenticatedContext(NON_OWNER_UID, {
      email: 'evil@example.com',
      email_verified: true,
    }).firestore();

    await assertFails(
      setDoc(doc(attacker, 'admins', NON_OWNER_UID), {
        role: 'owner',
        email: 'evil@example.com',
        displayName: 'Attacker',
        bootstrappedVia: 'console',
        createdAt: serverTimestamp(),
      })
    );
  });

  it('2. Blocks unverified email spoofing', async () => {
    const unverified = testEnv.authenticatedContext(OWNER_UID, {
      email: 'owner@example.com',
      email_verified: false,
    }).firestore();

    await assertFails(
      setDoc(doc(unverified, 'posts', 'post-1'), {
        ownerId: OWNER_UID,
        slug: 'post-1',
        title: 'Test',
        summary: 'Summary',
        bodyMarkdown: 'Body',
        tags: [],
        featured: false,
        visibility: 'draft',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('3. Blocks bypassing draft default on create', async () => {
    const owner = testEnv.authenticatedContext(OWNER_UID, {
      email: 'owner@example.com',
      email_verified: true,
    }).firestore();

    await assertFails(
      setDoc(doc(owner, 'journal', 'entry-1'), {
        ownerId: OWNER_UID,
        slug: 'entry-1',
        title: 'Instant Publish Attempt',
        category: 'essay',
        excerpt: 'Excerpt',
        bodyMarkdown: 'Body',
        tags: [],
        visibility: 'published',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('4 & 5. Blocks shadow fields and value poisoning', async () => {
    const owner = testEnv.authenticatedContext(OWNER_UID, {
      email: 'owner@example.com',
      email_verified: true,
    }).firestore();

    await assertSucceeds(
      setDoc(doc(owner, 'posts', 'post-1'), {
        ownerId: OWNER_UID,
        slug: 'post-1',
        title: 'Valid Draft',
        summary: 'Summary',
        bodyMarkdown: 'Body',
        tags: [],
        featured: false,
        visibility: 'draft',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      updateDoc(doc(owner, 'posts', 'post-1'), {
        isVerified: true,
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      updateDoc(doc(owner, 'posts', 'post-1'), {
        title: 12345,
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('6 & 7. Blocks private media publicUrl leaks and unverified GPS publish', async () => {
    const owner = testEnv.authenticatedContext(OWNER_UID, {
      email: 'owner@example.com',
      email_verified: true,
    }).firestore();

    await assertFails(
      setDoc(doc(owner, 'media', 'media-bad'), {
        ownerId: OWNER_UID,
        title: 'Leak Attempt',
        mediaType: 'image',
        series: 'Test',
        caption: '',
        altText: 'Alt',
        storageBucketArea: 'private',
        storagePath: `private/${OWNER_UID}/media-bad.jpg`,
        publicUrl: 'https://firebasestorage.googleapis.com/leaked',
        mimeType: 'image/jpeg',
        byteSize: 1024,
        exifGpsStripped: false,
        exifGpsVerified: false,
        visibility: 'draft',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertSucceeds(
      setDoc(doc(owner, 'media', 'media-ok'), {
        ownerId: OWNER_UID,
        title: 'Private Master',
        mediaType: 'image',
        series: 'Test',
        caption: '',
        altText: 'Alt',
        storageBucketArea: 'private',
        storagePath: `private/${OWNER_UID}/media-ok.jpg`,
        publicUrl: null,
        mimeType: 'image/jpeg',
        byteSize: 1024,
        exifGpsStripped: false,
        exifGpsVerified: false,
        visibility: 'draft',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      updateDoc(doc(owner, 'media', 'media-ok'), {
        storageBucketArea: 'public',
        storagePath: 'public/visuals/2026/media-ok.jpg',
        publicUrl: 'https://firebasestorage.googleapis.com/example.jpg',
        exifGpsVerified: false,
        visibility: 'published',
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('11 & 12. Blocks anonymous scraping of private config, admins, and unfiltered lists', async () => {
    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'admins', OWNER_UID)));
    await assertFails(getDoc(doc(anon, 'siteConfig', 'private')));
    await assertFails(getDocs(collection(anon, 'journal')));
  });
});
