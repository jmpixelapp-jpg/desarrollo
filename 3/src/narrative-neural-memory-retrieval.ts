/**
 * COMPRENSIÓN-30 — cabeza neuronal de recuperación relacional condicionada por pregunta.
 *
 * Consume estados ocultos del RNN narrativo; aprende a puntuar hechos anteriores
 * candidatos mediante una transformación bilineal query×fact. No extrae hechos,
 * no resuelve entidades y no convierte fixtures sintéticos en evidencia lingüística.
 */
export const NARRATIVE_MEMORY_RETRIEVAL_VERSION = "1.2.0" as const;
export const NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS = 9 as const;
export const NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE =
  "query-conditioned-bilinear-fact-transition-retrieval-v12-candidate-conditioned-null-logit-calibrated-unanswerable-decision" as const;

export interface NarrativeMemoryRetrievalGroup {
  readonly queryId: string;
  readonly workId: string;
  readonly sourceId: string;
  /** Stable identity shared by translations/editions across source catalogs, when known. */
  readonly canonicalWorkId?: string;
  readonly language: string;
  readonly variant: string;
  /** Exact recurrent checkpoint identity shared by every query/fact vector in this group. */
  readonly encoderModelVersion: string;
  /** SHA-256 of the exact ordered source fragments and query used to encode this group. */
  readonly sourceSequenceHash?: string;
  readonly querySequenceIndex: number;
  /** Missing legacy values mean prefix-state; transition-delta is normalized (after-before)/2. */
  readonly candidateRepresentation?: "prefix-state" | "transition-delta";
  readonly queryState: readonly number[];
  /** False only when none of the preceding candidate facts answers the query. */
  readonly answerable?: boolean;
  readonly split: "train" | "calibration" | "test";
  readonly origin: "project-original" | "synthetic-test" | "external-corpus";
  readonly annotation: {
    readonly status: "human-adjudicated" | "weak-label" | "synthetic-fixture";
    readonly ruleId?: string;
    readonly queryEvidenceId: string;
    readonly reviewerReferences: readonly string[];
    readonly adjudicationId?: string;
  };
  readonly candidates: readonly {
    readonly factId: string;
    readonly evidenceId: string;
    readonly sequenceIndex: number;
    readonly factState: readonly number[];
    readonly answer: boolean;
  }[];
  /** Required for all external annotations; weak labels additionally require explicit allowWeakLabels. */
  readonly rightsVerified?: boolean;
  readonly rightsEvidenceUrl?: string;
}

export interface NarrativeMemoryRetrievalConfig {
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  readonly allowSyntheticTestData?: boolean;
  readonly allowWeakLabels?: boolean;
}

export interface NarrativeMemoryRetrievalArtifact {
  readonly format: "comprension30-memory-retrieval-model";
  readonly version: typeof NARRATIVE_MEMORY_RETRIEVAL_VERSION;
  readonly architecture: typeof NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE;
  readonly hiddenSize: number;
  readonly encoderModelVersion: string;
  readonly candidateRepresentation: "prefix-state" | "transition-delta";
  readonly temperature: number;
  /** Calibration-fitted null-decision threshold; absent only on uncalibrated legacy artifacts. */
  readonly noAnswerThreshold?: number;
  readonly trainingWorkHashes: readonly string[];
  /** SHA-256 identities reserved for calibration and excluded from test. */
  readonly calibrationWorkHashes: readonly string[];
  readonly weights: readonly (readonly number[])[];
  /** Learned query-conditioned embedding for nine logarithmic evidence-distance buckets. */
  readonly temporalDistanceWeights: readonly (readonly number[])[];
  /** Query-conditioned null-class vector for questions with no supported answer. */
  readonly noAnswerWeights: readonly number[];
  readonly training: {
    readonly queryGroups: number;
    readonly candidateFacts: number;
    readonly epochs: number;
    readonly initialLoss: number;
    readonly finalLoss: number;
    readonly originCounts: Readonly<Record<string, number>>;
    /** Weak supervision is explicitly non-gold and never production eligible. */
    readonly labelQuality?: "human-adjudicated" | "weak-label" | "synthetic-fixture";
    readonly productionEligible?: false;
  };
}

