import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { verifyImageExifGpsFree } from '../server/exifVerify.js';

function buildMinimalTiff({ endian = 'II', includeGps = false }) {
  const isLE = endian === 'II';
  const buf = Buffer.alloc(32);
  buf.write(endian, 0, 'ascii');
  if (isLE) {
    buf.writeUInt16LE(42, 2);
    buf.writeUInt32LE(8, 4); // IFD0 at offset 8
    buf.writeUInt16LE(1, 8); // 1 entry
    buf.writeUInt16LE(includeGps ? 0x8825 : 0x0110, 10); // GPS IFD or Model tag
    buf.writeUInt16LE(includeGps ? 4 : 2, 12);
    buf.writeUInt32LE(1, 14);
    buf.writeUInt32LE(26, 18);
    buf.writeUInt32LE(0, 22);
  } else {
    buf.writeUInt16BE(42, 2);
    buf.writeUInt32BE(8, 4);
    buf.writeUInt16BE(1, 8);
    buf.writeUInt16BE(includeGps ? 0x8825 : 0x0110, 10);
    buf.writeUInt16BE(includeGps ? 4 : 2, 12);
    buf.writeUInt32BE(1, 14);
    buf.writeUInt32BE(26, 18);
    buf.writeUInt32BE(0, 22);
  }
  return buf;
}

function buildJpegWithExif(tiffBuf) {
  const exifPayload = Buffer.concat([Buffer.from('Exif\0\0', 'ascii'), tiffBuf]);
  const app1Header = Buffer.alloc(4);
  app1Header[0] = 0xff;
  app1Header[1] = 0xe1;
  app1Header.writeUInt16BE(exifPayload.length + 2, 2);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app1Header, exifPayload, Buffer.from([0xff, 0xd9])]);
}

function buildPngWithExif(tiffBuf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(tiffBuf.length, 0);
  const type = Buffer.from('eXIf', 'ascii');
  const crc = Buffer.alloc(4);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([sig, len, type, tiffBuf, crc, iend]);
}

function buildWebpWithExif(tiffBuf) {
  const payload = Buffer.concat([Buffer.from('EXIF', 'ascii'), Buffer.alloc(4), tiffBuf]);
  payload.writeUInt32LE(tiffBuf.length, 4);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(4 + payload.length, 0);
  return Buffer.concat([Buffer.from('RIFF', 'ascii'), riffSize, Buffer.from('WEBP', 'ascii'), payload]);
}

test('verifyImageExifGpsFree passes clean JPEG without GPS IFD', () => {
  const jpg = buildJpegWithExif(buildMinimalTiff({ endian: 'II', includeGps: false }));
  const res = verifyImageExifGpsFree(jpg, 'image/jpeg');
  assert.equal(res.verified, true);
  assert.equal(res.gpsFree, true);
  assert.equal(res.format, 'jpeg');
});

test('verifyImageExifGpsFree blocks JPEG containing GPS IFD (little-endian)', () => {
  const jpg = buildJpegWithExif(buildMinimalTiff({ endian: 'II', includeGps: true }));
  const res = verifyImageExifGpsFree(jpg, 'image/jpeg');
  assert.equal(res.verified, false);
  assert.equal(res.gpsFree, false);
  assert.equal(res.reason, 'gps_ifd_present');
});

test('verifyImageExifGpsFree blocks JPEG containing GPS IFD (big-endian)', () => {
  const jpg = buildJpegWithExif(buildMinimalTiff({ endian: 'MM', includeGps: true }));
  const res = verifyImageExifGpsFree(jpg, 'image/jpeg');
  assert.equal(res.verified, false);
  assert.equal(res.gpsFree, false);
  assert.equal(res.reason, 'gps_ifd_present');
});

test('verifyImageExifGpsFree blocks PNG containing eXIf GPS IFD', () => {
  const png = buildPngWithExif(buildMinimalTiff({ endian: 'II', includeGps: true }));
  const res = verifyImageExifGpsFree(png, 'image/png');
  assert.equal(res.verified, false);
  assert.equal(res.gpsFree, false);
  assert.equal(res.reason, 'gps_ifd_present');
});

test('verifyImageExifGpsFree blocks WebP containing EXIF GPS IFD', () => {
  const webp = buildWebpWithExif(buildMinimalTiff({ endian: 'II', includeGps: true }));
  const res = verifyImageExifGpsFree(webp, 'image/webp');
  assert.equal(res.verified, false);
  assert.equal(res.gpsFree, false);
  assert.equal(res.reason, 'gps_ifd_present');
});

test('verifyImageExifGpsFree fails closed on MIME spoofing and malformed headers', () => {
  const png = buildPngWithExif(buildMinimalTiff({ endian: 'II', includeGps: false }));
  const spoofed = verifyImageExifGpsFree(png, 'image/jpeg');
  assert.equal(spoofed.verified, false);
  assert.equal(spoofed.gpsFree, false);

  const avif = verifyImageExifGpsFree(Buffer.from('fake-avif-bytes'), 'image/avif');
  assert.equal(avif.verified, false);
  assert.equal(avif.gpsFree, false);
  assert.equal(avif.reason, 'format_requires_verified_reencode');
});

