/**
 * Validador serializable de historias auxiliares DOCX.
 *
 * No abre ZIP ni analiza OOXML: consume historias ya extraídas por el lector
 * propietario y valida texto, bloques, rutas, anclas y cobertura antes de
 * incorporarlas como sidecar separado del cuerpo principal.
 */

export const MAX_CANONICAL_DOCX_AUXILIARY_STORIES = 100_000;
export const MAX_CANONICAL_DOCX_AUXILIARY_BLOCKS = 250_000;
export const MAX_CANONICAL_DOCX_AUXILIARY_ANCHORS = 250_000;
export const MAX_CANONICAL_DOCX_AUXILIARY_TEXT_UNITS = 64 * 1024 * 1024;
export const MAX_CANONICAL_DOCX_AUXILIARY_STORY_TEXT_UNITS = 16 * 1024 * 1024;
export const MAX_CANONICAL_DOCX_AUXILIARY_TEXT_BYTES = 128 * 1024 * 1024;

export type CanonicalDocxAuxiliaryKind =
  | "footnotes"
  | "endnotes"
  | "headers"
  | "footers"
  | "comments";

export type CanonicalDocxAuxiliaryCategoryStatus =
  | "extracted"
  | "partial"
  | "not-present"
  | "omitted"
  | "not-reported";

export type CanonicalDocxAuxiliaryCoverageState = CanonicalDocxAuxiliaryCategoryStatus;
export type CanonicalDocxAuxiliaryCoverage =
  Readonly<Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCoverageState>>;

export interface CanonicalDocxAuxiliaryBodyPosition {
  readonly paragraphIndex: number;
  /** Absolute UTF-16 offset in the original body text returned by the reader. */
  readonly textOffsetUtf16: number;
  /** UTF-16 offset in word/document.xml, not in the derived body text. */
  readonly markupOffsetUtf16: number;
}

export type CanonicalDocxAuxiliaryAnchorSource =
  | {
      readonly kind: "body-reference";
      readonly position: CanonicalDocxAuxiliaryBodyPosition;
    }
  | {
      readonly kind: "body-range";
      readonly start: CanonicalDocxAuxiliaryBodyPosition;
      readonly end: CanonicalDocxAuxiliaryBodyPosition;
    }
  | {
      readonly kind: "section-reference";
      readonly sectionIndex: number;
      readonly variant: "default" | "first" | "even";
      readonly inheritance: "direct" | "inherited";
    };

export interface CanonicalDocxAuxiliaryTextBlockSource {
  readonly index: number;
  readonly kind: "paragraph" | "table-cell";
  readonly styleId?: string;
  readonly styleName?: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  /** Both markup offsets are local to this story's archivePath. */
  readonly markupStartUtf16: number;
  readonly markupEndUtf16: number;
  readonly tableIndex?: number;
  readonly rowIndex?: number;
  readonly cellIndex?: number;
}

export interface CanonicalDocxAuxiliaryStorySource {
  /** Original w:id or stable reader-issued ID; uniqueness is per category. */
  readonly id: string;
  readonly order: number;
  /** Resolved, normalized package path; not an external relationship target. */
  readonly archivePath: string;
  readonly relationshipId?: string;
  /** Special footnote/endnote XML entries remain format metadata, never author notes. */
  readonly role?: "separator" | "continuation-separator" | "continuation-notice";
  readonly status: "extracted" | "unresolved";
  readonly unresolvedReason?: string;
  /** Literal text of this one auxiliary story; never concatenated into body text. */
  readonly text: string;
  readonly blocks: readonly CanonicalDocxAuxiliaryTextBlockSource[];
  readonly anchors: readonly CanonicalDocxAuxiliaryAnchorSource[];
  /** Reader metadata when available, most commonly for comments. */
  readonly author?: string;
  readonly initials?: string;
  readonly date?: string;
}

