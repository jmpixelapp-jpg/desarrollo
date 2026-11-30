import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_RHYTHM_AUDIT_VERSION = "0.1.0" as const;
export const MAX_RHYTHM_SCENES = 5_000;
export const MAX_RHYTHM_BEATS = 20_000;
export const MAX_RHYTHM_TEXT_UNITS = 2_000_000;
export const DEFAULT_TENSION_SHIFT_THRESHOLD = 4;
export const DEFAULT_LONG_SCENE_WORDS = 1_500;

export type NarrativeBeatFunction =
  | "action" | "dialogue" | "exposition" | "reflection" | "transition"
  | "revelation" | "conflict" | "resolution" | "other" | "unknown";
export type NarrativeTensionMovement = "rise" | "hold" | "peak" | "release" | "unknown";

export interface NarrativeRhythmBeatInput {
  readonly beatId: string;
  readonly sceneId: string;
  readonly status: "supported" | "ambiguous";
  readonly beatFunction: NarrativeBeatFunction;
  readonly tensionMovement: NarrativeTensionMovement;
  /** Intensidad anotada por la fuente, escala inclusiva 0..10. */
  readonly tensionLevel: number;
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}

export interface NarrativeRhythmSceneInput {
  readonly sceneId: string;
  readonly sceneOrder: number;
  readonly status: "supported" | "ambiguous";
  /** Recuento de palabras de la escena completa, calculado por la fuente. */
  readonly wordCount: number;
  readonly beats: readonly NarrativeRhythmBeatInput[];
}

export interface NarrativeRhythmAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly scenes: readonly NarrativeRhythmSceneInput[];
  readonly tensionShiftThreshold?: number;
  readonly longSceneWordThreshold?: number;
}

export interface NarrativeRhythmSceneSummary {
  readonly sceneId: string;
  readonly sceneOrder: number;
  readonly wordCount: number;
  readonly beatCount: number;
  readonly averageTension: number | null;
  readonly minimumTension: number | null;
  readonly maximumTension: number | null;
  readonly tensionRange: number | null;
  readonly beatsPerThousandWords: number | null;
  readonly functionCounts: Readonly<Record<NarrativeBeatFunction, number>>;
  readonly movementCounts: Readonly<Record<NarrativeTensionMovement, number>>;
}

export interface NarrativeRhythmSignal {
  readonly reason:
    | "sharp-tension-shift-between-scenes"
    | "long-scene-with-high-annotated-tension"
    | "peak-without-subsequent-annotated-release";
  readonly sceneIds: readonly string[];
  readonly beatIds: readonly string[];
  readonly metric?: number;
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativeRhythmAuditReport {
  readonly indexedScenes: number;
  readonly indexedBeats: number;
  readonly excludedAmbiguousScenes: number;
  readonly excludedAmbiguousBeats: number;
  readonly overallAverageTension: number | null;
  readonly sceneSummaries: readonly NarrativeRhythmSceneSummary[];
  readonly signals: readonly NarrativeRhythmSignal[];
  readonly limitations: readonly string[];
}

const FUNCTIONS: readonly NarrativeBeatFunction[] = [
  "action", "dialogue", "exposition", "reflection", "transition",
  "revelation", "conflict", "resolution", "other", "unknown"
];
const MOVEMENTS: readonly NarrativeTensionMovement[] = ["rise", "hold", "peak", "release", "unknown"];
const emptyFunctionCounts = (): Record<NarrativeBeatFunction, number> => ({
  action: 0, dialogue: 0, exposition: 0, reflection: 0, transition: 0,
  revelation: 0, conflict: 0, resolution: 0, other: 0, unknown: 0
});
const emptyMovementCounts = (): Record<NarrativeTensionMovement, number> => ({
  rise: 0, hold: 0, peak: 0, release: 0, unknown: 0
});
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError("La evidencia no coincide exactamente con el snapshot.");
  }
}
function freezeEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: NarrativeRhythmSignal["reason"],
  scenes: readonly NarrativeRhythmSceneInput[],
  beats: readonly NarrativeRhythmBeatInput[],
  metric?: number
): NarrativeRhythmSignal {
  return Object.freeze({
    reason,
    sceneIds: Object.freeze(scenes.map(scene => scene.sceneId)),
    beatIds: Object.freeze(beats.map(beat => beat.beatId)),
    ...(metric === undefined ? {} : { metric }),
    evidence: Object.freeze(beats.map(beat => freezeEvidence(beat.evidence)))
  });
}

