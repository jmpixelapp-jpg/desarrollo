import { MAX_NARRATIVE_BOOK_FILE_BYTES, readNarrativeBookFileBytes, type NarrativeBookFileInput } from "./narrative-book-ingestion";
import { NarrativeZipContainer } from "./narrative-zip-container";

export const MAX_NARRATIVE_DOCX_PARAGRAPHS = 250_000;
export const MAX_NARRATIVE_DOCX_TEXT_UNITS = 100_000_000;
export const MAX_NARRATIVE_DOCX_PAGE_BREAKS = 100_000;

export interface NarrativeDocxParagraph {
  readonly index: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly styleId?: string;
  readonly styleName?: string;
  readonly headingLevel?: number;
  readonly container: "body" | "table-cell";
  readonly tableIndex?: number;
  readonly rowIndex?: number;
  readonly cellIndex?: number;
  readonly markupStart: number;
  readonly markupEnd: number;
}

export interface NarrativeDocxSourceReference {
  readonly start: number;
  readonly end: number;
  readonly archivePath: string;
  readonly paragraphIndex: number;
  readonly styleId?: string;
  readonly container: "body" | "table-cell";
  readonly markupStart: number;
  readonly markupEnd: number;
}

export interface NarrativeDocxPageBreak {
  readonly textOffset: number;
  readonly markupOffset: number;
  readonly kind: "explicit-page-break" | "rendered-page-break" | "page-break-before";
  readonly paragraphIndex: number;
}

export interface NarrativeDocxChapter {
  readonly index: number;
  readonly title: string;
  readonly headingLevel: number;
  readonly start: number;
  readonly end: number;
  readonly headingParagraphIndex: number;
}

export interface NarrativeDocxTextSource {
  readonly fileName: string;
  readonly mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  readonly byteLength: number;
  readonly sourceFormat: "docx";
  readonly title: string;
  readonly language: string;
  readonly text: string;
  readonly paragraphs: readonly NarrativeDocxParagraph[];
  readonly chapters: readonly NarrativeDocxChapter[];
  readonly sourceReferences: readonly NarrativeDocxSourceReference[];
  readonly pageBreaks: readonly NarrativeDocxPageBreak[];
  readonly omittedFootnotes: boolean;
  readonly omittedEndnotes: boolean;
  readonly omittedHeaders: boolean;
  readonly omittedFooters: boolean;
  readonly omittedComments: boolean;
}

interface StyleInfo {
  readonly name: string;
  readonly headingLevel?: number;
}
interface RawPageBreak {
  readonly paragraphIndex: number;
  readonly localTextOffset: number;
  readonly markupOffset: number;
  readonly kind: NarrativeDocxPageBreak["kind"];
}
interface MutableParagraph {
  readonly index: number;
  readonly markupStart: number;
  markupEnd: number;
  text: string;
  styleId?: string;
  headingLevel?: number;
  container: "body" | "table-cell";
  tableIndex?: number;
  rowIndex?: number;
  cellIndex?: number;
}

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/giu, (full, key: string) => {
    if (key.startsWith("#")) {
      const hexadecimal = key[1]?.toLowerCase() === "x";
      const point = Number.parseInt(key.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      return Number.isInteger(point) && point >= 0 && point <= 0x10ffff &&
        !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : "\ufffd";
    }
    const entities: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
    return entities[key] ?? full;
  });
}

function xmlAttributes(source: string): Readonly<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const match of source.matchAll(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu)) {
    const key = match[1]?.toLowerCase();
    if (key) {
      const value = decodeXml(match[2] ?? match[3] ?? "");
      result[key] = value;
      const local = key.split(":").at(-1);
      if (local && result[local] === undefined) result[local] = value;
    }
  }
  return result;
}

function localName(qualifiedName: string): string {
  return qualifiedName.toLowerCase().split(":").at(-1) ?? qualifiedName.toLowerCase();
}

function elementContent(xml: string, name: string): string {
  const open = new RegExp("<(?:(?:[\\w.-]+):)?" + name + "\\b[^>]*>", "iu").exec(xml);
  if (!open) return "";
  const start = open.index + open[0].length;
  const close = new RegExp("<\\/(?:(?:[\\w.-]+):)?" + name + "\\s*>", "iu").exec(xml.slice(start));
  return close ? xml.slice(start, start + close.index) : "";
}

function elementText(xml: string, name: string): string {
  const body = elementContent(xml, name);
  return decodeXml(body.replace(/<[^>]*>/gu, " ")).replace(/\s+/gu, " ").trim();
}

