import { MAX_NARRATIVE_BOOK_FILE_BYTES, readNarrativeBookFileBytes, type NarrativeBookFileInput } from "./narrative-book-ingestion";

export const MAX_NARRATIVE_PDF_OBJECTS = 500_000;
export const MAX_NARRATIVE_PDF_PAGES = 20_000;
export const MAX_NARRATIVE_PDF_STREAM_BYTES = 50_000_000;
export const MAX_NARRATIVE_PDF_TOTAL_DECODED_BYTES = 180_000_000;
export const MAX_NARRATIVE_PDF_TEXT_SNIPPETS = 1_000_000;
export const MAX_NARRATIVE_PDF_CONTENT_OPERATORS = 5_000_000;
export const MAX_NARRATIVE_PDF_ANNOTATIONS = 100_000;
export const MAX_NARRATIVE_PDF_FORM_INVOCATIONS = 500_000;

type PdfName = { readonly kind: "name"; readonly value: string };
type PdfNumber = { readonly kind: "number"; readonly value: number };
type PdfString = { readonly kind: "string"; readonly bytes: Uint8Array };
type PdfHexString = { readonly kind: "hex"; readonly bytes: Uint8Array };
type PdfReference = { readonly kind: "reference"; readonly objectNumber: number; readonly generation: number };
type PdfArray = { readonly kind: "array"; readonly values: PdfValue[] };
type PdfDictionary = { readonly kind: "dictionary"; readonly values: Map<string, PdfValue> };
type PdfKeyword = { readonly kind: "keyword"; readonly value: string };
type PdfValue = PdfName | PdfNumber | PdfString | PdfHexString | PdfReference |
  PdfArray | PdfDictionary | PdfKeyword | boolean | null;

interface PdfObject {
  readonly objectNumber: number;
  readonly generation: number;
  readonly value: PdfValue;
  readonly streamStart?: number;
  readonly streamLength?: number;
  readonly streamLengthReference?: PdfReference;
  readonly fallbackStreamLength?: number;
  readonly offset: number;
}

interface PdfTextFont {
  readonly name: string;
  readonly composite: boolean;
  readonly encoding: string;
  readonly unicodeMap: ReadonlyMap<string, string>;
  readonly codeLengths: readonly number[];
}

interface PdfTextSnippet {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly fontSize: number;
  readonly objectNumber: number;
  readonly sourceKind: "page-content" | "form-xobject" | "annotation";
}

export interface NarrativePdfPage {
  readonly pageNumber: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly lineCount: number;
  readonly columnEstimate: number;
}

export interface NarrativePdfTextReference {
  readonly start: number;
  readonly end: number;
  readonly pageNumber: number;
  readonly contentObjectNumber: number;
  readonly sourceKind: "page-content" | "form-xobject" | "annotation";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
  readonly lineIndex: number;
}

export interface NarrativePdfAuxiliaryContent {
  readonly kind: "annotation" | "acroform";
  /** 1-based page; 0 identifies document-level AcroForm fields without a page widget. */
  readonly pageNumber: number;
  readonly text: string;
  /** Offsets are local to this auxiliary block, not to NarrativePdfTextSource.text. */
  readonly sourceReferences: readonly NarrativePdfTextReference[];
}

export interface NarrativePdfNavigationReference {
  readonly kind: "internal" | "external" | "unresolved";
  readonly pageNumber: number;
  readonly annotationObjectNumber: number;
  readonly rect?: readonly [number, number, number, number];
  readonly targetPageNumber?: number;
  readonly destinationName?: string;
  /** Captured as inert metadata; never opened by the ingestion engine. */
  readonly uri?: string;
}

export interface NarrativePdfOutlineEntry {
  readonly title: string;
  readonly level: number;
  readonly objectNumber: number;
  readonly parentObjectNumber?: number;
  readonly targetPageNumber?: number;
  readonly destinationName?: string;
  readonly destinationKind: "internal" | "unresolved";
}

export interface NarrativePdfTextSource {
  readonly fileName: string;
  readonly mediaType: "application/pdf";
  readonly byteLength: number;
  readonly sourceFormat: "pdf";
  readonly title: string;
  readonly language: string;
  readonly text: string;
  readonly pages: readonly NarrativePdfPage[];
  readonly sourceReferences: readonly NarrativePdfTextReference[];
  readonly auxiliaryContent: readonly NarrativePdfAuxiliaryContent[];
  readonly navigationReferences: readonly NarrativePdfNavigationReference[];\n  readonly outline: readonly NarrativePdfOutlineEntry[];
  readonly outline: readonly NarrativePdfOutlineEntry[];
  readonly warnings: readonly string[];
  readonly partial: boolean;
  readonly encrypted: false;
  readonly unmappedGlyphs: number;
  readonly unsupportedStreams: number;
}

interface PdfTextExtractionBudget { snippetCount: number; operatorCount: number; annotationCount: number; formInvocationCount: number; }

class PdfSyntaxParser {
  position: number;
  constructor(readonly source: string, start = 0) { this.position = start; }

  skipWhitespace(): void {
    while (this.position < this.source.length) {
      const code = this.source.charCodeAt(this.position);
      if (code === 0 || code === 9 || code === 10 || code === 12 || code === 13 || code === 32) {
        this.position += 1;
        continue;
      }
      if (this.source[this.position] === "%") {
        while (this.position < this.source.length &&
          this.source[this.position] !== "\r" && this.source[this.position] !== "\n") this.position += 1;
        continue;
      }
      break;
    }
  }

  private isDelimiter(character: string | undefined): boolean {
    return character === undefined || /[\s()\[\]<>\/{}%]/u.test(character);
  }

  private readBareToken(): string {
    const start = this.position;
    while (this.position < this.source.length && !this.isDelimiter(this.source[this.position])) this.position += 1;
    return this.source.slice(start, this.position);
  }

  private readName(): PdfName {
    this.position += 1;
    let result = "";
    while (this.position < this.source.length && !this.isDelimiter(this.source[this.position])) {
      const character = this.source[this.position]!;
      if (character === "#" && /^[0-9a-f]{2}$/iu.test(this.source.slice(this.position + 1, this.position + 3))) {
        result += String.fromCharCode(Number.parseInt(this.source.slice(this.position + 1, this.position + 3), 16));
        this.position += 3;
      } else {
        result += character;
        this.position += 1;
      }
    }
    return { kind: "name", value: result };
  }

  private readLiteralString(): PdfString {
    this.position += 1;
    const bytes: number[] = [];
    let depth = 1;
    while (this.position < this.source.length && depth > 0) {
      const code = this.source.charCodeAt(this.position++);
      if (code === 92) {
        if (this.position >= this.source.length) break;
        const escaped = this.source.charCodeAt(this.position++);
        if (escaped === 110) bytes.push(10);
        else if (escaped === 114) bytes.push(13);
        else if (escaped === 116) bytes.push(9);
        else if (escaped === 98) bytes.push(8);
        else if (escaped === 102) bytes.push(12);
        else if (escaped === 40 || escaped === 41 || escaped === 92) bytes.push(escaped);
        else if (escaped === 10) { /* Continuación de línea: no produce byte. */ }
        else if (escaped === 13) {
          if (this.source.charCodeAt(this.position) === 10) this.position += 1;
        } else if (escaped >= 48 && escaped <= 55) {
          let octal = String.fromCharCode(escaped);
          for (let count = 0; count < 2; count += 1) {
            const next = this.source.charCodeAt(this.position);
            if (next < 48 || next > 55) break;
            octal += this.source[this.position++]!;
          }
          bytes.push(Number.parseInt(octal, 8) & 0xff);
        } else bytes.push(escaped);
        continue;
      }
      if (code === 40) { depth += 1; if (depth > 1) bytes.push(code); continue; }
      if (code === 41) { depth -= 1; if (depth > 0) bytes.push(code); continue; }
      if (code === 13) {
        if (this.source.charCodeAt(this.position) === 10) this.position += 1;
        bytes.push(10);
      } else bytes.push(code & 0xff);
    }
    if (depth !== 0) throw new Error("Cadena literal PDF sin cierre.");
    return { kind: "string", bytes: Uint8Array.from(bytes) };
  }

  private readHexString(): PdfHexString {
    this.position += 1;
    const digits: string[] = [];
    while (this.position < this.source.length && this.source[this.position] !== ">") {
      const character = this.source[this.position++]!;
      if (/\s/u.test(character)) continue;
      if (!/[0-9a-f]/iu.test(character)) throw new Error("Cadena hexadecimal PDF inválida.");
      digits.push(character);
    }
    if (this.source[this.position] !== ">") throw new Error("Cadena hexadecimal PDF sin cierre.");
    this.position += 1;
    if (digits.length % 2) digits.push("0");
    const bytes = new Uint8Array(digits.length / 2);
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Number.parseInt(digits[index * 2]! + digits[index * 2 + 1]!, 16);
    }
    return { kind: "hex", bytes };
  }

  private readArray(depth: number): PdfArray {
    this.position += 1;
    const values: PdfValue[] = [];
    while (this.position < this.source.length) {
      this.skipWhitespace();
      if (this.source[this.position] === "]") { this.position += 1; return { kind: "array", values }; }
      values.push(this.parseValue(depth + 1));
      if (values.length > MAX_NARRATIVE_PDF_OBJECTS) throw new Error("Array PDF supera el límite de elementos.");
    }
    throw new Error("Array PDF sin cierre.");
  }

  private readDictionary(depth: number): PdfDictionary {
    this.position += 2;
    const values = new Map<string, PdfValue>();
    while (this.position < this.source.length) {
      this.skipWhitespace();
      if (this.source.slice(this.position, this.position + 2) === ">>") {
        this.position += 2;
        return { kind: "dictionary", values };
      }
      const key = this.parseValue(depth + 1);
      if (!isPdfName(key)) throw new Error("Clave PDF de diccionario inválida.");
      const value = this.parseValue(depth + 1);
      values.set(key.value, value);
      if (values.size > MAX_NARRATIVE_PDF_OBJECTS) throw new Error("Diccionario PDF supera el límite.");
    }
    throw new Error("Diccionario PDF sin cierre.");
  }

  private readNumberOrReference(token: string): PdfValue {
    const value = Number(token);
    const afterFirst = this.position;
    this.skipWhitespace();
    const secondStart = this.position;
    const second = this.readBareToken();
    if (/^\d+$/u.test(second)) {
      this.skipWhitespace();
      const markerStart = this.position;
      const marker = this.readBareToken();
      if (marker === "R") return {
        kind: "reference", objectNumber: Number(token), generation: Number(second)
      };
      this.position = afterFirst;
      return { kind: "number", value };
    }
    this.position = afterFirst;
    return { kind: "number", value };
  }

  parseValue(depth = 0): PdfValue {
    if (depth > 80) throw new Error("Anidamiento PDF supera el límite permitido.");
    this.skipWhitespace();
    const character = this.source[this.position];
    if (character === undefined) throw new Error("Valor PDF incompleto.");
    if (character === "/") return this.readName();
    if (character === "(") return this.readLiteralString();
    if (character === "[") return this.readArray(depth);
    if (character === "<" && this.source.slice(this.position, this.position + 2) === "<<") {
      return this.readDictionary(depth);
    }
    if (character === "<") return this.readHexString();
    const token = this.readBareToken();
    if (!token) throw new Error("Token PDF vacío o no reconocido.");
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/u.test(token)) return this.readNumberOrReference(token);
    if (token === "true") return true;
    if (token === "false") return false;
    if (token === "null") return null;
    return { kind: "keyword", value: token };
  }
}

