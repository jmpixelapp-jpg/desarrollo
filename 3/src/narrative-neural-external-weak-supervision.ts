import {
  NarrativeNeuralExternalExample,
  NarrativeNeuralExternalRightsLayer,
  validateNarrativeNeuralRightsReviewedExternalPackage
} from "./narrative-neural-external-package.js";
import { hasNarrativeWeakSignal } from "./narrative-neural-corpus-supervision.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

const PROJECT_RIGHTS_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/PROJECT_PERMISSIONS.md";
const PROJECT_ANNOTATION_LICENSE = "project-owned-internal" as const;
const WEAK_LABEL_METHOD = "COMPRENSION-30 deterministic multilingual lexical/structural weak supervision v1; automated, not human-reviewed, never gold";

type SourceRightsManifest = Omit<
  NarrativeNeuralExternalExample["rightsManifest"],
  "annotationLicenseId" | "rightsLayers"
> & {
  readonly rightsLayers: readonly NarrativeNeuralExternalRightsLayer[];
};

export interface NarrativeNeuralExternalRawFragment {
  readonly id: string;
  readonly text: string;
  readonly genre: string;
  readonly language: string;
  readonly variant: string;
  readonly provenance: NarrativeNeuralExternalExample["provenance"];
  readonly continuity: NonNullable<NarrativeNeuralExternalExample["continuity"]>;
  readonly rightsManifest: SourceRightsManifest;
  readonly variantReview?: NarrativeNeuralExternalExample["variantReview"];
}

export interface NarrativeNeuralWeakPackageReport {
  readonly status: "weak-package-prepared";
  readonly sourceFragments: number;
  readonly examples: number;
  readonly examplesByTask: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly labelDistributionByTask: Readonly<Record<NarrativeNeuralTask, { readonly signalPresent: number; readonly signalAbsent: number }>>;
  /** Aggregate weak-label balance for each exact locale; contains no source text or work IDs. */
  readonly targetLocaleCoverage: {
    readonly targetLanguageCount: number;
    readonly targetVariantCount: number;
    readonly observedLanguageVariantCount: number;
    readonly observedLanguageVariants: readonly string[];
    readonly missingLanguageVariants: readonly string[];
  };
  readonly coverageByLanguageVariant: Readonly<Record<string, {
    readonly sourceFragments: number;
    readonly byTask: Readonly<Record<NarrativeNeuralTask, { readonly signalPresent: number; readonly signalAbsent: number }>>;
    readonly bySplit: Readonly<Record<"train" | "calibration" | "test", {
      readonly sourceFragments: number;
      readonly byTask: Readonly<Record<NarrativeNeuralTask, { readonly signalPresent: number; readonly signalAbsent: number }>>;
    }>>;
    /** True only when every task has both weak-label classes in this locale's train split. */
    readonly trainReadyForAllTasks: boolean;
    readonly trainTasksMissingClassCoverage: readonly NarrativeNeuralTask[];
  }>>;
  readonly labelQuality: "weak-not-human-gold";
  readonly sourceTextPersistedByThisFunction: false;
  readonly limitations: readonly string[];
}