function parseStyles(xml: string): ReadonlyMap<string, StyleInfo> {
  const styles = new Map<string, StyleInfo>();
  const expression = /<(?:[\w.-]+:)?style\b([^>]*)>([\s\S]*?)<\/(?:[\w.-]+:)?style\s*>/giu;
  for (const match of xml.matchAll(expression)) {
    const attrs = xmlAttributes(match[1] ?? "");
    if (attrs.type !== "paragraph" || !attrs.styleid) continue;
    const body = match[2] ?? "";
    const nameTag = /<(?:[\w.-]+:)?name\b([^>]*)\/?>/iu.exec(body);
    const name = xmlAttributes(nameTag?.[1] ?? "").val ?? attrs.styleid;
    const outlineTag = /<(?:[\w.-]+:)?outlineLvl\b([^>]*)\/?>/iu.exec(body);
    const outlineValue = xmlAttributes(outlineTag?.[1] ?? "").val;
    const outlineLevel = outlineValue !== undefined && /^\d+$/u.test(outlineValue)
      ? Number(outlineValue) + 1 : undefined;
    const nameLevel = /^(?:heading|título|titulo)\s*([1-9])$/iu.exec(name)?.[1];
    const idLevel = /^(?:heading|title)([1-9])$/iu.exec(attrs.styleid)?.[1];
    const headingLevel = outlineLevel ?? (nameLevel ? Number(nameLevel) : idLevel ? Number(idLevel) : undefined);
    styles.set(attrs.styleid, { name, ...(headingLevel ? { headingLevel } : {}) });
  }
  return styles;
}

function resolvePackagePath(source: string, basePath: string): string {
  if (!source || source.startsWith("//") || /^[a-z][a-z0-9+.-]*:/iu.test(source) ||
      source.includes("\\") || source.includes("\u0000")) {
    throw new Error("DOCX contiene una relación externa o ruta de paquete no admitida.");
  }
  let decoded: string;
  try { decoded = source.split("/").map(part => decodeURIComponent(part)).join("/"); }
  catch { throw new Error("DOCX contiene una ruta URI inválida."); }
  // En OPC, un Target que comienza con / se resuelve desde la raíz del paquete.
  const packageRooted = decoded.startsWith("/");
  const parts = packageRooted ? [] : basePath.split("/").slice(0, -1);
  decoded = decoded.replace(/^\/+/, "");
  for (const part of decoded.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (!parts.length) throw new Error("Relación DOCX intenta salir de la raíz del paquete.");
      parts.pop();
    } else parts.push(part);
  }
  return parts.join("/");
}

function parseRelationships(xml: string): ReadonlyMap<string, { target: string; type: string; external: boolean }> {
  const result = new Map<string, { target: string; type: string; external: boolean }>();
  for (const match of xml.matchAll(/<(?:[\w.-]+:)?Relationship\b([^>]*)\/?>/giu)) {
    const attrs = xmlAttributes(match[1] ?? "");
    if (!attrs.id || !attrs.target) continue;
    result.set(attrs.id, { target: attrs.target, type: attrs.type ?? "", external: attrs.targetmode?.toLowerCase() === "external" });
  }
  return result;
}

