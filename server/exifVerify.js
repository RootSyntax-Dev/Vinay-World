import crypto from 'node:crypto';

/**
 * Pure Node.js binary EXIF GPS verifier.
 * Inspects image headers and TIFF IFD trees to verify GPS IFD (tag 0x8825) is absent.
 * Fails closed on truncated headers, mismatched magic bytes, or unsupported formats.
 */

const TIFF_TAG_GPS_IFD = 0x8825;
const TIFF_TAG_EXIF_IFD = 0x8769;
const XMP_GPS_PATTERN = /(?:exif:)?GPS(?:Latitude|Longitude|Info)\b/i;

function hasXmpGpsTags(text) {
  return typeof text === 'string' && text.length > 0 && XMP_GPS_PATTERN.test(text);
}

function parseTiffForGps(buf, start, length) {
  if (start < 0 || length < 8 || start + length > buf.length) {
    return { safe: false, reason: 'truncated_tiff_header' };
  }

  const endianMarker = buf.toString('ascii', start, start + 2);
  let readU16;
  let readU32;
  if (endianMarker === 'II') {
    readU16 = (off) => buf.readUInt16LE(start + off);
    readU32 = (off) => buf.readUInt32LE(start + off);
  } else if (endianMarker === 'MM') {
    readU16 = (off) => buf.readUInt16BE(start + off);
    readU32 = (off) => buf.readUInt32BE(start + off);
  } else {
    return { safe: false, reason: 'invalid_tiff_endian' };
  }

  if (readU16(2) !== 42) {
    return { safe: false, reason: 'invalid_tiff_magic' };
  }

  const firstIfdOffset = readU32(4);
  const visited = new Set();
  const queue = [firstIfdOffset];

  while (queue.length > 0) {
    const ifdOff = queue.pop();
    if (ifdOff === 0 || visited.has(ifdOff)) continue;
    visited.add(ifdOff);

    if (ifdOff < 0 || ifdOff + 2 > length) {
      return { safe: false, reason: 'truncated_ifd_directory' };
    }

    const entryCount = readU16(ifdOff);
    if (entryCount > 2048 || ifdOff + 2 + entryCount * 12 > length) {
      return { safe: false, reason: 'malformed_ifd_entries' };
    }

    for (let i = 0; i < entryCount; i += 1) {
      const entryOff = ifdOff + 2 + i * 12;
      const tag = readU16(entryOff);
      if (tag === TIFF_TAG_GPS_IFD) {
        return { safe: false, gpsFound: true, reason: 'gps_ifd_present' };
      }
      if (tag === TIFF_TAG_EXIF_IFD) {
        const subOff = readU32(entryOff + 8);
        if (subOff > 0 && subOff < length) {
          queue.push(subOff);
        }
      }
    }

    const nextIfdPtrOff = ifdOff + 2 + entryCount * 12;
    if (nextIfdPtrOff + 4 <= length) {
      const nextIfd = readU32(nextIfdPtrOff);
      if (nextIfd > 0 && nextIfd < length) {
        queue.push(nextIfd);
      }
    }
  }

  return { safe: true, gpsFound: false, reason: 'verified_no_gps_ifd' };
}

function verifyJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return { gpsFree: false, verified: false, format: 'jpeg', reason: 'invalid_jpeg_magic' };
  }

  let offset = 2;
  let exifSegmentsChecked = 0;

  while (offset + 2 <= buf.length) {
    if (buf[offset] !== 0xff) {
      return { gpsFree: false, verified: false, format: 'jpeg', reason: 'malformed_jpeg_marker' };
    }
    // Skip legal ISO/IEC 10918-1 fill 0xFF bytes before marker code.
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;

    const marker = buf[offset];
    offset += 1;

    if (marker === 0xd9 || marker === 0xda) {
      // End of Image or Start of Scan (image data begins; all metadata headers passed)
      break;
    }
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buf.length) {
      return { gpsFree: false, verified: false, format: 'jpeg', reason: 'truncated_jpeg_segment' };
    }

    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) {
      return { gpsFree: false, verified: false, format: 'jpeg', reason: 'invalid_jpeg_segment_length' };
    }

    if (marker === 0xe1 && segLen >= 8) {
      const header = buf.toString('ascii', offset + 2, offset + 8);
      if (header === 'Exif\0\0') {
        exifSegmentsChecked += 1;
        const tiffLen = segLen - 8;
        if (tiffLen > 0) {
          const result = parseTiffForGps(buf, offset + 8, tiffLen);
          if (!result.safe) {
            return {
              gpsFree: false,
              verified: false,
              gpsFound: Boolean(result.gpsFound),
              format: 'jpeg',
              reason: result.reason,
            };
          }
        }
      } else if (segLen >= 31 && buf.toString('ascii', offset + 2, offset + 31) === 'http://ns.adobe.com/xap/1.0/\0') {
        exifSegmentsChecked += 1;
        const xmpText = buf.toString('utf8', offset + 31, offset + segLen);
        if (hasXmpGpsTags(xmpText)) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: true,
            format: 'jpeg',
            reason: 'xmp_gps_present',
          };
        }
      }
    }

    offset += segLen;
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'jpeg',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