function isPdfName(value: PdfValue | undefined): value is PdfName {
  return !!value && typeof value === "object" && value.kind === "name";
}
function isPdfNumber(value: PdfValue | undefined): value is PdfNumber {
  return !!value && typeof value === "object" && value.kind === "number";
}
function isPdfReference(value: PdfValue | undefined): value is PdfReference {
  return !!value && typeof value === "object" && value.kind === "reference";
}
function isPdfDictionary(value: PdfValue | undefined): value is PdfDictionary {
  return !!value && typeof value === "object" && value.kind === "dictionary";
}
function isPdfArray(value: PdfValue | undefined): value is PdfArray {
  return !!value && typeof value === "object" && value.kind === "array";
}
function isPdfString(value: PdfValue | undefined): value is PdfString | PdfHexString {
  return !!value && typeof value === "object" && (value.kind === "string" || value.kind === "hex");
}

function latin1String(bytes: Uint8Array): string {
  const chunks: string[] = [];
  const size = 8192;
  for (let offset = 0; offset < bytes.length; offset += size) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, Math.min(offset + size, bytes.length))));
  }
  return chunks.join("");
}

interface PdfDecodeBudget { total: number; }

async function parsePdfObjects(source: string, sourceBytes: Uint8Array, budget: PdfDecodeBudget): Promise<Map<number, PdfObject>> {
  const objects = new Map<number, PdfObject>();
  const expression = /(\d+)\s+(\d+)\s+obj\b/g;
  let match: RegExpExecArray | null;
  while ((match = expression.exec(source)) !== null) {
    if (objects.size >= MAX_NARRATIVE_PDF_OBJECTS) throw new Error("PDF supera el máximo de objetos indirectos.");
    const objectNumber = Number(match[1]);
    const generation = Number(match[2]);
    const bodyStart = expression.lastIndex;
    const parser = new PdfSyntaxParser(source, bodyStart);
    let value: PdfValue;
    try { value = parser.parseValue(); }
    catch {
      const end = source.indexOf("endobj", bodyStart);
      if (end < 0) throw new Error("Objeto indirecto PDF no se puede interpretar.");
      expression.lastIndex = end + 6;
      continue;
    }
    parser.skipWhitespace();
    let streamStart: number | undefined;
    let streamLength: number | undefined;
    let streamLengthReference: PdfReference | undefined;
    let fallbackStreamLength: number | undefined;
    let endSearch = parser.position;

    if (isPdfDictionary(value) && source.slice(parser.position, parser.position + 6) === "stream") {
      parser.position += 6;
      if (source.slice(parser.position, parser.position + 2) === "\r\n") parser.position += 2;
      else if (source[parser.position] === "\r" || source[parser.position] === "\n") parser.position += 1;
      else throw new Error("El stream PDF no comienza después de un fin de línea.");
      streamStart = parser.position;

      const lengthValue = value.values.get("Length");
      if (isPdfNumber(lengthValue) && Number.isSafeInteger(lengthValue.value) && lengthValue.value >= 0) {
        streamLength = lengthValue.value;
        if (streamStart + streamLength > source.length) throw new Error("Stream PDF excede el tamaño del archivo.");
        endSearch = streamStart + streamLength;
        while (/\s/u.test(source[endSearch] ?? "")) endSearch += 1;
        if (source.slice(endSearch, endSearch + 9) !== "endstream") {
          throw new Error("La longitud declarada del stream PDF no coincide con endstream.");
        }
        endSearch += 9;
      } else {
        if (isPdfReference(lengthValue)) streamLengthReference = lengthValue;
        const marker = source.indexOf("endstream", streamStart);
        if (marker < 0) throw new Error("Stream PDF sin marcador endstream.");
        let payloadEnd = marker;
        if (payloadEnd > streamStart && source[payloadEnd - 1] === "\n") payloadEnd -= 1;
        if (payloadEnd > streamStart && source[payloadEnd - 1] === "\r") payloadEnd -= 1;
        fallbackStreamLength = payloadEnd - streamStart;
        endSearch = marker + 9;
      }
    }

    const endObject = source.indexOf("endobj", endSearch);
    if (endObject < 0) throw new Error("Objeto indirecto PDF sin endobj.");
    const object: PdfObject = {
      objectNumber, generation, value, offset: match.index,
      ...(streamStart !== undefined ? { streamStart } : {}),
      ...(streamLength !== undefined ? { streamLength } : {}),
      ...(streamLengthReference ? { streamLengthReference } : {}),
      ...(fallbackStreamLength !== undefined ? { fallbackStreamLength } : {})
    };
    objects.set(objectNumber, object);
    expression.lastIndex = endObject + 6;
  }

  // Los objetos comprimidos viven dentro de /ObjStm y no tienen su propio "obj".
  if (hasPdfEncryption(source, objects)) throw new Error("PDF cifrado: el motor no solicita ni intenta eludir contraseñas.");

  const compressedStreams = [...objects.values()].filter(object =>
    isPdfDictionary(object.value) && isPdfName(object.value.values.get("Type")) &&
    (object.value.values.get("Type") as PdfName).value === "ObjStm"
  );
  for (const streamObject of compressedStreams) {
    const decoded = await decodePdfStream(streamObject, objects, sourceBytes, budget);
    const dictionary = streamObject.value as PdfDictionary;
    const count = numeric(dictionary.values.get("N"));
    const first = numeric(dictionary.values.get("First"));
    if (count === undefined || first === undefined || !Number.isSafeInteger(count) ||
        !Number.isSafeInteger(first) || count < 0 || count > MAX_NARRATIVE_PDF_OBJECTS ||
        objects.size + count > MAX_NARRATIVE_PDF_OBJECTS || first < 0 || first > decoded.length) throw new Error("Cabecera de object stream PDF inválida.");
    const decodedText = latin1String(decoded);
    const headerParser = new PdfSyntaxParser(decodedText, 0);
    const pairs: { objectNumber: number; offset: number }[] = [];
    const seenObjectNumbers = new Set<number>();
    for (let index = 0; index < count; index += 1) {
      const objectNumberValue = headerParser.parseValue();
      const offsetValue = headerParser.parseValue();
      if (!isPdfNumber(objectNumberValue) || !isPdfNumber(offsetValue) ||
          !Number.isSafeInteger(objectNumberValue.value) || objectNumberValue.value <= 0 ||
          !Number.isSafeInteger(offsetValue.value) || offsetValue.value < 0 ||
          seenObjectNumbers.has(objectNumberValue.value)) {
        throw new Error("Índice interno del object stream PDF inválido o duplicado.");
      }
      seenObjectNumbers.add(objectNumberValue.value);
      pairs.push({ objectNumber: objectNumberValue.value, offset: offsetValue.value });
    }
    if (headerParser.position > first) throw new Error("La cabecera del object stream invade el área de objetos.");
    for (let index = 0; index < pairs.length; index += 1) {
      const pair = pairs[index]!;
      const nextOffset = pairs[index + 1]?.offset ?? decodedText.length - first;
      if (pair.offset < 0 || first + pair.offset >= decodedText.length ||
          nextOffset <= pair.offset || first + nextOffset > decodedText.length) {
        throw new Error("Offsets de objetos comprimidos desordenados, solapados o fuera de rango.");
      }
      if (objects.has(pair.objectNumber)) {
        throw new Error("El object stream PDF duplica un objeto indirecto ya declarado.");
      }
      const embedded = new PdfSyntaxParser(decodedText, first + pair.offset);
      const value = embedded.parseValue();
      embedded.skipWhitespace();
      if (embedded.position > first + nextOffset) {
        throw new Error("Objeto comprimido excede el rango declarado dentro del object stream.");
      }
      objects.set(pair.objectNumber, {
        objectNumber: pair.objectNumber, generation: 0, value,
        offset: streamObject.offset
      });
    }
  }

  return objects;
}

function numeric(value: PdfValue | undefined): number | undefined {
  return isPdfNumber(value) ? value.value : undefined;
}

function resolvePdfValue(value: PdfValue | undefined, objects: ReadonlyMap<number, PdfObject>, depth = 0): PdfValue | undefined {
  if (depth > 32 || !isPdfReference(value)) return value;
  const object = objects.get(value.objectNumber);
  return object && object.generation === value.generation ? object.value : undefined;
}

function asPdfDictionary(value: PdfValue | undefined, objects: ReadonlyMap<number, PdfObject>): PdfDictionary | undefined {
  const resolved = resolvePdfValue(value, objects);
  return isPdfDictionary(resolved) ? resolved : undefined;
}

function decodeAsciiHex(bytes: Uint8Array): Uint8Array {
  const text = latin1String(bytes).replace(/\s+/gu, "").replace(/>.*/su, "");
  if (!/^[0-9a-f]*$/iu.test(text)) throw new Error("Stream ASCIIHex PDF inválido.");
  const padded = text.length % 2 ? text + "0" : text;
  const result = new Uint8Array(padded.length / 2);
  for (let index = 0; index < result.length; index += 1) result[index] = Number.parseInt(padded.slice(index * 2, index * 2 + 2), 16);
  return result;
}

function decodeAscii85(bytes: Uint8Array): Uint8Array {
  const source = latin1String(bytes).replace(/\s+/gu, "").replace(/^<~/u, "").replace(/~>.*$/u, "");
  const output: number[] = [];
  let group: number[] = [];
  for (const character of source) {
    if (character === "z" && group.length === 0) { output.push(0, 0, 0, 0); continue; }
    const value = character.charCodeAt(0) - 33;
    if (value < 0 || value > 84) throw new Error("Stream ASCII85 PDF inválido.");
    group.push(value);
    if (group.length === 5) {
      let number = 0;
      for (const digit of group) number = number * 85 + digit;
      output.push((number >>> 24) & 255, (number >>> 16) & 255, (number >>> 8) & 255, number & 255);
      group = [];
    }
  }
  if (group.length === 1) throw new Error("Final parcial inválido en stream ASCII85 PDF.");
  if (group.length > 1) {
    const valid = group.length;
    while (group.length < 5) group.push(84);
    let number = 0;
    for (const digit of group) number = number * 85 + digit;
    const tail = [(number >>> 24) & 255, (number >>> 16) & 255, (number >>> 8) & 255, number & 255];
    output.push(...tail.slice(0, valid - 1));
  }
  return Uint8Array.from(output);
}

