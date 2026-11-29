/**
 * Lector ZIP local y acotado para contenedores de libros (EPUB/DOCX).
 *
 * No extrae archivos al sistema de archivos. Valida el directorio central,
 * rutas, tamaños, método de compresión, CRC-32 y límites antes de exponer bytes.
 * La descompresión DEFLATE usa la Compression Streams API estándar.
 */
export const MAX_NARRATIVE_ZIP_ENTRIES = 20_000;
export const MAX_NARRATIVE_ZIP_TOTAL_UNCOMPRESSED_BYTES = 120_000_000;
export const MAX_NARRATIVE_ZIP_ENTRY_UNCOMPRESSED_BYTES = 30_000_000;
export const MAX_NARRATIVE_ZIP_EXPANSION_RATIO = 250;

export interface NarrativeZipEntry {
  readonly path: string;
  readonly compressionMethod: 0 | 8;
  readonly compressedByteLength: number;
  readonly uncompressedByteLength: number;
  readonly crc32: number;
  readonly flags: number;
  readonly localHeaderOffset: number;
}

export interface NarrativeZipLimits {
  readonly maxEntries?: number;
  readonly maxTotalUncompressedBytes?: number;
  readonly maxEntryUncompressedBytes?: number;
  readonly maxExpansionRatio?: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function readU16(view: DataView, offset: number): number {
  if (offset < 0 || offset + 2 > view.byteLength) throw new Error("Estructura ZIP truncada.");
  return view.getUint16(offset, true);
}
function readU32(view: DataView, offset: number): number {
  if (offset < 0 || offset + 4 > view.byteLength) throw new Error("Estructura ZIP truncada.");
  return view.getUint32(offset, true);
}

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minimum = Math.max(0, bytes.byteLength - 22 - 65_535);
  for (let offset = bytes.byteLength - 22; offset >= minimum; offset -= 1) {
    if (readU32(view, offset) !== EOCD_SIGNATURE) continue;
    const commentLength = readU16(view, offset + 20);
    if (offset + 22 + commentLength === bytes.byteLength) return offset;
  }
  throw new Error("El archivo no contiene un directorio central ZIP válido.");
}

function validateArchivePath(path: string): string {
  if (!path || path.includes("\u0000") || path.includes("\\") ||
      path.startsWith("/") || /^[A-Za-z]:/u.test(path)) {
    throw new Error("El contenedor ZIP incluye una ruta absoluta o insegura.");
  }
  const parts = path.split("/");
  if (parts.slice(0, -1).some(part => !part) || parts.some(part => part === ".." || part === ".")) {
    throw new Error("El contenedor ZIP incluye una ruta relativa insegura.");
  }
  return path.replace(/\/$/u, "");
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let value = n;
    for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    table[n] = value >>> 0;
  }
  return table;
})();

export function calculateNarrativeZipCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8)) >>> 0;
  return (crc ^ 0xffffffff) >>> 0;
}

export class NarrativeZipContainer {
  private readonly entriesByPath: ReadonlyMap<string, NarrativeZipEntry>;
  private readonly bytes: Uint8Array;
  private readonly limits: Required<NarrativeZipLimits>;
  private readonly centralDirectoryOffset: number;

  private constructor(bytes: Uint8Array, entries: readonly NarrativeZipEntry[], limits: Required<NarrativeZipLimits>, centralDirectoryOffset: number) {
    this.bytes = bytes;
    this.entriesByPath = new Map(entries.map(entry => [entry.path, entry]));
    this.limits = limits;
    this.centralDirectoryOffset = centralDirectoryOffset;
  }

