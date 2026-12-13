import { createHash } from "node:crypto";

export const NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION = "sha256-ranked-whole-work-70-15-15-v1";

/**
 * Assign complete source works to disjoint development/calibration/test splits.
 * The partition depends only on stable work IDs, never on text or weak labels.
 */
export function partitionNarrativeNeuralExternalExamplesByWork(examples) {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new RangeError("El modo external-only requiere un paquete externo admitido y no vacío.");
  }
  const workIds = [...new Set(examples.map(example => {
    const workId=example?.provenance?.workId;
    if(typeof workId!=="string"||!workId.trim()||workId!==workId.trim()) {
      throw new TypeError("Cada ejemplo externo debe conservar un workId canónico.");
    }
    return workId;
  }))];
  if (workIds.length < 10) {
    throw new RangeError("El holdout externo requiere al menos diez obras independientes.");
  }
  const ranked = workIds.map(workId => ({
    workId,
    order: createHash("sha256").update("COMPRENSION30-EXTERNAL-WORK-SPLIT-v1\\0" + workId, "utf8").digest("hex")
  })).sort((a,b) => a.order.localeCompare(b.order) || a.workId.localeCompare(b.workId));
  const trainEnd = Math.floor(ranked.length * 0.70);
  const calibrationEnd = trainEnd + Math.max(1, Math.round(ranked.length * 0.15));
  if (trainEnd < 2 || calibrationEnd >= ranked.length || ranked.length - calibrationEnd < 1) {
    throw new RangeError("No hay suficientes obras para train/calibration/test separados.");
  }
  const splitByWork = new Map();
  for (let index = 0; index < ranked.length; index += 1) {
    splitByWork.set(ranked[index].workId,
      index < trainEnd ? "train" : index < calibrationEnd ? "calibration" : "test");
  }
  const purposeBySplit = { train:"training", calibration:"calibration", test:"evaluation" };
  const partitioned = examples.map(example => {
    const split = splitByWork.get(example.provenance.workId);
    if (!split) throw new Error("Ejemplo externo sin asignación de obra.");
    return Object.freeze({
      ...example,
      provenance:Object.freeze({...example.provenance,split,purpose:purposeBySplit[split]})
    });
  });
  const worksBySplit = {train:0,calibration:0,test:0};
  const examplesBySplit = {train:0,calibration:0,test:0};
  for (const split of splitByWork.values()) worksBySplit[split] += 1;
  for (const example of partitioned) examplesBySplit[example.provenance.split] += 1;
  if (Object.values(worksBySplit).some(count => count === 0) ||
      Object.values(examplesBySplit).some(count => count === 0)) {
    throw new RangeError("La partición externa dejó un split sin obras o ejemplos.");
  }
  return Object.freeze({
    examples:Object.freeze(partitioned),
    report:Object.freeze({
      version:NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION,
      method:NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION,
      sourceWorks:workIds.length,
      worksBySplit:Object.freeze(worksBySplit),
      examplesBySplit:Object.freeze(examplesBySplit),
      noWorkCrossesPartitions:true,
      labelsUsedForAssignment:false,
      textUsedForAssignment:false
    })
  });
}

export const NARRATIVE_NEURAL_EXTERNAL_TASKS = Object.freeze([
  "character","memory","event","dialogue","reference","temporal","causal","coherence"
]);
export const NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS = Object.freeze([
  "signal-present","signal-absent"
]);

/**
 * Require genuine independent source-work support for every positive/negative
 * label in each task and partition. This validates evidence quantity only;
 * it does not assert that weak labels are correct or gold.
 */
export function assertNarrativeNeuralExternalTaskSupport(examples) {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new RangeError("La evaluación external-only requiere ejemplos admitidos.");
  }
  const splits = ["train","calibration","test"];
  const support = Object.fromEntries(NARRATIVE_NEURAL_EXTERNAL_TASKS.map(task => [
    task, Object.fromEntries(splits.map(split => [split, Object.fromEntries(
      NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS.map(label => [label,new Set()])
    )]))
  ]));
  for (const example of examples) {
    const task=example?.task, label=example?.label, split=example?.provenance?.split;
    const workId=example?.provenance?.workId;
    if (!NARRATIVE_NEURAL_EXTERNAL_TASKS.includes(task) ||
        !NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS.includes(label) ||
        !splits.includes(split) || typeof workId!=="string" ||
        !workId.trim() || workId!==workId.trim()) {
      throw new TypeError("Ejemplo external-only sin tarea, clase, partición u obra canónica.");
    }
    support[task][split][label].add(workId);
  }
  for (const task of NARRATIVE_NEURAL_EXTERNAL_TASKS) {
    for (const split of splits) {
      for (const label of NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS) {
        const requiredWorks=split==="train"?2:1;
        const actual=support[task][split][label].size;
        if (actual<requiredWorks) {
          throw new RangeError(
            "Soporte external-only insuficiente: "+task+"/"+split+"/"+label+
            " tiene "+actual+" obras; requiere "+requiredWorks+"."
          );
        }
      }
    }
  }
  const report=Object.fromEntries(NARRATIVE_NEURAL_EXTERNAL_TASKS.map(task=>[
    task,Object.fromEntries(splits.map(split=>[
      split,Object.fromEntries(NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS.map(label=>[
        label,support[task][split][label].size
      ]))
    ]))
  ]));
  return Object.freeze({
    tasks:NARRATIVE_NEURAL_EXTERNAL_TASKS.length,
    labels:[...NARRATIVE_NEURAL_EXTERNAL_BINARY_LABELS],
    minimumDistinctWorksPerLabelBySplit:Object.freeze({train:2,calibration:1,test:1}),
    byTask:Object.freeze(report),
    status:"all-eight-tasks-have-binary-label-support-from-independent-works"
  });
}