export interface CanonicalDocxAuxiliaryCategorySource {
  readonly status: CanonicalDocxAuxiliaryCategoryStatus;
  readonly omittedCount: number;
  readonly stories: readonly CanonicalDocxAuxiliaryStorySource[];
}

export interface CanonicalDocxAuxiliarySource {
  readonly schemaVersion: "1.0.0";
  readonly readerVersion?: string;
  readonly categories: Readonly<Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCategorySource>>;
}

export interface CanonicalDocxAuxiliaryStory extends CanonicalDocxAuxiliaryStorySource {}

export interface CanonicalDocxAuxiliaryCategory {
  readonly status: CanonicalDocxAuxiliaryCategoryStatus;
  readonly omittedCount: number;
  readonly unresolvedCount: number;
  readonly stories: readonly CanonicalDocxAuxiliaryStory[];
}

export interface CanonicalDocxAuxiliaryContent {
  readonly schemaVersion: "1.0.0";
  readonly sourceDocumentId: string;
  readonly bodyDocumentId: string;
  readonly revision: number;
  readonly readerVersion?: string;
  readonly categories: Readonly<Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCategory>>;
}

export interface CanonicalDocxAuxiliaryBodyParagraph {
  readonly paragraphIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly markupStartUtf16: number;
  readonly markupEndUtf16: number;
}

export interface CanonicalDocxAuxiliaryBuildContext {
  readonly sourceDocumentId: string;
  readonly bodyDocumentId: string;
  readonly revision: number;
  readonly bodyText: string;
  readonly paragraphs: readonly CanonicalDocxAuxiliaryBodyParagraph[];
  readonly legacyOmitted: Readonly<Record<CanonicalDocxAuxiliaryKind, boolean>>;
}

export interface CanonicalDocxAuxiliaryBuildSuccess {
  readonly status: "complete" | "partial";
  readonly content: CanonicalDocxAuxiliaryContent;
  readonly coverage: Readonly<Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCoverageState>>;
  readonly warnings: readonly string[];
}

export type CanonicalDocxAuxiliaryBuildResult =
  | CanonicalDocxAuxiliaryBuildSuccess
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type RecordValue = Record<string, unknown>;

const KINDS: readonly CanonicalDocxAuxiliaryKind[] = [
  "footnotes", "endnotes", "headers", "footers", "comments"
];

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charCodeAt(index);
    if (unit <= 0x7f) bytes += 1;
    else if (unit <= 0x7ff) bytes += 2;
    else if (unit >= 0xd800 && unit <= 0xdbff) {
      bytes += 4;
      index += 1;
    } else bytes += 3;
  }
  return bytes;
}

function safeArchivePath(value: unknown): value is string {
  if (!nonempty(value, 2048) || value.startsWith("/") || value.includes("\\") ||
      /^[A-Za-z]:/u.test(value) || /[\u0000-\u001f\u007f]/u.test(value)) return false;
  return value.split("/").every(segment =>
    segment.length > 0 && segment !== "." && segment !== ".."
  );
}

function reject(code: string, message: string): CanonicalDocxAuxiliaryBuildResult {
  return { status: "rejected", error: { code, message } };
}

function expectedAnchorKind(category: CanonicalDocxAuxiliaryKind): string {
  if (category === "footnotes" || category === "endnotes") return "body-reference";
  if (category === "comments") return "body-range";
  return "section-reference";
}