function decodeRunLength(bytes: Uint8Array): Uint8Array {
  const output: number[] = [];
  let offset = 0;
  while (offset < bytes.length) {
    const length = bytes[offset++]!;
    if (length === 128) break;
    if (length <= 127) {
      const count = length + 1;
      if (offset + count > bytes.length) throw new Error("Stream RunLength PDF truncado.");
      for (let index = 0; index < count; index += 1) output.push(bytes[offset++]!);
    } else {
      if (offset >= bytes.length) throw new Error("Stream RunLength PDF truncado.");
      const byte = bytes[offset++]!;
      for (let index = 0; index < 257 - length; index += 1) output.push(byte);
    }
    if (output.length > MAX_NARRATIVE_PDF_STREAM_BYTES) throw new Error("Stream RunLength supera el límite.");
  }
  return Uint8Array.from(output);
}

function applyPdfPredictor(bytes: Uint8Array, params: PdfDictionary | undefined): Uint8Array {
  if (!params) return bytes;
  const predictor = numeric(params.values.get("Predictor")) ?? 1;
  if (predictor <= 1) return bytes;
  const colors = numeric(params.values.get("Colors")) ?? 1;
  const columns = numeric(params.values.get("Columns")) ?? 1;
  const bits = numeric(params.values.get("BitsPerComponent")) ?? 8;
  if (bits !== 8 || colors < 1 || columns < 1) throw new Error("Predictor PDF no admitido para esta combinación de bits.");
  const rowBytes = colors * columns;
  if (rowBytes <= 0 || rowBytes > MAX_NARRATIVE_PDF_STREAM_BYTES) throw new Error("Tamaño de fila predictor PDF inválido.");
  if (predictor === 2) {
    if (bytes.length % rowBytes !== 0) throw new Error("Filas TIFF predictor PDF truncadas.");
    const output = bytes.slice();
    for (let row = 0; row < output.length; row += rowBytes) {
      for (let index = colors; index < rowBytes; index += 1) {
        output[row + index] = (output[row + index]! + output[row + index - colors]!) & 255;
      }
    }
    return output;
  }
  if (predictor < 10 || predictor > 15) throw new Error("Predictor PDF desconocido.");
  const stride = rowBytes + 1;
  if (bytes.length % stride !== 0) throw new Error("Filas PNG predictor PDF truncadas.");
  const rows = bytes.length / stride;
  const output = new Uint8Array(rows * rowBytes);
  const paeth = (left: number, up: number, upperLeft: number) => {
    const estimate = left + up - upperLeft;
    const dl = Math.abs(estimate - left);
    const du = Math.abs(estimate - up);
    const dul = Math.abs(estimate - upperLeft);
    return dl <= du && dl <= dul ? left : du <= dul ? up : upperLeft;
  };
  for (let row = 0; row < rows; row += 1) {
    const sourceStart = row * stride;
    const filter = bytes[sourceStart]!;
    const targetStart = row * rowBytes;
    for (let column = 0; column < rowBytes; column += 1) {
      const raw = bytes[sourceStart + 1 + column]!;
      const left = column >= colors ? output[targetStart + column - colors]! : 0;
      const up = row > 0 ? output[targetStart - rowBytes + column]! : 0;
      const upperLeft = row > 0 && column >= colors ? output[targetStart - rowBytes + column - colors]! : 0;
      let value = raw;
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += Math.floor((left + up) / 2);
      else if (filter === 4) value += paeth(left, up, upperLeft);
      else if (filter !== 0) throw new Error("Filtro de fila PNG desconocido en PDF.");
      output[targetStart + column] = value & 255;
    }
  }
  return output;
}

async function inflatePdf(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("El runtime no ofrece DecompressionStream para PDF FlateDecode.");
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(bytes); controller.close(); }
  }).pipeThrough(new DecompressionStream("deflate"));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      total += item.value.byteLength;
      if (total > MAX_NARRATIVE_PDF_STREAM_BYTES) {
        await reader.cancel();
        throw new Error("Stream PDF descomprimido supera el límite por entrada.");
      }
      chunks.push(item.value);
    }
  } finally { reader.releaseLock(); }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
  return output;
}

function getStreamRaw(object: PdfObject, objects: ReadonlyMap<number, PdfObject>, sourceBytes: Uint8Array): Uint8Array {
  if (object.streamStart === undefined) throw new Error("El objeto PDF solicitado no contiene stream.");
  let length = object.streamLength ?? object.fallbackStreamLength;
  if (object.streamLengthReference) {
    const referenced = resolveObject(object.streamLengthReference, objects);
    const number = referenced ? numeric(referenced.value) : undefined;
    if (number !== undefined && Number.isSafeInteger(number) && number >= 0) length = number;
  }
  if (length === undefined || object.streamStart + length > sourceBytes.length) {
    throw new Error("Longitud del stream PDF inválida.");
  }
  if (length > MAX_NARRATIVE_PDF_STREAM_BYTES) throw new Error("Stream PDF supera el límite por entrada.");
  return sourceBytes.slice(object.streamStart, object.streamStart + length);
}

async function decodePdfStream(object: PdfObject, objects: ReadonlyMap<number, PdfObject>, sourceBytes: Uint8Array, budget?: PdfDecodeBudget): Promise<Uint8Array> {
  let bytes = getStreamRaw(object, objects, sourceBytes);
  const dictionary = isPdfDictionary(object.value) ? object.value : undefined;
  if (!dictionary) return bytes;
  const filterValue = dictionary.values.get("Filter");
  const filters = isPdfName(filterValue) ? [filterValue] :
    isPdfArray(filterValue) ? filterValue.values.filter(isPdfName) : [];
  const paramsValue = dictionary.values.get("DecodeParms");
  const paramList = isPdfArray(paramsValue) ? paramsValue.values :
    paramsValue === undefined ? [] : [paramsValue];
  for (let index = 0; index < filters.length; index += 1) {
    const filter = filters[index]!.value;
    const paramsResolved = resolvePdfValue(paramList[index], objects);
    const params = isPdfDictionary(paramsResolved) ? paramsResolved : undefined;
    if (filter === "FlateDecode" || filter === "Fl") {
      bytes = applyPdfPredictor(await inflatePdf(bytes), params);
    } else if (filter === "ASCIIHexDecode" || filter === "AHx") bytes = decodeAsciiHex(bytes);
    else if (filter === "ASCII85Decode" || filter === "A85") bytes = decodeAscii85(bytes);
    else if (filter === "RunLengthDecode" || filter === "RL") bytes = decodeRunLength(bytes);
    else throw new Error("Filtro de stream PDF no admitido: " + filter);
    if (bytes.length > MAX_NARRATIVE_PDF_STREAM_BYTES) throw new Error("Stream PDF supera el límite descomprimido.");
  }
  if (budget) {
    budget.total += bytes.byteLength;
    if (budget.total > MAX_NARRATIVE_PDF_TOTAL_DECODED_BYTES) {
      throw new Error("PDF supera el presupuesto total de datos descomprimidos.");
    }
  }
  return bytes;
}

function hexToUnicode(hex: string): string {
  const clean = hex.replace(/\s+/gu, "");
  const bytes: number[] = [];
  for (let index = 0; index + 3 < clean.length; index += 4) {
    const unit = Number.parseInt(clean.slice(index, index + 4), 16);
    bytes.push(unit >> 8, unit & 255);
  }
  return new TextDecoder("utf-16be", { fatal: false }).decode(Uint8Array.from(bytes));
}

function incrementHex(hex: string): string {
  const width = hex.length;
  let value = BigInt("0x" + hex) + 1n;
  let result = value.toString(16).toUpperCase();
  while (result.length < width) result = "0" + result;
  return result.slice(-width);
}

function parseToUnicodeMap(source: string): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  const codeLengthSet = new Set<number>();
  const charSection = /beginbfchar([\s\S]*?)endbfchar/gu;
  for (const section of source.matchAll(charSection)) {
    for (const pair of section[1]!.matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>/giu)) {
      const code = pair[1]!.toUpperCase();
      map.set(code, hexToUnicode(pair[2]!));
      codeLengthSet.add(code.length / 2);
    }
  }
  const rangeSection = /beginbfrange([\s\S]*?)endbfrange/gu;
  for (const section of source.matchAll(rangeSection)) {
    const expression = /<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(<([0-9a-f]+)>|\[([\s\S]*?)\])/giu;
    for (const range of section[1]!.matchAll(expression)) {
      const first = range[1]!.toUpperCase();
      const last = range[2]!.toUpperCase();
      const firstNumber = Number.parseInt(first, 16);
      const lastNumber = Number.parseInt(last, 16);
      if (lastNumber < firstNumber || lastNumber - firstNumber > 65_535) continue;
      codeLengthSet.add(first.length / 2);
      if (range[5] !== undefined) {
        const destinations = [...range[5].matchAll(/<([0-9a-f]+)>/giu)].map(item => item[1]!);
        for (let code = firstNumber; code <= lastNumber && code - firstNumber < destinations.length; code += 1) {
          const key = code.toString(16).toUpperCase().padStart(first.length, "0");
          map.set(key, hexToUnicode(destinations[code - firstNumber]!));
        }
      } else {
        let destination = range[4]!.toUpperCase();
        for (let code = firstNumber; code <= lastNumber; code += 1) {
          const key = code.toString(16).toUpperCase().padStart(first.length, "0");
          map.set(key, hexToUnicode(destination));
          destination = incrementHex(destination);
        }
      }
    }
  }
  return map;
}

function decodePdfString(bytes: Uint8Array, font: PdfTextFont, unmapped: { count: number }): string {
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  }
  if (font.unicodeMap.size > 0) {
    const result: string[] = [];
    let offset = 0;
    const lengths = [...font.codeLengths].sort((a, b) => b - a);
    while (offset < bytes.length) {
      let matched = false;
      for (const length of lengths) {
        if (offset + length > bytes.length) continue;
        let key = "";
        for (let index = 0; index < length; index += 1) key += bytes[offset + index]!.toString(16).padStart(2, "0");
        key = key.toUpperCase();
        const value = font.unicodeMap.get(key);
        if (value !== undefined) {
          result.push(value);
          offset += length;
          matched = true;
          break;
        }
      }
      if (!matched) { result.push("\ufffd"); offset += lengths[0] ?? 1; unmapped.count += 1; }
    }
    return result.join("");
  }
  if (font.composite) {
    const codeLength = font.codeLengths[0] ?? 2;
    const count = Math.ceil(bytes.length / codeLength);
    unmapped.count += count;
    return "\ufffd".repeat(count);
  }
  if (font.encoding === "WinAnsiEncoding") return new TextDecoder("windows-1252").decode(bytes);
  if (font.encoding === "MacRomanEncoding") {
    try { return new TextDecoder("macintosh").decode(bytes); }
    catch { unmapped.count += bytes.filter(byte => byte >= 0x80).length; }
  }
  // StandardEncoding y Differences requieren sus tablas de glifos; no se
  // reinterpretan como Windows-1252 porque produciría texto plausible pero falso.
  let result = "";
  for (const byte of bytes) {
    if ((byte >= 0x20 && byte <= 0x7e) || byte === 9 || byte === 10 || byte === 13) {
      result += String.fromCharCode(byte);
    } else {
      result += "\ufffd";
      unmapped.count += 1;
    }
  }
  return result;
}