  static open(source: Uint8Array, limits: NarrativeZipLimits = {}): NarrativeZipContainer {
    if (!(source instanceof Uint8Array) || source.byteLength < 22) {
      throw new Error("El archivo ZIP está vacío o incompleto.");
    }
    const effective: Required<NarrativeZipLimits> = {
      maxEntries: limits.maxEntries ?? MAX_NARRATIVE_ZIP_ENTRIES,
      maxTotalUncompressedBytes: limits.maxTotalUncompressedBytes ?? MAX_NARRATIVE_ZIP_TOTAL_UNCOMPRESSED_BYTES,
      maxEntryUncompressedBytes: limits.maxEntryUncompressedBytes ?? MAX_NARRATIVE_ZIP_ENTRY_UNCOMPRESSED_BYTES,
      maxExpansionRatio: limits.maxExpansionRatio ?? MAX_NARRATIVE_ZIP_EXPANSION_RATIO
    };
    if (Object.values(effective).some(value => !Number.isSafeInteger(value) || value < 1)) {
      throw new Error("Los límites del lector ZIP deben ser enteros positivos.");
    }

    const view = new DataView(source.buffer, source.byteOffset, source.byteLength);
    const eocd = findEndOfCentralDirectory(source);
    const diskNumber = readU16(view, eocd + 4);
    const centralDisk = readU16(view, eocd + 6);
    const entriesOnDisk = readU16(view, eocd + 8);
    const entryCount = readU16(view, eocd + 10);
    const centralSize = readU32(view, eocd + 12);
    const centralOffset = readU32(view, eocd + 16);
    if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount) {
      throw new Error("No se admiten archivos ZIP multidisco.");
    }
    if (entryCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) {
      throw new Error("Los contenedores ZIP64 aún no están admitidos por este lector.");
    }
    if (entryCount > effective.maxEntries ||
        centralOffset + centralSize > eocd ||
        centralOffset + centralSize < centralOffset) {
      throw new Error("El directorio central ZIP excede los límites o está fuera del archivo.");
    }