export interface NarrativeMemoryRetrievalStateGradient {
  readonly queryId: string;
  readonly loss: number;
  /** d(cross-entropy)/d(queryState), ready to seed recurrent BPTT. */
  readonly queryStateGradient: readonly number[];
  /** d(cross-entropy)/d(candidate.factState), keyed by the original factId. */
  readonly factStateGradients: readonly { readonly factId: string; readonly gradient: readonly number[] }[];
}
export interface NarrativeMemoryRetrievalResult {
  readonly queryId: string;
  readonly ranked: readonly { readonly factId: string; readonly probability: number }[];
  readonly selectedFactId: string | null;
  readonly confidence: number;
  readonly abstained: boolean;
  readonly noAnswer: boolean;
  readonly noAnswerProbability: number;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
/** SHA-256 over UTF-8 bytes; used only for privacy-safe work identity and split isolation. */
function sha256(value: string): string {
  const encoded: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    let point = value.codePointAt(i)!;
    if (point >= 0xd800 && point <= 0xdfff) point = 0xfffd;
    else if (point > 0xffff) i += 1;
    if (point <= 0x7f) encoded.push(point);
    else if (point <= 0x7ff) encoded.push(0xc0 | (point >>> 6), 0x80 | (point & 0x3f));
    else if (point <= 0xffff) encoded.push(0xe0 | (point >>> 12), 0x80 | ((point >>> 6) & 0x3f), 0x80 | (point & 0x3f));
    else encoded.push(0xf0 | (point >>> 18), 0x80 | ((point >>> 12) & 0x3f),
      0x80 | ((point >>> 6) & 0x3f), 0x80 | (point & 0x3f));
  }
  const bytes = Uint8Array.from(encoded);
  const bitLength = bytes.length * 8;
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);
  const constants = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  const state = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const words = new Uint32Array(64);
  const rotate = (x: number, n: number): number => (x >>> n) | (x << (32 - n));
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) words[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const x = words[i - 15]!, y = words[i - 2]!;
      const s0 = rotate(x, 7) ^ rotate(x, 18) ^ (x >>> 3);
      const s1 = rotate(y, 17) ^ rotate(y, 19) ^ (y >>> 10);
      words[i] = (words[i - 16]! + s0 + words[i - 7]! + s1) >>> 0;
    }
    let [a,b,c,d,e,f,g,h] = state;
    for (let i = 0; i < 64; i += 1) {
      const sum1 = rotate(e!, 6) ^ rotate(e!, 11) ^ rotate(e!, 25);
      const choice = (e! & f!) ^ (~e! & g!);
      const temp1 = (h! + sum1 + choice + constants[i]! + words[i]!) >>> 0;
      const sum0 = rotate(a!, 2) ^ rotate(a!, 13) ^ rotate(a!, 22);
      const majority = (a! & b!) ^ (a! & c!) ^ (b! & c!);
      const temp2 = (sum0 + majority) >>> 0;
      h = g; g = f; f = e; e = (d! + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    state[0] = (state[0]! + a!) >>> 0; state[1] = (state[1]! + b!) >>> 0;
    state[2] = (state[2]! + c!) >>> 0; state[3] = (state[3]! + d!) >>> 0;
    state[4] = (state[4]! + e!) >>> 0; state[5] = (state[5]! + f!) >>> 0;
    state[6] = (state[6]! + g!) >>> 0; state[7] = (state[7]! + h!) >>> 0;
  }
  return state.map(word => word.toString(16).padStart(8, "0")).join("");
}
export interface NarrativeMemorySourceSequenceFragmentIdentity {
  readonly fragmentId: string;
  readonly text: string;
  readonly sequenceIndex: number;
  readonly candidate?: boolean;
  readonly evidenceId?: string;
  readonly answer?: boolean;
}
/** Fingerprints the exact ordered text sequence that generated retrieval states. */
export function hashNarrativeMemorySourceSequence(input: {
  readonly sourceId: string;
  readonly workId: string;
  readonly canonicalWorkId?: string;
  readonly language: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly querySequenceIndex: number;
  readonly queryText: string;
  readonly queryEvidenceId: string;
  readonly precedingFragments: readonly NarrativeMemorySourceSequenceFragmentIdentity[];
}): string {
  invariant(input&&[input.sourceId,input.workId,input.language,input.variant,input.continuityId,
    input.queryText,input.queryEvidenceId].every(value=>typeof value==="string"&&value.length>0&&value.trim()===value),
    "Identidad incompleta para huella de secuencia fuente.");
  invariant(input.canonicalWorkId===undefined||
    (typeof input.canonicalWorkId==="string"&&input.canonicalWorkId.length>0&&input.canonicalWorkId.trim()===input.canonicalWorkId),
    "canonicalWorkId inválido para huella de secuencia fuente.");
  invariant(Number.isSafeInteger(input.querySequenceIndex)&&input.querySequenceIndex>0&&
    Array.isArray(input.precedingFragments)&&input.precedingFragments.length>0,
    "Índice o fragmentos inválidos para huella de secuencia fuente.");
  let previous=-1;
  const fragments=input.precedingFragments.map(fragment=>{
    invariant(fragment&&typeof fragment.fragmentId==="string"&&fragment.fragmentId.length>0&&
      fragment.fragmentId.trim()===fragment.fragmentId&&typeof fragment.text==="string"&&
      fragment.text.trim().length>0&&Number.isSafeInteger(fragment.sequenceIndex)&&
      fragment.sequenceIndex>previous&&fragment.sequenceIndex<input.querySequenceIndex,
      "Fragmento inválido o fuera de orden para huella de secuencia fuente.");
    previous=fragment.sequenceIndex;
    const candidate=fragment.candidate===true;
    invariant(candidate
      ?typeof fragment.evidenceId==="string"&&fragment.evidenceId.length>0&&
        fragment.evidenceId.trim()===fragment.evidenceId&&typeof fragment.answer==="boolean"
      :fragment.evidenceId===undefined&&fragment.answer===undefined,
      "Metadatos de candidato inconsistentes en huella de secuencia fuente.");
    return {fragmentId:fragment.fragmentId,text:fragment.text,sequenceIndex:fragment.sequenceIndex,candidate,
      ...(candidate?{evidenceId:fragment.evidenceId!,answer:fragment.answer!}:{})};
  });
  return sha256("comprension30-source-sequence-v1\u0000"+JSON.stringify({
    sourceId:input.sourceId,workId:input.workId,canonicalWorkId:input.canonicalWorkId??null,
    language:input.language,variant:input.variant,continuityId:input.continuityId,
    querySequenceIndex:input.querySequenceIndex,queryText:input.queryText,
    queryEvidenceId:input.queryEvidenceId,precedingFragments:fragments
  }));
}
/** Collision-resistant, deterministic identity hash shared by narrative subsystems. */
export function hashNarrativeNeuralIdentity(value:string):string {
  invariant(typeof value==="string","La identidad a hashear debe ser texto.");
  return sha256(value);
}
function workIdentities(group: Pick<NarrativeMemoryRetrievalGroup, "sourceId" | "workId" | "canonicalWorkId">): readonly string[] {
  // Always retain the source-scoped identity and, when explicitly curated,
  // add the cross-catalog identity as an alias. Keeping both catches mixed
  // metadata where one split has canonicalWorkId and another omits it.
  const identities=["source-work\u0000"+group.sourceId+"\u0000"+group.workId];
  if(group.canonicalWorkId!==undefined)identities.push("canonical-work\u0000"+group.canonicalWorkId);
  return identities;
}
function random(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
}
function softmax(values: readonly number[]): number[] {
  const max = Math.max(...values);
  const exps = values.map(value => Math.exp(Math.max(-40, Math.min(40, value - max))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map(value => value / sum);
}
function representationOf(group: NarrativeMemoryRetrievalGroup): "prefix-state" | "transition-delta" {
  const representation = group.candidateRepresentation ?? "prefix-state";
  invariant(representation === "prefix-state" || representation === "transition-delta", "Representación de candidato inválida.");
  return representation;
}
function validateGroup(group: NarrativeMemoryRetrievalGroup, hiddenSize: number, split: "train" | "calibration" | "test",
  allowSynthetic: boolean, allowWeakLabels = false): void {
  invariant(group && typeof group === "object", "Grupo de recuperación inválido.");
  for (const [value, name] of [[group.queryId, "queryId"], [group.workId, "workId"], [group.sourceId, "sourceId"],
    [group.language, "language"], [group.variant, "variant"], [group.encoderModelVersion, "encoderModelVersion"]] as const) {
    invariant(typeof value === "string" && value.length > 0 && value.trim() === value, name + " no canónico.");
  }
  invariant(group.canonicalWorkId === undefined ||
    (typeof group.canonicalWorkId === "string" && group.canonicalWorkId.length > 0 &&
      group.canonicalWorkId.trim() === group.canonicalWorkId),
    "canonicalWorkId debe ser una identidad canónica no vacía cuando se proporciona.");
  invariant(group.split === split, "Partición incorrecta para el grupo de recuperación.");
  representationOf(group);
  invariant(group.sourceSequenceHash===undefined||
    (typeof group.sourceSequenceHash==="string"&&/^[0-9a-f]{64}$/u.test(group.sourceSequenceHash)),
    "Huella de secuencia fuente inválida.");
  invariant(group.origin === "project-original" ||
    (group.origin === "external-corpus" && group.rightsVerified === true &&
      typeof group.rightsEvidenceUrl === "string" && group.rightsEvidenceUrl.startsWith("https://")) ||
    (allowSynthetic && group.origin === "synthetic-test"),
    "Origen no admitido; corpus externo requiere derechos verificados y evidencia HTTPS, y fixtures sintéticos requieren autorización explícita.");
  invariant(group.annotation && typeof group.annotation.queryEvidenceId === "string" &&
    group.annotation.queryEvidenceId.trim() === group.annotation.queryEvidenceId &&
    group.annotation.queryEvidenceId.length > 0 && Array.isArray(group.annotation.reviewerReferences),
    "Falta la trazabilidad de evidencia y anotación de la pregunta.");
  if (group.origin === "synthetic-test") {
    invariant(group.annotation.status === "synthetic-fixture" && group.annotation.reviewerReferences.length === 0 &&
      group.annotation.adjudicationId===undefined&&group.annotation.ruleId===undefined,
      "Un fixture sintético no puede presentarse como anotación humana o débil.");
  } else if(group.annotation.status==="weak-label"){
    invariant(allowWeakLabels&&
      (group.origin==="external-corpus"||
        (group.origin==="project-original"&&group.rightsVerified===true&&
          group.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"))&&
      typeof group.annotation.ruleId==="string"&&group.annotation.ruleId.length>0&&
      group.annotation.ruleId.trim()===group.annotation.ruleId&&
      group.annotation.reviewerReferences.length===0&&group.annotation.adjudicationId===undefined,
      "Las etiquetas débiles requieren opt-in explícito, origen externo con derechos o colección original interna verificada, y regla trazable; nunca se presentan como gold.");
  } else {
    invariant(group.annotation.status === "human-adjudicated" &&
      group.annotation.reviewerReferences.length >= 2 &&
      group.annotation.reviewerReferences.every((value: string) => typeof value === "string" && value.trim() === value && value.length > 0) &&
      new Set(group.annotation.reviewerReferences).size === group.annotation.reviewerReferences.length &&
      typeof group.annotation.adjudicationId === "string" && group.annotation.adjudicationId.trim() === group.annotation.adjudicationId &&
      group.annotation.adjudicationId.length > 0,
      "Los grupos originales requieren dos revisiones humanas independientes y adjudicación registrada.");
  }
  invariant(Number.isSafeInteger(group.querySequenceIndex) && group.querySequenceIndex > 0,
    "La pregunta debe tener un índice de secuencia posterior a los hechos candidatos.");
  invariant(Array.isArray(group.queryState) && group.queryState.length === hiddenSize &&
    group.queryState.every((value: number) => Number.isFinite(value) && Math.abs(value) <= 1),
    "Estado oculto de pregunta inválido.");
  invariant(Array.isArray(group.candidates) && group.candidates.length >= 2,
    "Cada pregunta necesita al menos dos hechos candidatos, incluido un distractor.");
  const ids = new Set<string>();
  const evidenceIds = new Set<string>();
  let answers = 0;
  for (const candidate of group.candidates) {
    invariant(candidate && typeof candidate.factId === "string" && candidate.factId.length > 0 &&
      candidate.factId.trim() === candidate.factId && typeof candidate.evidenceId === "string" &&
      candidate.evidenceId.length > 0 && candidate.evidenceId.trim() === candidate.evidenceId &&
      !ids.has(candidate.factId) && !evidenceIds.has(candidate.evidenceId) &&
      candidate.evidenceId !== group.annotation.queryEvidenceId,
      "ID de hecho/evidencia candidato vacío, no canónico, duplicado o solapado con la evidencia de pregunta.");
    ids.add(candidate.factId);
    evidenceIds.add(candidate.evidenceId);
    invariant(Number.isSafeInteger(candidate.sequenceIndex) && candidate.sequenceIndex >= 0 &&
      candidate.sequenceIndex < group.querySequenceIndex,
      "Un hecho candidato no precede a la pregunta; no se permite recuperar información futura.");
    invariant(Array.isArray(candidate.factState) && candidate.factState.length === hiddenSize &&
      candidate.factState.every((value: number) => Number.isFinite(value) && Math.abs(value) <= 1),
      "Estado oculto de hecho inválido.");
    if (candidate.answer) answers += 1;
  }
  invariant(group.answerable===undefined||typeof group.answerable==="boolean", "answerable debe ser booleano cuando se proporciona.");
  invariant(group.answerable===false?answers===0:answers===1,
    group.answerable===false?"Una pregunta no contestable no puede marcar hechos gold.":"Cada pregunta contestable debe tener exactamente un hecho gold.");
}
function temporalDistanceBucket(group: NarrativeMemoryRetrievalGroup,
  candidate: NarrativeMemoryRetrievalGroup["candidates"][number]): number {
  const gap = group.querySequenceIndex - candidate.sequenceIndex;
  invariant(Number.isSafeInteger(gap) && gap > 0, "Distancia de evidencia temporal inválida.");
  return Math.min(NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS - 1, Math.ceil(Math.log2(gap)));
}
function logits(group: NarrativeMemoryRetrievalGroup, weights: readonly (readonly number[])[],
  temporalDistanceWeights: readonly (readonly number[])[]): number[] {
  const dimension = weights.length;
  const scale = 1 / Math.sqrt(dimension);
  return group.candidates.map(candidate => {
    let score = 0;
    for (let i = 0; i < dimension; i += 1) {
      for (let j = 0; j < dimension; j += 1) {
        score += group.queryState[i]! * weights[i]![j]! * candidate.factState[j]!;
      }
      score += group.queryState[i]! * temporalDistanceWeights[temporalDistanceBucket(group,candidate)]![i]!;
    }
    return score * scale;
  });
}
export function calculateNarrativeMemoryNoAnswerLogit(
  queryState:readonly number[],
  noAnswerWeights:readonly number[],
  candidateLogits:readonly number[]
):number{
  invariant(queryState.length===noAnswerWeights.length&&queryState.length>=2&&
    candidateLogits.length>=2&&[...queryState,...noAnswerWeights,...candidateLogits].every(Number.isFinite),
    "La clase nula requiere estados y logits finitos y dimensionalmente compatibles.");
  const queryBias=queryState.reduce((score,value,index)=>score+value*noAnswerWeights[index]!,0);
  return queryBias-Math.max(...candidateLogits);
}
function noAnswerLogit(group: NarrativeMemoryRetrievalGroup, weights: readonly number[],
  candidateLogits:readonly number[]): number {
  return calculateNarrativeMemoryNoAnswerLogit(group.queryState,weights,candidateLogits);
}
function allLogits(group: NarrativeMemoryRetrievalGroup, weights: readonly (readonly number[])[],
  temporalDistanceWeights: readonly (readonly number[])[], noAnswerWeights: readonly number[]): number[] {
  const candidateLogits=logits(group,weights,temporalDistanceWeights);
  return [...candidateLogits,noAnswerLogit(group,noAnswerWeights,candidateLogits)];
}
function targetIndex(group: NarrativeMemoryRetrievalGroup): number {
  return group.answerable===false?group.candidates.length:
    group.candidates.findIndex(candidate=>candidate.answer);
}
function lossFor(groups: readonly NarrativeMemoryRetrievalGroup[], weights: readonly (readonly number[])[],
  temporalDistanceWeights: readonly (readonly number[])[], noAnswerWeights: readonly number[]): number {
  let loss = 0;
  for (const group of groups) {
    const probabilities = softmax(allLogits(group,weights,temporalDistanceWeights,noAnswerWeights));
    loss -= Math.log(Math.max(probabilities[targetIndex(group)]!,1e-12));
  }
  return loss / groups.length;
}

/** Fits scalar temperature on calibration works only; ranking is unchanged. */
function calibrationNll(groups: readonly NarrativeMemoryRetrievalGroup[],
  weights: readonly (readonly number[])[], temporalDistanceWeights: readonly (readonly number[])[],
  noAnswerWeights: readonly number[], temperature: number): number {
  let total = 0;
  for (const group of groups) {
    const probabilities = softmax(allLogits(group,weights,temporalDistanceWeights,noAnswerWeights).map(value => value / temperature));
    const target = targetIndex(group);
    total -= Math.log(Math.max(probabilities[target]!, 1e-12));
  }
  return total / groups.length;
}
function fitCalibrationTemperature(groups: readonly NarrativeMemoryRetrievalGroup[],
  weights: readonly (readonly number[])[], temporalDistanceWeights: readonly (readonly number[])[],
  noAnswerWeights: readonly number[]): number {
  // Golden-section search in log-space gives a deterministic bounded optimum.
  let low = Math.log(0.05), high = Math.log(20);
  const ratio = (Math.sqrt(5) - 1) / 2;
  let x1 = high - ratio * (high - low), x2 = low + ratio * (high - low);
  let f1 = calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, Math.exp(x1));
  let f2 = calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, Math.exp(x2));
  for (let iteration = 0; iteration < 72; iteration += 1) {
    if (f1 <= f2) {
      high = x2; x2 = x1; f2 = f1;
      x1 = high - ratio * (high - low);
      f1 = calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, Math.exp(x1));
    } else {
      low = x1; x1 = x2; f1 = f2;
      x2 = low + ratio * (high - low);
      f2 = calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, Math.exp(x2));
    }
  }
  const candidates = [0.05, 1, 20, Math.exp((low + high) / 2)];
  return candidates.reduce((best, value) =>
    calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, value) < calibrationNll(groups, weights, temporalDistanceWeights, noAnswerWeights, best) ? value : best, candidates[0]!);
}