function pdfName(value: PdfValue | undefined): string | undefined {
  return isPdfName(value) ? value.value : undefined;
}

function pdfReference(objectNumber: number): PdfReference {
  return { kind: "reference", objectNumber, generation: 0 };
}

function resolveObject(value: PdfValue | undefined, objects: ReadonlyMap<number, PdfObject>): PdfObject | undefined {
  if (!isPdfReference(value)) return undefined;
  const object = objects.get(value.objectNumber);
  return object && object.generation === value.generation ? object : undefined;
}

async function buildFontMap(
  resourceName: string,
  fontValue: PdfValue | undefined,
  objects: ReadonlyMap<number, PdfObject>,
  sourceBytes: Uint8Array,
  budget: PdfDecodeBudget
): Promise<PdfTextFont> {
  const fontObject = resolveObject(fontValue, objects);
  const font = fontObject && isPdfDictionary(fontObject.value) ? fontObject.value : asDictionaryResolved(fontValue, objects);
  const subtype = pdfName(font?.values.get("Subtype")) ?? "";
  const composite = subtype === "Type0";
  const encodingValue = font?.values.get("Encoding");
  const encodingDictionary = asPdfDictionary(encodingValue, objects);
  const encoding = pdfName(encodingValue) ?? pdfName(encodingDictionary?.values.get("BaseEncoding")) ?? "";
  const toUnicodeObject = resolveObject(font?.values.get("ToUnicode"), objects);
  let unicodeMap: ReadonlyMap<string, string> = new Map();
  if (toUnicodeObject?.streamStart !== undefined) {
    const cmapBytes = await decodePdfStream(toUnicodeObject, objects, sourceBytes, budget);
    unicodeMap = parseToUnicodeMap(latin1String(cmapBytes));
  }
  const codeLengths = [...new Set([...unicodeMap.keys()].map(key => key.length / 2))];
  return { name: resourceName, composite, encoding, unicodeMap, codeLengths };
}

function asDictionaryResolved(value: PdfValue | undefined, objects: ReadonlyMap<number, PdfObject>): PdfDictionary | undefined {
  const resolved = resolvePdfValue(value, objects);
  return isPdfDictionary(resolved) ? resolved : undefined;
}

function matrixTransform(matrix: readonly number[], x: number, y: number): { x: number; y: number } {
  return {
    x: matrix[0]! * x + matrix[2]! * y + matrix[4]!,
    y: matrix[1]! * x + matrix[3]! * y + matrix[5]!
  };
}

function numericArray(value: PdfValue | undefined, objects: ReadonlyMap<number, PdfObject>): number[] | undefined {
  const resolved = resolvePdfValue(value, objects);
  if (!isPdfArray(resolved)) return undefined;
  const values = resolved.values.map(item => numeric(item));
  return values.every(item => item !== undefined) ? values as number[] : undefined;
}

function getInheritedValue(
  page: PdfDictionary,
  key: string,
  objects: ReadonlyMap<number, PdfObject>
): PdfValue | undefined {
  let current: PdfDictionary | undefined = page;
  const seen = new Set<number>();
  while (current) {
    const value = current.values.get(key);
    if (value !== undefined) return value;
    const parent = current.values.get("Parent");
    if (!isPdfReference(parent) || seen.has(parent.objectNumber)) break;
    seen.add(parent.objectNumber);
    current = asDictionaryResolved(parent, objects);
  }
  return undefined;
}

function collectPages(objects: ReadonlyMap<number, PdfObject>): PdfObject[] {
  const catalog = [...objects.values()].find(object =>
    isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Catalog"
  );
  const pagesValue = catalog && isPdfDictionary(catalog.value)
    ? catalog.value.values.get("Pages") : undefined;
  const pagesRoot = resolveObject(pagesValue, objects) ??
    (pagesValue && isPdfDictionary(pagesValue) ? {
      objectNumber: -1, generation: 0, value: pagesValue, offset: 0
    } : undefined);
  if (!pagesRoot) {
    return [...objects.values()].filter(object =>
      isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Page"
    ).sort((a, b) => a.offset - b.offset);
  }
  const result: PdfObject[] = [];
  const visited = new Set<number>();
  const visit = (object: PdfObject, depth: number) => {
    if (depth > 64 || visited.has(object.objectNumber)) return;
    visited.add(object.objectNumber);
    if (!isPdfDictionary(object.value)) return;
    const type = pdfName(object.value.values.get("Type"));
    if (type === "Page") { result.push(object); return; }
    const kids = resolvePdfValue(object.value.values.get("Kids"), objects);
    if (!isPdfArray(kids)) return;
    for (const kid of kids.values) {
      const child = resolveObject(kid, objects);
      if (child) visit(child, depth + 1);
    }
  };
  visit(pagesRoot, 0);
  return result;
}

function collectContentReferences(
  value: PdfValue | undefined,
  objects: ReadonlyMap<number, PdfObject>,
  depth = 0
): PdfReference[] {
  if (depth > 16 || value === undefined) return [];
  if (isPdfReference(value)) {
    const target = resolveObject(value, objects);
    if (target && isPdfArray(target.value)) {
      return target.value.values.flatMap(item => collectContentReferences(item, objects, depth + 1));
    }
    return target?.streamStart !== undefined ? [value] : [];
  }
  if (isPdfArray(value)) {
    return value.values.flatMap(item => collectContentReferences(item, objects, depth + 1));
  }
  return [];
}


function annotationTextValue(value: PdfValue | undefined, fallback: PdfTextFont): string {
  if (!isPdfString(value)) return "";
  return decodePdfString(value.bytes, fallback, { count: 0 }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/gu, "").trim();
}

function pdfDestinationName(value: PdfValue | undefined, fallback: PdfTextFont): string | undefined {
  if (isPdfName(value)) return value.value;
  if (isPdfString(value)) return annotationTextValue(value, fallback);
  return undefined;
}

function resolveNamedPdfDestination(
  name: string,
  objects: ReadonlyMap<number, PdfObject>,
  pageNumbers: ReadonlyMap<number, number>
): number | undefined {
  const catalogObject = [...objects.values()].find(object =>
    isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Catalog"
  );
  if (!catalogObject || !isPdfDictionary(catalogObject.value)) return undefined;
  const catalog = catalogObject.value;
  const namesDictionary = asDictionaryResolved(catalog.values.get("Names"), objects);
  const destinationTree = namesDictionary
    ? asDictionaryResolved(namesDictionary.values.get("Dests"), objects) : undefined;
  const visited = new Set<number>();
  let inspected = 0;
  let found: PdfValue | undefined;
  const visit = (node: PdfDictionary, depth: number) => {
    if (depth > 64 || inspected >= 10000 || found !== undefined) return;
    const names = resolvePdfValue(node.values.get("Names"), objects);
    if (isPdfArray(names)) {
      for (let index = 0; index + 1 < names.values.length; index += 2) {
        const key = pdfDestinationName(names.values[index], {
          name: "destination-key", composite: false, encoding: "WinAnsiEncoding",
          unicodeMap: new Map(), codeLengths: []
        });
        inspected += 1;
        if (key === name) { found = names.values[index + 1]; return; }
        if (inspected >= 10000) return;
      }
    }
    const kids = resolvePdfValue(node.values.get("Kids"), objects);
    if (isPdfArray(kids)) {
      for (const childValue of kids.values) {
        const child = resolveObject(childValue, objects);
        if (!child || visited.has(child.objectNumber) || !isPdfDictionary(child.value)) continue;
        visited.add(child.objectNumber);
        visit(child.value, depth + 1);
      }
    }
  };
  if (destinationTree) visit(destinationTree, 0);
  if (found === undefined) {
    const legacy = asDictionaryResolved(catalog.values.get("Dests"), objects);
    const value = legacy?.values.get(name);
    if (value !== undefined) found = value;
  }
  const destinationDictionary = asDictionaryResolved(found, objects);
  const destination = destinationDictionary?.values.get("D") ?? found;
  const resolved = resolvePdfValue(destination, objects);
  if (!isPdfArray(resolved) || resolved.values.length === 0) return undefined;
  const target = resolveObject(resolved.values[0], objects);
  if (target) return pageNumbers.get(target.objectNumber);
  const first = resolved.values[0];
  return first && typeof first === "object" && first.kind === "number" &&
    Number.isSafeInteger(first.value) && first.value >= 0 ? first.value + 1 : undefined;
}

function collectPdfOutline(
  objects: ReadonlyMap<number, PdfObject>,
  pageNumbers: ReadonlyMap<number, number>,
  warnings: string[]
): NarrativePdfOutlineEntry[] {
  const catalogObject = [...objects.values()].find(object =>
    isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Catalog"
  );
  const catalog = catalogObject && isPdfDictionary(catalogObject.value) ? catalogObject.value : undefined;
  const outlineRoot = catalog ? asDictionaryResolved(catalog.values.get("Outlines"), objects) : undefined;
  if (!outlineRoot) return [];
  const fallback: PdfTextFont = {
    name: "outline-title", composite: false, encoding: "WinAnsiEncoding",
    unicodeMap: new Map(), codeLengths: []
  };
  const entries: NarrativePdfOutlineEntry[] = [];
  const visited = new Set<number>();
  let inspected = 0;
  let malformed = false;

  const destinationPage = (value: PdfValue | undefined): {
    page?: number; name?: string; kind: "internal" | "unresolved"
  } => {
    const name = pdfDestinationName(value, fallback);
    const resolved = resolvePdfValue(value, objects);
    let page: number | undefined;
    if (isPdfArray(resolved) && resolved.values.length > 0) {
      const first = resolved.values[0]!;
      const target = resolveObject(first, objects);
      if (target) page = pageNumbers.get(target.objectNumber);
      else if (typeof first === "object" && first !== null && first.kind === "number" &&
          Number.isSafeInteger(first.value) && first.value >= 0) page = first.value + 1;
    } else if (name) {
      page = resolveNamedPdfDestination(name, objects, pageNumbers);
    }
    return { ...(page !== undefined ? { page } : {}), ...(name ? { name } : {}),
      kind: page !== undefined || name ? "internal" : "unresolved" };
  };

  const visitSiblings = (firstValue: PdfValue | undefined, level: number, parentObjectNumber?: number) => {
    let currentValue = firstValue;
    while (currentValue !== undefined) {
      inspected += 1;
      if (inspected > 10000 || level > 64) { malformed = true; return; }
      const current = resolveObject(currentValue, objects);
      if (!current || !isPdfDictionary(current.value)) { malformed = true; return; }
      if (visited.has(current.objectNumber)) { malformed = true; return; }
      visited.add(current.objectNumber);
      const item = current.value;
      const title = annotationTextValue(item.values.get("Title"), fallback);
      const action = asDictionaryResolved(item.values.get("A"), objects);
      const actionType = pdfName(action?.values.get("S"));
      const destinationValue = item.values.get("Dest") ??
        (actionType === "GoTo" ? action?.values.get("D") : undefined);
      const destination = destinationPage(destinationValue);
      if (title) {
        entries.push({
          title, level, objectNumber: current.objectNumber,
          ...(parentObjectNumber !== undefined ? { parentObjectNumber } : {}),
          ...(destination.page !== undefined ? { targetPageNumber: destination.page } : {}),
          ...(destination.name ? { destinationName: destination.name } : {}),
          destinationKind: destination.kind
        });
      } else {
        malformed = true;
      }
      const child = item.values.get("First");
      if (child !== undefined) visitSiblings(child, level + 1, current.objectNumber);
      currentValue = item.values.get("Next");
    }
  };

  const first = outlineRoot.values.get("First");
  if (first !== undefined) visitSiblings(first, 0);
  if (malformed || entries.some(entry => entry.destinationKind === "unresolved")) {
    warnings.push("Esquema PDF: se detectó un marcador incompleto, una referencia cíclica, un destino no resoluble o un límite de recorrido; se conservó la parte recuperable.");
  }
  return entries;
}

