/**
 * COMPRENSIÓN-30 — adaptador de gold humano adjudicado al formato de entrenamiento.
 *
 * No crea etiquetas: solo proyecta adjudicaciones humanas válidas y evidencia
 * doblemente revisada. La autorización de entrenamiento debe acompañar al paquete.
 */
import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
import {
  HUMAN_GOLD_TASKS,
  validateHumanGoldStory,
  type HumanGoldStorySegment
} from "./narrative-human-gold-evaluation.js";

export interface HumanGoldTrainingAttestation {
  readonly datasetId: string;
  readonly release: string;
  readonly rightsHolder: string;
  readonly licenseId: string;
  readonly trainingPermission: true;
  readonly rightsVerified: true;
  readonly rightsEvidenceUrl: string;
  readonly evidenceReference: string;
}

export interface HumanGoldTrainingPackage {
  readonly rights: HumanGoldTrainingAttestation;
  readonly segments: readonly HumanGoldStorySegment[];
}

export interface HumanGoldTrainingAdapterResult {
  readonly examples: readonly NarrativeNeuralExample[];
  readonly report: Readonly<{
    status: "admitted-human-adjudicated";
    datasetId: string;
    release: string;
    rightsHolder: string;
    licenseId: string;
    evidenceReference: string;
    rightsEvidenceUrl: string;
    segmentCount: number;
    storyCount: number;
    examplesBySplit: Readonly<Record<"train" | "calibration" | "test", number>>;
    examplesByTask: Readonly<Record<string, number>>;
    uncertainJudgmentsSkipped: number;
    annotatorAgreementByTask: ReturnType<typeof validateHumanGoldStory>["annotatorAgreementByTask"];
    adjudicatedDisagreements: number;
    labelsAreHumanAdjudicated: true;
    rawTextPublished: false;
  }>;
}

const isNonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value === value.trim();

/** Admite un paquete solo con autorización explícita y gold humano íntegro. */
export function buildHumanGoldNarrativeExamples(
  input: HumanGoldTrainingPackage
): HumanGoldTrainingAdapterResult {
  if (!input || typeof input !== "object" || !input.rights || !Array.isArray(input.segments)) {
    throw new TypeError("Paquete human-gold incompleto.");
  }
  const rights = input.rights;
  if (!isNonEmpty(rights.datasetId) || !isNonEmpty(rights.release) ||
      !isNonEmpty(rights.rightsHolder) || !isNonEmpty(rights.licenseId) ||
      rights.trainingPermission !== true || rights.rightsVerified !== true ||
      !isNonEmpty(rights.rightsEvidenceUrl) || !/^https:\/\//u.test(rights.rightsEvidenceUrl) ||
      !isNonEmpty(rights.evidenceReference)) {
    throw new TypeError("El paquete human-gold requiere titular, licencia y autorización de entrenamiento con evidencia.");
  }
  const validation = validateHumanGoldStory(input.segments);
  if (!validation.valid) {
    throw new TypeError("El paquete human-gold no supera la validación humana: " +
      validation.issues.map(issue => issue.code + "@" + issue.path).join(", "));
  }

  const workSplits = new Map<string, string>();
  for (const segment of input.segments) {
    const priorSplit = workSplits.get(segment.workId);
    if (priorSplit && priorSplit !== segment.split) {
      throw new TypeError("Una misma obra no puede repartirse entre train, calibration y test: " + segment.workId);
    }
    workSplits.set(segment.workId, segment.split);
  }

  const examples: NarrativeNeuralExample[] = [];
  const examplesBySplit = { train: 0, calibration: 0, test: 0 };
  const examplesByTask: Record<string, number> = Object.fromEntries(HUMAN_GOLD_TASKS.map(task => [task, 0]));
  let uncertainJudgmentsSkipped = 0;

  for (const segment of input.segments) {
    for (const judgment of segment.adjudicated) {
      if (judgment.polarity === "uncertain") {
        uncertainJudgmentsSkipped += 1;
        continue;
      }
      const split: "train" | "calibration" | "test" = segment.split;
      const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
      examples.push(Object.freeze({
        id: "human-gold:" + rights.datasetId + ":" + segment.segmentId + ":" + judgment.task,
        task: judgment.task,
        text: segment.text,
        label: judgment.polarity === "present" ? "signal-present" : "signal-absent",
        language: segment.language,
        variant: segment.variant,
        continuity: Object.freeze({
          continuityId: segment.workId + "::" + segment.storyId,
          sequenceIndex: segment.sequenceIndex
        }),
        provenance: Object.freeze({
          origin: "project-original" as const,
          sourceId: rights.datasetId,
          workId: segment.workId,
          release: rights.release,
          licenseId: rights.licenseId,
          rightsVerified: true,
          rightsEvidenceUrl: rights.rightsEvidenceUrl,
          purpose,
          split
        })
      }));
      examplesBySplit[split] += 1;
      examplesByTask[judgment.task] = (examplesByTask[judgment.task] ?? 0) + 1;
    }
  }

  if (examples.length === 0) throw new TypeError("El paquete human-gold no contiene juicios adjudicados utilizables.");
  return Object.freeze({
    examples: Object.freeze(examples),
    report: Object.freeze({
      status: "admitted-human-adjudicated" as const,
      datasetId: rights.datasetId,
      release: rights.release,
      rightsHolder: rights.rightsHolder,
      licenseId: rights.licenseId,
      evidenceReference: rights.evidenceReference,
      rightsEvidenceUrl: rights.rightsEvidenceUrl,
      segmentCount: validation.segmentCount,
      storyCount: validation.storyCount,
      examplesBySplit: Object.freeze(examplesBySplit),
      examplesByTask: Object.freeze(examplesByTask),
      uncertainJudgmentsSkipped,
      annotatorAgreementByTask: validation.annotatorAgreementByTask,
      adjudicatedDisagreements: validation.adjudicatedDisagreements,
      labelsAreHumanAdjudicated: true as const,
      rawTextPublished: false as const
    })
  });
}
