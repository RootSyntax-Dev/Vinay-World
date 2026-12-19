/**
 * TRUSTED OFFLINE OWNER BOOTSTRAP SCRIPT (EXAMPLE — DO NOT RUN IN BROWSER OR WEB SERVER)
 *
 * Run strictly from the project owner's local trusted terminal using local Admin credentials:
 *   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/local-service-account.json"
 *   export OWNER_UID="<uid-from-firebase-console-auth-users>"
 *   export OWNER_EMAIL="<verified-owner-email>"
 *   node docs/bootstrap-owner.example.mjs
 *
 * IMPORTANT: Never commit service account keys to GitHub.
 */
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import fs from 'node:fs';

const ownerUid = process.env.OWNER_UID;
const ownerEmail = process.env.OWNER_EMAIL;

if (!ownerUid || !ownerEmail) {
  console.error('Missing OWNER_UID or OWNER_EMAIL environment variables.');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync('firebase/firebase-applet-config.json', 'utf8'));

const app = initializeApp({
  credential: applicationDefault(),
  projectId: config.projectId,
});

const db = getFirestore(app, config.firestoreDatabaseId);

await db.doc(`admins/${ownerUid}`).set(
  {
    role: 'owner',
    email: ownerEmail,
    displayName: 'Owner',
    bootstrappedVia: 'trusted_admin_script',
    createdAt: FieldValue.serverTimestamp(),
  },
  { merge: false }
);

console.log(`Bootstrapped admins/${ownerUid} inside database ${config.firestoreDatabaseId}`);