function collectPdfNavigationReferences(
  page: PdfDictionary,
  pageNumber: number,
  objects: ReadonlyMap<number, PdfObject>,
  pageNumbers: ReadonlyMap<number, number>,
  warnings: string[],
  textBudget: PdfTextExtractionBudget
): NarrativePdfNavigationReference[] {
  const annotations = resolvePdfValue(page.values.get("Annots"), objects);
  if (!isPdfArray(annotations)) return [];
  const fallback: PdfTextFont = {
    name: "link-text", composite: false, encoding: "WinAnsiEncoding",
    unicodeMap: new Map(), codeLengths: []
  };
  const references: NarrativePdfNavigationReference[] = [];
  for (const item of annotations.values) {
    const annotation = resolveObject(item, objects);
    if (!annotation || !isPdfDictionary(annotation.value) ||
        pdfName(annotation.value.values.get("Subtype")) !== "Link") continue;
    const dictionary = annotation.value;
    const rectValues = numericArray(dictionary.values.get("Rect"), objects);
    const rect = rectValues?.length === 4
      ? [Math.min(rectValues[0]!, rectValues[2]!), Math.min(rectValues[1]!, rectValues[3]!), Math.max(rectValues[0]!, rectValues[2]!), Math.max(rectValues[1]!, rectValues[3]!)] as const
      : undefined;
    const action = asDictionaryResolved(dictionary.values.get("A"), objects);
    const actionType = pdfName(action?.values.get("S"));
    const destination = dictionary.values.get("Dest") ??
      (actionType === "GoTo" ? action?.values.get("D") : undefined);
    const uri = actionType === "URI"
      ? annotationTextValue(action?.values.get("URI"), fallback)
      : undefined;
    const destinationName = pdfDestinationName(destination, fallback);
    let targetPageNumber: number | undefined;
    const resolvedDestination = resolvePdfValue(destination, objects);
    if (isPdfArray(resolvedDestination) && resolvedDestination.values.length > 0) {
      const first = resolvedDestination.values[0]!;
      const targetObject = resolveObject(first, objects);
      if (targetObject) targetPageNumber = pageNumbers.get(targetObject.objectNumber);
      else if (typeof first === "object" && first !== null && first.kind === "number" &&
          Number.isSafeInteger(first.value) && first.value >= 0) {
        targetPageNumber = first.value + 1;
      }
    }
    if (targetPageNumber === undefined && destinationName) {
      targetPageNumber = resolveNamedPdfDestination(destinationName, objects, pageNumbers);
    }
    const kind: NarrativePdfNavigationReference["kind"] = uri
      ? "external"
      : targetPageNumber !== undefined
        ? "internal" : "unresolved";
    references.push({
      kind, pageNumber, annotationObjectNumber: annotation.objectNumber,
      ...(rect ? { rect } : {}),
      ...(targetPageNumber !== undefined ? { targetPageNumber } : {}),
      ...(destinationName ? { destinationName } : {}),
      ...(uri ? { uri } : {})
    });
    if (kind === "unresolved") {
      warnings.push("Página " + pageNumber + ": enlace PDF sin destino textual o destino interno resoluble; se conservó como referencia no resuelta.");
    }
  }
  return references;
}

function collectPdfAnnotationSnippets(
  page: PdfDictionary,
  objects: ReadonlyMap<number, PdfObject>,
  pageNumber: number,
  warnings: string[],
  textBudget: PdfTextExtractionBudget
): PdfTextSnippet[] {
  const annotations = resolvePdfValue(page.values.get("Annots"), objects);
  if (!isPdfArray(annotations)) return [];
  const fallback: PdfTextFont = {
    name: "annotation-text", composite: false, encoding: "WinAnsiEncoding",
    unicodeMap: new Map(), codeLengths: []
  };
  const snippets: PdfTextSnippet[] = [];
  const addAnnotationSnippet = (snippet: PdfTextSnippet) => {
    textBudget.snippetCount += 1;
    if (textBudget.snippetCount > MAX_NARRATIVE_PDF_TEXT_SNIPPETS) {
      throw new Error("PDF supera el máximo global de fragmentos de texto extraídos.");
    }
    snippets.push(snippet);
  };
  const seen = new Set<number>();
  for (const reference of annotations.values) {
    textBudget.annotationCount += 1;
    if (textBudget.annotationCount > MAX_NARRATIVE_PDF_ANNOTATIONS) {
      throw new Error("PDF supera el máximo global de anotaciones y widgets.");
    }
    const object = resolveObject(reference, objects);
    if (!object || !isPdfDictionary(object.value) || seen.has(object.objectNumber)) continue;
    seen.add(object.objectNumber);
    const dictionary = object.value;
    const subtype = pdfName(dictionary.values.get("Subtype")) ?? "Unknown";
    const rect = numericArray(dictionary.values.get("Rect"), objects);
    const x = rect && rect.length === 4 ? Math.min(rect[0]!, rect[2]!) : 0;
    const y = rect && rect.length === 4 ? Math.max(rect[1]!, rect[3]!) : 0;
    const width = rect && rect.length === 4 ? Math.abs(rect[2]! - rect[0]!) : 0;
    const contents = annotationTextValue(dictionary.values.get("Contents"), fallback);
    const title = annotationTextValue(dictionary.values.get("T"), fallback);
    const subject = annotationTextValue(dictionary.values.get("Subj"), fallback);
    const richContents = annotationTextValue(dictionary.values.get("RC"), fallback);
    if (subtype !== "Widget" && (contents || title || subject || richContents)) {
      const parts = ["[Anotación " + subtype + "]"];
      if (title) parts.push("Autor/título: " + title);
      if (subject) parts.push("Asunto: " + subject);
      if (contents) parts.push(contents);
      else if (richContents) parts.push(richContents.replace(/<[^>]*>/gu, " "));
      addAnnotationSnippet({
        text: parts.join(" — "), x, y, width, fontSize: 9,
        objectNumber: object.objectNumber, sourceKind: "annotation"
      });
    }
    if (subtype === "Widget") {
      let current: PdfDictionary | undefined = dictionary;
      const visited = new Set<number>([object.objectNumber]);
      const fieldNames: string[] = [];
      let fieldValue: string | undefined;
      let fieldType: string | undefined;
      while (current) {
        const partialName = annotationTextValue(current.values.get("T"), fallback);
        if (partialName) fieldNames.unshift(partialName);
        if (fieldValue === undefined) {
          const candidate = pdfFieldValueText(current.values.get("V"), objects, fallback);
          if (candidate) fieldValue = candidate;
        }
        if (fieldType === undefined) fieldType = pdfName(current.values.get("FT"));
        const parent = current.values.get("Parent");
        const parentObject = resolveObject(parent, objects);
        if (!parentObject || visited.has(parentObject.objectNumber) || !isPdfDictionary(parentObject.value)) break;
        visited.add(parentObject.objectNumber);
        current = parentObject.value;
      }
      if (fieldValue) {
        const fieldName = fieldNames.join(".");
        addAnnotationSnippet({
          text: "[Campo de formulario" + (fieldType ? " " + fieldType : "") + "] " +
            (fieldName ? fieldName + ": " : "") + fieldValue,
          x, y, width, fontSize: 9, objectNumber: object.objectNumber,
          sourceKind: "annotation"
        });
      }
    }
  }
  if (snippets.length > 0) {
    warnings.push("Página " + pageNumber + ": se recuperó contenido auxiliar de anotaciones/campos; no forma parte necesariamente del texto impreso.");
  }
  return snippets;
}


function pdfFieldValueText(
  value: PdfValue | undefined,
  objects: ReadonlyMap<number, PdfObject>,
  fallback: PdfTextFont
): string {
  const resolved = resolvePdfValue(value, objects);
  if (isPdfString(resolved)) return annotationTextValue(resolved, fallback);
  if (isPdfName(resolved)) return resolved.value === "Off" ? "No" : resolved.value;
  if (isPdfNumber(resolved)) return String(resolved.value);
  if (isPdfArray(resolved)) {
    return resolved.values.map(item => pdfFieldValueText(item, objects, fallback)).filter(Boolean).join(", ");
  }
  return "";
}