function buildStory(
  raw: unknown,
  category: CanonicalDocxAuxiliaryKind,
  paragraphByIndex: ReadonlyMap<number, CanonicalDocxAuxiliaryBodyParagraph>,
  bodyText: string,
  counters: { blocks: number; anchors: number; textUnits: number; textBytes: number }
): CanonicalDocxAuxiliaryStory | { readonly error: { readonly code: string; readonly message: string } } {
  if (!isRecord(raw) || !onlyKeys(raw, [
    "id", "order", "archivePath", "relationshipId", "role", "status", "unresolvedReason",
    "text", "blocks", "anchors", "author", "initials", "date"
  ]) || !nonempty(raw.id, 256) || !safeInteger(raw.order) || raw.order < 0 ||
      !safeArchivePath(raw.archivePath) ||
      (raw.relationshipId !== undefined && !nonempty(raw.relationshipId, 256)) ||
      (raw.role !== undefined &&
        (!((category === "footnotes" || category === "endnotes") &&
          (raw.role === "separator" || raw.role === "continuation-separator" || raw.role === "continuation-notice")))) ||
      (raw.status !== "extracted" && raw.status !== "unresolved") ||
      (raw.unresolvedReason !== undefined && !nonempty(raw.unresolvedReason, 1024)) ||
      (raw.status === "unresolved" && raw.unresolvedReason === undefined) ||
      (raw.status === "extracted" && raw.unresolvedReason !== undefined) ||
      typeof raw.text !== "string" || raw.text.length > MAX_CANONICAL_DOCX_AUXILIARY_STORY_TEXT_UNITS ||
      hasUnpairedSurrogate(raw.text) || !Array.isArray(raw.blocks) ||
      !Array.isArray(raw.anchors) ||
      (raw.author !== undefined && (typeof raw.author !== "string" || raw.author.length > 512)) ||
      (raw.initials !== undefined && (typeof raw.initials !== "string" || raw.initials.length > 128)) ||
      (raw.date !== undefined && (typeof raw.date !== "string" || raw.date.length > 128))) {
    return { error: { code: "invalid-docx-auxiliary-story", message: "Una historia auxiliar DOCX contiene identidad, ruta, estado, texto o metadatos inválidos." } };
  }

  const text = raw.text;
  const blocks: CanonicalDocxAuxiliaryTextBlockSource[] = [];
  let previousEnd = 0;
  let previousMarkupEnd = -1;
  if (raw.blocks.length === 0 && text.length !== 0) {
    return { error: { code: "docx-auxiliary-block-coverage-gap", message: "Una historia auxiliar con texto debe atribuirlo a bloques de origen." } };
  }

  for (let position = 0; position < raw.blocks.length; position += 1) {
    const block = raw.blocks[position];
    if (!isRecord(block) || !onlyKeys(block, [
      "index", "kind", "styleId", "styleName", "startUtf16", "endUtf16", "text",
      "markupStartUtf16", "markupEndUtf16", "tableIndex", "rowIndex", "cellIndex"
    ]) || block.index !== position ||
        (block.kind !== "paragraph" && block.kind !== "table-cell") ||
        !safeInteger(block.startUtf16) || !safeInteger(block.endUtf16) ||
        block.startUtf16 < previousEnd || block.endUtf16 <= block.startUtf16 ||
        block.endUtf16 > text.length || typeof block.text !== "string" ||
        block.text !== text.slice(block.startUtf16, block.endUtf16) ||
        (block.styleId !== undefined && (typeof block.styleId !== "string" || block.styleId.length > 256)) ||
        (block.styleName !== undefined && (typeof block.styleName !== "string" || block.styleName.length > 512)) ||
        !safeInteger(block.markupStartUtf16) || !safeInteger(block.markupEndUtf16) ||
        block.markupStartUtf16 < 0 || block.markupEndUtf16 <= block.markupStartUtf16 ||
        block.markupStartUtf16 < previousMarkupEnd ||
        (block.tableIndex !== undefined && (!safeInteger(block.tableIndex) || block.tableIndex < 0)) ||
        (block.rowIndex !== undefined && (!safeInteger(block.rowIndex) || block.rowIndex < 0)) ||
        (block.cellIndex !== undefined && (!safeInteger(block.cellIndex) || block.cellIndex < 0)) ||
        (block.kind === "paragraph" && (block.tableIndex !== undefined || block.rowIndex !== undefined || block.cellIndex !== undefined)) ||
        (block.kind === "table-cell" && (block.tableIndex === undefined || block.rowIndex === undefined || block.cellIndex === undefined)) ||
        splitsSurrogatePair(text, block.startUtf16) || splitsSurrogatePair(text, block.endUtf16)) {
      return { error: { code: "invalid-docx-auxiliary-block", message: "Un bloque auxiliar DOCX contiene rangos, extractos, orden u offsets XML inválidos." } };
    }
    if (position === 0 && block.startUtf16 !== 0) {
      return { error: { code: "docx-auxiliary-block-coverage-gap", message: "El texto inicial de una historia auxiliar no está atribuido a un bloque." } };
    }
    if (block.startUtf16 > previousEnd && text.slice(previousEnd, block.startUtf16) !== "\n\n") {
      return { error: { code: "docx-auxiliary-block-separator-mismatch", message: "El separador entre bloques auxiliares no coincide con el separador canónico \n\n." } };
    }
    const normalizedBlock = Object.freeze({
      index: block.index as number,
      kind: block.kind as "paragraph" | "table-cell",
      startUtf16: block.startUtf16 as number,
      endUtf16: block.endUtf16 as number,
      text: block.text,
      ...(block.styleId !== undefined ? { styleId: block.styleId as string } : {}),
      ...(block.styleName !== undefined ? { styleName: block.styleName as string } : {}),
      markupStartUtf16: block.markupStartUtf16 as number,
      markupEndUtf16: block.markupEndUtf16 as number,
      ...(block.tableIndex !== undefined ? { tableIndex: block.tableIndex as number } : {}),
      ...(block.rowIndex !== undefined ? { rowIndex: block.rowIndex as number } : {}),
      ...(block.cellIndex !== undefined ? { cellIndex: block.cellIndex as number } : {})
    });
    blocks.push(normalizedBlock);
    previousEnd = block.endUtf16 as number;
    previousMarkupEnd = block.markupEndUtf16 as number;
  }
  if (previousEnd !== text.length) {
    return { error: { code: "docx-auxiliary-block-coverage-gap", message: "El texto final de una historia auxiliar no está atribuido a un bloque." } };
  }

  const anchors: CanonicalDocxAuxiliaryAnchorSource[] = [];
  const expectedKind = expectedAnchorKind(category);
  for (const rawAnchor of raw.anchors as readonly unknown[]) {
    if (!isRecord(rawAnchor) || rawAnchor.kind !== expectedKind) {
      return { error: { code: "invalid-docx-auxiliary-anchor-kind", message: "El tipo de ancla no corresponde a la categoría auxiliar DOCX." } };
    }
    if (rawAnchor.kind === "body-reference") {
      if (!onlyKeys(rawAnchor, ["kind", "position"]) || !isRecord(rawAnchor.position) ||
          !onlyKeys(rawAnchor.position, ["paragraphIndex", "textOffsetUtf16", "markupOffsetUtf16"])) {
        return { error: { code: "invalid-docx-auxiliary-anchor", message: "Una referencia de nota al cuerpo está mal formada." } };
      }
      const position = rawAnchor.position;
      const paragraph = paragraphByIndex.get(position.paragraphIndex as number);
      if (!safeInteger(position.paragraphIndex) || !safeInteger(position.textOffsetUtf16) ||
          !safeInteger(position.markupOffsetUtf16) || !paragraph ||
          position.textOffsetUtf16 < paragraph.startUtf16 || position.textOffsetUtf16 > paragraph.endUtf16 ||
          position.markupOffsetUtf16 < paragraph.markupStartUtf16 || position.markupOffsetUtf16 > paragraph.markupEndUtf16 ||
          splitsSurrogatePair(bodyText, position.textOffsetUtf16)) {
        return { error: { code: "docx-auxiliary-body-reference-outside-paragraph", message: "Una referencia de nota no apunta a una posición válida del párrafo y XML del cuerpo." } };
      }
      anchors.push(Object.freeze({
        kind: "body-reference",
        position: Object.freeze({
          paragraphIndex: position.paragraphIndex as number,
          textOffsetUtf16: position.textOffsetUtf16 as number,
          markupOffsetUtf16: position.markupOffsetUtf16 as number
        })
      }));
    } else if (rawAnchor.kind === "body-range") {
      if (!onlyKeys(rawAnchor, ["kind", "start", "end"]) ||
          !isRecord(rawAnchor.start) || !isRecord(rawAnchor.end) ||
          !onlyKeys(rawAnchor.start, ["paragraphIndex", "textOffsetUtf16", "markupOffsetUtf16"]) ||
          !onlyKeys(rawAnchor.end, ["paragraphIndex", "textOffsetUtf16", "markupOffsetUtf16"])) {
        return { error: { code: "invalid-docx-auxiliary-anchor", message: "Un rango de comentario DOCX está mal formado." } };
      }
      const validatePosition = (position: RecordValue): CanonicalDocxAuxiliaryBodyPosition | null => {
        const paragraph = paragraphByIndex.get(position.paragraphIndex as number);
        if (!safeInteger(position.paragraphIndex) || !safeInteger(position.textOffsetUtf16) ||
            !safeInteger(position.markupOffsetUtf16) || !paragraph ||
            position.textOffsetUtf16 < paragraph.startUtf16 || position.textOffsetUtf16 > paragraph.endUtf16 ||
            position.markupOffsetUtf16 < paragraph.markupStartUtf16 || position.markupOffsetUtf16 > paragraph.markupEndUtf16 ||
            splitsSurrogatePair(bodyText, position.textOffsetUtf16)) return null;
        return Object.freeze({
          paragraphIndex: position.paragraphIndex as number,
          textOffsetUtf16: position.textOffsetUtf16 as number,
          markupOffsetUtf16: position.markupOffsetUtf16 as number
        });
      };
      const start = validatePosition(rawAnchor.start);
      const end = validatePosition(rawAnchor.end);
      if (!start || !end || start.textOffsetUtf16 > end.textOffsetUtf16 ||
          start.markupOffsetUtf16 > end.markupOffsetUtf16) {
        return { error: { code: "docx-auxiliary-comment-range-invalid", message: "Un rango de comentario está invertido o queda fuera de los párrafos y del XML del cuerpo." } };
      }
      anchors.push(Object.freeze({ kind: "body-range", start, end }));
    } else if (rawAnchor.kind === "section-reference") {
      if (!onlyKeys(rawAnchor, ["kind", "sectionIndex", "variant", "inheritance"]) ||
          !safeInteger(rawAnchor.sectionIndex) || rawAnchor.sectionIndex < 0 ||
          rawAnchor.sectionIndex >= MAX_CANONICAL_DOCX_AUXILIARY_STORIES ||
          (rawAnchor.variant !== "default" && rawAnchor.variant !== "first" && rawAnchor.variant !== "even") ||
          (rawAnchor.inheritance !== "direct" && rawAnchor.inheritance !== "inherited")) {
        return { error: { code: "invalid-docx-auxiliary-section-reference", message: "Una referencia de encabezado o pie contiene sección, variante o herencia inválida." } };
      }
      anchors.push(Object.freeze({
        kind: "section-reference",
        sectionIndex: rawAnchor.sectionIndex,
        variant: rawAnchor.variant,
        inheritance: rawAnchor.inheritance
      }));
    }
    counters.anchors += 1;
    if (counters.anchors > MAX_CANONICAL_DOCX_AUXILIARY_ANCHORS) {
      return { error: { code: "docx-auxiliary-anchor-budget-exceeded", message: "Las anclas auxiliares DOCX superan el presupuesto global." } };
    }
  }

  if (raw.status === "extracted" && anchors.length === 0 && raw.role === undefined) {
    return { error: { code: "docx-auxiliary-extracted-without-anchor", message: "Una historia declarada extraída debe tener al menos un ancla verificada." } };
  }

  counters.blocks += blocks.length;
  counters.textUnits += text.length;
  counters.textBytes += utf8ByteLength(text);
  if (counters.blocks > MAX_CANONICAL_DOCX_AUXILIARY_BLOCKS) {
    return { error: { code: "docx-auxiliary-block-budget-exceeded", message: "Los bloques auxiliares DOCX superan el presupuesto global." } };
  }
  if (counters.textUnits > MAX_CANONICAL_DOCX_AUXILIARY_TEXT_UNITS ||
      counters.textBytes > MAX_CANONICAL_DOCX_AUXILIARY_TEXT_BYTES) {
    return { error: { code: "docx-auxiliary-text-budget-exceeded", message: "El texto auxiliar DOCX supera el presupuesto global de unidades UTF-16 o bytes UTF-8." } };
  }

  return Object.freeze({
    id: raw.id,
    order: raw.order as number,
    archivePath: raw.archivePath,
    ...(raw.relationshipId !== undefined ? { relationshipId: raw.relationshipId as string } : {}),
    ...(raw.role !== undefined ? { role: raw.role as "separator" | "continuation-separator" | "continuation-notice" } : {}),
    status: raw.status as "extracted" | "unresolved",
    ...(raw.unresolvedReason !== undefined ? { unresolvedReason: raw.unresolvedReason as string } : {}),
    text,
    blocks: Object.freeze(blocks),
    anchors: Object.freeze(anchors),
    ...(raw.author !== undefined ? { author: raw.author as string } : {}),
    ...(raw.initials !== undefined ? { initials: raw.initials as string } : {}),
    ...(raw.date !== undefined ? { date: raw.date as string } : {})
  });
}

