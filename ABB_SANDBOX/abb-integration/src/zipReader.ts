import zlib from 'node:zlib';

export interface SafeZipEntry {
  path: string;
  method: number; // 0 = STORE, 8 = DEFLATE
  crc32: number;
  compressedSize: number;
  uncompressedSize: number;
  data: Buffer;
}

export class ZipValidationError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'ZipValidationError';
  }
}

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

export function computeCrc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function validateEntryPath(entryPath: string): void {
  if (!entryPath || entryPath.length === 0) {
    throw new ZipValidationError('ZIP_EMPTY_PATH', 'ZIP entry has empty path');
  }
  if (entryPath.includes('\0')) {
    throw new ZipValidationError('ZIP_NULL_BYTE', `ZIP entry contains NUL byte: ${entryPath}`);
  }
  if (entryPath.includes('\\')) {
    throw new ZipValidationError('ZIP_BACKSLASH', `ZIP entry uses backslash path separator: ${entryPath}`);
  }
  if (entryPath.startsWith('/') || /^[A-Za-z]:/.test(entryPath)) {
    throw new ZipValidationError('ZIP_ABSOLUTE_PATH', `ZIP entry uses absolute path: ${entryPath}`);
  }
  const parts = entryPath.split('/');
  if (parts.some((p) => p === '..' || p === '.')) {
    throw new ZipValidationError('ZIP_PATH_TRAVERSAL', `ZIP entry attempts path traversal: ${entryPath}`);
  }
}

/**
 * Strict Safe ZIP reader (supports STORE & DEFLATE, validates CRC32, sizes,
 * encryption flags, duplicate names, and path traversal).
 */
export function readSafeZipBuffer(buf: Buffer): SafeZipEntry[] {
  if (buf.length < 22) {
    throw new ZipValidationError('ZIP_TRUNCATED', 'Archive is shorter than minimum EOCD size (22 bytes)');
  }

  // Locate End of Central Directory (signature 0x06054b50)
  const minOffset = Math.max(0, buf.length - 65557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new ZipValidationError('ZIP_INVALID_EOCD', 'End of Central Directory signature not found');
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  if (cdOffset + cdSize > eocdOffset) {
    throw new ZipValidationError('ZIP_CORRUPT_CD', 'Central Directory extends past EOCD record');
  }

  const entries: SafeZipEntry[] = [];
  const seen = new Set<string>();
  let pos = cdOffset;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) {
      throw new ZipValidationError('ZIP_CORRUPT_CD_ENTRY', `Invalid Central Directory entry at index ${idx}`);
    }

    const flags = buf.readUInt16LE(pos + 8);
    if ((flags & 0x1) !== 0) {
      throw new ZipValidationError('ZIP_ENCRYPTED_ENTRY', `Encrypted ZIP entry is forbidden (index ${idx})`);
    }
    const method = buf.readUInt16LE(pos + 10);
    const crc32 = buf.readUInt32LE(pos + 16);
    const compressedSize = buf.readUInt32LE(pos + 20);
    const uncompressedSize = buf.readUInt32LE(pos + 24);
    const fileNameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localHeaderOffset = buf.readUInt32LE(pos + 42);

    const fileNameStart = pos + 46;
    const name = buf.subarray(fileNameStart, fileNameStart + fileNameLen).toString('utf8');
    pos = fileNameStart + fileNameLen + extraLen + commentLen;

    // Skip directory pseudo-entries
    if (name.endsWith('/')) {
      validateEntryPath(name.slice(0, -1));
      continue;
    }

    validateEntryPath(name);
    if (seen.has(name)) {
      throw new ZipValidationError('ZIP_DUPLICATE_ENTRY', `Duplicate ZIP entry detected: ${name}`);
    }
    seen.add(name);

    if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new ZipValidationError('ZIP_CORRUPT_LOCAL_HEADER', `Invalid Local File Header for ${name}`);
    }
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const localName = buf
      .subarray(localHeaderOffset + 30, localHeaderOffset + 30 + localNameLen)
      .toString('utf8');
    if (localName !== name) {
      throw new ZipValidationError(
        'ZIP_NAME_MISMATCH',
        `Local header name "${localName}" differs from CD name "${name}"`
      );
    }

    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buf.length) {
      throw new ZipValidationError('ZIP_TRUNCATED_DATA', `Compressed data truncated for ${name}`);
    }
    const compressed = buf.subarray(dataStart, dataEnd);

    let data: Buffer;
    if (method === 0) {
      data = Buffer.from(compressed);
    } else if (method === 8) {
      try {
        data = zlib.inflateRawSync(compressed);
      } catch (err) {
        throw new ZipValidationError(
          'ZIP_INFLATE_ERROR',
          `Failed to DEFLATE-inflate ${name}: ${(err as Error).message}`
        );
      }
    } else {
      throw new ZipValidationError('ZIP_UNSUPPORTED_METHOD', `Unsupported compression method ${method} for ${name}`);
    }

    if (data.length !== uncompressedSize) {
      throw new ZipValidationError(
        'ZIP_SIZE_MISMATCH',
        `Uncompressed size mismatch for ${name}: expected ${uncompressedSize}, got ${data.length}`
      );
    }
    const actualCrc = computeCrc32(data);
    if (actualCrc !== crc32) {
      throw new ZipValidationError(
        'ZIP_CRC_MISMATCH',
        `CRC32 mismatch for ${name}: expected 0x${crc32.toString(16)}, got 0x${actualCrc.toString(16)}`
      );
    }

    entries.push({ path: name, method, crc32, compressedSize, uncompressedSize, data });
  }

  return entries;
}

export interface WriteZipInput {
  path: string;
  data: Buffer;
  method?: 0 | 8;
}

/** Minimal deterministic ZIP writer for sandbox fixture generation only. */
export function writeSafeZipBuffer(files: WriteZipInput[]): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.path, 'utf8');
    const method: 0 | 8 = file.method ?? 8;
    const raw = file.data;
    const compressed = method === 0 ? raw : zlib.deflateRawSync(raw);
    const crc = computeCrc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const cdHeader = Buffer.alloc(46);
    cdHeader.writeUInt32LE(0x02014b50, 0);
    cdHeader.writeUInt16LE(20, 4);
    cdHeader.writeUInt16LE(20, 6);
    cdHeader.writeUInt16LE(0x0800, 8);
    cdHeader.writeUInt16LE(method, 10);
    cdHeader.writeUInt16LE(0, 12);
    cdHeader.writeUInt16LE(0, 14);
    cdHeader.writeUInt32LE(crc, 16);
    cdHeader.writeUInt32LE(compressed.length, 20);
    cdHeader.writeUInt32LE(raw.length, 24);
    cdHeader.writeUInt16LE(nameBuf.length, 28);
    cdHeader.writeUInt16LE(0, 30);
    cdHeader.writeUInt16LE(0, 32);
    cdHeader.writeUInt16LE(0, 34);
    cdHeader.writeUInt16LE(0, 36);
    cdHeader.writeUInt32LE(0, 38);
    cdHeader.writeUInt32LE(offset, 42);

    cdParts.push(cdHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}