function parseDocument(
  xml: string,
  styles: ReadonlyMap<string, StyleInfo>
): { paragraphs: readonly MutableParagraph[]; pageBreaks: readonly RawPageBreak[] } {
  const paragraphs: MutableParagraph[] = [];
  const pageBreaks: RawPageBreak[] = [];
  const hiddenTags = new Set(["del", "movefrom", "instrtext", "deltext"]);
  const hidden: string[] = [];
  let current: MutableParagraph | undefined;
  let inText = false;
  const tableStack: { tableIndex: number; rowIndex: number; cellIndex: number }[] = [];
  let nextTableIndex = -1;
  let currentPageBreakStart = 0;
  let paragraphCounter = 0;

  const addPageBreak = (markupOffset: number, kind: RawPageBreak["kind"]) => {
    if (!current) return;
    if (pageBreaks.length >= MAX_NARRATIVE_DOCX_PAGE_BREAKS) {
      throw new Error("DOCX supera el máximo de referencias de salto de página.");
    }
    pageBreaks.push({
      paragraphIndex: current.index,
      localTextOffset: current.text.length,
      markupOffset,
      kind
    });
  };

  const flush = (sourceEnd: number) => {
    if (!current) return;
    current.markupEnd = sourceEnd;
    const sourceText = current.text.replace(/\r\n?/gu, "\n");
    const leadingWhitespace = sourceText.length - sourceText.trimStart().length;
    current.text = sourceText.trim();
    for (let index = currentPageBreakStart; index < pageBreaks.length; index += 1) {
      const pageBreak = pageBreaks[index]!;
      if (pageBreak.paragraphIndex === current.index) {
        pageBreaks[index] = {
          ...pageBreak,
          localTextOffset: Math.min(current.text.length, Math.max(0, pageBreak.localTextOffset - leadingWhitespace))
        };
      }
    }
    const hasPageBreak = pageBreaks.length > currentPageBreakStart;
    if (current.text.length > 0 || hasPageBreak) {
      if (paragraphs.length >= MAX_NARRATIVE_DOCX_PARAGRAPHS) {
        throw new Error("DOCX supera el máximo de párrafos admitidos.");
      }
      paragraphs.push(current);
    }
    current = undefined;
    inText = false;
  };

  const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[^>]+>|[^<]+/gu;
  for (const match of xml.matchAll(tokens)) {
    const token = match[0];
    const at = match.index ?? 0;
    const next = at + token.length;
    if (token.startsWith("<!--")) continue;
    if (token.startsWith("<![CDATA[")) {
      if (current && inText && hidden.length === 0) current.text += match[1] ?? "";
      continue;
    }
    if (!token.startsWith("<")) {
      if (current && inText && hidden.length === 0) current.text += decodeXml(token);
      continue;
    }

    const tag = /^<\s*(\/?)\s*([a-z][\w:.-]*)\b([\s\S]*?)>$/iu.exec(token);
    if (!tag) continue;
    const closing = tag[1] === "/";
    const name = localName(tag[2]!);
    const attrs = xmlAttributes(tag[3] ?? "");

    if (closing) {
      if (hidden.at(-1) === name) hidden.pop();
      if (name === "t") inText = false;
      if (name === "p") flush(next);
      if (name === "tbl") tableStack.pop();
      continue;
    }

    if (hidden.length > 0) {
      if (!/\/\s*>$/u.test(token) && hiddenTags.has(name)) hidden.push(name);
      continue;
    }
    if (hiddenTags.has(name)) {
      if (!/\/\s*>$/u.test(token)) hidden.push(name);
      continue;
    }

    if (name === "tbl") {
      tableStack.push({ tableIndex: ++nextTableIndex, rowIndex: -1, cellIndex: -1 });
      continue;
    }
    if (name === "tr") {
      const table = tableStack.at(-1);
      if (table) { table.rowIndex += 1; table.cellIndex = -1; }
      continue;
    }
    if (name === "tc") {
      const table = tableStack.at(-1);
      if (table) table.cellIndex += 1;
      continue;
    }

    if (name === "p") {
      if (current) flush(at);
      currentPageBreakStart = pageBreaks.length;
      const table = tableStack.at(-1);
      current = {
        index: paragraphCounter++,
        markupStart: at,
        markupEnd: next,
        text: "",
        container: table ? "table-cell" : "body",
        ...(table ? {
          tableIndex: table.tableIndex,
          rowIndex: table.rowIndex,
          cellIndex: table.cellIndex
        } : {})
      };
      continue;
    }
    if (!current) continue;

    if (name === "pstyle") {
      if (attrs.val) {
        current.styleId = attrs.val;
        const style = styles.get(attrs.val);
        if (style?.headingLevel) current.headingLevel = style.headingLevel;
      }
      continue;
    }
    if (name === "outlinelvl" && attrs.val !== undefined && /^\d+$/u.test(attrs.val)) {
      current.headingLevel = Number(attrs.val) + 1;
      continue;
    }
    if (name === "pagebreakbefore" && attrs.val !== "0" && attrs.val !== "false") {
      addPageBreak(at, "page-break-before");
      continue;
    }
    if (name === "t") { inText = true; continue; }
    if (name === "tab") { current.text += "\t"; continue; }
    if (name === "cr") { current.text += "\n"; continue; }
    if (name === "br") {
      if (attrs.type === "page") addPageBreak(at, "explicit-page-break");
      else current.text += "\n";
      continue;
    }
    if (name === "lastrenderedpagebreak") {
      addPageBreak(at, "rendered-page-break");
      continue;
    }
    if (name === "nobreakhyphen") { current.text += "\u2011"; continue; }
    if (name === "softhyphen") { current.text += "\u00ad"; continue; }
    if (name === "docpr") {
      const description = attrs.descr?.trim() || attrs.title?.trim();
      if (description) current.text += " [Descripción de imagen: " + description + "]";
      continue;
    }
  }
  flush(xml.length);
  return { paragraphs, pageBreaks };
}