export function buildCanonicalDocxAuxiliaryContent(
  value: unknown,
  context: CanonicalDocxAuxiliaryBuildContext
): CanonicalDocxAuxiliaryBuildResult {
  if (!isRecord(value) || !onlyKeys(value, ["schemaVersion", "readerVersion", "categories"]) ||
      value.schemaVersion !== "1.0.0" ||
      (value.readerVersion !== undefined && !nonempty(value.readerVersion, 128)) ||
      !isRecord(value.categories)) {
    return reject("invalid-docx-auxiliary-source", "El sidecar DOCX debe ser 1.0.0 y declarar exactamente sus cinco categorías.");
  }
  const rawCategories = value.categories;
  if (!onlyKeys(rawCategories, KINDS) ||
      KINDS.some(kind => !Object.prototype.hasOwnProperty.call(rawCategories, kind))) {
    return reject("invalid-docx-auxiliary-source", "El sidecar DOCX debe declarar exactamente sus cinco categorías.");
  }

  const paragraphByIndex = new Map<number, CanonicalDocxAuxiliaryBodyParagraph>();
  for (const paragraph of context.paragraphs) {
    if (paragraphByIndex.has(paragraph.paragraphIndex)) {
      return reject("duplicate-docx-auxiliary-body-paragraph", "El contexto de anclas contiene índices de párrafo repetidos.");
    }
    paragraphByIndex.set(paragraph.paragraphIndex, paragraph);
  }

  const counters = { blocks: 0, anchors: 0, textUnits: 0, textBytes: 0 };
  const categories = {} as Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCategory>;
  const coverage = {} as Record<CanonicalDocxAuxiliaryKind, CanonicalDocxAuxiliaryCoverageState>;
  const warnings: string[] = [];
  let totalStories = 0;
  let auxiliaryPartial = false;

  for (const kind of KINDS) {
    const rawCategory = rawCategories[kind];
    if (!isRecord(rawCategory) || !onlyKeys(rawCategory, ["status", "omittedCount", "stories"]) ||
        (rawCategory.status !== "extracted" && rawCategory.status !== "partial" &&
          rawCategory.status !== "not-present" && rawCategory.status !== "omitted" &&
          rawCategory.status !== "not-reported") ||
        !safeInteger(rawCategory.omittedCount) || rawCategory.omittedCount < 0 ||
        rawCategory.omittedCount > MAX_CANONICAL_DOCX_AUXILIARY_STORIES ||
        !Array.isArray(rawCategory.stories) ||
        rawCategory.stories.length > MAX_CANONICAL_DOCX_AUXILIARY_STORIES) {
      return reject("invalid-docx-auxiliary-category", "Una categoría auxiliar DOCX declara estado, omisiones o colección inválidos.");
    }

    totalStories += rawCategory.stories.length;
    if (totalStories > MAX_CANONICAL_DOCX_AUXILIARY_STORIES) {
      return reject("docx-auxiliary-story-budget-exceeded", "El número agregado de historias auxiliares DOCX supera el presupuesto global.");
    }

    const stories: CanonicalDocxAuxiliaryStory[] = [];
    const ids = new Set<string>();
    const orders = new Set<number>();
    let unresolvedCount = 0;

    for (const rawStory of rawCategory.stories as readonly unknown[]) {
      const built = buildStory(rawStory, kind, paragraphByIndex, context.bodyText, counters);
      if ("error" in built) return reject(built.error.code, built.error.message);
      if (ids.has(built.id)) {
        return reject("duplicate-docx-auxiliary-story-id", "Una categoría DOCX contiene IDs de historia repetidos.");
      }
      if (orders.has(built.order)) {
        return reject("duplicate-docx-auxiliary-story-order", "Dos historias auxiliares DOCX comparten el mismo orden dentro de su categoría.");
      }
      ids.add(built.id);
      orders.add(built.order);
      if (built.status === "unresolved") unresolvedCount += 1;
      stories.push(built);
    }

    stories.sort((left, right) =>
      left.order - right.order || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
    );

    const status = rawCategory.status as CanonicalDocxAuxiliaryCategoryStatus;
    const omittedCount = rawCategory.omittedCount as number;
    const hasStories = stories.length > 0;
    if ((status === "extracted" && (!hasStories || unresolvedCount > 0 || omittedCount > 0)) ||
        (status === "partial" && (!hasStories || (unresolvedCount === 0 && omittedCount === 0))) ||
        (status === "not-present" && (hasStories || omittedCount !== 0)) ||
        (status === "not-reported" && (hasStories || omittedCount !== 0)) ||
        (status === "omitted" && (hasStories || omittedCount === 0))) {
      return reject("inconsistent-docx-auxiliary-category-status", "El estado de una categoría auxiliar no coincide con sus historias, anclas sin resolver y omisiones.");
    }

    const legacyOmitted = context.legacyOmitted[kind];
    if (legacyOmitted !== (omittedCount > 0)) {
      return reject("docx-auxiliary-legacy-omission-mismatch", "El indicador de omisión heredado no coincide con el contador del sidecar auxiliar.");
    }

    if (status === "partial" || status === "omitted") auxiliaryPartial = true;
    if (status === "not-reported") {
      warnings.push("El lector DOCX no informó la cobertura de contenido auxiliar: " + kind + ".");
    } else if (status === "partial") {
      warnings.push("El lector DOCX informó extracción auxiliar parcial: " + kind + " (" +
        omittedCount + " omitida(s), " + unresolvedCount + " sin ancla resuelta).");
    } else if (status === "omitted") {
      warnings.push("El lector DOCX declaró omitida la categoría auxiliar: " + kind + ".");
    }

    categories[kind] = Object.freeze({
      status,
      omittedCount,
      unresolvedCount,
      stories: Object.freeze(stories)
    });
    coverage[kind] = status;
  }

  const content: CanonicalDocxAuxiliaryContent = Object.freeze({
    schemaVersion: "1.0.0",
    sourceDocumentId: context.sourceDocumentId,
    bodyDocumentId: context.bodyDocumentId,
    revision: context.revision,
    ...(value.readerVersion !== undefined ? { readerVersion: value.readerVersion as string } : {}),
    categories: Object.freeze(categories)
  });

  return Object.freeze({
    status: auxiliaryPartial ? "partial" : "complete",
    content,
    coverage: Object.freeze(coverage),
    warnings: Object.freeze(warnings)
  });
}
