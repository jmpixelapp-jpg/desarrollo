import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";
import type { NarrativeNeuralExternalExample } from "./narrative-neural-external-package.js";

export interface BratMention {
  readonly id: string;
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
}
export interface ExternalNarrativeSource {
  readonly litBank: {
    readonly text: string;
    readonly coreference: string;
    readonly entities: string;
    readonly events: string;
    readonly quotations: string;
    readonly sourceRevision: string;
    readonly licenseId: "CC-BY-4.0";
    readonly rightsEvidenceUrl: string;
  };
  readonly storySpark: {
    readonly rows: readonly Readonly<Record<string, string>>[];
    readonly sourceRevision: string;
    readonly licenseId: "MIT";
    readonly rightsEvidenceUrl: string;
  };
}
export interface ExternalNarrativeSupervisedExample extends NarrativeNeuralExternalExample {
  readonly supervisionType: "expert-annotation" | "weak-derived";
}
export interface ExternalNarrativeSupervisionReport {
  readonly examples: readonly ExternalNarrativeSupervisedExample[];
  readonly countsByTask: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly countsBySource: Readonly<Record<string, number>>;
  readonly countsBySupervision: Readonly<Record<"expert-annotation" | "weak-derived", number>>;
  readonly sourceAttribution: readonly string[];
  readonly limitations: readonly string[];
}

const TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);
const CLUSTER_ID = /-\d+$/u;
const CAUSAL_CUE = /\b(?:because|therefore|as a result|due to|because of|so that|since)\b|\bif\b.{0,100}\b(?:had not|would have|could have)\b|\bso\b.{0,50}\bthat\b/iu;

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function parseBrat(source: string, text: string, name: string): BratMention[] {
  const result: BratMention[] = [];
  const ids = new Set<string>();
  for (const line of source.split(/\r?\n/u).filter(Boolean)) {
    if (!line.startsWith("T")) continue;
    const fields = line.split("\t");
    const match = fields[1]?.match(/^(.+?) (\d+) (\d+)$/u);
    if (fields.length < 3 || !match || ids.has(fields[0]!)) throw new Error(name + ": malformed or duplicated annotation.");
    const start = Number(match[2]), end = Number(match[3]), surface = fields.slice(2).join("\t");
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 ||
        end <= start || text.slice(start, end) !== surface) {
      throw new Error(name + ": annotation span does not match the pinned source text.");
    }
    ids.add(fields[0]!);
    result.push(Object.freeze({ id: fields[0]!, type: match[1]!, start, end, surface }));
  }
  return result;
}
function context(text: string, start: number, end: number, radius = 120): string {
  const left = Math.max(0, start - radius), right = Math.min(text.length, end + radius);
  return text.slice(left, start) + " [FOCUS] " + text.slice(start, end) + " [/FOCUS] " + text.slice(end, right);
}
function makeExample(input: {
  id: string; task: NarrativeNeuralTask; text: string; label: string;
  source: "litbank" | "storyspark"; supervisionType: "expert-annotation" | "weak-derived";
  revision: string; licenseId: "CC-BY-4.0" | "MIT"; rightsEvidenceUrl: string;
  annotationMethod: string; annotationLicenseId: "CC-BY-4.0" | "MIT"; annotationRightsEvidenceUrl: string;
}): ExternalNarrativeSupervisedExample {
  invariant(input.text.trim().length > 0 && input.text.length <= 16_384, "External example text is empty or too long.");
  invariant(input.label.trim().length > 0, "External example label is empty.");
  return Object.freeze({
    id: input.id, task: input.task, text: input.text.trim(), label: input.label.trim(),
    language: "en", variant: "en", supervisionType: input.supervisionType,
    annotationProvenance: Object.freeze({
      status: input.supervisionType === "expert-annotation" ? "source-annotation" as const : "weak" as const,
      method: input.annotationMethod, licenseId: input.annotationLicenseId,
      rightsVerified: true, rightsEvidenceUrl: input.annotationRightsEvidenceUrl
    }),
    provenance: Object.freeze({
      origin: "external-corpus" as const,
      sourceId: input.source === "litbank" ? "LITBANK-ALICE-CHAPTER1" : "STORYSPARKQA-PETER-RABBIT",
      workId: input.source === "litbank" ? "ALICE-ADVENTURES-CHAPTER-1" : "PETER-RABBIT-ORIGINAL-STORY",
      release: input.revision, licenseId: input.licenseId, rightsVerified: true,
      rightsEvidenceUrl: input.rightsEvidenceUrl, jurisdiction: "BR;US",
      purpose: "training" as const, split: "train" as const
    })
  });
}
function uniqueSections(rows: readonly Readonly<Record<string, string>>[]): { id: string; text: string }[] {
  const sections = new Map<string, string>();
  for (const row of rows) {
    const id = row.section_id ?? "", text = row.section_text ?? "";
    invariant(/^\d+$/u.test(id) && text.trim().length > 0, "StorySparkQA section metadata is invalid.");
    const previous = sections.get(id);
    if (previous !== undefined && previous !== text) throw new Error("StorySparkQA has conflicting text for one section.");
    sections.set(id, text);
  }
  return [...sections].map(([id, text]) => ({ id, text })).sort((a, b) => Number(a.id) - Number(b.id));
}
function splitSentences(text: string): string[] {
  return text.replace(/\s+/gu, " ").split(/(?<=[.!?])\s+/u).map(x => x.trim()).filter(x => x.length >= 20);
}