function fitNoAnswerDecisionThreshold(
  groups:readonly NarrativeMemoryRetrievalGroup[],
  weights:readonly (readonly number[])[],
  temporalDistanceWeights:readonly (readonly number[])[],
  noAnswerWeights:readonly number[],
  temperature:number
):number{
  const rows=groups.map(group=>{
    const probabilities=softmax(allLogits(group,weights,temporalDistanceWeights,noAnswerWeights)
      .map(value=>value/temperature));
    return {score:probabilities[group.candidates.length]!,answerable:group.answerable!==false};
  });
  const answerableCount=rows.filter(row=>row.answerable).length;
  const unanswerableCount=rows.length-answerableCount;
  if(answerableCount===0||unanswerableCount===0)return 0.5;
  const unique=[...new Set(rows.map(row=>row.score))].sort((a,b)=>a-b);
  const thresholds=new Set<number>([0,0.5,1]);
  for(const score of unique){
    thresholds.add(score);
    thresholds.add(Math.min(1,score+1e-7));
  }
  for(let index=1;index<unique.length;index++){
    thresholds.add((unique[index-1]!+unique[index]!)/2);
  }
  let bestThreshold=0.5,bestBalancedAccuracy=-1;
  for(const threshold of thresholds){
    let trueNegative=0,truePositive=0;
    for(const row of rows){
      const predictedNoAnswer=row.score>=threshold;
      if(row.answerable&&!predictedNoAnswer)trueNegative+=1;
      if(!row.answerable&&predictedNoAnswer)truePositive+=1;
    }
    const balancedAccuracy=(trueNegative/answerableCount+truePositive/unanswerableCount)/2;
    if(balancedAccuracy>bestBalancedAccuracy+1e-12||
      (Math.abs(balancedAccuracy-bestBalancedAccuracy)<=1e-12&&
        (Math.abs(threshold-0.5)<Math.abs(bestThreshold-0.5)-1e-12||
          (Math.abs(Math.abs(threshold-0.5)-Math.abs(bestThreshold-0.5))<=1e-12&&threshold>bestThreshold)))){
      bestBalancedAccuracy=balancedAccuracy;
      bestThreshold=threshold;
    }
  }
  return bestThreshold;
}
export class NarrativeMemoryRetrievalEngine {
  readonly #artifact: NarrativeMemoryRetrievalArtifact;
  private constructor(artifact: NarrativeMemoryRetrievalArtifact) { this.#artifact = Object.freeze(artifact); }

  static train(groups: readonly NarrativeMemoryRetrievalGroup[], config: NarrativeMemoryRetrievalConfig = {}):
    NarrativeMemoryRetrievalEngine {
    invariant(Array.isArray(groups) && groups.length >= 8 && groups.length <= 50000,
      "Se requieren entre 8 y 50.000 preguntas de entrenamiento.");
    const hiddenSize = config.hiddenSize ?? groups[0]?.queryState.length ?? 0;
    const epochs = config.epochs ?? 80;
    const learningRate = config.learningRate ?? 0.03;
    const seed = config.seed ?? 301212;
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize >= 2 && hiddenSize <= 256,
      "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(epochs) && epochs >= 1 && epochs <= 1000, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 1, "learningRate fuera de rango.");
    const ids = new Set<string>(), works = new Set<string>(), origins: Record<string, number> = {};
    const annotationStatuses=new Set<string>();
    let encoderModelVersion: string | undefined;
    let candidateRepresentation: "prefix-state" | "transition-delta" | undefined;
    for (const group of groups) {
      validateGroup(group, hiddenSize, "train", config.allowSyntheticTestData === true,config.allowWeakLabels===true);
      annotationStatuses.add(group.annotation.status);
      invariant(!ids.has(group.queryId), "queryId de entrenamiento duplicado.");
      ids.add(group.queryId); for(const identity of workIdentities(group))works.add(identity); origins[group.origin] = (origins[group.origin] ?? 0) + 1;
      invariant(encoderModelVersion === undefined || encoderModelVersion === group.encoderModelVersion,
        "No se pueden mezclar estados ocultos de checkpoints recurrentes distintos.");
      encoderModelVersion = group.encoderModelVersion;
      const currentRepresentation = representationOf(group);
      invariant(candidateRepresentation === undefined || candidateRepresentation === currentRepresentation,
        "No se pueden mezclar representaciones prefix-state y transition-delta en el mismo entrenamiento.");
      candidateRepresentation = currentRepresentation;
    }
    invariant(annotationStatuses.size===1,"No se pueden mezclar supervisión humana, débil y fixtures en una misma cabeza de recuperación.");
    const labelQuality=annotationStatuses.values().next().value as "human-adjudicated"|"weak-label"|"synthetic-fixture";
    const rng = random(seed);
    const weights = Array.from({ length: hiddenSize }, (_, i) =>
      Array.from({ length: hiddenSize }, (_, j) => (i === j ? 0.05 : 0) + (rng() * 2 - 1) * 0.01));
    const temporalDistanceWeights = Array.from(
      {length:NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS},
      () => new Array<number>(hiddenSize).fill(0)
    );
    const noAnswerWeights = new Array<number>(hiddenSize).fill(0);
    const initialLoss = lossFor(groups, weights, temporalDistanceWeights, noAnswerWeights);
    for (let epoch = 0; epoch < epochs; epoch += 1) {
      const gradient = Array.from({ length: hiddenSize }, () => new Array<number>(hiddenSize).fill(0));
      const temporalDistanceGradient = Array.from(
        {length:NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS},
        () => new Array<number>(hiddenSize).fill(0)
      );
      const noAnswerGradient = new Array<number>(hiddenSize).fill(0);
      for (const group of groups) {
        const candidateLogits=logits(group,weights,temporalDistanceWeights);
        const bestCandidateIndex=candidateLogits.reduce((best,value,index)=>
          value>candidateLogits[best]!?index:best,0);
        const probabilities=softmax([...candidateLogits,noAnswerLogit(group,noAnswerWeights,candidateLogits)]);
        const nullDelta=probabilities[group.candidates.length]!-(group.answerable===false?1:0);
        const scale = 1 / Math.sqrt(hiddenSize);
        for (let candidateIndex = 0; candidateIndex < group.candidates.length; candidateIndex += 1) {
          const candidate = group.candidates[candidateIndex]!;
          const delta = probabilities[candidateIndex]! - (candidate.answer ? 1 : 0) -
            (candidateIndex===bestCandidateIndex?nullDelta:0);
          const distanceBucket = temporalDistanceBucket(group,candidate);
          for (let i = 0; i < hiddenSize; i += 1) {
            temporalDistanceGradient[distanceBucket]![i] =
              temporalDistanceGradient[distanceBucket]![i]! + delta * scale * group.queryState[i]!;
            for (let j = 0; j < hiddenSize; j += 1) {
              gradient[i]![j] = gradient[i]![j]! +
                delta * scale * group.queryState[i]! * candidate.factState[j]!;
            }
          }
        }
        for(let i=0;i<hiddenSize;i+=1)noAnswerGradient[i]=noAnswerGradient[i]!+nullDelta*group.queryState[i]!;
      }
      const step = learningRate / groups.length;
      for (let i = 0; i < hiddenSize; i += 1) {
        for (let j = 0; j < hiddenSize; j += 1) weights[i]![j] = weights[i]![j]! - step * gradient[i]![j]!;
        noAnswerWeights[i]=noAnswerWeights[i]!-step*noAnswerGradient[i]!;
      }
      for(let bucket=0;bucket<NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS;bucket+=1){
        for(let i=0;i<hiddenSize;i+=1){
          temporalDistanceWeights[bucket]![i]=temporalDistanceWeights[bucket]![i]!-step*temporalDistanceGradient[bucket]![i]!;
        }
      }
    }
    const finalLoss = lossFor(groups, weights, temporalDistanceWeights, noAnswerWeights);
    invariant(Number.isFinite(finalLoss) && finalLoss < initialLoss,
      "La cabeza de recuperación no redujo la pérdida de entrenamiento; se rechaza el artefacto.");
    return new NarrativeMemoryRetrievalEngine({
      format: "comprension30-memory-retrieval-model", version: NARRATIVE_MEMORY_RETRIEVAL_VERSION,
      architecture: NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE, hiddenSize, encoderModelVersion: encoderModelVersion!,
      candidateRepresentation: candidateRepresentation!, temperature: 1,
      temporalDistanceWeights, noAnswerWeights, trainingWorkHashes: [...works].map(sha256).sort(), calibrationWorkHashes: [], weights,
      training: Object.freeze({ queryGroups: groups.length,
        candidateFacts: groups.reduce((sum, group) => sum + group.candidates.length, 0),
        epochs, initialLoss, finalLoss, originCounts: Object.freeze(origins),labelQuality,productionEligible:false })
    });
  }

  static fromArtifact(artifact: NarrativeMemoryRetrievalArtifact): NarrativeMemoryRetrievalEngine {
    invariant(artifact?.format === "comprension30-memory-retrieval-model" &&
      artifact.version === NARRATIVE_MEMORY_RETRIEVAL_VERSION &&
      artifact.architecture === NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE,
      "Artefacto de recuperación incompatible.");
    invariant(artifact.training?.labelQuality===undefined||
      ["human-adjudicated","weak-label","synthetic-fixture"].includes(artifact.training.labelQuality),
      "Calidad de supervisión del artefacto inválida.");
    invariant((artifact.candidateRepresentation === "prefix-state" || artifact.candidateRepresentation === "transition-delta") &&
      typeof artifact.encoderModelVersion === "string" && artifact.encoderModelVersion.length > 0 &&
      artifact.encoderModelVersion.trim() === artifact.encoderModelVersion &&
      Number.isSafeInteger(artifact.hiddenSize) && artifact.hiddenSize >= 2 && artifact.hiddenSize <= 256 &&
      Number.isFinite(artifact.temperature) && artifact.temperature > 0 && artifact.temperature <= 100 &&
      (artifact.noAnswerThreshold===undefined||
        (Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1)),
      "Dimensiones o temperatura del artefacto inválidas.");
    invariant(Array.isArray(artifact.weights) && artifact.weights.length === artifact.hiddenSize &&
      artifact.weights.every(row => Array.isArray(row) && row.length === artifact.hiddenSize &&
        row.every(value => Number.isFinite(value) && Math.abs(value) <= 100)) &&
      Array.isArray(artifact.noAnswerWeights)&&artifact.noAnswerWeights.length===artifact.hiddenSize&&
      artifact.noAnswerWeights.every(value=>Number.isFinite(value)&&Math.abs(value)<=100) &&
      Array.isArray(artifact.temporalDistanceWeights) &&
      artifact.temporalDistanceWeights.length===NARRATIVE_MEMORY_RETRIEVAL_TEMPORAL_DISTANCE_BUCKETS &&
      artifact.temporalDistanceWeights.every(row=>Array.isArray(row)&&row.length===artifact.hiddenSize&&
        row.every(value=>Number.isFinite(value)&&Math.abs(value)<=100)),
      "Matriz bilineal inválida.");
    invariant(Array.isArray(artifact.trainingWorkHashes) &&
      artifact.trainingWorkHashes.every(value => /^[0-9a-f]{64}$/u.test(value)) &&
      new Set(artifact.trainingWorkHashes).size === artifact.trainingWorkHashes.length,
      "Hashes de obras de entrenamiento inválidos.");
    invariant(Array.isArray(artifact.calibrationWorkHashes) &&
      artifact.calibrationWorkHashes.every(value => /^[0-9a-f]{64}$/u.test(value)) &&
      new Set(artifact.calibrationWorkHashes).size === artifact.calibrationWorkHashes.length &&
      artifact.calibrationWorkHashes.every(value => !artifact.trainingWorkHashes.includes(value)),
      "Hashes de obras de calibración inválidos o solapados con entrenamiento.");
    return new NarrativeMemoryRetrievalEngine(artifact);
  }

  /** Fits temperature and null-decision threshold on held-out works, then registers that immutable calibration set. */
  withCalibrationWorks(groups: readonly NarrativeMemoryRetrievalGroup[]): NarrativeMemoryRetrievalEngine {
    invariant(this.#artifact.calibrationWorkHashes.length === 0,
      "El conjunto de calibración ya está fijado y no puede sustituirse.");
    invariant(Array.isArray(groups) && groups.length > 0, "El conjunto de calibración no puede estar vacío.");
    const trainingWorks = new Set(this.#artifact.trainingWorkHashes);
    const calibrationWorks = new Set<string>();
    const queryIds = new Set<string>();
    for (const group of groups) {
      validateGroup(group, this.#artifact.hiddenSize, "calibration", group.origin === "synthetic-test",this.#artifact.training.labelQuality==="weak-label");
      invariant(!this.#artifact.training.labelQuality||group.annotation.status===this.#artifact.training.labelQuality,
        "Calibración no coincide con la calidad de supervisión del entrenamiento.");
      invariant(group.encoderModelVersion === this.#artifact.encoderModelVersion,
        "Calibración y entrenamiento deben usar el mismo checkpoint recurrente.");
      invariant(representationOf(group) === this.#artifact.candidateRepresentation,
        "Calibración y entrenamiento deben usar la misma representación de candidatos.");
      const identities=workIdentities(group).map(sha256);
      invariant(identities.every(identity=>!trainingWorks.has(identity)),
        "Fuga de obra entre entrenamiento y calibración.");
      invariant(!queryIds.has(group.queryId), "queryId de calibración duplicado.");
      queryIds.add(group.queryId);
      for(const identity of identities)calibrationWorks.add(identity);
    }
    const temperature = fitCalibrationTemperature(groups, this.#artifact.weights,this.#artifact.temporalDistanceWeights,this.#artifact.noAnswerWeights);
    const noAnswerThreshold=fitNoAnswerDecisionThreshold(groups,this.#artifact.weights,
      this.#artifact.temporalDistanceWeights,this.#artifact.noAnswerWeights,temperature);
    return new NarrativeMemoryRetrievalEngine({
      ...this.#artifact,
      temperature,
      noAnswerThreshold,
      calibrationWorkHashes: [...calibrationWorks].sort()
    });
  }

  retrieve(group: NarrativeMemoryRetrievalGroup, minimumConfidence = 0): NarrativeMemoryRetrievalResult {
    validateGroup(group, this.#artifact.hiddenSize, group.split, group.origin === "synthetic-test",this.#artifact.training.labelQuality==="weak-label");
    invariant(!this.#artifact.training.labelQuality||group.annotation.status===this.#artifact.training.labelQuality,
      "Consulta no coincide con la calidad de supervisión del modelo.");
    invariant(representationOf(group) === this.#artifact.candidateRepresentation,
      "La representación de candidatos no coincide con la cabeza de recuperación entrenada.");
    invariant(group.encoderModelVersion === this.#artifact.encoderModelVersion,
      "Los estados de pregunta/hecho no pertenecen al checkpoint recurrente entrenado por esta cabeza.");
    const identities=workIdentities(group).map(sha256);
    if (group.split === "test") {
      invariant(identities.every(identity=>!this.#artifact.trainingWorkHashes.includes(identity)),
        "Fuga de obra entre entrenamiento y test.");
      invariant(identities.every(identity=>!this.#artifact.calibrationWorkHashes.includes(identity)),
        "Fuga de obra entre calibración y test.");
    }
    if (group.split === "calibration" && this.#artifact.calibrationWorkHashes.length > 0) {
      invariant(identities.every(identity=>this.#artifact.calibrationWorkHashes.includes(identity)),
        "La obra no pertenece al conjunto de calibración registrado.");
    }
    invariant(Number.isFinite(minimumConfidence) && minimumConfidence >= 0 && minimumConfidence <= 1,
      "minimumConfidence fuera de rango.");
    const probabilities = softmax(allLogits(group,this.#artifact.weights,this.#artifact.temporalDistanceWeights,this.#artifact.noAnswerWeights).map(value => value / this.#artifact.temperature));
    const noAnswerProbability=probabilities[group.candidates.length]!;
    const ranked = group.candidates.map((candidate, index) => ({
      factId: candidate.factId, probability: probabilities[index]!
    })).sort((a, b) => b.probability - a.probability || (a.factId < b.factId ? -1 : a.factId > b.factId ? 1 : 0));
    const best = ranked[0]!;
    const confidence=Math.max(best.probability,noAnswerProbability);
    const noAnswerCandidate=this.#artifact.noAnswerThreshold===undefined
      ?noAnswerProbability>=best.probability
      :noAnswerProbability>=this.#artifact.noAnswerThreshold;
    const abstained = confidence <= minimumConfidence;
    const noAnswer=noAnswerCandidate&&!abstained;
    return Object.freeze({ queryId: group.queryId, ranked: Object.freeze(ranked),
      selectedFactId: noAnswer||abstained ? null : best.factId, confidence, abstained, noAnswer, noAnswerProbability });
  }

  evaluate(groups: readonly NarrativeMemoryRetrievalGroup[], split: "calibration" | "test" = "test",
    minimumConfidence = 0): Readonly<{ queries: number; correct: number; accuracy: number;
      acceptedCorrect: number; selectiveAccuracy: number; decisionAccuracy: number; meanReciprocalRank: number;
      recallAtK: Readonly<Record<string, number>>; negativeLogLikelihood: number; brierScore: number;
      expectedCalibrationError: number; abstained: number; coverage: number;
      answerableQueries:number; unanswerableQueries:number; noAnswerPredicted:number; noAnswerAccepted:number; noAnswerCorrect:number; noAnswerPrecision:number; noAnswerRecall:number; labelQuality:"human-adjudicated"|"weak-label"|"synthetic-fixture"|"legacy-unknown"; goldEvaluation:boolean; productionEligible:false }> {
    invariant(Array.isArray(groups) && groups.length > 0, "Evaluación de recuperación vacía.");
    const trainWorks = new Set(this.#artifact.trainingWorkHashes);
    const calibrationWorks = new Set(this.#artifact.calibrationWorkHashes), queryIds = new Set<string>();
    if (split === "test") invariant(calibrationWorks.size > 0,
      "Debe registrar las obras de calibración antes de evaluar el conjunto test.");
    let top1Correct = 0, acceptedCorrect = 0, covered = 0, reciprocalRank = 0, reciprocalRankCount=0, abstained = 0, negativeLogLikelihood = 0, brierScore = 0;
    let answerableQueries=0,unanswerableQueries=0,noAnswerCorrect=0,noAnswerPredicted=0,noAnswerAccepted=0;
    const confidenceBins = Array.from({length: 10}, () => ({count: 0, confidence: 0, accuracy: 0}));
    const recall: Record<string, number> = { "1": 0, "3": 0, "5": 0 };
    for (const group of groups) {
      validateGroup(group, this.#artifact.hiddenSize, split, group.origin === "synthetic-test",this.#artifact.training.labelQuality==="weak-label");
      invariant(!this.#artifact.training.labelQuality||group.annotation.status===this.#artifact.training.labelQuality,
        "Evaluación no coincide con la calidad de supervisión del modelo.");
      const identities=workIdentities(group).map(sha256);
      invariant(identities.every(identity=>!trainWorks.has(identity)),
        "Fuga de obra entre entrenamiento y evaluación.");
      if (split === "test") invariant(identities.every(identity=>!calibrationWorks.has(identity)),
        "Fuga de obra entre calibración y test.");
      if (split === "calibration" && calibrationWorks.size > 0) {
        invariant(identities.every(identity=>calibrationWorks.has(identity)),
          "La obra no pertenece al conjunto de calibración registrado.");
      }
      invariant(!queryIds.has(group.queryId), "queryId de evaluación duplicado.");
      queryIds.add(group.queryId);
      const result = this.retrieve(group, minimumConfidence);
      const probabilities = softmax(allLogits(group,this.#artifact.weights,this.#artifact.temporalDistanceWeights,this.#artifact.noAnswerWeights).map(value => value / this.#artifact.temperature));
      const goldIndex=targetIndex(group);
      const answerable=group.answerable!==false;
      const gold=answerable?group.candidates[goldIndex]!.factId:null;
      negativeLogLikelihood -= Math.log(Math.max(probabilities[goldIndex]!,1e-12));
      brierScore += probabilities.reduce((sum,probability,index)=>sum+(probability-(index===goldIndex?1:0))**2,0);
      const confidence=Math.max(...probabilities);
      const bin = confidenceBins[Math.min(9, Math.floor(confidence * 10))]!;
      bin.count += 1; bin.confidence += confidence;
      // Calibration measures the raw argmax class, independently of the later
      // confidence-threshold abstention policy.
      const predictedNoAnswer=this.#artifact.noAnswerThreshold===undefined
        ?probabilities[group.candidates.length]!>=Math.max(...probabilities.slice(0,group.candidates.length))
        :probabilities[group.candidates.length]!>=this.#artifact.noAnswerThreshold;
      const rawClassCorrect=answerable?(!predictedNoAnswer&&result.ranked[0]!.factId===gold):predictedNoAnswer;
      const decisionCorrect=answerable?(!result.noAnswer&&result.ranked[0]!.factId===gold):result.noAnswer;
      bin.accuracy += rawClassCorrect ? 1 : 0;
      let rank=0;
      if(answerable){
        answerableQueries+=1;
        rank=result.ranked.findIndex(candidate=>candidate.factId===gold)+1;
        if(decisionCorrect)top1Correct+=1;
        reciprocalRank+=1/rank;reciprocalRankCount+=1;
        for(const k of [1,3,5])if(rank<=k)recall[String(k)]=recall[String(k)]!+1;
      }else unanswerableQueries+=1;
      // Count raw argmax class decisions independently from confidence abstention.
      // `result.noAnswer` is an accepted decision and therefore excludes abstentions;
      // it must not be used to measure the underlying no-answer classifier.
      if(predictedNoAnswer)noAnswerPredicted+=1;
      if(!answerable&&predictedNoAnswer)noAnswerCorrect+=1;
      if(result.noAnswer)noAnswerAccepted+=1;
      if(!answerable&&decisionCorrect)top1Correct+=1;
      if(result.abstained)abstained+=1;
      else {covered+=1;if(decisionCorrect)acceptedCorrect+=1;}
    }
    const count = groups.length;
    const expectedCalibrationError = confidenceBins.reduce((sum, bin) => bin.count
      ? sum + (bin.count / count) * Math.abs(bin.accuracy / bin.count - bin.confidence / bin.count) : sum, 0);
    return Object.freeze({ queries: count, correct: top1Correct, accuracy: top1Correct / count,
      acceptedCorrect, selectiveAccuracy: covered > 0 ? acceptedCorrect / covered : 0,
      decisionAccuracy: acceptedCorrect / count,
      meanReciprocalRank: reciprocalRankCount>0?reciprocalRank/reciprocalRankCount:0,
      recallAtK: Object.freeze(Object.fromEntries(Object.entries(recall).map(([key, value]) => [key, answerableQueries>0?value/answerableQueries:0]))),
      negativeLogLikelihood: negativeLogLikelihood / count, brierScore: brierScore / count,
      expectedCalibrationError, abstained, coverage: (count - abstained) / count,
      answerableQueries,unanswerableQueries,noAnswerPredicted,noAnswerAccepted,noAnswerCorrect,
      noAnswerPrecision:noAnswerPredicted>0?noAnswerCorrect/noAnswerPredicted:0,
      noAnswerRecall:unanswerableQueries>0?noAnswerCorrect/unanswerableQueries:0,
      labelQuality:this.#artifact.training.labelQuality??"legacy-unknown",
      goldEvaluation:this.#artifact.training.labelQuality==="human-adjudicated"&&groups.every(group=>group.annotation.status==="human-adjudicated"),
      productionEligible:false });
  }

  /**
   * Reports retrieval quality by the source-sequence distance of the gold fact.
   * Distance is measured in caller-provided sequenceIndex units (not words,
   * tokens, or elapsed time); unanswerable queries form a separate bucket.
   * This exposes long-range memory degradation without changing model scores.
   */
  evaluateByEvidenceDistance(groups: readonly NarrativeMemoryRetrievalGroup[],
    split: "calibration" | "test" = "test", minimumConfidence = 0): readonly Readonly<{
      bucket: "1-4" | "5-8" | "9-16" | "17-32" | "33+" | "unanswerable";
      queries: number;
      meanSequenceGap: number | null;
      metrics: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
    }>[] {
    invariant(Array.isArray(groups) && groups.length > 0,
      "Evaluación por distancia de evidencia vacía.");
    const queryIds = new Set<string>();
    const buckets = new Map<string, NarrativeMemoryRetrievalGroup[]>();
    const gaps = new Map<string, number[]>();
    for (const group of groups) {
      invariant(group && typeof group === "object" &&
        typeof group.queryId === "string" && group.queryId.length > 0 &&
        !queryIds.has(group.queryId),
        "queryId vacío o duplicado en evaluación por distancia.");
      queryIds.add(group.queryId);
      let bucket: "1-4" | "5-8" | "9-16" | "17-32" | "33+" | "unanswerable";
      let gap: number | null = null;
      if (group.answerable === false) {
        bucket = "unanswerable";
      } else {
        const gold = group.candidates?.find((candidate: NarrativeMemoryRetrievalGroup["candidates"][number]) => candidate.answer);
        invariant(gold !== undefined,
          "No se puede medir distancia sin un hecho gold anterior.");
        gap = group.querySequenceIndex - gold.sequenceIndex;
        invariant(Number.isSafeInteger(gap) && gap > 0,
          "Distancia temporal de evidencia inválida.");
        bucket = gap <= 4 ? "1-4" : gap <= 8 ? "5-8" :
          gap <= 16 ? "9-16" : gap <= 32 ? "17-32" : "33+";
      }
      const items = buckets.get(bucket) ?? [];
      items.push(group);
      buckets.set(bucket, items);
      if (gap !== null) {
        const values = gaps.get(bucket) ?? [];
        values.push(gap);
        gaps.set(bucket, values);
      }
    }
    const order = ["1-4", "5-8", "9-16", "17-32", "33+", "unanswerable"] as const;
    return Object.freeze(order.filter(bucket => buckets.has(bucket)).map(bucket => {
      const items = buckets.get(bucket)!;
      const values = gaps.get(bucket) ?? [];
      return Object.freeze({
        bucket, queries: items.length,
        meanSequenceGap: values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : null,
        metrics: this.evaluate(items, split, minimumConfidence)
      });
    }));
  }

  /**
   * Reports retrieval quality for every exact language/variant pair observed
   * in the supplied held-out partition. Missing locales are not fabricated.
   */
  evaluateByLanguageVariant(groups: readonly NarrativeMemoryRetrievalGroup[],
    split: "calibration" | "test" = "test", minimumConfidence = 0): readonly Readonly<{
      language: string;
      variant: string;
      queries: number;
      metrics: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
    }>[] {
    invariant(Array.isArray(groups) && groups.length > 0,
      "Evaluación de recuperación por idioma/variante vacía.");
    const queryIds = new Set<string>();
    const locales = new Map<string, {
      language: string;
      variant: string;
      groups: NarrativeMemoryRetrievalGroup[];
    }>();
    for (const group of groups) {
      invariant(group && typeof group === "object" &&
        typeof group.queryId === "string" && group.queryId.length > 0 &&
        group.queryId.trim() === group.queryId && !queryIds.has(group.queryId),
        "queryId vacío o duplicado en evaluación por idioma/variante.");
      invariant(typeof group.language === "string" && group.language.length > 0 &&
        group.language.trim() === group.language &&
        typeof group.variant === "string" && group.variant.length > 0 &&
        group.variant.trim() === group.variant,
        "Idioma/variante vacío o no canónico en evaluación de recuperación por locale.");
      queryIds.add(group.queryId);
      const key = JSON.stringify([group.language, group.variant]);
      const entry: {
        language: string;
        variant: string;
        groups: NarrativeMemoryRetrievalGroup[];
      } = locales.get(key) ?? {
        language: group.language, variant: group.variant, groups: []
      };
      entry.groups.push(group);
      locales.set(key, entry);
    }
    const compare = (left: string, right: string): number =>
      left < right ? -1 : left > right ? 1 : 0;
    const rows = [...locales.values()].sort((left, right) =>
      compare(left.language, right.language) || compare(left.variant, right.variant));
    return Object.freeze(rows.map(entry => Object.freeze({
      language: entry.language,
      variant: entry.variant,
      queries: entry.groups.length,
      metrics: this.evaluate(entry.groups, split, minimumConfidence)
    })));
  }

  /**
   * Computes the exact cross-entropy gradient at the recurrent state boundary.
   * This does not mutate the retrieval head or encoder; callers may feed these
   * gradients into a retained recurrent tape for end-to-end BPTT.
   * Only training groups are accepted to prevent accidental test-set gradients.
   */
  differentiateTrainingGroup(group: NarrativeMemoryRetrievalGroup): NarrativeMemoryRetrievalStateGradient {
    invariant(group?.split === "train", "Solo se permiten gradientes de grupos del split train.");
    validateGroup(group, this.#artifact.hiddenSize, "train", group.origin === "synthetic-test",this.#artifact.training.labelQuality==="weak-label");
    invariant(!this.#artifact.training.labelQuality||group.annotation.status===this.#artifact.training.labelQuality,
      "Gradiente no coincide con la calidad de supervisión del modelo.");
    invariant(representationOf(group) === this.#artifact.candidateRepresentation,
      "La representación de candidatos no coincide con la cabeza de recuperación entrenada.");
    invariant(group.encoderModelVersion === this.#artifact.encoderModelVersion,
      "Los estados no pertenecen al checkpoint recurrente de la cabeza de recuperación.");
    // Retrieval→encoder BPTT must differentiate the raw train objective.
    // Calibration temperature is fitted on a disjoint partition and is only
    // an inference/evaluation transform; allowing it to scale this gradient
    // would let calibration labels change encoder updates.
    const probabilities = softmax(allLogits(group,this.#artifact.weights,this.#artifact.temporalDistanceWeights,this.#artifact.noAnswerWeights));
    const dimension = this.#artifact.hiddenSize;
    const scale = 1 / Math.sqrt(dimension);
    const queryGradient = new Array<number>(dimension).fill(0);
    const factGradients = group.candidates.map((candidate, index) => {
      const delta = probabilities[index]! - (candidate.answer ? 1 : 0);
      const gradient = new Array<number>(dimension).fill(0);
      const distanceWeights=this.#artifact.temporalDistanceWeights[temporalDistanceBucket(group,candidate)]!;
      for (let i = 0; i < dimension; i += 1) {
        queryGradient[i] = queryGradient[i]! + delta * scale * distanceWeights[i]!;
        for (let j = 0; j < dimension; j += 1) {
          queryGradient[i] = queryGradient[i]! + delta * scale *
            this.#artifact.weights[i]![j]! * candidate.factState[j]!;
          gradient[j] = gradient[j]! + delta * scale *
            group.queryState[i]! * this.#artifact.weights[i]![j]!;
        }
      }
      return Object.freeze({ factId: candidate.factId, gradient: Object.freeze(gradient) });
    });
    const nullDelta=probabilities[group.candidates.length]!-(group.answerable===false?1:0);
    for(let i=0;i<dimension;i+=1)queryGradient[i]=queryGradient[i]!+
      nullDelta*this.#artifact.noAnswerWeights[i]!;
    const goldIndex=targetIndex(group);
    const loss = -Math.log(Math.max(probabilities[goldIndex]!, 1e-12));
    invariant(Number.isFinite(loss) && queryGradient.every(Number.isFinite) &&
      factGradients.every(item => item.gradient.every(Number.isFinite)),
      "Gradiente de recuperación no finito.");
    return Object.freeze({ queryId: group.queryId, loss,
      queryStateGradient: Object.freeze(queryGradient),
      factStateGradients: Object.freeze(factGradients) });
  }

  exportArtifact(): NarrativeMemoryRetrievalArtifact { return this.#artifact; }
}