function collectAcroFormFieldSnippets(
  objects: ReadonlyMap<number, PdfObject>,
  warnings: string[],
  textBudget: PdfTextExtractionBudget
): PdfTextSnippet[] {
  const catalog = [...objects.values()].find(object =>
    isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Catalog"
  );
  if (!catalog || !isPdfDictionary(catalog.value)) return [];
  const acroForm = asDictionaryResolved(catalog.value.values.get("AcroForm"), objects);
  const fields = acroForm ? resolvePdfValue(acroForm.values.get("Fields"), objects) : undefined;
  if (!isPdfArray(fields)) return [];
  const fallback: PdfTextFont = {
    name: "acroform-text", composite: false, encoding: "WinAnsiEncoding",
    unicodeMap: new Map(), codeLengths: []
  };
  const snippets: PdfTextSnippet[] = [];
  const visited = new Set<number>();
  let visitedCount = 0;
  let repeatedReference = false;
  const visit = (
    value: PdfValue,
    ancestors: readonly string[],
    inheritedType?: string,
    inheritedValue?: PdfValue,
    depth = 0
  ) => {
    if (depth > 64 || visitedCount >= 4096) return;
    const object = resolveObject(value, objects);
    if (!object || !isPdfDictionary(object.value)) return;
    if (visited.has(object.objectNumber)) {
      repeatedReference = true;
      return;
    }
    visited.add(object.objectNumber);
    visitedCount += 1;
    const dictionary = object.value;
    if (pdfName(dictionary.values.get("Subtype")) === "Widget") return;
    const partialName = annotationTextValue(dictionary.values.get("T"), fallback);
    const path = partialName ? [...ancestors, partialName] : [...ancestors];
    const fieldType = pdfName(dictionary.values.get("FT")) ?? inheritedType;
    const fieldValue = dictionary.values.get("V") ?? inheritedValue;
    const kidsValue = resolvePdfValue(dictionary.values.get("Kids"), objects);
    const kids = isPdfArray(kidsValue) ? kidsValue.values : [];
    const nonWidgetKids = kids.filter(kid => {
      const child = resolveObject(kid, objects);
      return !!child && isPdfDictionary(child.value) &&
        pdfName(child.value.values.get("Subtype")) !== "Widget";
    });
    if (nonWidgetKids.length > 0) {
      for (const kid of nonWidgetKids) visit(kid, path, fieldType, fieldValue, depth + 1);
      return;
    }
    // Los campos con widgets se recuperan desde /Annots para conservar su página y rectángulo.
    if (kids.length > 0) return;
    const valueText = pdfFieldValueText(fieldValue, objects, fallback) ||
      pdfFieldValueText(dictionary.values.get("DV"), objects, fallback);
    if (!valueText) return;
    const tooltip = annotationTextValue(dictionary.values.get("TU"), fallback);
    const name = path.join(".");
    textBudget.snippetCount += 1;
    if (textBudget.snippetCount > MAX_NARRATIVE_PDF_TEXT_SNIPPETS) {
      throw new Error("PDF supera el máximo global de fragmentos de texto extraídos.");
    }
    snippets.push({
      text: "[Campo AcroForm" + (fieldType ? " " + fieldType : "") + "] " +
        (name ? name + ": " : "") + valueText + (tooltip ? " — " + tooltip : ""),
      x: 0, y: 0, width: 0, fontSize: 9, objectNumber: object.objectNumber, sourceKind: "annotation"
    });
  };
  for (const field of fields.values) visit(field, []);
  if (visitedCount >= 4096) {
    warnings.push("Formulario AcroForm: se alcanzó el límite de 4096 nodos; algunos campos pueden no haberse recuperado.");
  }
  if (repeatedReference) {
    warnings.push("Formulario AcroForm: se detectó una referencia repetida o cíclica; se omitió el recorrido duplicado.");
  }
  if (snippets.length > 0) {
    warnings.push("Documento: se recuperaron campos AcroForm sin widget de página; se presentan como contenido auxiliar sin posición visual.");
  }
  return snippets;
}

function pageHasAnnotations(page: PdfDictionary, objects: ReadonlyMap<number, PdfObject>): boolean {
  const annotations = resolvePdfValue(page.values.get("Annots"), objects);
  return isPdfArray(annotations) && annotations.values.length > 0;
}

function collectPdfSnippets(
  content: string,
  objectNumber: number,
  fonts: ReadonlyMap<string, PdfTextFont>,
  unmapped: { count: number },
  textBudget: PdfTextExtractionBudget,
  sourceKind: PdfTextSnippet["sourceKind"] = "page-content"
): PdfTextSnippet[] {
  const parser = new PdfSyntaxParser(content);
  const operands: PdfValue[] = [];
  const snippets: PdfTextSnippet[] = [];
  let font: PdfTextFont = {
    name: "unknown", composite: false, encoding: "", unicodeMap: new Map(), codeLengths: []
  };
  let fontSize = 12;
  let charSpacing = 0;
  let wordSpacing = 0;
  let horizontalScale = 1;
  let leading = 0;
  let x = 0; let y = 0; let lineX = 0; let lineY = 0;
  let ctm = [1, 0, 0, 1, 0, 0];
  const graphicsStack: number[][] = [];
  let inInlineImageDictionary = false;

  const show = (bytes: Uint8Array) => {
    const text = decodePdfString(bytes, font, unmapped);
    if (text) {
      textBudget.snippetCount += 1;
      if (textBudget.snippetCount > MAX_NARRATIVE_PDF_TEXT_SNIPPETS) {
        throw new Error("PDF supera el máximo global de fragmentos de texto extraídos.");
      }
      const point = matrixTransform(ctm, x, y);
      const estimatedWidth = Math.max(0, [...text].reduce((width, character) =>
        width + fontSize * (character === " " ? 0.28 : 0.5) + charSpacing + (character === " " ? wordSpacing : 0), 0) * horizontalScale);
      snippets.push({
        text, x: point.x, y: point.y, width: estimatedWidth,
        fontSize: Math.abs(fontSize), objectNumber, sourceKind
      });
      x += (estimatedWidth / Math.max(horizontalScale, 0.01));
    }
  };

  while (parser.position < content.length) {
    let value: PdfValue;
    try { value = parser.parseValue(); }
    catch { break; }
    if (typeof value === "object" && value !== null && value.kind === "keyword") {
      textBudget.operatorCount += 1;
      if (textBudget.operatorCount > MAX_NARRATIVE_PDF_CONTENT_OPERATORS) {
        throw new Error("PDF supera el máximo global de operadores de contenido.");
      }
      const operator = value.value;
      const lastNumbers = (count: number) => operands.slice(-count).map(numeric);
      if (operator === "BI") inInlineImageDictionary = true;
      else if (operator === "ID" && inInlineImageDictionary) {
        if (content.slice(parser.position, parser.position + 2) === "\r\n") parser.position += 2;
        else if (content[parser.position] === "\\r" || content[parser.position] === "\\n") parser.position += 1;
        let imageEnd = content.indexOf("EI", parser.position);
        while (imageEnd >= 0 && imageEnd > parser.position && !/\s/u.test(content[imageEnd - 1]!)) {
          imageEnd = content.indexOf("EI", imageEnd + 2);
        }
        if (imageEnd < 0) break;
        parser.position = imageEnd + 2;
        inInlineImageDictionary = false;
      }
      else if (operator === "BT") { x = 0; y = 0; lineX = 0; lineY = 0; }
      else if (operator === "Tf") {
        const fontName = operands.at(-2);
        const size = numeric(operands.at(-1));
        if (isPdfName(fontName)) font = fonts.get(fontName.value) ?? font;
        if (size !== undefined) fontSize = size;
      } else if (operator === "Tm") {
        const values = lastNumbers(6);
        if (values.length === 6 && values.every(item => item !== undefined)) {
          x = values[4]!; y = values[5]!; lineX = x; lineY = y;
        }
      } else if (operator === "Td" || operator === "TD") {
        const values = lastNumbers(2);
        if (values[0] !== undefined && values[1] !== undefined) {
          if (operator === "TD") leading = -values[1];
          lineX += values[0]; lineY += values[1]; x = lineX; y = lineY;
        }
      } else if (operator === "T*") {
        lineY -= leading; x = lineX; y = lineY;
      } else if (operator === "TL") {
        const value = numeric(operands.at(-1)); if (value !== undefined) leading = value;
      } else if (operator === "Tc") {
        const value = numeric(operands.at(-1)); if (value !== undefined) charSpacing = value;
      } else if (operator === "Tw") {
        const value = numeric(operands.at(-1)); if (value !== undefined) wordSpacing = value;
      } else if (operator === "Tz") {
        const value = numeric(operands.at(-1)); if (value !== undefined) horizontalScale = value / 100;
      } else if (operator === "Tj") {
        const value = operands.at(-1); if (isPdfString(value)) show(value.bytes);
      } else if (operator === "TJ") {
        const value = operands.at(-1);
        if (isPdfArray(value)) {
          for (const item of value.values) {
            if (isPdfString(item)) show(item.bytes);
            else if (isPdfNumber(item)) x -= item.value / 1000 * fontSize;
          }
        }
      } else if (operator === "'") {
        lineY -= leading; x = lineX; y = lineY;
        const value = operands.at(-1); if (isPdfString(value)) show(value.bytes);
      } else if (operator === "\"") {
        const values = operands.slice(-3);
        const word = numeric(values[0]); const character = numeric(values[1]);
        if (word !== undefined) wordSpacing = word;
        if (character !== undefined) charSpacing = character;
        lineY -= leading; x = lineX; y = lineY;
        const value = values[2]; if (isPdfString(value)) show(value.bytes);
      } else if (operator === "q") graphicsStack.push([...ctm]);
      else if (operator === "Q") ctm = graphicsStack.pop() ?? ctm;
      else if (operator === "cm") {
        const values = lastNumbers(6);
        if (values.length === 6 && values.every(item => item !== undefined)) {
          const [a, b, c, d, e, f] = values as number[];
          const [A, B, C, D, E, F] = ctm;
          ctm = [A! * a! + C! * b!, B! * a! + D! * b!, A! * c! + C! * d!,
            B! * c! + D! * d!, A! * e! + C! * f! + E!, B! * e! + D! * f! + F!];
        }
      }
      operands.length = 0;
    } else {
      operands.push(value);
      if (operands.length > 10_000) operands.splice(0, operands.length - 10_000);
    }
  }
  return snippets;
}

function groupPdfLines(snippets: readonly PdfTextSnippet[], rightToLeft = false): { y: number; fontSize: number; snippets: PdfTextSnippet[] }[] {
  const ordered = [...snippets].sort((a, b) => b.y - a.y || (rightToLeft ? b.x - a.x : a.x - b.x));
  const lines: { y: number; fontSize: number; snippets: PdfTextSnippet[] }[] = [];
  for (const snippet of ordered) {
    // Los fragmentos ya están ordenados por Y; solo la última línea puede
    // coincidir. Evita el O(fragmentos × líneas) de comparar con todo el catálogo.
    const target = lines.at(-1);
    if (!target || Math.abs(target.y - snippet.y) > Math.max(2, Math.min(target.fontSize, snippet.fontSize) * 0.35)) {
      lines.push({ y: snippet.y, fontSize: snippet.fontSize || 12, snippets: [snippet] });
    } else {
      target.snippets.push(snippet);
      target.y = target.snippets.reduce((sum, item) => sum + item.y, 0) / target.snippets.length;
      target.fontSize = target.snippets.reduce((sum, item) => sum + item.fontSize, 0) / target.snippets.length;
    }
  }
  for (const line of lines) line.snippets.sort((a, b) => rightToLeft ? b.x - a.x : a.x - b.x);
  return lines.sort((a, b) => b.y - a.y);
}