function verifyPng(buf) {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    return { gpsFree: false, verified: false, format: 'png', reason: 'invalid_png_magic' };
  }

  let offset = 8;
  let exifSegmentsChecked = 0;

  while (offset + 12 <= buf.length) {
    const chunkLen = buf.readUInt32BE(offset);
    const chunkType = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLen;
    if (dataEnd + 4 > buf.length) {
      return { gpsFree: false, verified: false, format: 'png', reason: 'truncated_png_chunk' };
    }

    if (chunkType === 'eXIf') {
      exifSegmentsChecked += 1;
      if (chunkLen > 0) {
        const result = parseTiffForGps(buf, dataStart, chunkLen);
        if (!result.safe) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: Boolean(result.gpsFound),
            format: 'png',
            reason: result.reason,
          };
        }
      }
    } else if (chunkType === 'iTXt' || chunkType === 'tEXt') {
      const chunkText = buf.toString('utf8', dataStart, dataEnd);
      if (chunkText.includes('XML:com.adobe.xmp') || chunkText.includes('xmpmeta')) {
        exifSegmentsChecked += 1;
        if (hasXmpGpsTags(chunkText)) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: true,
            format: 'png',
            reason: 'xmp_gps_present',
          };
        }
      }
    }

    if (chunkType === 'IEND') break;
    offset = dataEnd + 4;
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'png',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

function verifyWebp(buf) {
  if (
    buf.length < 16 ||
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return { gpsFree: false, verified: false, format: 'webp', reason: 'invalid_webp_magic' };
  }

  let offset = 12;
  let exifSegmentsChecked = 0;

  while (offset + 8 <= buf.length) {
    const chunkType = buf.toString('ascii', offset, offset + 4);
    const chunkLen = buf.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLen;
    if (dataEnd > buf.length) {
      return { gpsFree: false, verified: false, format: 'webp', reason: 'truncated_webp_chunk' };
    }

    if (chunkType === 'EXIF') {
      exifSegmentsChecked += 1;
      const prefix = chunkLen >= 6 ? buf.toString('ascii', dataStart, dataStart + 6) : '';
      const tiffStart = prefix === 'Exif\0\0' ? dataStart + 6 : dataStart;
      const tiffLen = prefix === 'Exif\0\0' ? chunkLen - 6 : chunkLen;
      if (tiffLen > 0) {
        const result = parseTiffForGps(buf, tiffStart, tiffLen);
        if (!result.safe) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: Boolean(result.gpsFound),
            format: 'webp',
            reason: result.reason,
          };
        }
      }
    } else if (chunkType === 'XMP ') {
      exifSegmentsChecked += 1;
      const xmpText = buf.toString('utf8', dataStart, dataEnd);
      if (hasXmpGpsTags(xmpText)) {
        return {
          gpsFree: false,
          verified: false,
          gpsFound: true,
          format: 'webp',
          reason: 'xmp_gps_present',
        };
      }
    }

    offset = dataEnd + (chunkLen % 2);
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'webp',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

/**
 * Sniffs raster image MIME type from binary magic bytes.
 * Returns null if unrecognized.
 */
export function sniffImageMimeType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/**
 * Verifies an image Buffer is free of EXIF GPS IFD and XMP GPS tags.
 * Fails closed for unsupported formats (such as AVIF), spoofed MIME types, or malformed headers.
 */
export function verifyImageExifGpsFree(buf, declaredMimeType) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    return { gpsFree: false, verified: false, format: 'unknown', reason: 'empty_buffer' };
  }

  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  let outcome;

  if (declaredMimeType === 'image/jpeg') {
    outcome = verifyJpeg(buf);
  } else if (declaredMimeType === 'image/png') {
    outcome = verifyPng(buf);
  } else if (declaredMimeType === 'image/webp') {
    outcome = verifyWebp(buf);
  } else {
    // Fail closed for AVIF or any format without a verified parser in this runtime.
    outcome = {
      gpsFree: false,
      verified: false,
      format: declaredMimeType || 'unsupported',
      reason: 'format_requires_verified_reencode',
    };
  }

  return {
    ...outcome,
    sha256,
    byteSize: buf.length,
    checkedAt: new Date().toISOString(),
  };
}
