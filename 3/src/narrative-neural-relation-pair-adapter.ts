import type {
  NarrativeNeuralExample,
  NarrativeNeuralProvenance,
  NarrativeNeuralTask
} from "./narrative-neural-engine.js";

export type NarrativeNeuralRelationTask = Extract<NarrativeNeuralTask, "causal" | "temporal" | "coherence">;

export interface NarrativeNeuralRelationPairInput {
  readonly id: string;
  readonly task: NarrativeNeuralRelationTask;
  /** Earlier/source event or proposition in the directed relation. */
  readonly sourceEventText: string;
  /** Later/target event or proposition in the directed relation. */
  readonly targetEventText: string;
  /** Source annotation label; e.g. cause, enable, prevent, before, after. */
  readonly relationLabel: string;
  readonly language: string;
  readonly variant: string;
  readonly provenance: NarrativeNeuralProvenance;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

export function toNarrativeNeuralRelationExample(
  input: NarrativeNeuralRelationPairInput
): NarrativeNeuralExample {
  invariant(input && typeof input.id === "string" && /^[A-Za-z0-9._:-]{1,160}$/u.test(input.id),
    "Identificador de relación vacío o inválido.");
  invariant(input.task === "causal" || input.task === "temporal" || input.task === "coherence",
    "La relación debe pertenecer a causalidad, temporalidad o coherencia.");
  invariant(typeof input.sourceEventText === "string" && input.sourceEventText.trim() === input.sourceEventText &&
    input.sourceEventText.length > 0 && input.sourceEventText.length <= 16_384,
    "Texto del evento origen vacío o fuera de rango.");
  invariant(typeof input.targetEventText === "string" && input.targetEventText.trim() === input.targetEventText &&
    input.targetEventText.length > 0 && input.targetEventText.length <= 16_384 &&
    input.targetEventText !== input.sourceEventText,
    "Texto del evento destino vacío, duplicado o fuera de rango.");
  invariant(typeof input.relationLabel === "string" &&
    /^[a-z][a-z0-9-]{0,63}$/u.test(input.relationLabel),
    "Etiqueta de relación inválida.");
  invariant(typeof input.language === "string" && input.language.length > 0 &&
    typeof input.variant === "string" && input.variant.length > 0,
    "Idioma o variante ausente.");
  const provenance = input.provenance;
  invariant(provenance && provenance.rightsVerified === true &&
    typeof provenance.sourceId === "string" && provenance.sourceId.length > 0 &&
    typeof provenance.workId === "string" && provenance.workId.length > 0 &&
    (provenance.canonicalWorkId === undefined ||
      (typeof provenance.canonicalWorkId === "string" && provenance.canonicalWorkId.length > 0 &&
        provenance.canonicalWorkId.trim() === provenance.canonicalWorkId)) &&
    typeof provenance.release === "string" && provenance.release.length > 0 &&
    typeof provenance.licenseId === "string" && provenance.licenseId.length > 0,
    "La relación requiere procedencia, identidad canónica válida cuando exista y derechos verificados.");
  invariant((provenance.purpose === "training" && provenance.split === "train") ||
    (provenance.purpose === "calibration" && provenance.split === "calibration") ||
    (provenance.purpose === "evaluation" && provenance.split === "test"),
    "El propósito y el split de la relación no coinciden.");

  // Role markers preserve direction. The sequence encoder sees the pair jointly,
  // rather than reducing a causal/temporal task to a document-level keyword flag.
  const text = "RELATION_TASK " + input.task.toUpperCase() +
    " SOURCE_EVENT " + input.sourceEventText +
    " TARGET_EVENT " + input.targetEventText;
  return Object.freeze({
    id: input.id,
    task: input.task,
    text,
    label: input.relationLabel,
    language: input.language,
    variant: input.variant,
    provenance: Object.freeze({ ...provenance })
  });
}

export function prepareNarrativeNeuralRelationExamples(
  pairs: readonly NarrativeNeuralRelationPairInput[]
): readonly NarrativeNeuralExample[] {
  invariant(pairs.length > 0, "No hay pares narrativos para preparar.");
  const ids = new Set<string>();
  const workSplits = new Map<string, string>();
  const examples = pairs.map(pair => {
    const example = toNarrativeNeuralRelationExample(pair);
    invariant(!ids.has(example.id), "Identificador de par duplicado: " + example.id);
    ids.add(example.id);
    const identities = [
      JSON.stringify(["source-work", example.provenance.sourceId, example.provenance.workId]),
      ...(example.provenance.canonicalWorkId === undefined ? [] :
        [JSON.stringify(["canonical-work", example.provenance.canonicalWorkId])])
    ];
    for (const identity of identities) {
      const priorSplit = workSplits.get(identity);
      invariant(priorSplit === undefined || priorSplit === example.provenance.split,
        "Una misma identidad de obra aparece en más de un split.");
      workSplits.set(identity, example.provenance.split);
    }
    return example;
  });
  return Object.freeze(examples);
}