function renderPdfPage(
  pageNumber: number,
  snippets: readonly PdfTextSnippet[],
  box: readonly number[],
  rotation: number,
  startingOffset: number
): {
  readonly page: NarrativePdfPage;
  readonly text: string;
  readonly references: readonly NarrativePdfTextReference[];
  readonly columnEstimate: number;
} {
  const rightToLeft = snippets.some(snippet => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(snippet.text));
  const lines = groupPdfLines(snippets, rightToLeft);
  const width = Math.abs((box[2] ?? 612) - (box[0] ?? 0));
  const height = Math.abs((box[3] ?? 792) - (box[1] ?? 0));
  const xStarts = lines.map(line => line.snippets[0]?.x ?? 0).sort((a, b) => a - b);
  const clusters: { x: number; count: number }[] = [];
  for (const x of xStarts) {
    const existing = clusters.find(cluster => Math.abs(cluster.x - x) <= 28);
    if (existing) {
      existing.x = (existing.x * existing.count + x) / (existing.count + 1);
      existing.count += 1;
    } else clusters.push({ x, count: 1 });
  }
  const supportedClusters = clusters.filter(cluster => cluster.count >= 2).sort((a, b) => a.x - b.x);
  const columnEstimate = supportedClusters.length >= 2 &&
    supportedClusters[1]!.x - supportedClusters[0]!.x > Math.max(70, width * 0.18)
    ? supportedClusters.length : 1;
  const parts: string[] = [];
  const references: NarrativePdfTextReference[] = [];
  let offset = startingOffset;
  let previousY: number | undefined;
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex]!;
    if (lineIndex > 0) {
      const gap = (previousY ?? line.y) - line.y;
      const separator = gap > Math.max(15, line.fontSize * 1.45) ? "\n\n" : "\n";
      parts.push(separator);
      offset += separator.length;
    }
    let lineText = "";
    const lineReferences: NarrativePdfTextReference[] = [];
    let previousSnippet: PdfTextSnippet | undefined;
    for (const snippet of line.snippets) {
      if (previousSnippet) {
        const gap = rightToLeft
          ? previousSnippet.x - (snippet.x + snippet.width)
          : snippet.x - (previousSnippet.x + previousSnippet.width);
        if (gap > Math.max(2, snippet.fontSize * 0.16) &&
            !lineText.endsWith(" ") && !snippet.text.startsWith(" ")) lineText += " ";
      }
      const start = offset + lineText.length;
      lineText += snippet.text;
      const end = offset + lineText.length;
      lineReferences.push({
        start, end, pageNumber, contentObjectNumber: snippet.objectNumber,
        sourceKind: snippet.sourceKind,
        x: snippet.x, y: snippet.y, width: snippet.width,
        height: Math.max(1, snippet.fontSize), fontSize: snippet.fontSize, lineIndex
      });
      previousSnippet = snippet;
    }
    parts.push(lineText);
    references.push(...lineReferences);
    offset += lineText.length;
    previousY = line.y;
  }
  const text = parts.join("");
  return {
    page: {
      pageNumber, width, height, rotation, text,
      start: startingOffset, end: startingOffset + text.length,
      lineCount: lines.length, columnEstimate
    },
    text,
    references,
    columnEstimate
  };
}

function resolvePageContents(
  page: PdfDictionary,
  objects: ReadonlyMap<number, PdfObject>
): PdfObject[] {
  const value = page.values.get("Contents");
  return collectContentReferences(value, objects).map(reference => resolveObject(reference, objects))
    .filter((object): object is PdfObject => !!object && object.streamStart !== undefined);
}

function resolvePageFonts(
  page: PdfDictionary,
  objects: ReadonlyMap<number, PdfObject>
): { readonly resources: PdfDictionary | undefined; readonly fontResources: ReadonlyMap<string, PdfValue> } {
  const resources = asDictionaryResolved(getInheritedValue(page, "Resources", objects), objects);
  const fontDictionary = resources ? asDictionaryResolved(resources.values.get("Font"), objects) : undefined;
  return { resources, fontResources: fontDictionary?.values ?? new Map() };
}

async function decodePageFonts(
  fontResources: ReadonlyMap<string, PdfValue>,
  objects: ReadonlyMap<number, PdfObject>,
  sourceBytes: Uint8Array,
  budget: PdfDecodeBudget,
  cache: Map<number, PdfTextFont>
): Promise<ReadonlyMap<string, PdfTextFont>> {
  const result = new Map<string, PdfTextFont>();
  for (const [name, value] of fontResources) {
    if (isPdfReference(value) && cache.has(value.objectNumber)) {
      result.set(name, cache.get(value.objectNumber)!);
      continue;
    }
    const font = await buildFontMap(name, value, objects, sourceBytes, budget);
    result.set(name, font);
    if (isPdfReference(value)) cache.set(value.objectNumber, font);
  }
  return result;
}


function multiplyPdfMatrices(left: readonly number[], right: readonly number[]): number[] {
  const [a, b, c, d, e, f] = left;
  const [g, h, i, j, k, l] = right;
  return [
    a! * g! + c! * h!, b! * g! + d! * h!,
    a! * i! + c! * j!, b! * i! + d! * j!,
    a! * k! + c! * l! + e!, b! * k! + d! * l! + f!
  ];
}

interface PdfFormInvocation { readonly name: string; readonly matrix: readonly number[]; }

function collectPdfFormInvocations(content: string, textBudget: PdfTextExtractionBudget): PdfFormInvocation[] {
  const parser = new PdfSyntaxParser(content);
  const operands: PdfValue[] = [];
  const invocations: PdfFormInvocation[] = [];
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  let inlineImage = false;
  while (parser.position < content.length) {
    let value: PdfValue;
    try { value = parser.parseValue(); } catch { break; }
    if (typeof value === "object" && value !== null && value.kind === "keyword") {
      const operator = value.value;
      if (operator === "BI") inlineImage = true;
      else if (operator === "ID" && inlineImage) {
        if (content.slice(parser.position, parser.position + 2) === "\\r\\n") parser.position += 2;
        else if (content[parser.position] === "\\r" || content[parser.position] === "\\n") parser.position += 1;
        let imageEnd = content.indexOf("EI", parser.position);
        while (imageEnd >= 0 && imageEnd > parser.position && !/\\s/u.test(content[imageEnd - 1]!)) imageEnd = content.indexOf("EI", imageEnd + 2);
        if (imageEnd < 0) break;
        parser.position = imageEnd + 2;
        inlineImage = false;
      } else if (operator === "q") stack.push([...matrix]);
      else if (operator === "Q") matrix = stack.pop() ?? matrix;
      else if (operator === "cm") {
        const values = operands.slice(-6).map(numeric);
        if (values.length === 6 && values.every(item => item !== undefined)) {
          matrix = multiplyPdfMatrices(matrix, values as number[]);
        }
      } else if (operator === "Do") {
        const name = operands.at(-1);
        if (isPdfName(name)) {
          textBudget.formInvocationCount += 1;
          if (textBudget.formInvocationCount > MAX_NARRATIVE_PDF_FORM_INVOCATIONS) {
            throw new Error("PDF supera el máximo global de invocaciones XObject.");
          }
          invocations.push({ name: name.value, matrix: [...matrix] });
        }
      }
      operands.length = 0;
    } else {
      operands.push(value);
      if (operands.length > 10_000) operands.splice(0, operands.length - 10_000);
    }
  }
  return invocations;
}

async function collectFormXObjectSnippets(
  content: string,
  resources: PdfDictionary | undefined,
  fallbackFonts: ReadonlyMap<string, PdfTextFont>,
  objects: ReadonlyMap<number, PdfObject>,
  sourceBytes: Uint8Array,
  budget: PdfDecodeBudget,
  fontCache: Map<number, PdfTextFont>,
  unmapped: { count: number },
  textBudget: PdfTextExtractionBudget,
  pageNumber: number,
  warnings: string[],
  stack: Set<number>,
  parentMatrix: readonly number[] = [1, 0, 0, 1, 0, 0],
  depth = 0
): Promise<PdfTextSnippet[]> {
  if (depth >= 16) {
    warnings.push("Página " + pageNumber + ": se alcanzó el límite de profundidad de formularios XObject.");
    return [];
  }
  const xObjects = resources ? asDictionaryResolved(resources.values.get("XObject"), objects) : undefined;
  if (!xObjects) return [];
  const result: PdfTextSnippet[] = [];
  for (const invocation of collectPdfFormInvocations(content, textBudget)) {
    const name = invocation.name;
    const reference = xObjects.values.get(name);
    const target = resolveObject(reference, objects);
    if (!target || target.streamStart === undefined || !isPdfDictionary(target.value) ||
        pdfName(target.value.values.get("Subtype")) !== "Form") continue;
    if (stack.has(target.objectNumber)) {
      warnings.push("Página " + pageNumber + ": se detectó una referencia circular en formularios XObject.");
      continue;
    }
    try {
      const dictionary = target.value;
      const formResourcesValue = dictionary.values.get("Resources");
      const formResources = formResourcesValue === undefined
        ? resources : asDictionaryResolved(formResourcesValue, objects);
      const formFontDictionary = formResources
        ? asDictionaryResolved(formResources.values.get("Font"), objects) : undefined;
      const formFonts = formFontDictionary
        ? await decodePageFonts(formFontDictionary.values, objects, sourceBytes, budget, fontCache)
        : fallbackFonts;
      const matrix = numericArray(dictionary.values.get("Matrix"), objects) ?? [1, 0, 0, 1, 0, 0];
      if (matrix.length !== 6 || matrix.some(value => !Number.isFinite(value))) {
        warnings.push("Página " + pageNumber + ": matriz inválida en formulario XObject " + name + ".");
        continue;
      }
      const combined = multiplyPdfMatrices(multiplyPdfMatrices(parentMatrix, invocation.matrix), matrix);
      const decoded = await decodePdfStream(target, objects, sourceBytes, budget);
      const formContent = latin1String(decoded);
      const ownSnippets = collectPdfSnippets(formContent, target.objectNumber, formFonts, unmapped, textBudget, "form-xobject");
      for (const snippet of ownSnippets) {
        const point = matrixTransform(combined, snippet.x, snippet.y);
        result.push({ ...snippet, x: point.x, y: point.y });
      }
      stack.add(target.objectNumber);
      const nested = await collectFormXObjectSnippets(
        formContent, formResources, formFonts, objects, sourceBytes, budget, fontCache,
        unmapped, textBudget, pageNumber, warnings, stack, combined, depth + 1
      );
      stack.delete(target.objectNumber);
      result.push(...nested);
    } catch (error) {
      warnings.push("Página " + pageNumber + ": no se pudo recuperar un formulario XObject " + name +
        " (" + (error instanceof Error ? error.message : "error desconocido") + ").");
    }
  }
  return result;
}

function hasPdfEncryption(source: string, objects: ReadonlyMap<number, PdfObject>): boolean {
  for (const object of objects.values()) {
    if (isPdfDictionary(object.value) && object.value.values.has("Encrypt")) return true;
  }
  const expression = /\btrailer\b/g;
  let match: RegExpExecArray | null;
  while ((match = expression.exec(source)) !== null) {
    const parser = new PdfSyntaxParser(source, expression.lastIndex);
    try {
      const value = parser.parseValue();
      if (isPdfDictionary(value) && value.values.has("Encrypt")) return true;
    } catch { /* Continúa buscando un trailer bien formado. */ }
  }
  return false;
}