/**
 * Builds all eight task heads from two individually reviewed external sources.
 * Expert annotations remain distinguishable from derived weak labels.
 */
export function buildApprovedExternalNarrativeSupervision(
  source: ExternalNarrativeSource
): ExternalNarrativeSupervisionReport {
  invariant(source?.litBank?.licenseId === "CC-BY-4.0" &&
    source.litBank.sourceRevision === "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8" &&
    /^https:\/\//u.test(source.litBank.rightsEvidenceUrl),
    "LitBank source revision, CC-BY-4.0 license, and rights evidence must match the reviewed source.");
  invariant(source?.storySpark?.licenseId === "MIT" &&
    source.storySpark.sourceRevision === "ad161e9cd2ecc1a926adc144ce39a5416996aea9" &&
    /^https:\/\//u.test(source.storySpark.rightsEvidenceUrl),
    "StorySparkQA source revision, MIT license, and rights evidence must match the reviewed source.");
  invariant(Array.isArray(source.storySpark.rows) && source.storySpark.rows.length === 19,
    "The pinned StorySparkQA sample must contain exactly 19 reviewed QA pairs.");

  const lb = source.litBank;
  const coref = parseBrat(lb.coreference, lb.text, "LitBank coreference");
  const entities = parseBrat(lb.entities, lb.text, "LitBank entities");
  const events = parseBrat(lb.events, lb.text, "LitBank events");
  const examples: ExternalNarrativeSupervisedExample[] = [];
  const add = (value: Omit<Parameters<typeof makeExample>[0], "revision" | "licenseId" | "rightsEvidenceUrl">) => {
    const isLitBank = value.source === "litbank";
    examples.push(makeExample({
      ...value,
      revision: isLitBank ? lb.sourceRevision : source.storySpark.sourceRevision,
      licenseId: isLitBank ? lb.licenseId : source.storySpark.licenseId,
      rightsEvidenceUrl: isLitBank ? lb.rightsEvidenceUrl : source.storySpark.rightsEvidenceUrl,
      annotationMethod: value.task + (value.supervisionType === "expert-annotation" ? " source annotation" : " weakly derived supervision"),
      annotationLicenseId: isLitBank ? lb.licenseId : source.storySpark.licenseId,
      annotationRightsEvidenceUrl: isLitBank ? lb.rightsEvidenceUrl : source.storySpark.rightsEvidenceUrl
    }));
  };

  // Character identity/type: direct LitBank entity labels.
  for (const mention of entities) add({
    id: "litbank:character:" + mention.id, task: "character",
    text: context(lb.text, mention.start, mention.end), label: mention.type,
    source: "litbank", supervisionType: "expert-annotation"
  });

  // Narrative memory: first vs. recurring mention, derived from annotated coreference chains.
  const clusterMentions = coref.filter(x => CLUSTER_ID.test(x.type)).sort((a, b) => a.start - b.start || a.end - b.end);
  const clusterCounts = new Map<string, number>();
  for (const mention of clusterMentions) {
    const count = clusterCounts.get(mention.type) ?? 0;
    add({
      id: "litbank:memory:" + mention.id, task: "memory",
      text: context(lb.text, mention.start, mention.end),
      label: count === 0 ? "first-mention" : "recurring-mention",
      source: "litbank", supervisionType: "expert-annotation"
    });
    clusterCounts.set(mention.type, count + 1);
  }

  // Reference resolution: pronoun spans linked to the entity-chain ID at the same offsets.
  const clusterBySpan = new Map<string, string>();
  for (const mention of clusterMentions) clusterBySpan.set(mention.start + ":" + mention.end, mention.type);
  for (const mention of coref.filter(x => x.type.startsWith("PRON_"))) {
    const target = clusterBySpan.get(mention.start + ":" + mention.end);
    if (!target) continue;
    add({
      id: "litbank:reference:" + mention.id, task: "reference",
      text: context(lb.text, mention.start, mention.end),
      label: target, source: "litbank", supervisionType: "expert-annotation"
    });
  }

  // Event detection: annotated realis events vs. entity spans not annotated as events.
  const eventSpans = new Set(events.map(x => x.start + ":" + x.end));
  for (const mention of events) add({
    id: "litbank:event:positive:" + mention.id, task: "event",
    text: context(lb.text, mention.start, mention.end), label: "annotated-realis-event",
    source: "litbank", supervisionType: "expert-annotation"
  });
  for (const mention of entities) {
    if (eventSpans.has(mention.start + ":" + mention.end)) continue;
    add({
      id: "litbank:event:negative:" + mention.id, task: "event",
      text: context(lb.text, mention.start, mention.end), label: "entity-span-not-annotated-as-event",
      source: "litbank", supervisionType: "weak-derived"
    });
  }

  // Dialogue and speaker attribution: the quotation annotation explicitly links each turn to a speaker.
  const quoteRows = lb.quotations.split(/\r?\n/u).filter(line => line.startsWith("QUOTE\t"));
  const attributionRows = lb.quotations.split(/\r?\n/u).filter(line => line.startsWith("ATTRIB\t"));
  const attributions = new Map<string, string>();
  for (const line of attributionRows) {
    const [, quoteId, speaker] = line.split("\t");
    invariant(quoteId && speaker && !attributions.has(quoteId), "LitBank quotation attribution is duplicated or incomplete.");
    attributions.set(quoteId, speaker);
  }
  invariant(quoteRows.length === 19 && attributions.size === quoteRows.length, "LitBank quotation speaker coverage is incomplete.");
  for (const line of quoteRows) {
    const fields = line.split("\t");
    const quoteId = fields[1], quoteText = fields.slice(6).join("\t"), speaker = attributions.get(quoteId!);
    invariant(quoteId && quoteText.trim() && speaker, "LitBank quotation row is malformed.");
    add({
      id: "litbank:dialogue:" + quoteId, task: "dialogue",
      text: quoteText, label: speaker!, source: "litbank", supervisionType: "expert-annotation"
    });
  }

  // Temporal head: learns textual event order only; this is not a claim about diegetic time.
  const orderedEvents = [...events].sort((a, b) => a.start - b.start);
  for (let i = 0; i + 1 < orderedEvents.length; i += 1) {
    const first = orderedEvents[i]!, second = orderedEvents[i + 1]!;
    const pair = context(lb.text, first.start, first.end, 48) + " [NEXT EVENT] " +
      context(lb.text, second.start, second.end, 48);
    add({
      id: "litbank:temporal:forward:" + first.id + ":" + second.id,
      task: "temporal", text: pair, label: "earlier-textual-mention",
      source: "litbank", supervisionType: "weak-derived"
    });
    add({
      id: "litbank:temporal:reverse:" + second.id + ":" + first.id,
      task: "temporal", text: context(lb.text, second.start, second.end, 48) + " [NEXT EVENT] " +
        context(lb.text, first.start, first.end, 48),
      label: "later-textual-mention", source: "litbank", supervisionType: "weak-derived"
    });
  }

  const rows = source.storySpark.rows;
  const sections = uniqueSections(rows);
  // Causal head: explicit causal/conditional cue detection; labels are weak, not annotated cause links.
  const causalUnits = [
    ...splitSentences(lb.text).map((text, i) => ({ id: "litbank:" + i, text, source: "litbank" as const })),
    ...sections.flatMap(section => splitSentences(section.text).map((text, i) => ({
      id: "storyspark:" + section.id + ":" + i, text, source: "storyspark" as const
    })))
  ];
  for (const unit of causalUnits) add({
    id: unit.source + ":causal:" + unit.id, task: "causal", text: unit.text,
    label: CAUSAL_CUE.test(unit.text) ? "explicit-causal-or-conditional-cue" : "no-explicit-causal-or-conditional-cue",
    source: unit.source, supervisionType: "weak-derived"
  });

  // Coherence head: the expert-authored StorySparkQA knowledge relation types.
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    const section = row.section_text ?? "";
    const relation = row.relation ?? "";
    invariant(section.trim() && relation.trim() && row.question?.trim() && row.answer?.trim(),
      "StorySparkQA row is incomplete.");
    add({
      id: "storyspark:coherence:" + i, task: "coherence",
      text: section + "\nQuestion: " + row.question + "\nKnowledge relation: " +
        (row["concept(sub)"] ?? "") + " " + relation + " " + (row.obj ?? "") + "\nAnswer: " + row.answer,
      label: relation, source: "storyspark", supervisionType: "expert-annotation"
    });
  }

  const countsByTask = Object.fromEntries(TASKS.map(task => [task, examples.filter(x => x.task === task).length])) as Record<NarrativeNeuralTask, number>;
  const missing = TASKS.filter(task => countsByTask[task] < 2);
  if (missing.length) throw new Error("External corpus supervision does not yet cover all eight tasks: " + missing.join(", "));
  for (const task of TASKS) {
    const labels = new Set(examples.filter(x => x.task === task).map(x => x.label));
    if (labels.size < 2) throw new Error("External task " + task + " has fewer than two learnable labels.");
  }
  const countsBySource = Object.fromEntries([...new Set(examples.map(x => x.provenance.sourceId))]
    .map(sourceId => [sourceId, examples.filter(x => x.provenance.sourceId === sourceId).length]));
  const countsBySupervision = {
    "expert-annotation": examples.filter(x => x.supervisionType === "expert-annotation").length,
    "weak-derived": examples.filter(x => x.supervisionType === "weak-derived").length
  };
  return Object.freeze({
    examples: Object.freeze(examples),
    countsByTask: Object.freeze(countsByTask),
    countsBySource: Object.freeze(countsBySource),
    countsBySupervision: Object.freeze(countsBySupervision),
    sourceAttribution: Object.freeze([
      "LitBank (Bamman et al., 2019–2020), CC BY 4.0; source revision " + lb.sourceRevision,
      "StorySparkQA (Chen et al., EMNLP 2024), MIT; source revision " + source.storySpark.sourceRevision,
      "Underlying StorySparkQA work: Beatrix Potter, The Tale of Peter Rabbit (1902), public domain reviewed for Brazil and the United States."
    ]),
    limitations: Object.freeze([
      "Only one English excerpt from LitBank and one English story from StorySparkQA are currently admitted; this is not multilingual coverage.",
      "Character, coreference/reference, event and quotation labels originate in LitBank expert annotations; StorySparkQA relations are third-party expert-authored annotations pending independent adjudication.",
      "Memory first/recurring labels are derived from LitBank coreference chains; event negative examples are entity spans not annotated as events.",
      "Temporal labels represent textual mention order, not diegetic chronology or annotated temporal relations.",
      "Causal labels detect explicit causal/conditional cues with weak rules; they are not expert-annotated cause-effect links.",
      "Coherence labels classify StorySparkQA commonsense relation types; they do not establish whole-book coherence.",
      "Training accuracy is in-sample only. No independent work-level validation or test is available in these two samples.",
      "All eight heads are trained together, but the small, English-only sample is a development checkpoint and is not production eligible."
    ])
  });
}
