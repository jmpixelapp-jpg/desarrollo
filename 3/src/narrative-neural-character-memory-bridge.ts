import { createHash } from "node:crypto";
import type { DocumentSnapshot } from "./contracts.js";
import type {
  NarrativeCharacterKnowledgeEvolutionReport,
  NarrativeKnowledgeEvolutionEntry,
  NarrativeKnowledgeEvolutionTrack
} from "./narrative-character-knowledge-evolution.js";
import type {
  NarrativeNeuralSequenceArtifact,
  NarrativeNeuralSequenceMemoryState,
  NarrativeNeuralSequencePrediction
} from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION = "0.1.0" as const;
export const NARRATIVE_NEURAL_CHARACTER_MEMORY_MAX_CONTEXT_CHARS = 50_000;

export interface NarrativeNeuralCharacterMemoryModel {
  exportArtifact(): Pick<NarrativeNeuralSequenceArtifact, "version">;
  supportsLanguageVariant(language: string, variant: string): boolean;
  createInitialMemoryState(language: string, variant: string): NarrativeNeuralSequenceMemoryState;
  advanceMemory(
    text: string, language: string, variant: string,
    previousState?: NarrativeNeuralSequenceMemoryState
  ): NarrativeNeuralSequenceMemoryState;
  predictFromMemoryState(
    task: NarrativeNeuralTask, state: NarrativeNeuralSequenceMemoryState, threshold?: number
  ): NarrativeNeuralSequencePrediction;
}

export interface NarrativeNeuralCharacterMemoryLocale {
  readonly language: string;
  readonly variant: string;
}

export interface NarrativeNeuralCharacterMemoryEvidenceReference {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerptSha256: string;
}

export interface NarrativeNeuralCharacterMemoryTrack {
  readonly domain: "knowledge" | "memory";
  readonly itemId: string;
  readonly timelineId: string;
  readonly status: NarrativeKnowledgeEvolutionTrack["status"];
  readonly entryCount: number;
  readonly latestDocumentId: string;
  readonly latestRevision: number;
  readonly latestDocumentOrder: number;
  readonly latestChronologyOrder: number;
  readonly latestEventKind: string;
  readonly latestEpistemicOrOriginKind: string;
  readonly latestSourceRelation?: NarrativeKnowledgeEvolutionEntry["sourceRelation"];
  readonly latestSourceEventId?: string;
  readonly sourceCharacterIds: readonly string[];
  readonly latestEvidence: NarrativeNeuralCharacterMemoryEvidenceReference;
}

export interface NarrativeNeuralCharacterMemoryRecord {
  readonly characterId: string;
  readonly continuityGroupId: string;
  readonly language: string;
  readonly variant: string;
  readonly neuralState: NarrativeNeuralSequenceMemoryState;
  readonly documentsSeen: number;
  readonly evidenceEntriesSeen: number;
  readonly lastDocumentId: string;
  readonly lastRevision: number;
  readonly lastDocumentOrder: number;
  readonly tracks: readonly NarrativeNeuralCharacterMemoryTrack[];
}

export interface NarrativeNeuralCharacterMemoryProcessedEntry {
  readonly entryId: string;
  readonly fingerprint: string;
}

export interface NarrativeNeuralCharacterMemoryQuarantineEntry {
  readonly entryId: string;
  readonly fingerprint: string;
  readonly characterId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly documentOrder: number;
  readonly reason: "ambiguous-source" | "chronology-order-tie" | "ambiguous-and-order-tied";
}

export interface NarrativeNeuralCharacterMemorySnapshot {
  readonly version: typeof NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION;
  readonly projectId: string;
  readonly modelVersion: string;
  readonly generation: number;
  readonly characters: readonly NarrativeNeuralCharacterMemoryRecord[];
  readonly processedEntries: readonly NarrativeNeuralCharacterMemoryProcessedEntry[];
  readonly quarantinedEntries: readonly NarrativeNeuralCharacterMemoryQuarantineEntry[];
  readonly limitations: readonly string[];
}

