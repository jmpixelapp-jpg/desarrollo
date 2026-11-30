import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_EXPOSITION_AUDIT_VERSION = "0.1.0" as const;
export const MAX_EXPOSITION_BLOCKS = 10_000;
export const MAX_EXPOSITION_TEXT_UNITS = 2_000_000;
export const DEFAULT_MIN_SCENE_WORDS = 100;
export const DEFAULT_NARRATIVE_DOMINANCE_RATIO = 0.85;
export const DEFAULT_DIALOGUE_DOMINANCE_RATIO = 0.85;

export type ExpositionBlockMode = "narration" | "dialogue";
export type ExpositionBlockStatus = "supported" | "ambiguous";

export interface ExpositionBlockInput {
  readonly blockId: string;
  readonly sceneId: string;
  readonly blockOrder: number;
  readonly mode: ExpositionBlockMode;
  readonly status: ExpositionBlockStatus;
  /** IDs de información normalizados por una fuente narrativa; nunca se infieren aquí. */
  readonly informationIds?: readonly string[];
  readonly evidence: TextEvidence;
}

export interface NarrativeExpositionAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly blocks: readonly ExpositionBlockInput[];
  readonly minSceneWords?: number;
  readonly narrativeDominanceRatio?: number;
  readonly dialogueDominanceRatio?: number;
}

export interface SceneDistribution {
  readonly sceneId: string;
  readonly totalWords: number;
  readonly narrationWords: number;
  readonly dialogueWords: number;
  readonly narrationRatio: number;
  readonly dialogueRatio: number;
  readonly blockCount: number;
}