    const entries: NarrativeZipEntry[] = [];
    const seen = new Set<string>();
    let cursor = centralOffset;
    let totalUncompressed = 0;
    const decoder = new TextDecoder("utf-8", { fatal: true });
    for (let index = 0; index < entryCount; index += 1) {
      if (readU32(view, cursor) !== CENTRAL_SIGNATURE) throw new Error("Entrada del directorio central ZIP inválida.");
      const flags = readU16(view, cursor + 8);
      const method = readU16(view, cursor + 10);
      const crc32 = readU32(view, cursor + 16);
      const compressed = readU32(view, cursor + 20);
      const uncompressed = readU32(view, cursor + 24);
      const nameLength = readU16(view, cursor + 28);
      const extraLength = readU16(view, cursor + 30);
      const commentLength = readU16(view, cursor + 32);
      const diskStart = readU16(view, cursor + 34);
      const localOffset = readU32(view, cursor + 42);
      const nameStart = cursor + 46;
      const nameEnd = nameStart + nameLength;
      const next = nameEnd + extraLength + commentLength;
      if (next > centralOffset + centralSize || next > source.byteLength ||
          diskStart !== 0 || uncompressed === 0xffffffff || compressed === 0xffffffff ||
          localOffset === 0xffffffff || localOffset >= centralOffset) {
        throw new Error("Metadatos ZIP64 o límites inválidos en una entrada.");
      }
      if ((flags & 0x2041) !== 0) {
        throw new Error("No se admiten entradas ZIP cifradas.");
      }
      if (method !== 0 && method !== 8) throw new Error("El contenedor usa un método ZIP no admitido.");
      let path: string;
      try {
        const rawName = source.subarray(nameStart, nameEnd);
        if ((flags & 0x0800) !== 0) path = decoder.decode(rawName);
        else {
          if (rawName.some(byte => byte > 0x7f)) throw new Error("Nombre ZIP legacy no ASCII.");
          path = new TextDecoder("ascii", { fatal: true }).decode(rawName);
        }
      } catch {
        throw new Error("El contenedor incluye un nombre de archivo ZIP inválido.");
      }
      path = validateArchivePath(path);
      if (!path) throw new Error("El contenedor incluye una ruta vacía.");
      if (seen.has(path)) throw new Error("El contenedor ZIP repite una ruta de archivo.");
      seen.add(path);
      if (uncompressed > effective.maxEntryUncompressedBytes) {
        throw new Error("Una entrada ZIP supera el límite de tamaño descomprimido.");
      }
      totalUncompressed += uncompressed;
      if (!Number.isSafeInteger(totalUncompressed) || totalUncompressed > effective.maxTotalUncompressedBytes) {
        throw new Error("El contenedor ZIP supera el presupuesto total descomprimido.");
      }
      if (uncompressed > 0 && (compressed === 0 || uncompressed / compressed > effective.maxExpansionRatio)) {
        throw new Error("La relación de expansión ZIP supera el límite permitido.");
      }
      entries.push({
        path, compressionMethod: method, compressedByteLength: compressed,
        uncompressedByteLength: uncompressed, crc32, flags, localHeaderOffset: localOffset
      });
      cursor = next;
    }
    if (cursor !== centralOffset + centralSize) throw new Error("El tamaño declarado del directorio central ZIP no coincide.");
    return new NarrativeZipContainer(source.slice(), entries, effective, centralOffset);
  }

  list(): readonly NarrativeZipEntry[] {
    return [...this.entriesByPath.values()].sort((a, b) => a.localHeaderOffset - b.localHeaderOffset);
  }

  has(path: string): boolean {
    return this.entriesByPath.has(path);
  }

  async read(path: string): Promise<Uint8Array> {
    const entry = this.entriesByPath.get(path);
    if (!entry) throw new Error("No existe la entrada solicitada en el contenedor ZIP.");
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
    const local = entry.localHeaderOffset;
    if (local >= this.centralDirectoryOffset || readU32(view, local) !== LOCAL_SIGNATURE) throw new Error("Cabecera local ZIP inválida.");
    if (readU16(view, local + 6) !== entry.flags || readU16(view, local + 8) !== entry.compressionMethod) {
      throw new Error("La cabecera local contradice el directorio central ZIP.");
    }
    if ((entry.flags & 0x0008) === 0 &&
        (readU32(view, local + 14) !== entry.crc32 ||
         readU32(view, local + 18) !== entry.compressedByteLength ||
         readU32(view, local + 22) !== entry.uncompressedByteLength)) {
      throw new Error("Los tamaños o CRC de la cabecera local contradicen el directorio central ZIP.");
    }
    const localNameLength = readU16(view, local + 26);
    const localExtraLength = readU16(view, local + 28);
    const dataStart = local + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + entry.compressedByteLength;
    if (dataEnd > this.centralDirectoryOffset || dataEnd < dataStart) throw new Error("Datos comprimidos ZIP fuera de rango.");
    const localNameBytes = this.bytes.subarray(local + 30, local + 30 + localNameLength);
    let localName: string;
    try {
      const rawLocalName = (entry.flags & 0x0800) !== 0
        ? new TextDecoder("utf-8", { fatal: true }).decode(localNameBytes)
        : new TextDecoder("ascii", { fatal: true }).decode(localNameBytes);
      localName = validateArchivePath(rawLocalName);
    } catch {
      throw new Error("Nombre de la cabecera local ZIP inválido.");
    }
    if (localName !== entry.path) throw new Error("El nombre de la cabecera local no coincide con el directorio central ZIP.");
    const compressed = this.bytes.subarray(dataStart, dataEnd);
    let output: Uint8Array;
    if (entry.compressionMethod === 0) {
      if (compressed.byteLength !== entry.uncompressedByteLength) throw new Error("Longitud inválida en entrada ZIP sin compresión.");
      output = compressed.slice();
    } else {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("El runtime no ofrece DecompressionStream para extraer entradas DEFLATE.");
      }
      try {
        const input = new ReadableStream<Uint8Array>({
          start(controller) { controller.enqueue(compressed.slice()); controller.close(); }
        });
        const decompressed = input.pipeThrough(new DecompressionStream("deflate-raw") as unknown as TransformStream<Uint8Array, Uint8Array>);
        const reader = decompressed.getReader();
        const chunks: Uint8Array[] = [];
        let total = 0;
        try {
          while (true) {
            const item = await reader.read();
            if (item.done) break;
            total += item.value.byteLength;
            if (total > entry.uncompressedByteLength || total > this.limits.maxEntryUncompressedBytes) {
              await reader.cancel();
              throw new Error("La salida DEFLATE excede el tamaño declarado o el presupuesto de memoria.");
            }
            chunks.push(item.value);
          }
        } finally {
          reader.releaseLock();
        }
        output = new Uint8Array(total);
        let outputOffset = 0;
        for (const chunk of chunks) {
          output.set(chunk, outputOffset);
          outputOffset += chunk.byteLength;
        }
      } catch {
        throw new Error("No se pudo descomprimir una entrada DEFLATE del contenedor ZIP.");
      }
      if (output.byteLength !== entry.uncompressedByteLength) {
        throw new Error("La longitud descomprimida no coincide con el directorio central ZIP.");
      }
    }
    if (calculateNarrativeZipCrc32(output) !== entry.crc32) {
      throw new Error("La verificación CRC-32 de una entrada ZIP ha fallado.");
    }
    return output;
  }

  async readText(path: string): Promise<string> {
    const bytes = await this.read(path);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Error("Una entrada de texto ZIP no contiene UTF-8 válido.");
    }
  }
}