function extractPdfTitle(objects: ReadonlyMap<number, PdfObject>): string {
  for (const object of objects.values()) {
    if (!isPdfDictionary(object.value) || !object.value.values.has("Title")) continue;
    const value = object.value.values.get("Title");
    if (isPdfString(value)) {
      const fallback: PdfTextFont = { name: "metadata", composite: false, encoding: "WinAnsiEncoding", unicodeMap: new Map(), codeLengths: [] };
      const title = decodePdfString(value.bytes, fallback, { count: 0 }).trim();
      if (title) return title;
    }
  }
  return "";
}

function extractPdfLanguage(objects: ReadonlyMap<number, PdfObject>): string {
  const catalog = [...objects.values()].find(object =>
    isPdfDictionary(object.value) && pdfName(object.value.values.get("Type")) === "Catalog"
  );
  if (!catalog || !isPdfDictionary(catalog.value)) return "und";
  const value = catalog.value.values.get("Lang");
  if (isPdfName(value)) return value.value;
  if (isPdfString(value)) {
    const fallback: PdfTextFont = {
      name: "metadata", composite: false, encoding: "WinAnsiEncoding",
      unicodeMap: new Map(), codeLengths: []
    };
    return decodePdfString(value.bytes, fallback, { count: 0 }).trim() || "und";
  }
  return "und";
}

export async function readNarrativePdfFile(file: NarrativeBookFileInput): Promise<NarrativePdfTextSource> {
  if (!file || typeof file !== "object" || typeof file.name !== "string" ||
      !/\.pdf$/iu.test(file.name.trim()) || typeof file.arrayBuffer !== "function" ||
      (file.type !== undefined && typeof file.type !== "string") ||
      (file.size !== undefined && (!Number.isSafeInteger(file.size) || file.size < 0))) {
    throw new Error("Archivo PDF inválido.");
  }
  const mime = (file.type ?? "").split(";", 1)[0]!.trim().toLowerCase();
  if (mime && mime !== "application/pdf" && mime !== "application/octet-stream") {
    throw new Error("El tipo MIME declarado no corresponde a PDF.");
  }
  if (file.size !== undefined && file.size > MAX_NARRATIVE_BOOK_FILE_BYTES) {
    throw new Error("PDF supera el límite comprimido de lectura.");
  }
  const bytes = await readNarrativeBookFileBytes(file);
  if (bytes.length < 8 || latin1String(bytes.subarray(0, 8)).slice(0, 5) !== "%PDF-") {
    throw new Error("El archivo no contiene una cabecera PDF reconocible.");
  }

  const source = latin1String(bytes);
  const decodeBudget: PdfDecodeBudget = { total: 0 };
  if (hasPdfEncryption(source, new Map())) {
    throw new Error("PDF cifrado: el motor no solicita ni intenta eludir contraseñas.");
  }
  const objects = await parsePdfObjects(source, bytes, decodeBudget);
  if (hasPdfEncryption(source, objects)) {
    throw new Error("PDF cifrado: el motor no solicita ni intenta eludir contraseñas.");
  }
  const pageObjects = collectPages(objects);
  if (pageObjects.length === 0) throw new Error("PDF no contiene un árbol de páginas legible.");
  if (pageObjects.length > MAX_NARRATIVE_PDF_PAGES) throw new Error("PDF supera el máximo de páginas admitidas.");

  const warnings: string[] = [];
  const pages: NarrativePdfPage[] = [];
  const sourceReferences: NarrativePdfTextReference[] = [];
  const auxiliaryContent: NarrativePdfAuxiliaryContent[] = [];
  const navigationReferences: NarrativePdfNavigationReference[] = [];
  const pageNumbers = new Map(pageObjects.map((object, index) => [object.objectNumber, index + 1]));\n  const outline = collectPdfOutline(objects, pageNumbers, warnings);
  const textParts: string[] = [];
  let documentOffset = 0;
  let totalDecoded = 0;
  let unmappedGlyphs = 0;
  let unsupportedStreams = 0;
  const fontCache = new Map<number, PdfTextFont>();
  const textBudget: PdfTextExtractionBudget = { snippetCount: 0, operatorCount: 0, annotationCount: 0, formInvocationCount: 0 };
  const acroFormSnippets = collectAcroFormFieldSnippets(objects, warnings, textBudget);
  let partial = acroFormSnippets.length > 0;
  if (acroFormSnippets.length > 0) {
    const renderedAuxiliary = renderPdfPage(0, acroFormSnippets, [0, 0, 612, 792], 0, 0);
    auxiliaryContent.push({
      kind: "acroform", pageNumber: 0,
      text: renderedAuxiliary.text,
      sourceReferences: renderedAuxiliary.references
    });
  }

  for (let index = 0; index < pageObjects.length; index += 1) {
    const pageObject = pageObjects[index]!;
    const page = pageObject.value as PdfDictionary;
    const box = numericArray(getInheritedValue(page, "CropBox", objects), objects) ??
      numericArray(getInheritedValue(page, "MediaBox", objects), objects) ?? [0, 0, 612, 792];
    const rotation = numeric(getInheritedValue(page, "Rotate", objects)) ?? 0;
    if (rotation % 360 !== 0) {
      partial = true;
      warnings.push("Página " + (index + 1) + ": rotación PDF declarada; las coordenadas se conservan en el sistema de referencia de la página sin aplicar esa rotación visual.");
    }
    const { resources, fontResources } = resolvePageFonts(page, objects);
    const fonts = await decodePageFonts(fontResources, objects, bytes, decodeBudget, fontCache);
    if ([...fonts.values()].some(font => font.encoding === "Identity-V")) {
      partial = true;
      warnings.push("Página " + (index + 1) + ": utiliza fuente vertical; las posiciones y el orden son aproximados.");
    }
    const xObjectDictionary = resources ? asPdfDictionary(resources.values.get("XObject"), objects) : undefined;
    const containsFormXObject = xObjectDictionary ? [...xObjectDictionary.values.values()].some(value => {
      const target = resolveObject(value, objects);
      return !!target && isPdfDictionary(target.value) && pdfName(target.value.values.get("Subtype")) === "Form";
    }) : false;
    const annotationSnippets = collectPdfAnnotationSnippets(page, objects, index + 1, warnings, textBudget);
    navigationReferences.push(...collectPdfNavigationReferences(page, index + 1, objects, pageNumbers, warnings, textBudget));
    if (annotationSnippets.length > 0) {
      const renderedAuxiliary = renderPdfPage(index + 1, annotationSnippets, box, rotation, 0);
      auxiliaryContent.push({
        kind: "annotation", pageNumber: index + 1,
        text: renderedAuxiliary.text,
        sourceReferences: renderedAuxiliary.references
      });
    }
    if (pageHasAnnotations(page, objects)) {
      partial = true;
      if (annotationSnippets.length === 0) {
        warnings.push("Página " + (index + 1) + ": contiene anotaciones o campos sin texto auxiliar recuperable.");
      }
    }
    const snippets: PdfTextSnippet[] = [];
    const contentObjects = resolvePageContents(page, objects);
    for (const contentObject of contentObjects) {
      try {
        const decoded = await decodePdfStream(contentObject, objects, bytes, decodeBudget);
        totalDecoded += decoded.byteLength;
        if (totalDecoded > MAX_NARRATIVE_PDF_TOTAL_DECODED_BYTES) {
          throw new Error("PDF supera el presupuesto total de streams descomprimidos.");
        }
        const contentText = latin1String(decoded);
        const unmapped = { get count() { return unmappedGlyphs; }, set count(value: number) { unmappedGlyphs = value; } };
        snippets.push(...collectPdfSnippets(contentText, contentObject.objectNumber, fonts, unmapped, textBudget));
        const formSnippets = await collectFormXObjectSnippets(
          contentText, resources, fonts, objects, bytes, decodeBudget, fontCache,
          unmapped, textBudget, index + 1, warnings, new Set<number>()
        );
        snippets.push(...formSnippets);
      } catch (error) {
        unsupportedStreams += 1;
        partial = true;
        warnings.push("Página " + (index + 1) + ": no se pudo leer un stream de contenido (" +
          (error instanceof Error ? error.message : "error desconocido") + ").");
      }
    }
    if (containsFormXObject && snippets.length > 0) {
      partial = true;
      warnings.push("Página " + (index + 1) + ": se incorporó texto de formularios XObject cuando fue recuperable; la posición de invocación, el recorte y el orden geométrico requieren verificación.");
    } else if (containsFormXObject) {
      partial = true;
      warnings.push("Página " + (index + 1) + ": contiene formularios XObject sin texto recuperable.");
    }
    const rendered = renderPdfPage(index + 1, snippets, box, rotation, documentOffset);
    if (snippets.some(snippet => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(snippet.text))) {
      partial = true;
      warnings.push("Página " + (index + 1) + ": texto de derecha a izquierda ordenado geométricamente; revisar dirección y forma de lectura.");
    }
    if (rendered.columnEstimate > 1) {
      warnings.push("Página " + (index + 1) + ": se detectaron posibles columnas; el orden geométrico es aproximado.");
      partial = true;
    }
    if (snippets.length === 0) {
      warnings.push("Página " + (index + 1) + ": no se recuperó texto digital; puede ser una página escaneada o una página gráfica.");
      partial = true;
    }
    if (rendered.text) {
      if (textParts.length) { textParts.push("\n\n"); documentOffset += 2; }
      const pageStart = documentOffset;
      const adjustment = pageStart - rendered.page.start;
      textParts.push(rendered.text);
      pages.push({ ...rendered.page, start: pageStart, end: pageStart + rendered.text.length });
      sourceReferences.push(...rendered.references.map(reference => ({
        ...reference, start: reference.start + adjustment, end: reference.end + adjustment
      })));
      documentOffset += rendered.text.length;
    } else {
      pages.push({ ...rendered.page, start: documentOffset, end: documentOffset });
    }
  }

  if (unmappedGlyphs > 0) {
    partial = true;
    warnings.push("Se encontraron códigos de glifo sin correspondencia Unicode; esas posiciones se marcaron con caracteres de sustitución.");
  }
  const text = textParts.join("");
  if (navigationReferences.some(reference => reference.kind === "unresolved")) partial = true;
  if (!text.trim()) {
    throw new Error("PDF no contiene una capa de texto digital legible. Las páginas escaneadas requieren OCR.");
  }
  return {
    fileName: file.name, mediaType: "application/pdf", byteLength: bytes.byteLength,
    sourceFormat: "pdf", title: extractPdfTitle(objects), language: extractPdfLanguage(objects), text, pages,
    sourceReferences, auxiliaryContent, navigationReferences, outline, warnings, partial: partial || warnings.some(warning => warning.startsWith("Esquema PDF:")), encrypted: false,
    unmappedGlyphs, unsupportedStreams
  };
}