export interface NarrativeNeuralCharacterMemoryDiagnostics {
  readonly processedEntries: number;
  readonly duplicateEntries: number;
  readonly quarantinedEntries: number;
  readonly duplicateQuarantinedEntries: number;
  readonly updatedCharacters: number;
  readonly updatedDocuments: number;
}

export interface AdvanceNarrativeNeuralCharacterMemoryInput {
  readonly report: NarrativeCharacterKnowledgeEvolutionReport;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly localeByDocument: Readonly<Record<string, NarrativeNeuralCharacterMemoryLocale>>;
  readonly previousState?: NarrativeNeuralCharacterMemorySnapshot;
  readonly expectedGeneration?: number;
}

function fail(message: string): never { throw new TypeError("Memoria neuronal por personaje: " + message); }
const sha256 = (value: string): string => createHash("sha256").update(value, "utf8").digest("hex");
const safeId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 256 && value === value.trim();
const compareString = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
const characterKey = (characterId: string, language: string, variant: string): string =>
  JSON.stringify([characterId, language, variant]);
const trackKey = (domain: string, itemId: string, timelineId: string): string =>
  JSON.stringify([domain, itemId, timelineId]);
const entryFingerprint = (entry: NarrativeKnowledgeEvolutionEntry, track: NarrativeKnowledgeEvolutionTrack): string => sha256(JSON.stringify({
  trackStatus: track.status,
  entryId: entry.entryId, domain: entry.domain, continuityGroupId: entry.continuityGroupId,
  scopedCharacterId: entry.scopedCharacterId, sourceCharacterId: entry.sourceCharacterId,
  sourceId: entry.sourceId ?? null, itemId: entry.itemId, timelineId: entry.timelineId,
  documentId: entry.documentId, revision: entry.revision, documentOrder: entry.documentOrder,
  chronologyOrder: entry.chronologyOrder, eventKind: entry.eventKind,
  epistemicOrOriginKind: entry.epistemicOrOriginKind, sourceStatus: entry.sourceStatus,
  sequenceStatus: entry.sequenceStatus, sourceRelation: entry.sourceRelation ?? null,
  sourceEventId: entry.sourceEventId ?? null, sourceChain: entry.sourceChain ?? [],
  useMode: entry.useMode ?? null, evidenceStart: entry.evidence.start,
  evidenceEnd: entry.evidence.end, evidenceSha256: sha256(entry.evidence.excerpt)
}));
function validateSnapshotShape(state: NarrativeNeuralCharacterMemorySnapshot): void {
  if (!state || state.version !== NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION ||
      !safeId(state.projectId) || !safeId(state.modelVersion) ||
      !Number.isSafeInteger(state.generation) || state.generation < 0 ||
      !Array.isArray(state.characters) || !Array.isArray(state.processedEntries) ||
      !Array.isArray(state.quarantinedEntries) || !Array.isArray(state.limitations)) {
    fail("snapshot persistente inválido.");
  }
  const characterKeys = new Set<string>();
  for (const record of state.characters) {
    if (!safeId(record.characterId) || !safeId(record.continuityGroupId) ||
        !safeId(record.language) || !safeId(record.variant) ||
        !record.neuralState || record.neuralState.language !== record.language ||
        record.neuralState.variant !== record.variant ||
        !Number.isSafeInteger(record.documentsSeen) || record.documentsSeen < 1 ||
        !Number.isSafeInteger(record.evidenceEntriesSeen) || record.evidenceEntriesSeen < 1 ||
        !safeId(record.lastDocumentId) || !Number.isSafeInteger(record.lastRevision) ||
        record.lastRevision < 0 || !Number.isSafeInteger(record.lastDocumentOrder) ||
        record.lastDocumentOrder < 0 || !Array.isArray(record.tracks) ||
        !safeId(record.neuralState.modelVersion) ||
        !Array.isArray(record.neuralState.hiddenState) || record.neuralState.hiddenState.length === 0 ||
        record.neuralState.hiddenState.some((value: number) => !Number.isFinite(value) || value < -1 || value > 1) ||
        !Number.isSafeInteger(record.neuralState.processedChunks) ||
        !Number.isSafeInteger(record.neuralState.chaptersSeen) ||
        record.neuralState.chaptersSeen < 1 || record.neuralState.processedChunks < record.neuralState.chaptersSeen) {
      fail("registro de personaje inválido.");
    }
    const key = characterKey(record.characterId, record.language, record.variant);
    if (characterKeys.has(key)) fail("personaje/locale duplicado.");
    characterKeys.add(key);
    const trackKeys = new Set<string>();
    for (const track of record.tracks) {
      if (!["knowledge", "memory"].includes(track.domain) || !safeId(track.itemId) ||
          !safeId(track.timelineId) ||
          !["ordered-observations", "contains-ambiguity", "contains-order-ties"].includes(track.status) ||
          !Number.isSafeInteger(track.entryCount) || track.entryCount < 1 ||
          !safeId(track.latestDocumentId) || !Number.isSafeInteger(track.latestRevision) ||
          !Number.isSafeInteger(track.latestDocumentOrder) || !Number.isSafeInteger(track.latestChronologyOrder) ||
          !safeId(track.latestEventKind) || !safeId(track.latestEpistemicOrOriginKind) ||
          !Array.isArray(track.sourceCharacterIds) || track.sourceCharacterIds.some((id: string) => !safeId(id)) ||
          !track.latestEvidence || !safeId(track.latestEvidence.documentId) ||
          !Number.isSafeInteger(track.latestEvidence.revision) ||
          !Number.isSafeInteger(track.latestEvidence.start) || !Number.isSafeInteger(track.latestEvidence.end) ||
          track.latestEvidence.start < 0 || track.latestEvidence.end <= track.latestEvidence.start ||
          !/^[a-f0-9]{64}$/u.test(track.latestEvidence.excerptSha256)) {
        fail("track de conocimiento/memoria inválido.");
      }
      const key = trackKey(track.domain, track.itemId, track.timelineId);
      if (trackKeys.has(key)) fail("track duplicado en el personaje.");
      trackKeys.add(key);
    }
  }
  const processedIds = new Set<string>();
  for (const entry of state.processedEntries) {
    if (!safeId(entry.entryId) || !/^[a-f0-9]{64}$/u.test(entry.fingerprint) || processedIds.has(entry.entryId)) {
      fail("registro de entrada procesada inválido o duplicado.");
    }
    processedIds.add(entry.entryId);
  }
  for (const entry of state.quarantinedEntries) {
    if (!safeId(entry.entryId) || !/^[a-f0-9]{64}$/u.test(entry.fingerprint) ||
        !safeId(entry.characterId) || !safeId(entry.documentId) ||
        !Number.isSafeInteger(entry.revision) || !Number.isSafeInteger(entry.documentOrder)) {
      fail("registro de cuarentena inválido.");
    }
  }
  if (/"(?:text|excerpt)"\s*:/u.test(JSON.stringify(state))) {
    fail("el snapshot no puede persistir texto original ni extractos.");
  }
}
function validateEvidence(entry: NarrativeKnowledgeEvolutionEntry, snapshot: DocumentSnapshot, projectId: string): void {
  const evidence = entry.evidence;
  if (!evidence || evidence.projectId !== projectId || evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision || !Number.isSafeInteger(evidence.start) ||
      !Number.isSafeInteger(evidence.end) || evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length || snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError("La evidencia de " + entry.entryId + " no coincide exactamente con el snapshot.");
  }
}
function quarantineReason(entry: NarrativeKnowledgeEvolutionEntry):
  NarrativeNeuralCharacterMemoryQuarantineEntry["reason"] {
  if (entry.sourceStatus !== "supported" && entry.sequenceStatus !== "ordered") return "ambiguous-and-order-tied";
  if (entry.sourceStatus !== "supported") return "ambiguous-source";
  return "chronology-order-tie";
}
function freezeTrack(track: NarrativeNeuralCharacterMemoryTrack): NarrativeNeuralCharacterMemoryTrack {
  return Object.freeze({ ...track, sourceCharacterIds: Object.freeze([...track.sourceCharacterIds]) });
}
function freezeRecord(record: NarrativeNeuralCharacterMemoryRecord): NarrativeNeuralCharacterMemoryRecord {
  return Object.freeze({ ...record, tracks: Object.freeze(record.tracks.map(freezeTrack)) });
}
export function createNarrativeNeuralCharacterMemorySnapshot(
  projectId: string, model: NarrativeNeuralCharacterMemoryModel
): NarrativeNeuralCharacterMemorySnapshot {
  if (!safeId(projectId)) fail("projectId inválido.");
  return Object.freeze({
    version: NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION,
    projectId, modelVersion: model.exportArtifact().version, generation: 0,
    characters: Object.freeze([]), processedEntries: Object.freeze([]),
    quarantinedEntries: Object.freeze([]),
    limitations: Object.freeze([
      "La identidad de personaje y el orden editorial proceden de anotaciones explícitas; no se infieren automáticamente.",
      "La memoria neuronal se mantiene por personaje y locale; no se fusionan estados entre idiomas/variantes.",
      "Solo evidencia supported y ordered actualiza el estado; ambigüedad y empates quedan en cuarentena.",
      "El snapshot conserva vectores y referencias/hash de evidencia, nunca el texto original ni extractos."
    ])
  });
}