export interface NarrativeExpositionSignal {
  readonly reason:
    | "information-repeated-across-narration-and-dialogue"
    | "narration-dominates-scene"
    | "dialogue-dominates-scene";
  readonly sceneId: string;
  readonly blockIds: readonly string[];
  readonly informationIds?: readonly string[];
  readonly metric?: number;
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativeExpositionAuditReport {
  readonly indexedBlocks: number;
  readonly indexedScenes: number;
  readonly excludedAmbiguousBlocks: number;
  readonly sceneDistributions: readonly SceneDistribution[];
  readonly signals: readonly NarrativeExpositionSignal[];
  readonly limitations: readonly string[];
}

const MODES: readonly ExpositionBlockMode[] = ["narration", "dialogue"];
const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu;

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function countWords(text: string): number {
  return text.match(WORD_PATTERN)?.length ?? 0;
}
function copyEvidence(value: TextEvidence): TextEvidence {
  return Object.freeze({ ...value });
}
function makeSignal(
  reason: NarrativeExpositionSignal["reason"],
  sceneId: string,
  blocks: readonly ExpositionBlockInput[],
  informationIds?: readonly string[],
  metric?: number
): NarrativeExpositionSignal {
  return Object.freeze({
    reason,
    sceneId,
    blockIds: Object.freeze(blocks.map(block => block.blockId)),
    ...(informationIds?.length ? { informationIds: Object.freeze([...informationIds].sort()) } : {}),
    ...(metric === undefined ? {} : { metric }),
    evidence: Object.freeze(blocks.map(block => copyEvidence(block.evidence)))
  });
}

/** Analiza bloques ya segmentados y clasificados; no realiza extracción narrativa ni altera el manuscrito. */
export function auditNarrativeExposition(
  input: NarrativeExpositionAuditInput
): NarrativeExpositionAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_EXPOSITION_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.blocks) || input.blocks.length > MAX_EXPOSITION_BLOCKS) {
    throw new RangeError("blocks debe contener hasta 10.000 bloques.");
  }

  const minSceneWords = input.minSceneWords ?? DEFAULT_MIN_SCENE_WORDS;
  const narrationRatio = input.narrativeDominanceRatio ?? DEFAULT_NARRATIVE_DOMINANCE_RATIO;
  const dialogueRatio = input.dialogueDominanceRatio ?? DEFAULT_DIALOGUE_DOMINANCE_RATIO;
  if (!Number.isSafeInteger(minSceneWords) || minSceneWords < 1 || minSceneWords > 100_000) {
    throw new RangeError("minSceneWords debe ser un entero entre 1 y 100.000.");
  }
  for (const [name, value] of [["narrativeDominanceRatio", narrationRatio],
    ["dialogueDominanceRatio", dialogueRatio]] as const) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0.5 || value > 1) {
      throw new RangeError(name + " debe ser un número mayor que 0.5 y hasta 1.");
    }
  }

  const ids = new Set<string>();
  const ranges = new Set<string>();
  const scenes = new Map<string, ExpositionBlockInput[]>();
  let excludedAmbiguousBlocks = 0;
  for (let index = 0; index < input.blocks.length; index += 1) {
    const block = input.blocks[index];
    if (!block || typeof block !== "object") throw new TypeError("blocks[" + index + "] debe ser un objeto.");
    requireId(block.blockId, "blockId");
    requireId(block.sceneId, "sceneId");
    if (!Number.isSafeInteger(block.blockOrder)) throw new TypeError("blockOrder debe ser un entero seguro.");
    if (!MODES.includes(block.mode)) throw new TypeError("mode no admitido.");
    if (block.status !== "supported" && block.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (block.informationIds !== undefined) {
      if (!Array.isArray(block.informationIds)) throw new TypeError("informationIds debe ser una lista.");
      const seenInformation = new Set<string>();
      for (const id of block.informationIds) {
        requireId(id, "informationId");
        if (seenInformation.has(id)) throw new RangeError("informationIds contiene IDs duplicados.");
        seenInformation.add(id);
      }
    }
    const ev = block.evidence;
    if (!ev || typeof ev !== "object" || ev.projectId !== snapshot.projectId ||
        ev.documentId !== snapshot.documentId || ev.revision !== snapshot.revision ||
        !Number.isSafeInteger(ev.start) || !Number.isSafeInteger(ev.end) ||
        ev.start < 0 || ev.end <= ev.start || ev.end > snapshot.text.length ||
        ev.excerpt !== snapshot.text.slice(ev.start, ev.end)) {
      throw new RangeError("La evidencia de blocks[" + index + "] no coincide con el snapshot.");
    }
    if (block.status === "ambiguous") {
      excludedAmbiguousBlocks += 1;
      continue;
    }
    if (ids.has(block.blockId)) throw new RangeError("blockId duplicado.");
    ids.add(block.blockId);
    const rangeKey = JSON.stringify([block.sceneId, ev.start, ev.end]);
    if (ranges.has(rangeKey)) throw new RangeError("Evidencia duplicada dentro de la misma escena.");
    ranges.add(rangeKey);
    const scene = scenes.get(block.sceneId) ?? [];
    scene.push(block);
    scenes.set(block.sceneId, scene);
  }

  const sceneDistributions: SceneDistribution[] = [];
  const signals: NarrativeExpositionSignal[] = [];
  for (const [sceneId, scene] of scenes) {
    scene.sort((a, b) => a.blockOrder - b.blockOrder || a.evidence.start - b.evidence.start ||
      a.blockId.localeCompare(b.blockId));
    let narrationWords = 0;
    let dialogueWords = 0;
    const information = new Map<string, { narration: ExpositionBlockInput[]; dialogue: ExpositionBlockInput[] }>();
    for (const block of scene) {
      const words = countWords(block.evidence.excerpt);
      if (block.mode === "narration") narrationWords += words;
      else dialogueWords += words;
      for (const informationId of block.informationIds ?? []) {
        const group = information.get(informationId) ?? { narration: [], dialogue: [] };
        group[block.mode].push(block);
        information.set(informationId, group);
      }
    }
    const totalWords = narrationWords + dialogueWords;
    const narrationShare = totalWords ? narrationWords / totalWords : 0;
    const dialogueShare = totalWords ? dialogueWords / totalWords : 0;
    sceneDistributions.push(Object.freeze({
      sceneId, totalWords, narrationWords, dialogueWords,
      narrationRatio: totalWords ? Number(narrationShare.toFixed(6)) : 0,
      dialogueRatio: totalWords ? Number(dialogueShare.toFixed(6)) : 0,
      blockCount: scene.length
    }));

    for (const [informationId, group] of information) {
      if (group.narration.length && group.dialogue.length) {
        const involved = [...new Map(
          [...group.narration, ...group.dialogue].map(block => [block.blockId, block])
        ).values()].sort((a, b) => a.blockOrder - b.blockOrder || a.evidence.start - b.evidence.start);
        signals.push(makeSignal(
          "information-repeated-across-narration-and-dialogue",
          sceneId, involved, [informationId]
        ));
      }
    }
    if (totalWords >= minSceneWords && narrationShare >= narrationRatio) {
      signals.push(makeSignal("narration-dominates-scene", sceneId, scene, undefined, narrationShare));
    }
    if (totalWords >= minSceneWords && dialogueShare >= dialogueRatio) {
      signals.push(makeSignal("dialogue-dominates-scene", sceneId, scene, undefined, dialogueShare));
    }
  }

  sceneDistributions.sort((a, b) => a.sceneId.localeCompare(b.sceneId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.sceneId.localeCompare(b.sceneId) || (a.blockIds[0] ?? "").localeCompare(b.blockIds[0] ?? ""));
  return Object.freeze({
    indexedBlocks: ids.size,
    indexedScenes: scenes.size,
    excludedAmbiguousBlocks,
    sceneDistributions: Object.freeze(sceneDistributions),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La segmentación en narración y diálogo y los IDs de información proceden de la fuente; este módulo no los extrae ni los interpreta.",
      "Una proporción alta de narración o diálogo es una métrica descriptiva, no un defecto literario ni una recomendación automática de reequilibrio.",
      "La misma información en narración y diálogo puede ser recapitulación, énfasis, perspectiva, ironía o una repetición deliberada.",
      "Los IDs solo permiten comparar información que la fuente ya ha identificado como equivalente; no se detectan paráfrasis ni redundancia semántica.",
      "La distribución se calcula sobre los bloques incluidos en cada escena; un lote parcial puede no representar la escena o documento completos.",
      "No mide calidad descriptiva, naturalidad, claridad, ritmo estético ni si falta contexto para comprender una conversación.",
      "El análisis no modifica el manuscrito y solo debe ejecutarse tras una solicitud explícita del usuario."
    ])
  });
}