/** Builds eight explicitly weak, project-owned labels per licensed source fragment. */
export function prepareNarrativeNeuralWeakExternalPackage(
  fragments: readonly NarrativeNeuralExternalRawFragment[],
  generatedAt: string
): {
  readonly examples: readonly NarrativeNeuralExternalExample[];
  readonly report: NarrativeNeuralWeakPackageReport;
} {
  if (!Array.isArray(fragments) || fragments.length < 6 || fragments.length > 12500) {
    throw new RangeError("Se requieren entre 6 y 12.500 fragmentos narrativos externos.");
  }
  const generatedDate = typeof generatedAt === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(generatedAt)
    ? new Date(generatedAt + "T00:00:00.000Z") : new Date(Number.NaN);
  if (!Number.isFinite(generatedDate.getTime()) || generatedDate.toISOString().slice(0, 10) !== generatedAt) {
    throw new TypeError("generatedAt debe ser una fecha ISO calendárica real (YYYY-MM-DD).");
  }
  const examples: NarrativeNeuralExternalExample[] = [];
  const counts: Record<NarrativeNeuralTask, number> = {
    character: 0, memory: 0, event: 0, dialogue: 0,
    reference: 0, temporal: 0, causal: 0, coherence: 0
  };
  const labelDistribution: Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }> = {
    character: { signalPresent: 0, signalAbsent: 0 }, memory: { signalPresent: 0, signalAbsent: 0 },
    event: { signalPresent: 0, signalAbsent: 0 }, dialogue: { signalPresent: 0, signalAbsent: 0 },
    reference: { signalPresent: 0, signalAbsent: 0 }, temporal: { signalPresent: 0, signalAbsent: 0 },
    causal: { signalPresent: 0, signalAbsent: 0 }, coherence: { signalPresent: 0, signalAbsent: 0 }
  };
  const coverageByLanguageVariant = new Map<string, {
    sourceFragments: number;
    byTask: Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>;
    bySplit: Record<"train" | "calibration" | "test", {
      sourceFragments: number;
      byTask: Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>;
    }>;
  }>();
  const fragmentIds = new Set<string>();
  for (let index = 0; index < fragments.length; index += 1) {
    const fragment = fragments[index]!;
    if (!fragment || typeof fragment.id !== "string" || !fragment.id.trim() ||
        fragmentIds.has(fragment.id) || typeof fragment.text !== "string" || !fragment.text.trim() ||
        typeof fragment.genre !== "string" || typeof fragment.language !== "string" || !fragment.language.trim() ||
        typeof fragment.variant !== "string" || !fragment.variant.trim() ||
        !fragment.provenance || fragment.provenance.origin !== "external-corpus" ||
        fragment.provenance.rightsVerified !== true ||
        fragment.continuity?.continuityId !== fragment.provenance.workId ||
        !Number.isSafeInteger(fragment.continuity.sequenceIndex) || fragment.continuity.sequenceIndex < 0 ||
        (fragment.continuity.sequenceOffset !== undefined &&
          (!Number.isSafeInteger(fragment.continuity.sequenceOffset) || fragment.continuity.sequenceOffset < 0)) ||
        !fragment.rightsManifest || !Array.isArray(fragment.rightsManifest.rightsLayers) ||
        fragment.rightsManifest.rightsLayers.some((layer: NarrativeNeuralExternalRightsLayer) => layer.layer === "annotation")) {
      throw new TypeError("Fragmento externo o procedencia/continuidad inválidos en índice " + index + ".");
    }
    fragmentIds.add(fragment.id);
    const purpose = fragment.provenance.split === "train" ? "training" :
      fragment.provenance.split === "calibration" ? "calibration" :
      fragment.provenance.split === "test" ? "evaluation" : undefined;
    const approvedVariants = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[fragment.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    if (!approvedVariants || !approvedVariants.includes(fragment.variant)) {
      throw new TypeError("Idioma/variante fuera del catálogo objetivo 30/97 en fragmento " + fragment.id + ".");
    }
    if (!purpose) throw new TypeError("Partición train/calibration/test requerida por fragmento.");
    const annotationLayer: NarrativeNeuralExternalRightsLayer = Object.freeze({
      layer: "annotation",
      licenseId: PROJECT_ANNOTATION_LICENSE,
      evidenceUrl: PROJECT_RIGHTS_URL,
      rightsReview: Object.freeze({
        status: "approved",
        reviewerReference: "project-owner-authorized-weak-supervision",
        reviewedAt: generatedAt,
        method: "Project-owned automated annotation rights review under repository permissions",
        jurisdiction: fragment.rightsManifest.jurisdiction,
        evidenceUrl: PROJECT_RIGHTS_URL
      }),
      permissions: Object.freeze({
        download: true, storage: true, processing: true, training: true,
        evaluation: true, commercialUse: true, redistribution: false
      }),
      attributionRequired: false
    });
    const rightsManifest = Object.freeze({
      ...fragment.rightsManifest,
      annotationLicenseId: PROJECT_ANNOTATION_LICENSE,
      rightsLayers: Object.freeze([...fragment.rightsManifest.rightsLayers, annotationLayer])
    });
    const localeKey = fragment.language + "/" + fragment.variant;
    let localeCoverage = coverageByLanguageVariant.get(localeKey);
    const emptyTaskCounts = () => Object.fromEntries((Object.keys(counts) as NarrativeNeuralTask[]).map(task => [
      task, { signalPresent: 0, signalAbsent: 0 }
    ])) as Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>;
    if (!localeCoverage) {
      localeCoverage = {
        sourceFragments: 0,
        byTask: emptyTaskCounts(),
        bySplit: {
          train: { sourceFragments: 0, byTask: emptyTaskCounts() },
          calibration: { sourceFragments: 0, byTask: emptyTaskCounts() },
          test: { sourceFragments: 0, byTask: emptyTaskCounts() }
        }
      };
      coverageByLanguageVariant.set(localeKey, localeCoverage);
    }
    localeCoverage.sourceFragments += 1;
    localeCoverage.bySplit[fragment.provenance.split].sourceFragments += 1;
    for (const task of Object.keys(counts) as NarrativeNeuralTask[]) {
      const signalPresent = hasNarrativeWeakSignal(task, fragment.text, fragment.genre);
      const label = signalPresent ? "signal-present" : "signal-absent";
      localeCoverage.byTask[task][signalPresent ? "signalPresent" : "signalAbsent"] += 1;
      localeCoverage.bySplit[fragment.provenance.split].byTask[task][signalPresent ? "signalPresent" : "signalAbsent"] += 1;
      if (signalPresent) labelDistribution[task].signalPresent += 1;
      else labelDistribution[task].signalAbsent += 1;
      const example: NarrativeNeuralExternalExample = Object.freeze({
        id: fragment.id + ":" + task,
        task,
        text: fragment.text,
        label,
        language: fragment.language,
        variant: fragment.variant,
        provenance: Object.freeze({ ...fragment.provenance, purpose }),
        continuity: Object.freeze({ ...fragment.continuity }),
        rightsManifest,
        ...(fragment.variantReview ? { variantReview: fragment.variantReview } : {}),
        annotationProvenance: Object.freeze({
          status: "weak",
          method: WEAK_LABEL_METHOD,
          licenseId: PROJECT_ANNOTATION_LICENSE,
          rightsVerified: true,
          rightsEvidenceUrl: PROJECT_RIGHTS_URL,
          reviewerReference: "automated-weak-supervision-v1",
          reviewedAt: generatedAt
        })
      });
      examples.push(example);
      counts[task] += 1;
    }
  }
  const accepted = validateNarrativeNeuralRightsReviewedExternalPackage(examples);
  const targetLanguageVariants = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, variants]) => variants.map(variant => language + "/" + variant))
    .sort((left, right) => left.localeCompare(right));
  const observedLanguageVariants = [...coverageByLanguageVariant.keys()].sort((left, right) => left.localeCompare(right));
  const observedLocaleSet = new Set(observedLanguageVariants);
  const missingLanguageVariants = targetLanguageVariants.filter(locale => !observedLocaleSet.has(locale));
  const splitWorks = new Map<string, Set<string>>();
  const chaptersBySplitAndWork = new Map<string, Map<string, Set<number>>>();
  for (const example of accepted) {
    const split = example.provenance.split;
    const canonicalWorkId = example.provenance.canonicalWorkId;
    const canonicalWorks = splitWorks.get(split) ?? new Set<string>();
    canonicalWorks.add(canonicalWorkId);
    splitWorks.set(split, canonicalWorks);
    // Chapter ordering remains scoped to a concrete edition/translation (workId);
    // leakage prevention is scoped to the canonical underlying work.
    const workId = example.provenance.workId;
    const byWork = chaptersBySplitAndWork.get(split) ?? new Map<string, Set<number>>();
    const chapters = byWork.get(workId) ?? new Set<number>();
    chapters.add(example.continuity!.sequenceIndex);
    byWork.set(workId, chapters);
    chaptersBySplitAndWork.set(split, byWork);
  }
  for (const split of ["train", "calibration", "test"]) {
    if (!splitWorks.has(split)) throw new RangeError("Falta la partición narrativa " + split + ".");
    const incomplete = [...chaptersBySplitAndWork.get(split)!.values()].filter(chapters => chapters.size < 2);
    if (incomplete.length) throw new RangeError("Cada obra de " + split + " requiere al menos dos fragmentos ordenados.");
  }
  const trainWorks = splitWorks.get("train")!;
  for (const split of ["calibration", "test"]) {
    for (const canonicalWorkId of splitWorks.get(split)!) {
      if (trainWorks.has(canonicalWorkId)) throw new RangeError("La obra canónica " + canonicalWorkId + " (incluidas ediciones/traducciones) no puede cruzar particiones.");
    }
  }
  for (const canonicalWorkId of splitWorks.get("calibration")!) {
    if (splitWorks.get("test")!.has(canonicalWorkId)) throw new RangeError("La obra canónica " + canonicalWorkId + " (incluidas ediciones/traducciones) no puede cruzar particiones.");
  }
  const trainingLabels = new Map<NarrativeNeuralTask, Set<string>>();
  for (const example of accepted) {
    if (example.provenance.split !== "train") continue;
    const labels = trainingLabels.get(example.task) ?? new Set<string>();
    labels.add(example.label);
    trainingLabels.set(example.task, labels);
  }
  const underdetermined = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter((task: NarrativeNeuralTask) =>
    (trainingLabels.get(task)?.size ?? 0) < 2);
  if (underdetermined.length) {
    throw new RangeError("La supervisión débil no produce dos clases en train para: " + underdetermined.join(", ") + ".");
  }
  return Object.freeze({
    examples: accepted,
    report: Object.freeze({
      status: "weak-package-prepared",
      sourceFragments: fragments.length,
      examples: accepted.length,
      examplesByTask: Object.freeze(counts),
      labelDistributionByTask: Object.freeze(Object.fromEntries(
        Object.entries(labelDistribution).map(([task, distribution]) => [task, Object.freeze(distribution)])
      ) as Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>),
      targetLocaleCoverage: Object.freeze({
        targetLanguageCount: Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).length,
        targetVariantCount: targetLanguageVariants.length,
        observedLanguageVariantCount: observedLanguageVariants.length,
        observedLanguageVariants: Object.freeze(observedLanguageVariants),
        missingLanguageVariants: Object.freeze(missingLanguageVariants)
      }),
      coverageByLanguageVariant: Object.freeze(Object.fromEntries(
        [...coverageByLanguageVariant.entries()].sort(([left], [right]) => left.localeCompare(right))
          .map(([locale, coverage]) => {
            const trainTasksMissingClassCoverage = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => {
              const distribution = coverage.bySplit.train.byTask[task];
              return distribution.signalPresent === 0 || distribution.signalAbsent === 0;
            });
            const freezeTaskCounts = (values: Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>) =>
              Object.freeze(Object.fromEntries(
                Object.entries(values).map(([task, distribution]) => [task, Object.freeze(distribution)])
              ) as Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>);
            return [locale, Object.freeze({
              sourceFragments: coverage.sourceFragments,
              byTask: freezeTaskCounts(coverage.byTask),
              bySplit: Object.freeze(Object.fromEntries(
                (["train", "calibration", "test"] as const).map(split => [split, Object.freeze({
                  sourceFragments: coverage.bySplit[split].sourceFragments,
                  byTask: freezeTaskCounts(coverage.bySplit[split].byTask)
                })])
              ) as Record<"train" | "calibration" | "test", {
                sourceFragments: number;
                byTask: Readonly<Record<NarrativeNeuralTask, { signalPresent: number; signalAbsent: number }>>;
              }>),
              trainReadyForAllTasks: trainTasksMissingClassCoverage.length === 0,
              trainTasksMissingClassCoverage: Object.freeze(trainTasksMissingClassCoverage)
            })];
          })
      )),
      labelQuality: "weak-not-human-gold",
      sourceTextPersistedByThisFunction: false,
      limitations: Object.freeze([
        "Las etiquetas se generan mediante señales léxicas/estructurales débiles y no son anotaciones humanas gold.",
        "El validador exige una licencia que permita explícitamente entrenamiento, evaluación y uso comercial, con revisión jurídica independiente por capa.",
        "Los fragmentos deben proceder de un corpus privado autorizado y llevar particiones por obra completas.",
        "Las métricas obtenidas con estas etiquetas miden concordancia weak-label, no comprensión narrativa humana."
      ])
    })
  });
}