export function advanceNarrativeNeuralCharacterMemory(
  model: NarrativeNeuralCharacterMemoryModel,
  input: AdvanceNarrativeNeuralCharacterMemoryInput
): Readonly<{ state: NarrativeNeuralCharacterMemorySnapshot; diagnostics: NarrativeNeuralCharacterMemoryDiagnostics }> {
  const report = input?.report;
  if (!report || report.version !== "0.1.0" || !safeId(report.projectId) ||
      !Array.isArray(report.tracks) || !report.counts ||
      !Number.isSafeInteger(report.counts.entries) || !Number.isSafeInteger(report.counts.tracks) ||
      !Array.isArray(input.snapshots) || !input.localeByDocument ||
      typeof input.localeByDocument !== "object") {
    fail("se requieren informe de evolución, snapshots y locales por documento.");
  }
  const modelVersion = model.exportArtifact().version;
  const previous = input.previousState ?? createNarrativeNeuralCharacterMemorySnapshot(report.projectId, model);
  validateSnapshotShape(previous);
  if (previous.projectId !== report.projectId || previous.modelVersion !== modelVersion) {
    fail("el snapshot pertenece a otro proyecto o checkpoint neuronal.");
  }
  for (const record of previous.characters) {
    if (!model.supportsLanguageVariant(record.language, record.variant)) fail("locale persistido no cubierto por el checkpoint.");
    const initial = model.createInitialMemoryState(record.language, record.variant);
    if (record.neuralState.modelVersion !== initial.modelVersion ||
        record.neuralState.hiddenState.length !== initial.hiddenState.length) {
      fail("estado neuronal previo incompatible; reconstruye la memoria con el checkpoint actual.");
    }
  }
  if (input.expectedGeneration !== undefined &&
      (!Number.isSafeInteger(input.expectedGeneration) || input.expectedGeneration !== previous.generation)) {
    throw new RangeError("Conflicto CAS: la generación de memoria cambió.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== report.projectId || !safeId(snapshot.documentId) ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || typeof snapshot.text !== "string" ||
        snapshots.has(snapshot.documentId)) fail("snapshot duplicado, inválido o de otro proyecto.");
    snapshots.set(snapshot.documentId, snapshot);
  }
  const flattened: { entry: NarrativeKnowledgeEvolutionEntry; track: NarrativeKnowledgeEvolutionTrack }[] = [];
  const entryIds = new Set<string>();
  const documentOrderById = new Map<string, number>();
  const documentIdByOrder = new Map<number, string>();
  for (const track of report.tracks) {
    if (!track || !safeId(track.trackId) || !safeId(track.continuityGroupId) ||
        !["knowledge", "memory"].includes(track.domain) || !safeId(track.itemId) ||
        !safeId(track.timelineId) || !Array.isArray(track.entries)) fail("track del informe inválido.");
    for (const entry of track.entries) {
      if (!entry || !safeId(entry.entryId) || entryIds.has(entry.entryId) ||
          entry.domain !== track.domain || entry.continuityGroupId !== track.continuityGroupId ||
          entry.itemId !== track.itemId || entry.timelineId !== track.timelineId ||
          !safeId(entry.scopedCharacterId) || !safeId(entry.sourceCharacterId) ||
          !safeId(entry.documentId) || !Number.isSafeInteger(entry.revision) || entry.revision < 0 ||
          !Number.isSafeInteger(entry.documentOrder) || entry.documentOrder < 0 ||
          !Number.isSafeInteger(entry.chronologyOrder) || entry.chronologyOrder < 0 ||
          !safeId(entry.eventKind) || !safeId(entry.epistemicOrOriginKind) ||
          !["supported", "ambiguous"].includes(entry.sourceStatus) ||
          !["ordered", "order-tie"].includes(entry.sequenceStatus)) fail("entrada de evolución inválida.");
      entryIds.add(entry.entryId);
      const existingOrder = documentOrderById.get(entry.documentId);
      if (existingOrder !== undefined && existingOrder !== entry.documentOrder) {
        fail("un documento tiene órdenes editoriales contradictorios.");
      }
      const existingDocument = documentIdByOrder.get(entry.documentOrder);
      if (existingDocument !== undefined && existingDocument !== entry.documentId) {
        fail("dos documentos comparten el mismo orden editorial.");
      }
      documentOrderById.set(entry.documentId, entry.documentOrder);
      documentIdByOrder.set(entry.documentOrder, entry.documentId);
      const snapshot = snapshots.get(entry.documentId);
      if (!snapshot) fail("falta el snapshot exacto de " + entry.documentId + " revision " + entry.revision + ".");
      if (snapshot.revision !== entry.revision) {
        fail("la revisión del snapshot no coincide para " + entry.documentId + ".");
      }
      validateEvidence(entry, snapshot, report.projectId);
      flattened.push({ entry, track });
    }
  }
  if (report.counts.entries !== flattened.length || report.counts.tracks !== report.tracks.length) {
    fail("los contadores del informe no coinciden con sus entradas.");
  }
  flattened.sort((a, b) =>
    a.entry.documentOrder - b.entry.documentOrder ||
    a.entry.chronologyOrder - b.entry.chronologyOrder ||
    compareString(a.entry.documentId, b.entry.documentId) ||
    a.entry.evidence.start - b.entry.evidence.start ||
    compareString(a.entry.entryId, b.entry.entryId)
  );
  const previousProcessed = new Map(previous.processedEntries.map(item => [item.entryId, item.fingerprint]));
  const processed = new Map(previousProcessed);
  const quarantined = new Map(previous.quarantinedEntries.map(item => [item.entryId + "/" + item.fingerprint, item]));
  const recordMap = new Map(previous.characters.map(record =>
    [characterKey(record.characterId, record.language, record.variant), record]));
  const groups = new Map<string, {
    characterId: string; continuityGroupId: string; language: string; variant: string;
    documentId: string; revision: number; documentOrder: number;
    entries: { entry: NarrativeKnowledgeEvolutionEntry; track: NarrativeKnowledgeEvolutionTrack; fingerprint: string }[];
  }>();
  let duplicateEntries = 0;
  let duplicateQuarantinedEntries = 0;
  for (const item of flattened) {
    const { entry, track } = item;
    const fingerprint = entryFingerprint(entry, track);
    const existing = previousProcessed.get(entry.entryId);
    if (existing) {
      if (existing !== fingerprint) fail("entryId reutilizado con evidencia o contenido diferente.");
      duplicateEntries += 1;
      continue;
    }
    const locale = input.localeByDocument[entry.documentId];
    if (!locale) fail("locale no explícito para " + entry.documentId + ".");
    if (!safeId(locale.language) || !safeId(locale.variant) ||
        !model.supportsLanguageVariant(locale.language, locale.variant)) {
      fail("locale no cubierto para " + entry.documentId + ".");
    }
    const snapshot = snapshots.get(entry.documentId)!;
    if (snapshot.language !== locale.language) fail("el locale base no coincide con el snapshot.");
    if (entry.sourceStatus !== "supported" || entry.sequenceStatus !== "ordered") {
      const key = entry.entryId + "/" + fingerprint;
      if (!quarantined.has(key)) {
        quarantined.set(key, Object.freeze({
          entryId: entry.entryId, fingerprint, characterId: entry.scopedCharacterId,
          documentId: entry.documentId, revision: entry.revision, documentOrder: entry.documentOrder,
          reason: quarantineReason(entry)
        }));
      } else {
        duplicateQuarantinedEntries += 1;
      }
      continue;
    }
    const key = characterKey(entry.scopedCharacterId, locale.language, locale.variant);
    const groupKey = JSON.stringify([key, entry.documentId, entry.revision]);
    let group = groups.get(groupKey);
    if (!group) {
      group = {
        characterId: entry.scopedCharacterId, continuityGroupId: entry.continuityGroupId,
        language: locale.language, variant: locale.variant, documentId: entry.documentId,
        revision: entry.revision, documentOrder: entry.documentOrder, entries: []
      };
      groups.set(groupKey, group);
    } else if (group.continuityGroupId !== entry.continuityGroupId) {
      fail("un personaje tiene grupos de continuidad contradictorios en el mismo documento.");
    }
    group.entries.push({ entry, track, fingerprint });
  }
  const orderedGroups = [...groups.values()].sort((a, b) =>
    a.documentOrder - b.documentOrder ||
    compareString(a.characterId, b.characterId) ||
    compareString(a.language, b.language) ||
    compareString(a.variant, b.variant)
  );
  const updatedCharacterKeys = new Set<string>();
  const updatedDocuments = new Set<string>();
  let processedEntries = 0;
  for (const group of orderedGroups) {
    const key = characterKey(group.characterId, group.language, group.variant);
    const previousRecord = recordMap.get(key);
    if (previousRecord) {
      if (group.documentOrder <= previousRecord.lastDocumentOrder) {
        fail("actualización fuera de orden o revisión parcial de un documento ya procesado.");
      }
      if (previousRecord.continuityGroupId !== group.continuityGroupId) {
        fail("la continuidad del personaje cambió; se requiere reconstruir su memoria.");
      }
    }
    const excerpts = group.entries.map(item => item.entry.evidence.excerpt);
    const contextText = excerpts.join("\n\n");
    if (contextText.length > NARRATIVE_NEURAL_CHARACTER_MEMORY_MAX_CONTEXT_CHARS) {
      fail("el contexto de evidencia de un personaje/documento excede el presupuesto.");
    }
    const initial = previousRecord?.neuralState ??
      model.createInitialMemoryState(group.language, group.variant);
    const neuralState = model.advanceMemory(contextText, group.language, group.variant, initial);
    const tracks = new Map((previousRecord?.tracks ?? []).map(track =>
      [trackKey(track.domain, track.itemId, track.timelineId), track]));
    for (const item of group.entries) {
      const entry = item.entry;
      const keyForTrack = trackKey(entry.domain, entry.itemId, entry.timelineId);
      const previousTrack = tracks.get(keyForTrack);
      if (previousTrack && (entry.documentOrder < previousTrack.latestDocumentOrder ||
          (entry.documentOrder === previousTrack.latestDocumentOrder &&
           entry.chronologyOrder < previousTrack.latestChronologyOrder))) {
        fail("un evento de personaje llega fuera del orden de su track.");
      }
      const sourceCharacterIds = new Set(previousTrack?.sourceCharacterIds ?? []);
      sourceCharacterIds.add(entry.sourceCharacterId);
      tracks.set(keyForTrack, Object.freeze({
        domain: entry.domain, itemId: entry.itemId, timelineId: entry.timelineId,
        status: item.track.status,
        entryCount: (previousTrack?.entryCount ?? 0) + 1,
        latestDocumentId: entry.documentId, latestRevision: entry.revision,
        latestDocumentOrder: entry.documentOrder, latestChronologyOrder: entry.chronologyOrder,
        latestEventKind: entry.eventKind, latestEpistemicOrOriginKind: entry.epistemicOrOriginKind,
        ...(entry.sourceRelation ? { latestSourceRelation: entry.sourceRelation } : {}),
        ...(entry.sourceEventId ? { latestSourceEventId: entry.sourceEventId } : {}),
        sourceCharacterIds: Object.freeze([...sourceCharacterIds].sort(compareString)),
        latestEvidence: Object.freeze({
          documentId: entry.documentId, revision: entry.revision,
          start: entry.evidence.start, end: entry.evidence.end,
          excerptSha256: sha256(entry.evidence.excerpt)
        })
      }));
      processed.set(entry.entryId, item.fingerprint);
      processedEntries += 1;
    }
    recordMap.set(key, freezeRecord({
      characterId: group.characterId, continuityGroupId: group.continuityGroupId,
      language: group.language, variant: group.variant, neuralState,
      documentsSeen: (previousRecord?.documentsSeen ?? 0) + 1,
      evidenceEntriesSeen: (previousRecord?.evidenceEntriesSeen ?? 0) + group.entries.length,
      lastDocumentId: group.documentId, lastRevision: group.revision,
      lastDocumentOrder: group.documentOrder,
      tracks: [...tracks.values()].sort((a, b) =>
        compareString(a.domain, b.domain) || compareString(a.itemId, b.itemId) ||
        compareString(a.timelineId, b.timelineId))
    }));
    updatedCharacterKeys.add(key);
    updatedDocuments.add(group.documentId);
  }
  const changed = processedEntries > 0 || quarantined.size !== previous.quarantinedEntries.length;
  const state: NarrativeNeuralCharacterMemorySnapshot = Object.freeze({
    version: NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION, projectId: report.projectId,
    modelVersion, generation: previous.generation + (changed ? 1 : 0),
    characters: Object.freeze([...recordMap.values()].sort((a, b) =>
      compareString(a.characterId, b.characterId) || compareString(a.language, b.language) ||
      compareString(a.variant, b.variant))),
    processedEntries: Object.freeze([...processed.entries()]
      .map(([entryId, fingerprint]) => Object.freeze({ entryId, fingerprint }))
      .sort((a, b) => compareString(a.entryId, b.entryId))),
    quarantinedEntries: Object.freeze([...quarantined.values()].sort((a, b) =>
      compareString(a.entryId, b.entryId) || compareString(a.fingerprint, b.fingerprint))),
    limitations: previous.limitations
  });
  validateSnapshotShape(state);
  return Object.freeze({
    state,
    diagnostics: Object.freeze({
      processedEntries, duplicateEntries,
      quarantinedEntries: quarantined.size - previous.quarantinedEntries.length,
      duplicateQuarantinedEntries, updatedCharacters: updatedCharacterKeys.size,
      updatedDocuments: updatedDocuments.size
    })
  });
}