/**
 * Resume métricas de ritmo y tensión a partir de anotaciones explícitas.
 * No interpreta directamente el manuscrito ni prescribe un ritmo universal.
 */
export function auditNarrativeRhythm(
  input: NarrativeRhythmAuditInput
): NarrativeRhythmAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_RHYTHM_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  const shiftThreshold = input.tensionShiftThreshold ?? DEFAULT_TENSION_SHIFT_THRESHOLD;
  const longSceneThreshold = input.longSceneWordThreshold ?? DEFAULT_LONG_SCENE_WORDS;
  if (!Number.isFinite(shiftThreshold) || shiftThreshold < 1 || shiftThreshold > 10) {
    throw new RangeError("tensionShiftThreshold debe estar entre 1 y 10.");
  }
  if (!Number.isSafeInteger(longSceneThreshold) || longSceneThreshold < 1 || longSceneThreshold > 100_000) {
    throw new RangeError("longSceneWordThreshold debe ser un entero entre 1 y 100.000.");
  }
  if (!Array.isArray(input.scenes) || input.scenes.length > MAX_RHYTHM_SCENES) {
    throw new RangeError("scenes debe contener hasta 5.000 elementos.");
  }

  const sceneIds = new Set<string>();
  const beatIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const summaries: NarrativeRhythmSceneSummary[] = [];
  const supportedScenes: NarrativeRhythmSceneInput[] = [];
  const sceneBeats = new Map<string, NarrativeRhythmBeatInput[]>();
  let excludedAmbiguousScenes = 0;
  let excludedAmbiguousBeats = 0;
  let totalTension = 0;
  let totalTensionBeats = 0;
  let totalBeats = 0;

  for (let sceneIndex = 0; sceneIndex < input.scenes.length; sceneIndex += 1) {
    const scene = input.scenes[sceneIndex];
    if (!scene || typeof scene !== "object") throw new TypeError("scene inválida.");
    requireId(scene.sceneId, "sceneId");
    if (sceneIds.has(scene.sceneId)) throw new RangeError("sceneId duplicado.");
    sceneIds.add(scene.sceneId);
    if (!Number.isSafeInteger(scene.sceneOrder) || scene.sceneOrder < 0) {
      throw new RangeError("sceneOrder debe ser un entero seguro no negativo.");
    }
    if (scene.status !== "supported" && scene.status !== "ambiguous") {
      throw new TypeError("scene.status no admitido.");
    }
    if (!Number.isSafeInteger(scene.wordCount) || scene.wordCount < 0 || scene.wordCount > 10_000_000) {
      throw new RangeError("wordCount debe ser un entero entre 0 y 10.000.000.");
    }
    if (!Array.isArray(scene.beats)) throw new TypeError("scene.beats debe ser un arreglo.");
    if (scene.status === "ambiguous") {
      excludedAmbiguousScenes += 1;
      excludedAmbiguousBeats += scene.beats.length;
      continue;
    }
    supportedScenes.push(scene);
    if (scene.beats.length + totalBeats > MAX_RHYTHM_BEATS) {
      throw new RangeError("La entrada supera 20.000 beats.");
    }
    const sceneBeatsInput: readonly NarrativeRhythmBeatInput[] = scene.beats;
    const beats: NarrativeRhythmBeatInput[] = [];
    const functionCounts = emptyFunctionCounts();
    const movementCounts = emptyMovementCounts();
    const levels: number[] = [];
    for (let beatIndex = 0; beatIndex < sceneBeatsInput.length; beatIndex += 1) {
      const beat: NarrativeRhythmBeatInput | undefined = sceneBeatsInput[beatIndex];
      if (!beat || typeof beat !== "object") throw new TypeError("beat inválido.");
      requireId(beat.beatId, "beatId");
      requireId(beat.sceneId, "beat.sceneId");
      if (beat.sceneId !== scene.sceneId) throw new RangeError("beat.sceneId no coincide con su escena.");
      if (beatIds.has(beat.beatId)) throw new RangeError("beatId duplicado.");
      if (beat.status !== "supported" && beat.status !== "ambiguous") {
        throw new TypeError("beat.status no admitido.");
      }
      if (!FUNCTIONS.includes(beat.beatFunction)) throw new TypeError("beatFunction no admitida.");
      if (!MOVEMENTS.includes(beat.tensionMovement)) throw new TypeError("tensionMovement no admitido.");
      if (!Number.isFinite(beat.tensionLevel) || beat.tensionLevel < 0 || beat.tensionLevel > 10) {
        throw new RangeError("tensionLevel debe estar entre 0 y 10.");
      }
      if (!Number.isSafeInteger(beat.chronologyOrder) || beat.chronologyOrder < 0) {
        throw new RangeError("chronologyOrder debe ser un entero seguro no negativo.");
      }
      validateEvidence(beat.evidence, snapshot);
      if (beat.status === "ambiguous") {
        excludedAmbiguousBeats += 1;
        continue;
      }
      beatIds.add(beat.beatId);
      const range = JSON.stringify([beat.evidence.start, beat.evidence.end]);
      if (evidenceRanges.has(range)) throw new RangeError("Evidencia de beat duplicada.");
      evidenceRanges.add(range);
      beats.push(beat);
      levels.push(beat.tensionLevel);
      functionCounts[beat.beatFunction as NarrativeBeatFunction] += 1;
      movementCounts[beat.tensionMovement as NarrativeTensionMovement] += 1;
      totalTension += beat.tensionLevel;
      totalTensionBeats += 1;
    }
    beats.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.beatId.localeCompare(b.beatId));
    for (let beatIndex = 1; beatIndex < beats.length; beatIndex += 1) {
      const previousBeat = beats[beatIndex - 1];
      const currentBeat = beats[beatIndex];
      if (previousBeat && currentBeat && previousBeat.chronologyOrder === currentBeat.chronologyOrder) {
        throw new RangeError("chronologyOrder duplicado dentro de una escena.");
      }
    }
    sceneBeats.set(scene.sceneId, beats);
    totalBeats += beats.length;
    const average = levels.length ? levels.reduce((sum, level) => sum + level, 0) / levels.length : null;
    const minimum = levels.length ? Math.min(...levels) : null;
    const maximum = levels.length ? Math.max(...levels) : null;
    summaries.push(Object.freeze({
      sceneId: scene.sceneId,
      sceneOrder: scene.sceneOrder,
      wordCount: scene.wordCount,
      beatCount: beats.length,
      averageTension: average === null ? null : Number(average.toFixed(4)),
      minimumTension: minimum,
      maximumTension: maximum,
      tensionRange: minimum === null || maximum === null ? null : maximum - minimum,
      beatsPerThousandWords: scene.wordCount > 0
        ? Number((beats.length * 1000 / scene.wordCount).toFixed(4)) : null,
      functionCounts: Object.freeze(functionCounts),
      movementCounts: Object.freeze(movementCounts)
    }));
  }
  if (totalBeats > MAX_RHYTHM_BEATS) throw new RangeError("La entrada supera 20.000 beats.");
  const orderedSummaries = [...summaries].sort((a, b) => a.sceneOrder - b.sceneOrder ||
    a.sceneId.localeCompare(b.sceneId));
  const orderedScenes = [...supportedScenes].sort((a, b) => a.sceneOrder - b.sceneOrder ||
    a.sceneId.localeCompare(b.sceneId));
  for (let index = 1; index < orderedScenes.length; index += 1) {
    const previousScene = orderedScenes[index - 1];
    const currentScene = orderedScenes[index];
    if (previousScene && currentScene && previousScene.sceneOrder === currentScene.sceneOrder) {
      throw new RangeError("sceneOrder duplicado.");
    }
  }

  const signals: NarrativeRhythmSignal[] = [];
  for (let index = 1; index < orderedScenes.length; index += 1) {
    const previous = orderedSummaries[index - 1];
    const current = orderedSummaries[index];
    if (!previous || !current) continue;
    if (previous.averageTension !== null && current.averageTension !== null) {
      const shift = Math.abs(current.averageTension - previous.averageTension);
      if (shift >= shiftThreshold) {
        const previousScene = orderedScenes[index - 1];
        const currentScene = orderedScenes[index];
        if (!previousScene || !currentScene) continue;
        const beats = [...(sceneBeats.get(previous.sceneId) ?? []),
          ...(sceneBeats.get(current.sceneId) ?? [])];
        signals.push(makeSignal("sharp-tension-shift-between-scenes",
          [previousScene, currentScene], beats, Number(shift.toFixed(4))));
      }
    }
  }
  for (const scene of orderedScenes) {
    const summary = summaries.find(item => item.sceneId === scene.sceneId)!;
    const beats = sceneBeats.get(scene.sceneId) ?? [];
    if (scene.wordCount >= longSceneThreshold && summary.averageTension !== null &&
        summary.averageTension >= 7) {
      signals.push(makeSignal("long-scene-with-high-annotated-tension", [scene], beats,
        summary.averageTension));
    }
    for (let index = 0; index < beats.length; index += 1) {
      const peakBeat = beats[index];
      if (!peakBeat || peakBeat.tensionMovement !== "peak") continue;
      const subsequentRelease = beats.slice(index + 1).some(beat =>
        beat.tensionMovement === "release" && beat.chronologyOrder > peakBeat.chronologyOrder);
      if (!subsequentRelease) {
        signals.push(makeSignal("peak-without-subsequent-annotated-release",
          [scene], [peakBeat], peakBeat.tensionLevel));
      }
    }
  }
  const orderedSignals = signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    (a.sceneIds[0] ?? "").localeCompare(b.sceneIds[0] ?? "") ||
    (a.beatIds[0] ?? "").localeCompare(b.beatIds[0] ?? ""));
  return Object.freeze({
    indexedScenes: summaries.length,
    indexedBeats: totalBeats,
    excludedAmbiguousScenes,
    excludedAmbiguousBeats,
    overallAverageTension: totalTensionBeats
      ? Number((totalTension / totalTensionBeats).toFixed(4)) : null,
    sceneSummaries: Object.freeze(orderedSummaries),
    signals: Object.freeze(orderedSignals),
    limitations: Object.freeze([
      "Los límites de escena, recuentos de palabras, funciones, intensidad y movimientos de tensión son anotaciones de la fuente; no se infieren del texto.",
      "La escala de tensión 0..10 es una medida declarada por la fuente, no una escala psicológica ni universal entre géneros.",
      "La densidad de beats es descriptiva y no demuestra que una escena sea lenta, rápida, aburrida o innecesaria.",
      "Un cambio brusco de tensión puede ser deliberado y estilísticamente adecuado; la señal solicita revisión, no corrección.",
      "Un pico sin liberación anotada puede ser un cierre abierto, un cliffhanger o una extracción incompleta.",
      "La función narrativa y el género deben contextualizar cualquier evaluación editorial posterior; no se impone un patrón único.",
      "Las escenas y beats ambiguos se excluyen de las métricas evaluadas; la ausencia de anotaciones no prueba ausencia de tensión.",
      "El módulo no modifica el manuscrito y solo debe ejecutarse tras petición explícita del usuario."
    ])
  });
}