function parseRelationshipsPath(path: string): string {
  const slash = path.lastIndexOf("/");
  const folder = slash >= 0 ? path.slice(0, slash + 1) : "";
  const file = slash >= 0 ? path.slice(slash + 1) : path;
  return folder + "_rels/" + file + ".rels";
}

export async function readNarrativeDocxFile(file: NarrativeBookFileInput): Promise<NarrativeDocxTextSource> {
  if (!file || typeof file !== "object" || typeof file.name !== "string" ||
      !/\.docx$/iu.test(file.name.trim()) || typeof file.arrayBuffer !== "function" ||
      (file.type !== undefined && typeof file.type !== "string") ||
      (file.size !== undefined && (!Number.isSafeInteger(file.size) || file.size < 0))) {
    throw new Error("Archivo DOCX inválido.");
  }
  const mime = (file.type ?? "").split(";", 1)[0]!.trim().toLowerCase();
  const expectedMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (mime && mime !== expectedMime && mime !== "application/octet-stream") {
    throw new Error("El tipo MIME declarado no corresponde a DOCX.");
  }
  if (file.size !== undefined && file.size > MAX_NARRATIVE_BOOK_FILE_BYTES) {
    throw new Error("DOCX supera el límite comprimido de lectura.");
  }

  const bytes = await readNarrativeBookFileBytes(file);
  const archive = NarrativeZipContainer.open(bytes);
  const entries = archive.list();
  const names = new Set(entries.map(entry => entry.path));
  if (!names.has("[Content_Types].xml") || !names.has("_rels/.rels")) {
    throw new Error("El archivo ZIP no contiene la estructura mínima de un paquete DOCX.");
  }
  const contentTypesXml = await archive.readText("[Content_Types].xml");
  const rootRelationships = parseRelationships(await archive.readText("_rels/.rels"));
  const officeDocument = [...rootRelationships.values()].find(item =>
    !item.external && /\/officeDocument$/u.test(item.type)
  );
  if (!officeDocument) throw new Error("El paquete DOCX no declara su documento principal.");
  const documentPath = resolvePackagePath(officeDocument.target, "root.xml");
  const expectedMainContentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
  const mainOverride = [...contentTypesXml.matchAll(/<(?:[\w.-]+:)?Override\b([^>]*)\/?>/giu)]
    .map(match => xmlAttributes(match[1] ?? ""))
    .find(attrs => (attrs.partname ?? "").replace(/^\/+/, "") === documentPath);
  if (!mainOverride || mainOverride.contenttype !== expectedMainContentType) {
    throw new Error("El paquete no declara un tipo de contenido DOCX válido para su documento principal.");
  }
  const documentRelsPath = parseRelationshipsPath(documentPath);
  const documentRelationships = names.has(documentRelsPath)
    ? parseRelationships(await archive.readText(documentRelsPath))
    : new Map<string, { target: string; type: string; external: boolean }>();
  const stylesRelationship = [...documentRelationships.values()].find(item =>
    !item.external && /\/styles$/u.test(item.type)
  );
  const stylesPath = stylesRelationship
    ? resolvePackagePath(stylesRelationship.target, documentPath)
    : "word/styles.xml";
  const documentXml = await archive.readText(documentPath);
  const styles = names.has(stylesPath) ? parseStyles(await archive.readText(stylesPath)) : new Map<string, StyleInfo>();
  const parsed = parseDocument(documentXml, styles);
  if (parsed.paragraphs.length === 0) throw new Error("DOCX no contiene párrafos de texto reconocibles.");

  const corePropertiesRelationship = [...rootRelationships.values()].find(item =>
    !item.external && /\/metadata\/core-properties$/u.test(item.type)
  );
  const propertiesPath = corePropertiesRelationship
    ? resolvePackagePath(corePropertiesRelationship.target, "root.xml")
    : "docProps/core.xml";
  const properties = names.has(propertiesPath) ? await archive.readText(propertiesPath) : "";
  const hasRelationship = (suffix: string) => [...documentRelationships.values()].some(item =>
    !item.external && item.type.endsWith(suffix)
  );
  const title = elementText(properties, "title") || file.name.replace(/\.docx$/iu, "");
  const language = elementText(properties, "language") || "und";
  const paragraphs: NarrativeDocxParagraph[] = [];
  const sourceReferences: NarrativeDocxSourceReference[] = [];
  const paragraphOffsets = new Map<number, number>();
  const textParts: string[] = [];
  let documentOffset = 0;

  for (const raw of parsed.paragraphs) {
    const separator = textParts.length ? 2 : 0;
    if (documentOffset + separator + raw.text.length > MAX_NARRATIVE_DOCX_TEXT_UNITS) {
      throw new Error("Texto reconstruido DOCX supera el límite de unidades UTF-16.");
    }
    if (separator) { textParts.push("\n\n"); documentOffset += 2; }
    const start = documentOffset;
    const end = start + raw.text.length;
    const style = raw.styleId ? styles.get(raw.styleId) : undefined;
    paragraphOffsets.set(raw.index, start);
    paragraphs.push({
      index: raw.index, text: raw.text, start, end,
      ...(raw.styleId ? { styleId: raw.styleId } : {}),
      ...(style?.name ? { styleName: style.name } : {}),
      ...(raw.headingLevel ? { headingLevel: raw.headingLevel } : {}),
      container: raw.container,
      ...(raw.tableIndex !== undefined ? { tableIndex: raw.tableIndex } : {}),
      ...(raw.rowIndex !== undefined ? { rowIndex: raw.rowIndex } : {}),
      ...(raw.cellIndex !== undefined ? { cellIndex: raw.cellIndex } : {}),
      markupStart: raw.markupStart, markupEnd: raw.markupEnd
    });
    sourceReferences.push({
      start, end, archivePath: documentPath, paragraphIndex: raw.index,
      ...(raw.styleId ? { styleId: raw.styleId } : {}),
      container: raw.container, markupStart: raw.markupStart, markupEnd: raw.markupEnd
    });
    documentOffset = end;
  }
  const text = textParts.join("");
  if (!text.trim()) throw new Error("DOCX no contiene texto visible: paragraphs=" + paragraphs.length + "; parsed=" + parsed.paragraphs.length + "; pageBreaks=" + parsed.pageBreaks.length + "; first=" + JSON.stringify(parsed.paragraphs.slice(0,5).map(item => ({ text: item.text, start: item.markupStart, end: item.markupEnd }))) + "; documentPrefix=" + JSON.stringify(documentXml.slice(0,500)));
  if (text.length > MAX_NARRATIVE_DOCX_TEXT_UNITS) throw new Error("Texto DOCX supera el límite.");

  const pageBreaks: NarrativeDocxPageBreak[] = parsed.pageBreaks.map(item => ({
    paragraphIndex: item.paragraphIndex,
    textOffset: (paragraphOffsets.get(item.paragraphIndex) ?? 0) + item.localTextOffset,
    markupOffset: item.markupOffset,
    kind: item.kind
  }));
  const chapterHeadings = paragraphs.filter(item => item.headingLevel !== undefined);
  const chapters: NarrativeDocxChapter[] = [];
  for (let index = 0; index < chapterHeadings.length; index += 1) {
    const heading = chapterHeadings[index]!;
    chapters.push({
      index, title: heading.text, headingLevel: heading.headingLevel!,
      start: heading.start,
      end: chapterHeadings[index + 1]?.start ?? text.length,
      headingParagraphIndex: heading.index
    });
  }
  if (chapters.length === 0) {
    chapters.push({
      index: 0, title, headingLevel: 0, start: 0, end: text.length,
      headingParagraphIndex: paragraphs[0]!.index
    });
  }

  return {
    fileName: file.name, mediaType: expectedMime, byteLength: bytes.byteLength,
    sourceFormat: "docx", title, language, text, paragraphs, chapters,
    sourceReferences, pageBreaks,
    omittedFootnotes: hasRelationship("/footnotes") || names.has("word/footnotes.xml"),
    omittedEndnotes: hasRelationship("/endnotes") || names.has("word/endnotes.xml"),
    omittedHeaders: hasRelationship("/header") || entries.some(entry => /^word\/header[^/]*\.xml$/iu.test(entry.path)),
    omittedFooters: hasRelationship("/footer") || entries.some(entry => /^word\/footer[^/]*\.xml$/iu.test(entry.path)),
    omittedComments: hasRelationship("/comments") || names.has("word/comments.xml")
  };
}