export function predictFromNarrativeNeuralCharacterMemory(
  model: NarrativeNeuralCharacterMemoryModel,
  state: NarrativeNeuralCharacterMemorySnapshot,
  input: { readonly characterId: string; readonly language: string; readonly variant: string;
    readonly task: NarrativeNeuralTask; readonly threshold?: number }
): Readonly<{
  characterId: string; language: string; variant: string;
  prediction: NarrativeNeuralSequencePrediction; documentsSeen: number;
  evidenceEntriesSeen: number; tracks: readonly NarrativeNeuralCharacterMemoryTrack[];
}> | null {
  validateSnapshotShape(state);
  if (state.modelVersion !== model.exportArtifact().version) fail("el snapshot usa otro checkpoint neuronal.");
  if (!safeId(input.characterId) || !safeId(input.language) || !safeId(input.variant) ||
      !model.supportsLanguageVariant(input.language, input.variant)) fail("personaje o locale inválido.");
  const record = state.characters.find(item =>
    item.characterId === input.characterId && item.language === input.language && item.variant === input.variant);
  if (!record) return null;
  const initial = model.createInitialMemoryState(input.language, input.variant);
  if (record.neuralState.modelVersion !== initial.modelVersion) fail("el estado neuronal del personaje no corresponde al modelo.");
  const prediction = model.predictFromMemoryState(input.task, record.neuralState, input.threshold);
  return Object.freeze({
    characterId: record.characterId, language: record.language, variant: record.variant,
    prediction, documentsSeen: record.documentsSeen, evidenceEntriesSeen: record.evidenceEntriesSeen,
    tracks: record.tracks
  });
}