test('verifyImageExifGpsFree passes zero-EXIF PNG, WebP, and JPEG files', () => {
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  const ihdr = Buffer.alloc(13);
  const ihdrChunk = Buffer.concat([
    Buffer.from([0, 0, 0, 13]),
    Buffer.from('IHDR', 'ascii'),
    ihdr,
    Buffer.alloc(4),
  ]);
  const cleanPng = Buffer.concat([pngSig, ihdrChunk, iend]);
  const pngRes = verifyImageExifGpsFree(cleanPng, 'image/png');
  assert.equal(pngRes.verified, true);
  assert.equal(pngRes.gpsFree, true);
  assert.equal(pngRes.gpsFound, false);
  assert.equal(pngRes.reason, 'no_exif_present');

  const vp8Payload = Buffer.alloc(10);
  const vp8Chunk = Buffer.concat([Buffer.from('VP8 ', 'ascii'), Buffer.alloc(4), vp8Payload]);
  vp8Chunk.writeUInt32LE(vp8Payload.length, 4);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(4 + vp8Chunk.length, 0);
  const cleanWebp = Buffer.concat([Buffer.from('RIFF', 'ascii'), riffSize, Buffer.from('WEBP', 'ascii'), vp8Chunk]);
  const webpRes = verifyImageExifGpsFree(cleanWebp, 'image/webp');
  assert.equal(webpRes.verified, true);
  assert.equal(webpRes.gpsFree, true);
  assert.equal(webpRes.gpsFound, false);
  assert.equal(webpRes.reason, 'no_exif_present');

  const cleanJpg = Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xd9]);
  const jpgRes = verifyImageExifGpsFree(cleanJpg, 'image/jpeg');
  assert.equal(jpgRes.verified, true);
  assert.equal(jpgRes.gpsFree, true);
  assert.equal(jpgRes.gpsFound, false);
  assert.equal(jpgRes.reason, 'no_exif_present');
});

test('verifyImageExifGpsFree blocks XMP GPS tags in JPEG, PNG, and WebP', () => {
  const xmpXml = '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description exif:GPSLatitude="28,36.8N" exif:GPSLongitude="77,12.5E"/></rdf:RDF></x:xmpmeta>';

  const jpgXmpPayload = Buffer.concat([Buffer.from('http://ns.adobe.com/xap/1.0/\0', 'ascii'), Buffer.from(xmpXml, 'utf8')]);
  const app1Header = Buffer.alloc(4);
  app1Header[0] = 0xff;
  app1Header[1] = 0xe1;
  app1Header.writeUInt16BE(jpgXmpPayload.length + 2, 2);
  const jpgWithXmp = Buffer.concat([Buffer.from([0xff, 0xd8]), app1Header, jpgXmpPayload, Buffer.from([0xff, 0xd9])]);
  const jpgRes = verifyImageExifGpsFree(jpgWithXmp, 'image/jpeg');
  assert.equal(jpgRes.verified, false);
  assert.equal(jpgRes.gpsFree, false);
  assert.equal(jpgRes.gpsFound, true);
  assert.equal(jpgRes.reason, 'xmp_gps_present');

  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const itxtData = Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0\0\0\0', 'ascii'), Buffer.from(xmpXml, 'utf8')]);
  const itxtLen = Buffer.alloc(4);
  itxtLen.writeUInt32BE(itxtData.length, 0);
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  const pngWithXmp = Buffer.concat([pngSig, itxtLen, Buffer.from('iTXt', 'ascii'), itxtData, Buffer.alloc(4), iend]);
  const pngRes = verifyImageExifGpsFree(pngWithXmp, 'image/png');
  assert.equal(pngRes.verified, false);
  assert.equal(pngRes.gpsFree, false);
  assert.equal(pngRes.gpsFound, true);
  assert.equal(pngRes.reason, 'xmp_gps_present');

  const xmpBytes = Buffer.from(xmpXml, 'utf8');
  const pad = xmpBytes.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0);
  const webpChunkLen = Buffer.alloc(4);
  webpChunkLen.writeUInt32LE(xmpBytes.length, 0);
  const webpChunk = Buffer.concat([Buffer.from('XMP ', 'ascii'), webpChunkLen, xmpBytes, pad]);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(4 + webpChunk.length, 0);
  const webpWithXmp = Buffer.concat([Buffer.from('RIFF', 'ascii'), riffSize, Buffer.from('WEBP', 'ascii'), webpChunk]);
  const webpRes = verifyImageExifGpsFree(webpWithXmp, 'image/webp');
  assert.equal(webpRes.verified, false);
  assert.equal(webpRes.gpsFree, false);
  assert.equal(webpRes.gpsFound, true);
  assert.equal(webpRes.reason, 'xmp_gps_present');
});

test('firestore.rules enforces required Phase 2 security invariants', async () => {
  const rules = await fs.readFile('firebase/firestore.rules', 'utf-8');
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rules, /allow list, create, update, delete: if false;/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /data\.visibility == 'draft'/);
  assert.match(rules, /data\.publicUrl == null/);
  assert.match(rules, /data\.exifGpsVerified == true/);
});

test('storage.rules enforces private zero-token vault and named database ID', async () => {
  const storageRules = await fs.readFile('firebase/storage.rules', 'utf-8');
  const cfg = JSON.parse(await fs.readFile('firebase/firebase-applet-config.json', 'utf-8'));
  assert.ok(storageRules.includes(cfg.firestoreDatabaseId));
  assert.match(storageRules, /hasNoDownloadToken\(\)/);
  assert.match(storageRules, /exifGpsVerified == 'true'/);
  assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;/);
});
