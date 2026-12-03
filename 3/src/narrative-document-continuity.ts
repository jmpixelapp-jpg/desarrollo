import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_DOCUMENT_CONTINUITY_VERSION = "0.2.0" as const;
export const MAX_CONTINUITY_DOCUMENTS = 1_000;
export const MAX_CONTINUITY_MENTIONS = 50_000;

export interface NarrativeDocumentMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly annotationOrigin?: "human-authored" | "synthetic-test" | "unspecified";
  readonly evidence: TextEvidence;
}
export interface NarrativeDocumentInput {
  readonly snapshot: DocumentSnapshot;
  readonly entityMentions: readonly NarrativeDocumentMention[];
}
export interface NarrativeDocumentContinuityInput {
  readonly projectId: string;
  readonly documents: readonly NarrativeDocumentInput[];
}
export interface NarrativeContinuityOccurrence {
  readonly documentId: string;
  readonly documentOrder: number;
  readonly evidence: TextEvidence;
  readonly annotationOrigin: "human-authored" | "synthetic-test" | "unspecified";
}
export interface NarrativeCharacterContinuity {
  readonly entityId: string;
  readonly entityKind: string;
  readonly identityStatus: "upstream-id-unverified";
  readonly documentCount: number;
  readonly occurrenceCount: number;
  readonly observedForms: readonly string[];
  readonly surfaceVariationStatus: "single-form" | "multiple-forms-unverified";
  readonly occurrences: readonly NarrativeContinuityOccurrence[];
}
export interface NarrativeDocumentContinuityReport {
  readonly status: "complete";
  readonly version: typeof NARRATIVE_DOCUMENT_CONTINUITY_VERSION;
  readonly projectId: string;
  readonly documentCount: number;
  readonly processedMentions: number;
  readonly excludedAmbiguousMentions: number;
  readonly recurringCharacters: readonly NarrativeCharacterContinuity[];
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico, sin espacios exteriores y de hasta 256 unidades.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}
/**
 * Sigue IDs de personaje ya resueltos por el extractor a través de documentos
 * ordenados. No intenta descubrir ni reconciliar identidades entre documentos.
 */