export function serializeNarrativeNeuralCharacterMemorySnapshot(
  state: NarrativeNeuralCharacterMemorySnapshot
): string {
  validateSnapshotShape(state);
  const payload = JSON.stringify(state);
  return JSON.stringify({
    format: "comprension30-neural-character-memory",
    version: NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION,
    checksumSha256: sha256(payload),
    state
  });
}

export function deserializeNarrativeNeuralCharacterMemorySnapshot(
  serialized: string, model: NarrativeNeuralCharacterMemoryModel
): NarrativeNeuralCharacterMemorySnapshot {
  if (typeof serialized !== "string" || serialized.length > 20_000_000) fail("snapshot serializado inválido o demasiado grande.");
  let envelope: unknown;
  try { envelope = JSON.parse(serialized); } catch { fail("JSON de memoria persistente inválido."); }
  if (!envelope || typeof envelope !== "object") fail("envoltorio de memoria inválido.");
  const candidate = envelope as {
    format?: unknown; version?: unknown; checksumSha256?: unknown;
    state?: NarrativeNeuralCharacterMemorySnapshot;
  };
  if (candidate.format !== "comprension30-neural-character-memory" ||
      candidate.version !== NARRATIVE_NEURAL_CHARACTER_MEMORY_VERSION ||
      typeof candidate.checksumSha256 !== "string") {
    fail("formato o versión del snapshot inválidos.");
  }
  if (!candidate.state) fail("falta el estado de memoria persistente.");
  const state = candidate.state;
  if (sha256(JSON.stringify(state)) !== candidate.checksumSha256) fail("checksum del snapshot inválido.");
  validateSnapshotShape(state);
  if (state.modelVersion !== model.exportArtifact().version) {
    fail("el snapshot pertenece a otra versión del modelo.");
  }
  for (const record of state.characters) {
    if (!model.supportsLanguageVariant(record.language, record.variant)) {
      fail("el checkpoint no cubre un locale almacenado.");
    }
    const initial = model.createInitialMemoryState(record.language, record.variant);
    const neural = record.neuralState;
    if (neural.modelVersion !== initial.modelVersion || neural.hiddenState.length !== initial.hiddenState.length ||
        neural.hiddenState.some(value => !Number.isFinite(value) || value < -1 || value > 1) ||
        !Number.isSafeInteger(neural.processedChunks) || neural.processedChunks < neural.chaptersSeen ||
        !Number.isSafeInteger(neural.chaptersSeen) || neural.chaptersSeen < 1) {
      fail("vector neuronal persistido incompatible.");
    }
  }
  return state;
}
