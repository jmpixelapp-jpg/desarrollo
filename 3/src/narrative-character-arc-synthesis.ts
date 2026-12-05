import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CHARACTER_ARC_SYNTHESIS_VERSION = "0.1.0" as const;
export type NarrativeCharacterArcAnnotationKind = "state-change" | "decision" | "consequence";
export interface NarrativeCharacterArcAnnotation {
  readonly annotationId: string;
  readonly characterId: string;
  readonly kind: NarrativeCharacterArcAnnotationKind;
  readonly eventId: string;
  readonly chronologyOrder: number;
  /** Orden editorial explícito entre documentos; no se infiere de IDs ni del orden de entrada. */
  readonly documentOrder?: number;
  readonly timelineId: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
  readonly relatedAnnotationIds?: readonly string[];
  readonly description?: string;
}
export interface NarrativeCharacterArcEntry {
  readonly annotationId: string;
  readonly kind: NarrativeCharacterArcAnnotationKind;
  readonly eventId: string;
  readonly chronologyOrder: number;
  readonly documentOrder?: number;
  readonly timelineId: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
  readonly description?: string;
  readonly relatedAnnotationIds: readonly string[];
  readonly relationStatus: "linked" | "ambiguous" | "unlinked";
}
export interface NarrativeCharacterArcDossier {
  readonly characterId: string;
  readonly entries: readonly NarrativeCharacterArcEntry[];
  readonly stateChanges: number;
  readonly decisions: number;
  readonly consequences: number;
  readonly unresolvedRelations: number;
}
export interface NarrativeCharacterArcSynthesisReport {
  readonly version: typeof NARRATIVE_CHARACTER_ARC_SYNTHESIS_VERSION;
  readonly projectId: string;
  readonly dossiers: readonly NarrativeCharacterArcDossier[];
  readonly counts: Readonly<{ characters: number; annotations: number; stateChanges: number; decisions: number; consequences: number; unresolvedRelations: number; chronologyConflicts: number }>;
  readonly limitations: readonly string[];
}
function id(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) throw new TypeError(label + " debe ser un ID canónico.");
}
function evidenceMatches(e: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return !!e && e.projectId === snapshot.projectId && e.documentId === snapshot.documentId &&
    e.revision === snapshot.revision && Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start && e.end <= snapshot.text.length && snapshot.text.slice(e.start, e.end) === e.excerpt;
}
/** Synthesizes explicitly annotated character arcs; it does not infer motives or causal effects. */
export function synthesizeNarrativeCharacterArcs(input: {
  readonly work: NarrativeWorkContextReport;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly annotations: readonly NarrativeCharacterArcAnnotation[];
}): NarrativeCharacterArcSynthesisReport {
  if (!input?.work || input.work.version !== "0.1.0" || !Array.isArray(input.snapshots) || !Array.isArray(input.annotations)) throw new TypeError("Se requieren contexto de obra, snapshots y anotaciones de arco.");
  const projectId = input.work.projectId;
  const snapshots = new Map(input.snapshots.map(s => [s.documentId, s]));
  if (snapshots.size !== input.snapshots.length || input.snapshots.some(s => s.projectId !== projectId)) throw new RangeError("Snapshots duplicados o de otro proyecto.");
  const events = new Map(input.work.events.map(e => [e.eventId, e]));
  const ids = new Set<string>();
  const normalized: NarrativeCharacterArcEntry[] = [];
  for (const a of input.annotations) {
    id(a.annotationId, "annotationId"); id(a.characterId, "characterId"); id(a.eventId, "eventId"); id(a.timelineId, "timelineId");
    if (ids.has(a.annotationId)) throw new RangeError("annotationId duplicado."); ids.add(a.annotationId);
    if (!["state-change", "decision", "consequence"].includes(a.kind) || !["supported", "ambiguous"].includes(a.status) || !Number.isSafeInteger(a.chronologyOrder) || (a.documentOrder !== undefined && (!Number.isSafeInteger(a.documentOrder) || a.documentOrder < 0))) throw new TypeError("Anotación de arco inválida.");
    const event = events.get(a.eventId), snapshot = event && snapshots.get(event.evidence.documentId);
    if (!event || !snapshot || event.evidence.revision !== snapshot.revision) throw new RangeError("La anotación apunta a un acontecimiento o revisión ausente.");
    if (!evidenceMatches(a.evidence, snapshot)) throw new RangeError("La evidencia de arco no coincide exactamente con el snapshot.");
    if (a.evidence.start < event.evidence.start || a.evidence.end > event.evidence.end) {
      throw new RangeError("La evidencia de arco debe quedar contenida en la evidencia del acontecimiento asociado.");
    }
    if (!event.cooccurringEntityIds.includes(a.characterId)) {
      throw new RangeError("El personaje del arco no está vinculado al acontecimiento mediante el índice de entidades coocurrentes.");
    }
    const related = a.relatedAnnotationIds ?? [];
    if (!Array.isArray(related) || related.some(x => typeof x !== "string" || !x.trim())) throw new TypeError("relatedAnnotationIds inválido.");
    normalized.push(Object.freeze({ annotationId: a.annotationId, kind: a.kind, eventId: a.eventId, chronologyOrder: a.chronologyOrder,
      ...(a.documentOrder !== undefined ? { documentOrder: a.documentOrder } : {}), timelineId: a.timelineId, status: a.status, evidence: Object.freeze({ ...a.evidence }),
      ...(a.description !== undefined ? { description: a.description } : {}), relatedAnnotationIds: Object.freeze([...new Set(related)].sort()), relationStatus: "unlinked" }));
  }
  const byId = new Map(normalized.map(a => [a.annotationId, a]));
  const characterByAnnotationId = new Map(input.annotations.map(a => [a.annotationId, a.characterId]));
  const entries = normalized.map(a => {
    const related = a.relatedAnnotationIds.map(x => byId.get(x));
    const valid = a.relatedAnnotationIds.filter(x => {
      const target = byId.get(x);
      return !!target && characterByAnnotationId.get(x) === characterByAnnotationId.get(a.annotationId) && target.timelineId === a.timelineId;
    });
    const status = related.length === 0 ? "unlinked" : valid.length !== related.length || related.some(x => !!x && x.status === "ambiguous") ? "ambiguous" : "linked";
    return Object.freeze({ ...a, relationStatus: status as "linked" | "ambiguous" | "unlinked" });
  });
  const grouped = new Map<string, NarrativeCharacterArcEntry[]>();
  for (const entry of entries) {
    const characterId = characterByAnnotationId.get(entry.annotationId)!;
    const bucket = grouped.get(characterId) ?? [];
    bucket.push(entry);
    grouped.set(characterId, bucket);
  }
  const dossiers = [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([characterId, list]) => {
    list.sort((a,b) => {
      // Narrative chronologyOrder is local to a document/timeline. Compare chapters only
      // when both annotations carry an explicit editorial documentOrder.
      if (a.evidence.documentId === b.evidence.documentId) {
        return a.timelineId.localeCompare(b.timelineId) || a.chronologyOrder-b.chronologyOrder || a.evidence.start-b.evidence.start || a.annotationId.localeCompare(b.annotationId);
      }
      const aOrder = a.documentOrder, bOrder = b.documentOrder;
      if (aOrder !== undefined && bOrder !== undefined && aOrder !== bOrder) return aOrder-bOrder;
      if (aOrder !== undefined && bOrder === undefined) return -1;
      if (aOrder === undefined && bOrder !== undefined) return 1;
      return a.evidence.documentId.localeCompare(b.evidence.documentId) || a.evidence.start-b.evidence.start || a.annotationId.localeCompare(b.annotationId);
    });
    const unresolvedRelations = list.filter(a => a.relationStatus !== "linked").length;
    return Object.freeze({ characterId, entries: Object.freeze(list), stateChanges: list.filter(a=>a.kind==="state-change").length,
      decisions: list.filter(a=>a.kind==="decision").length, consequences: list.filter(a=>a.kind==="consequence").length, unresolvedRelations });
  });
  const chronologyConflicts = dossiers.reduce((n,d) => n + d.entries.filter(a => d.entries.some(b => b.evidence.documentId===a.evidence.documentId && b.timelineId===a.timelineId && b.chronologyOrder===a.chronologyOrder && b.annotationId!==a.annotationId)).length, 0);
  const count = (kind: NarrativeCharacterArcAnnotationKind) => entries.filter(a=>a.kind===kind).length;
  return Object.freeze({ version: NARRATIVE_CHARACTER_ARC_SYNTHESIS_VERSION, projectId, dossiers: Object.freeze(dossiers),
    counts: Object.freeze({ characters: dossiers.length, annotations: entries.length, stateChanges: count("state-change"), decisions: count("decision"), consequences: count("consequence"),
      unresolvedRelations: entries.filter(a=>a.relationStatus!=="linked").length, chronologyConflicts }),
    limitations: Object.freeze(["Solo se sintetizan cambios, decisiones y consecuencias anotados explícitamente con evidencia textual exacta.", "Cada anotación debe quedar contenida en la evidencia de su acontecimiento y el personaje debe figurar entre sus entidades coocurrentes; esto acredita anclaje estructural, no rol semántico.", "Una relación declarada no demuestra por sí sola causalidad; la causalidad requiere un vínculo causal independiente y auditado.", "No se infieren motivaciones, emociones, aprendizaje, intención, aceptación ni estados mentales.", "Los IDs de personaje y las líneas temporales deben estar fundamentados externamente; no se fusionan identidades entre documentos.", "chronologyOrder solo se compara dentro del mismo documento y timeline; no se mezclan relojes narrativos de capítulos distintos.", "Entre documentos solo se establece orden cuando ambas anotaciones incluyen documentOrder editorial explícito; si falta, el orden de salida es estable pero no representa cronología.", "Los empates cronológicos, relaciones ausentes y anotaciones ambiguas se conservan para revisión humana."]) });
}