export function analyzeNarrativeDocumentContinuity(
  input: NarrativeDocumentContinuityInput
): NarrativeDocumentContinuityReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.projectId, "projectId");
  if (!Array.isArray(input.documents) || input.documents.length < 1 ||
      input.documents.length > MAX_CONTINUITY_DOCUMENTS) {
    throw new RangeError("documents debe contener entre 1 y 1.000 documentos.");
  }
  const documentsSeen = new Set<string>();
  const groups = new Map<string, {
    entityKind: string;
    documents: Set<string>;
    forms: Set<string>;
    occurrences: NarrativeContinuityOccurrence[];
  }>();
  let processedMentions = 0;
  let excludedAmbiguousMentions = 0;
  let totalMentions = 0;
  for (let documentOrder = 0; documentOrder < input.documents.length; documentOrder += 1) {
    const entry = input.documents[documentOrder];
    if (!entry || typeof entry !== "object" || !entry.snapshot ||
        typeof entry.snapshot !== "object") {
      throw new TypeError("documents[" + documentOrder + "] debe contener snapshot.");
    }
    const snapshot = entry.snapshot;
    if (snapshot.projectId !== input.projectId) {
      throw new RangeError("Todos los documentos deben pertenecer al proyecto indicado.");
    }
    requireId(snapshot.documentId, "snapshot.documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
        typeof snapshot.text !== "string") {
      throw new TypeError("El snapshot del documento no contiene revisión y texto válidos.");
    }
    if (documentsSeen.has(snapshot.documentId)) {
      throw new RangeError("Un documento no puede aparecer dos veces en la misma secuencia.");
    }
    documentsSeen.add(snapshot.documentId);
    if (!Array.isArray(entry.entityMentions)) {
      throw new TypeError("entityMentions debe ser una lista.");
    }
    totalMentions += entry.entityMentions.length;
    if (totalMentions > MAX_CONTINUITY_MENTIONS) {
      throw new RangeError("La secuencia supera 50.000 menciones.");
    }
    const rangesSeen: Array<{ start: number; end: number }> = [];
    for (let index = 0; index < entry.entityMentions.length; index += 1) {
      const mention = entry.entityMentions[index];
      if (!mention || typeof mention !== "object") {
        throw new TypeError("La mención " + documentOrder + ":" + index + " no es válida.");
      }
      requireId(mention.entityId, "entityId");
      requireId(mention.entityKind, "entityKind");
      if (mention.entityKind !== "character") {
        throw new TypeError("Una identidad no puede cambiar de clase: la continuidad de personajes solo admite menciones de entityKind character.");
      }
      if (mention.annotationOrigin !== undefined && mention.annotationOrigin !== "human-authored" && mention.annotationOrigin !== "synthetic-test" && mention.annotationOrigin !== "unspecified") {
        throw new TypeError("La procedencia de la mención no está admitida.");
      }
      if (mention.status !== "supported" && mention.status !== "ambiguous") {
        throw new TypeError("El estado de la mención no está admitido.");
      }
      const evidence = mention.evidence;
      if (!evidence || typeof evidence !== "object" ||
          evidence.projectId !== snapshot.projectId ||
          evidence.documentId !== snapshot.documentId ||
          evidence.revision !== snapshot.revision ||
          !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
          evidence.start < 0 || evidence.end <= evidence.start ||
          evidence.end > snapshot.text.length ||
          splitsSurrogatePair(snapshot.text, evidence.start) ||
          splitsSurrogatePair(snapshot.text, evidence.end) ||
          typeof evidence.excerpt !== "string" ||
          snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
        throw new RangeError("La evidencia de la mención no coincide con el snapshot del documento.");
      }
      if (rangesSeen.some(range =>
        evidence.start < range.end && range.start < evidence.end)) {
        throw new RangeError("La misma aparición textual no puede tener más de una atribución; los rangos solapados se rechazan.");
      }
      rangesSeen.push({ start: evidence.start, end: evidence.end });
      if (mention.status === "ambiguous") {
        excludedAmbiguousMentions += 1;
        continue;
      }
      processedMentions += 1;
      const group: { entityKind: string; documents: Set<string>; forms: Set<string>; occurrences: NarrativeContinuityOccurrence[] } = groups.get(mention.entityId) ?? {
        entityKind: mention.entityKind,
        documents: new Set<string>(),
        forms: new Set<string>(),
        occurrences: []
      };
      if (group.entityKind !== mention.entityKind) {
        throw new RangeError("Una identidad de personaje no puede cambiar de clase entre documentos.");
      }
      group.documents.add(snapshot.documentId);
      group.forms.add(evidence.excerpt);
      group.occurrences.push(Object.freeze({
        documentId: snapshot.documentId,
        documentOrder,
        evidence: Object.freeze({ ...evidence }),
        annotationOrigin: mention.annotationOrigin ?? "unspecified"
      }));
      groups.set(mention.entityId, group);
    }
  }
  const recurringCharacters = [...groups.entries()]
    .filter(([, group]) => group.documents.size >= 2)
    .map(([entityId, group]): NarrativeCharacterContinuity => ({
      entityId,
      entityKind: group.entityKind,
      identityStatus: "upstream-id-unverified" as const,
      documentCount: group.documents.size,
      occurrenceCount: group.occurrences.length,
      observedForms: Object.freeze([...group.forms]),
      surfaceVariationStatus: group.forms.size > 1
        ? "multiple-forms-unverified" as const
        : "single-form" as const,
      occurrences: Object.freeze(group.occurrences)
    }))
    .sort((a, b) => a.occurrences[0]!.documentOrder - b.occurrences[0]!.documentOrder ||
      a.entityId.localeCompare(b.entityId));
  return Object.freeze({
    status: "complete",
    version: NARRATIVE_DOCUMENT_CONTINUITY_VERSION,
    projectId: input.projectId,
    documentCount: input.documents.length,
    processedMentions,
    excludedAmbiguousMentions,
    recurringCharacters: Object.freeze(recurringCharacters.map(item => Object.freeze(item))),
    limitations: Object.freeze([
      "La continuidad entre documentos depende de entityId estables y previamente resueltos; este módulo no reconcilia personajes ni alias.",
      "Cada grupo recurrente expone identityStatus upstream-id-unverified: el ID compartido procede del extractor y no demuestra que las menciones sean la misma persona.",
      "Una coincidencia de entityId entre documentos es una identidad upstream asumida para el análisis, no una correferencia demostrada por este módulo.",
      "Las formas literales distintas bajo un mismo entityId se exponen como multiple-forms-unverified; no se presumen alias válidos ni se fusionan o separan identidades a partir del texto superficial.",
      "La variación de forma no demuestra identidad ni confirma alias entre personajes.",
      "Este contrato solo recibe fragmentos literales y metadatos de atribución; no contiene atributos semánticos de identidad (por ejemplo edad, parentesco o biografía), por lo que no puede confirmar contradicciones entre descripciones. La ausencia de variación literal tampoco demuestra identidad.",
      "Una forma distinta es una señal para revisión, no una contradicción semántica ni una prueba de alias; las menciones ambiguas permanecen excluidas del agrupamiento.",
      "Las menciones ambiguas se excluyen y no se usan para unir identidades.",
      "El orden de documentos es exactamente el orden recibido; no se infiere cronología a partir de nombres, fechas o contenido.",
      "El resultado mide presencia de una entidad en varios documentos; conserva la procedencia declarada de cada mención y marca como unspecified las anotaciones heredadas sin procedencia.",
      "No evalúa evolución psicológica, cambios de rol, continuidad temporal ni coherencia de la trama."
    ])
  });
}
