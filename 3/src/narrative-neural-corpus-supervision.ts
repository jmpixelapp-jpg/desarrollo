import { createHash } from "node:crypto";
import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "./narrative-neural-external-package.js";
import type { NarrativeNeuralExternalExample, NarrativeNeuralExternalRightsLayer } from "./narrative-neural-external-package.js";

export interface Area2OriginalWriting {
  readonly documentId: string; readonly sourceId: string; readonly baseLanguage: string;
  readonly variantTag: string; readonly partition: string; readonly genre: string; readonly text: string;
  readonly authorshipClass: string; readonly origin: string; readonly humanAuthored: boolean;
  readonly thirdPartyContentUsed: boolean; readonly goldStatus: string;
}
const TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);
const SIGNALS: Readonly<Record<NarrativeNeuralTask, RegExp>> = Object.freeze({
  character: /\b(?:mr|mrs|ms|dr|professor|captain|madam|monsieur|madame|herr|frau|señor|señora|don|dona|signor|signora|先生|小姐|女士|老师|博士|さん|くん|씨|님|السيد|السيدة|श्री|श्रीमती|senhor|senhora)\b|(?:said|replied|asked|whispered|answered|called|dijo|respondió|preguntó|susurró|contesto|chiamò|répondit|fragte|sagte|disse|сказал|говорил|قال|قالت|말했다|述べた|说道|回答|问道)/iu,
  memory: /\b(?:remember(?:ed|s|ing)?|recall(?:ed|s|ing)?|forget|forgot|forgotten|memory|memories|kept in mind|remind(?:ed|s)?|record(?:ed|s)?|recordaba|recordó|recuerda|recordar|memoria|olvid(?:ó|ar|ado|aba)|acord(?:ó|ar|aba)|se acordó|no olvid(?:ó|ar)|se souvenir|rappel(?:er|é)|mémoire|erinner(?:n|te|ung)|gedächtnis|ricord(?:are|ò|ava)|помн(?:ю|ил|ить)|забыл|память|记得|记忆|忘记|覚え|記憶|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த)\b/iu,
  event: /\b(?:arrived|left|opened|closed|found|lost|entered|returned|moved|stopped|started|changed|broke|built|carried|discovered|decided|waited|fell|rose|llegó|salió|abrió|cerró|encontró|perdió|entró|regresó|movió|detuvo|comenzó|cambió|construyó|descubrió|decidió|esperó|cayó|arriv|partit|ouvert|fermé|gefunden|ging|kam|tornò|arrivò|открыл|пришел|ушел|打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)\b/iu,
  dialogue: /^[\t ]*[—–-]\s*\S|["“”«»「」『』‘’]|\b(?:dialogue|conversation|said|replied|asked|whispered|dijo|respondió|preguntó|diálogo|conversación|répondit|demanda|dialog|gespräch|disse|rispose|диалог|сказал|разговор|对话|说道|问道|会話|言った|대화|말했다|संवाद|बोला|حوار|قال|உரையாடல்)\b/imu,
  reference: /\b(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|loro|egli|он|она|они|его|ее|их|это|这个|那个|他们|她们|これ|それ|彼|彼女|그|그녀|그들|वह|वे|उसका|उनका|هو|هي|هم|هذا|ذلك|அவன்|அவள்|அவர்கள்)\b/iu,
  temporal: /\b(?:yesterday|today|tomorrow|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hier|aujourd'hui|demain|gestern|heute|morgen|ieri|oggi|domani|вчера|сегодня|завтра|今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)\b|\b\d{1,4}(?:[-/.年月日:] \d{1,2}){1,3}\b|\b\d{1,2}:\d{2}\b/iu,
  causal: /\b(?:because|therefore|since|so that|as a result|consequently|thus|hence|because of|due to|porque|por eso|por lo tanto|ya que|debido a|pues|car|donc|parce que|deshalb|weil|daher|perché|quindi|poiché|потому что|поэтому|так как|因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)\b/iu,
  coherence: /\b(?:however|although|meanwhile|first|next|then|finally|also|in addition|on the other hand|nevertheless|but|yet|sin embargo|aunque|mientras|primero|después|luego|finalmente|además|por otra parte|mais|cependant|ensuite|toutefois|jedoch|währenddessen|zunächst|danach|allerdings|tuttavia|mentre|infine|inoltre|однако|затем|наконец|кроме того|但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)\b/iu
});

const SCRIPT_SIGNALS: Readonly<Partial<Record<NarrativeNeuralTask, RegExp>>> = Object.freeze({
  character: /(?:说道|回答|问道|말했다|대답했다|сказал|говорил|قال|قالت|述べた|言った|சொன்னார்)/u,
  memory: /(?:记得|记忆|忘记|覚え|記憶|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த)/u,
  event: /(?:打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)/u,
  reference: /(?:他们|她们|它们|这个|那个|这些|那些|他|她|它|彼女|彼|それ|これ|あれ|그녀|그들|그것|उसका|उनका|वह|वे|هو|هي|هم|هذا|ذلك|هذه|تلك|அவன்|அவள்|அவர்கள்)/u,
  temporal: /(?:今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)/u,
  causal: /(?:因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)/u,
  coherence: /(?:但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)/u
});

function hasSignal(task: NarrativeNeuralTask, text: string): boolean {
  // Labels must be inferable from model input; genre metadata is not part of the encoder.
  // Using genre here creates label leakage and makes dialogue/character calibration fail.
  return SIGNALS[task].test(text) || (SCRIPT_SIGNALS[task]?.test(text) ?? false);
}

/** Exposes the deterministic weak-label signal without claiming human annotation. */
export function hasNarrativeWeakSignal(task: NarrativeNeuralTask, text: string, genre = ""): boolean {
  if (!TASKS.includes(task) || typeof text !== "string" || typeof genre !== "string") {
    throw new TypeError("La señal narrativa débil requiere tarea y texto válidos.");
  }
  return hasSignal(task, text);
}

export interface Area2SplitDocument {
  readonly documentId: string;
  readonly sourceId: string;
  readonly baseLanguage: string;
  readonly variantTag: string;
  readonly partition: string;
}
function stableSplitRank(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
/**
 * Rebalances only the original development/validation material by exact
 * language+variant. The existing test partition is immutable and never enters
 * training or calibration. Every source work remains in exactly one split.
 */
export function rebalanceArea2OriginalWritingSplits<T extends Area2SplitDocument>(
  documents: readonly T[]
): readonly (Omit<T, "partition"> & { readonly partition: "development" | "validation" | "test" })[] {
  if (!Array.isArray(documents) || documents.length === 0 || documents.length > 100000) {
    throw new RangeError("Se requiere una lista acotada de documentos originales.");
  }
  const documentIds = new Set<string>();
  const sourceIds = new Set<string>();
  const groups = new Map<string, T[]>();
  for (const document of documents) {
    if (!document || typeof document.documentId !== "string" || !document.documentId.trim() ||
        typeof document.sourceId !== "string" || !document.sourceId.trim() ||
        typeof document.baseLanguage !== "string" || !document.baseLanguage.trim() ||
        typeof document.variantTag !== "string" || !document.variantTag.trim() ||
        !["development", "validation", "test"].includes(document.partition)) {
      throw new TypeError("Documento original o partición inválidos.");
    }
    if (documentIds.has(document.documentId) || sourceIds.has(document.sourceId)) {
      throw new RangeError("Los IDs de documento y source deben ser únicos.");
    }
    documentIds.add(document.documentId);
    sourceIds.add(document.sourceId);
    const key = document.baseLanguage + "/" + document.variantTag;
    const group = groups.get(key) ?? [];
    group.push(document);
    groups.set(key, group);
  }
  const assigned = new Map<string, "development" | "validation" | "test">();
  for (const [key, group] of groups) {
    const development = group.filter(document => document.partition === "development")
      .sort((a, b) => stableSplitRank(key + ":" + a.sourceId) - stableSplitRank(key + ":" + b.sourceId));
    const validation = group.filter(document => document.partition === "validation")
      .sort((a, b) => stableSplitRank(key + ":validation:" + a.sourceId) - stableSplitRank(key + ":validation:" + b.sourceId));
    const evaluation = group.filter(document => document.partition === "test");
    const calibrationCount = development.length >= 5 ? Math.max(1, Math.floor(development.length * 0.2)) : 0;
    development.forEach((document, index) => {
      assigned.set(document.documentId, index < development.length - calibrationCount ? "development" : "validation");
    });
    validation.forEach((document, index) => {
      assigned.set(document.documentId, index % 2 === 0 ? "development" : "validation");
    });
    evaluation.forEach(document => assigned.set(document.documentId, "test"));
  }
  return Object.freeze(documents.map(document => Object.freeze({
    ...document,
    partition: assigned.get(document.documentId)!
  })));
}

/** Explainable weak labels from project-owned original writing; never human/gold annotations. */
export function annotateArea2OriginalWriting(document: Area2OriginalWriting): readonly NarrativeNeuralExample[] {
  if (!document || typeof document.text !== "string" || !document.text.trim() ||
      !document.documentId || !document.sourceId || !document.baseLanguage || !document.variantTag ||
      document.authorshipClass !== "assistant-generated-original-project-writing" ||
      document.origin !== "project-created" || document.humanAuthored !== false ||
      document.thirdPartyContentUsed !== false || document.goldStatus !== "not-gold" ||
      !["development","validation","test"].includes(document.partition)) {
    throw new TypeError("Solo se admite escritura original del proyecto con procedencia íntegra y sin contenido de terceros.");
  }
  const split = document.partition === "test" ? "test" : document.partition === "validation" ? "calibration" : "train";
  return Object.freeze(TASKS.map(task => Object.freeze({
    id: document.documentId + ":" + task, task, text: document.text,
    label: hasSignal(task, document.text) ? "signal-present" : "signal-absent",
    language: document.baseLanguage, variant: document.variantTag,
    provenance: Object.freeze({
      origin: "project-original" as const, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      workId: document.documentId, release: "DATA-77-1940", licenseId: "project-created-internal",
      rightsVerified: true, purpose: split === "test" ? "evaluation" as const : split === "calibration" ? "calibration" as const : "training" as const, split
    })
  })));
}

// Rights and annotation layers remain distinct: the Wikisource transcription is
// CC BY-SA 4.0, the historical work/edition are public domain, and weak labels
// are generated by project-owned code. This is not human gold or legal advice.
export const NARRATIVE_NEURAL_WEAK_LABEL_VERSION = "0.2.0" as const;
const WIKISOURCE_DATASET_ID = "wikimedia-wikisource";
const BRAZIL_COPYRIGHT_LAW_URL = "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm";
const ANNOTATION_CODE_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/3/src/narrative-neural-corpus-supervision.ts";
const PROJECT_ANNOTATION_LICENSE = "project-owned-internal";
const WIKISOURCE_JURISDICTION = "United States; Brazil";

function externalFail(message: string): never {
  throw new TypeError("DATA-148→COMPRENSIÓN-30: " + message);
}
function validHttps(value: unknown): value is string {
  return typeof value === "string" && /^https:\/\//u.test(value);
}
function directContactDetailsPresent(text: string): boolean {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  return (text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [])
    .some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function splitWikisourceNarrativeSpans(text: string, language: string): readonly { text: string; offset: number }[] {
  const sentences: Array<{ text: string; offset: number }> = [];
  try {
    const segmenter = new Intl.Segmenter(language, { granularity: "sentence" });
    for (const part of segmenter.segment(text)) {
      const raw = part.segment;
      const leading = raw.search(/\S/u);
      if (leading < 0) continue;
      const value = raw.trim();
      if (Array.from(value).length >= 18) sentences.push({ text: value, offset: part.index + leading });
    }
  } catch {
    const expression = /[^.!?。！？؟\n]+(?:[.!?。！？؟]+|$)/gu;
    for (const match of text.matchAll(expression)) {
      const value = match[0].trim();
      if (Array.from(value).length >= 18) sentences.push({ text: value, offset: match.index + match[0].search(/\S/u) });
    }
  }
  if (sentences.length === 0) return Object.freeze([{ text: text.trim(), offset: 0 }]);
  const spans: Array<{ text: string; offset: number }> = sentences;
  const maximum = 120;
  if (spans.length <= maximum) return Object.freeze(spans);
  const sampled: Array<{ text: string; offset: number }> = [];
  for (let index = 0; index < maximum; index += 1) {
    const sourceIndex = Math.floor(index * (spans.length - 1) / (maximum - 1));
    sampled.push(spans[sourceIndex]!);
  }
  return Object.freeze(sampled);
}
function purposeForSplit(split: "train" | "calibration" | "test"): "training" | "calibration" | "evaluation" {
  return split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
}
function wikisourcePermissions() {
  return Object.freeze({
    download: true, storage: true, processing: true, training: true, evaluation: true,
    commercialUse: true, redistribution: false
  });
}

/**
 * Convert Area 2's exact, rights-reviewed Wikisource records into Area 3
 * train/calibration/test examples. The sequence manifest supplies split and
 * privacy evidence; the text itself never enters a public report.
 */
export function buildNarrativeExternalExamplesFromArea2Wikisource(
  records: readonly unknown[],
  sequenceManifest: unknown
): Readonly<{
  examples: readonly NarrativeNeuralExternalExample[];
  report: Readonly<Record<string, unknown>>;
}> {
  if (!Array.isArray(records) || records.length < 1 || records.length > 10000) {
    throw new RangeError("Se requieren entre 1 y 10.000 registros Wikisource.");
  }
  const manifest = sequenceManifest as {
    schemaVersion?: string; datasetId?: string; datasetVersion?: string; retrievedAt?: string;
    records?: readonly { sourceRecordId: string; workId: string; sequenceIndex: number; sequenceBaseOffset: number; split: "train" | "calibration" | "test" }[];
    privacyReviews?: readonly {
      workId: string; status: string; method: string; assurance: string; reviewerReference: string;
      confidence: string; reviewBasis: string; reviewedAt: string; evidenceUrl: string
    }[];
  };
  if (!manifest || manifest.schemaVersion !== "1.0.0" || manifest.datasetId !== WIKISOURCE_DATASET_ID ||
      typeof manifest.datasetVersion !== "string" || !manifest.datasetVersion.trim() ||
      typeof manifest.retrievedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(manifest.retrievedAt) ||
      !Array.isArray(manifest.records) || !Array.isArray(manifest.privacyReviews)) {
    externalFail("manifiesto de secuencia o privacidad inválido.");
  }
  const assignments = new Map<string, NonNullable<typeof manifest.records>[number]>();
  for (const assignment of manifest.records) {
    if (!assignment || typeof assignment.sourceRecordId !== "string" || !assignment.sourceRecordId.trim() ||
        typeof assignment.workId !== "string" || !assignment.workId.trim() ||
        !Number.isSafeInteger(assignment.sequenceIndex) || assignment.sequenceIndex < 0 ||
        !Number.isSafeInteger(assignment.sequenceBaseOffset) || assignment.sequenceBaseOffset < 0 ||
        !["train", "calibration", "test"].includes(assignment.split) || assignments.has(assignment.sourceRecordId)) {
      externalFail("asignación de obra/fragmento duplicada o inválida.");
    }
    assignments.set(assignment.sourceRecordId, assignment);
  }
  const privacyByWork = new Map<string, NonNullable<typeof manifest.privacyReviews>[number]>();
  for (const review of manifest.privacyReviews) {
    if (!review || typeof review.workId !== "string" || !review.workId.trim() || review.status !== "approved" || review.method !== "assistant-ai-privacy-evidence-review" ||
        review.assurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
        review.reviewerReference !== "assistant-ai" || review.confidence !== "high" ||
        !review.reviewBasis?.trim() || !/^\d{4}-\d{2}-\d{2}$/u.test(review.reviewedAt) ||
        !validHttps(review.evidenceUrl) || privacyByWork.has(review.workId)) {
      externalFail("revisión de privacidad por obra ausente o incompleta.");
    }
    privacyByWork.set(review.workId, review);
  }
  const ids = new Set<string>();
  const works = new Set<string>();
  const workSplits = new Map<string, string>();
  const workSequences = new Map<string, Set<number>>();
  const sourceLanguages = new Set<string>();
  const languageCounts: Record<string, number> = {};
  const taskCounts: Record<string, number> = Object.fromEntries(TASKS.map(task => [task, 0]));
  const labelCounts: Record<string, number> = { "signal-present": 0, "signal-absent": 0 };
  const licenseCounts: Record<string, number> = {};
  const splitCounts: Record<string, number> = { train: 0, calibration: 0, test: 0 };
  const examples: NarrativeNeuralExternalExample[] = [];
  const permissions = wikisourcePermissions();
  for (const raw of records) {
    const record = raw as Record<string, any>;
    const assignment = assignments.get(record.sourceRecordId);
    if (!assignment ||
        record.datasetId !== WIKISOURCE_DATASET_ID || record.datasetVersion !== manifest.datasetVersion ||
        typeof record.text !== "string" || Array.from(record.text).length < 40 ||
        typeof record.textSha256 !== "string" ||
        createHash("sha256").update(record.text, "utf8").digest("hex") !== record.textSha256 ||
        !validHttps(record.sourceUrl) || !record.title?.trim() || !record.creator?.trim() ||
        !record.baseLanguage?.trim() || !record.languageTag?.trim() ||
        record.wikisource?.workLicense !== "public-domain" ||
        !validHttps(record.wikisource?.workLicenseEvidenceUrl) ||
        record.wikisource?.rightsReview?.status !== "approved" ||
        record.wikisource?.rightsReview?.confidence !== "high" ||
        record.wikisource?.rightsReview?.reviewMethod !== "assistant-ai-evidence-review" ||
        !validHttps(record.wikisource?.rightsReview?.evidenceUrl) ||
        !record.wikisource?.rightsReview?.reviewBasis?.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/u.test(record.wikisource?.rightsReview?.reviewedAt ?? "") ||
        !validHttps(record.wikisource?.platformLicenseUrl) ||
        !Number.isSafeInteger(record.wikisource?.pageId) || record.wikisource.pageId <= 0 ||
        !Number.isSafeInteger(record.wikisource?.revisionId) || record.wikisource.revisionId <= 0 ||
        record.wikisource?.transcriptionLicense !== record.license ||
        record.wikisource?.reviewedSourcePin?.status !== "exact-match" ||
        record.wikisource.reviewedSourcePin.expectedPageId !== record.wikisource.pageId ||
        record.wikisource.reviewedSourcePin.expectedRevisionId !== record.wikisource.revisionId ||
        record.wikisource.reviewedSourcePin.expectedTranscriptionLicenseId !== record.license ||
        !/^cc-by-sa-4\.0$/iu.test(record.license ?? "")) {
      externalFail("registro fuente sin revisión de derechos, checksum SHA-256, pin de página o licencia de transcripción verificable.");
    }
    if (directContactDetailsPresent(record.text)) externalFail("texto bloqueado por posible correo o teléfono directo.");
    if (ids.has(record.sourceRecordId)) externalFail("sourceRecordId duplicado.");
    const priorSplit = workSplits.get(assignment.workId);
    if (priorSplit && priorSplit !== assignment.split) externalFail("una misma obra aparece en más de una partición.");
    workSplits.set(assignment.workId, assignment.split);
    const sequenceIndexes = workSequences.get(assignment.workId) ?? new Set<number>();
    if (sequenceIndexes.has(assignment.sequenceIndex)) externalFail("sequenceIndex duplicado dentro de una obra.");
    sequenceIndexes.add(assignment.sequenceIndex);
    workSequences.set(assignment.workId, sequenceIndexes);
    const privacy = privacyByWork.get(assignment.workId);
    if (!privacy) externalFail("falta privacyReview para " + assignment.workId + ".");
    if (record.languageTag !== record.baseLanguage) {
      const variant = record.wikisource?.variantReview;
      if (variant?.status !== "approved" || !variant.reviewerReference?.trim() ||
          !/^\d{4}-\d{2}-\d{2}$/u.test(variant.reviewedAt ?? "") ||
          !variant.method?.trim() || !validHttps(variant.evidenceUrl)) {
        externalFail("variante lingüística sin revisión de procedencia exacta.");
      }
    }
    ids.add(record.sourceRecordId);
    works.add(assignment.workId);
    sourceLanguages.add(record.baseLanguage);
    languageCounts[record.baseLanguage] = (languageCounts[record.baseLanguage] ?? 0) + 1;
    licenseCounts[record.license] = (licenseCounts[record.license] ?? 0) + 1;
    splitCounts[assignment.split] = (splitCounts[assignment.split] ?? 0) + 1;
    const attributionText = record.creator + ", " + record.title + " — Wikisource (" + record.sourceUrl +
      "), transcription CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/ . " +
      "The text was segmented and weak labels were generated by COMPRENSIÓN-30; no human gold annotation is claimed.";
    const privacyReview = {
      status: "approved" as const,
      reviewerReference: privacy.reviewerReference,
      reviewedAt: privacy.reviewedAt,
      evidenceUrl: privacy.evidenceUrl,
      method: privacy.method
    };
    const rightsReview = {
      status: "approved" as const,
      reviewerReference: "assistant-ai",
      reviewedAt: record.wikisource.rightsReview.reviewedAt,
      method: "assistant-ai-evidence-review",
      jurisdiction: WIKISOURCE_JURISDICTION,
      evidenceUrl: BRAZIL_COPYRIGHT_LAW_URL
    };
    const platformVerification = {
      status: "exact-match" as const,
      method: "mediawiki-rest-page-license-metadata" as const,
      pageId: record.wikisource.pageId,
      revisionId: record.wikisource.revisionId,
      licenseId: record.license,
      evidenceUrl: record.sourceUrl
    };
    const rightsLayers: NarrativeNeuralExternalRightsLayer[] = [
      {
        layer: "underlying-work", licenseId: "public-domain", evidenceUrl: record.wikisource.workLicenseEvidenceUrl,
        rightsReview, permissions, attributionRequired: false
      },
      {
        layer: "edition", licenseId: "public-domain", evidenceUrl: record.wikisource.workLicenseEvidenceUrl,
        rightsReview, permissions, attributionRequired: false
      },
      {
        layer: "text", licenseId: record.license, evidenceUrl: record.sourceUrl,
        platformVerification, permissions, attributionRequired: true, attributionText,
        shareAlikeRequired: true
      },
      {
        layer: "transcription", licenseId: record.license, evidenceUrl: record.wikisource.platformLicenseUrl,
        platformVerification, permissions, attributionRequired: true, attributionText,
        shareAlikeRequired: true
      },
      {
        layer: "annotation", licenseId: PROJECT_ANNOTATION_LICENSE, evidenceUrl: ANNOTATION_CODE_URL,
        ownershipAttestation: {
          status: "project-owned", project: "COMPRENSION-30",
          method: "version-controlled deterministic weak-label rules",
          version: NARRATIVE_NEURAL_WEAK_LABEL_VERSION, evidenceUrl: ANNOTATION_CODE_URL
        },
        permissions, attributionRequired: false
      }
    ];
    const rightsManifest = {
      provider: "Wikimedia Wikisource",
      title: record.title,
      authorOrRightsholder: record.creator,
      sourceUrl: record.sourceUrl,
      release: record.datasetVersion,
      retrievedAt: manifest.retrievedAt,
      checksumSha256: record.textSha256,
      textLicenseId: record.license,
      annotationLicenseId: PROJECT_ANNOTATION_LICENSE,
      jurisdiction: WIKISOURCE_JURISDICTION,
      permissions,
      privacyReview,
      retention: "ephemeral-runner-only; raw text and derived package deleted after training; aggregate report only",
      accessControl: "private runner workspace; directories 0700 and files 0600; no public raw-text artifact",
      attributionRequired: true,
      attributionText,
      rightsLayers: Object.freeze(rightsLayers)
    };
    const annotationProvenance = {
      status: "weak" as const,
      method: "hasNarrativeWeakSignal deterministic lexical-structural weak labels v" + NARRATIVE_NEURAL_WEAK_LABEL_VERSION,
      licenseId: PROJECT_ANNOTATION_LICENSE,
      rightsVerified: true,
      rightsEvidenceUrl: ANNOTATION_CODE_URL,
      reviewerReference: "COMPRENSION-30-project-owned-weak-labeler",
      reviewedAt: manifest.retrievedAt
    };
    const variantReview = record.languageTag !== record.baseLanguage ? {
      status: "approved" as const,
      reviewerReference: record.wikisource.variantReview.reviewerReference,
      reviewedAt: record.wikisource.variantReview.reviewedAt,
      method: record.wikisource.variantReview.method,
      evidenceUrl: record.wikisource.variantReview.evidenceUrl
    } : undefined;
    const spans = splitWikisourceNarrativeSpans(record.text, record.languageTag);
    for (let spanIndex = 0; spanIndex < spans.length; spanIndex += 1) {
      const span = spans[spanIndex]!;
      for (const task of TASKS) {
        const label = hasSignal(task, span.text) ? "signal-present" : "signal-absent";
        const example: NarrativeNeuralExternalExample = {
          id: record.sourceRecordId + ":" + task + ":" + spanIndex,
          task, text: span.text, label,
          language: record.baseLanguage, variant: record.languageTag,
          continuity: {
            continuityId: assignment.workId,
            sequenceIndex: assignment.sequenceIndex,
            sequenceOffset: assignment.sequenceBaseOffset + span.offset
          },
          provenance: {
            origin: "external-corpus", sourceId: WIKISOURCE_DATASET_ID, workId: assignment.workId,
            release: record.datasetVersion, licenseId: record.license, rightsVerified: true,
            rightsEvidenceUrl: record.wikisource.rightsReview.evidenceUrl,
            jurisdiction: WIKISOURCE_JURISDICTION,
            purpose: purposeForSplit(assignment.split), split: assignment.split
          },
          rightsManifest, annotationProvenance,
          ...(variantReview ? { variantReview } : {})
        };
        examples.push(example);
        taskCounts[task] += 1;
        labelCounts[label] += 1;
      }
    }
  }
  if (assignments.size !== records.length || privacyByWork.size !== works.size) {
    externalFail("el manifiesto contiene obras o asignaciones sin registro fuente correspondiente.");
  }
  const accepted = validateNarrativeNeuralRightsReviewedExternalPackage(examples);
  const report = Object.freeze({
    status: "area2-wikisource-narrative-package-prepared",
    datasetId: WIKISOURCE_DATASET_ID,
    datasetVersion: manifest.datasetVersion,
    sourceRecords: records.length,
    works: works.size,
    examples: accepted.length,
    tasks: Object.freeze(taskCounts),
    labels: Object.freeze(labelCounts),
    licenseCounts: Object.freeze(licenseCounts),
    byLanguage: Object.freeze(languageCounts),
    splitCounts: Object.freeze(splitCounts),
    annotationQuality: "project-generated-weak-cue-labels-not-human-gold",
    rightsReviewAssurance: "assistant-ai-evidence-review-not-independent-human-or-legal-certification",
    jurisdiction: WIKISOURCE_JURISDICTION,
    shareAlikeRequired: true,
    privacy: Object.freeze({ directIdentifiersDetected: 0, rawTextInReport: false, rawTextInOutput: true }),
    externalTestAvailable: splitCounts.test > 0,
    limitations: Object.freeze([
      "Los seis textos son fragmentos de obras históricas; no son seis narraciones completas.",
      "Las etiquetas son weak supervision léxica/estructural del proyecto, no anotación humana ni gold.",
      "Las seis obras se asignan a train; no se informa evaluación externa independiente.",
      "Las transcripciones CC BY-SA 4.0 exigen atribución y preservar ShareAlike si se distribuye material adaptado.",
      "La revisión de derechos/privacidad es asistida por IA, no certificación legal ni humana independiente."
    ])
  });
  return Object.freeze({ examples: accepted, report });
}

export const NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS = TASKS;
