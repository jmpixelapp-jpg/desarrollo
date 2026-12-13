import { createHash } from "node:crypto";

export const NARRATIVE_NEURAL_EXTERNAL_WORK_SPLIT_VERSION = "sha256-ranked-whole-work-language-stratified-70-15-15-v2";

/**
 * Assign complete source works to disjoint development/calibration/test splits.
 * Locale metadata is stratified where repeated works permit in-domain holdout;
 * assignments never inspect text or weak labels.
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
  const localeByWork=new Map();
  const worksByLocale=new Map();
  for(const example of examples){
    const language=example?.language,variant=example?.variant??language,workId=example?.provenance?.workId;
    if(typeof language!=="string"||!language.trim()||typeof variant!=="string"||!variant.trim()){
      throw new TypeError("Cada obra externa debe declarar idioma y variante canónicos para estratificar holdouts.");
    }
    const locale=language+"/"+variant;
    const prior=localeByWork.get(workId);
    if(prior!==undefined&&prior!==locale){
      throw new TypeError("Una obra externa no puede mezclar pares idioma/variante: "+workId);
    }
    localeByWork.set(workId,locale);
    if(!worksByLocale.has(locale))worksByLocale.set(locale,[]);
    if(!worksByLocale.get(locale).includes(workId))worksByLocale.get(locale).push(workId);
  }
  const ranked = workIds.map(workId => ({
    workId,
    order: createHash("sha256").update("COMPRENSION30-EXTERNAL-WORK-SPLIT-v2\\0" + workId, "utf8").digest("hex")
  })).sort((a,b) => a.order.localeCompare(b.order) || a.workId.localeCompare(b.workId));
  const trainEnd = Math.floor(ranked.length * 0.70);
  const calibrationCount = Math.max(1, Math.round(ranked.length * 0.15));
  const testCount = ranked.length-trainEnd-calibrationCount;
  if (trainEnd < 2 || calibrationCount < 1 || testCount < 1) {
    throw new RangeError("No hay suficientes obras para train/calibration/test separados.");
  }
  const rankByWork=new Map(ranked.map(item=>[item.workId,item.order]));
  const localeGroups=[...worksByLocale].map(([locale,ids])=>({
    locale,workIds:[...ids].sort((a,b)=>rankByWork.get(a).localeCompare(rankByWork.get(b))||a.localeCompare(b)),
    order:createHash("sha256").update("COMPRENSION30-LOCALE-STRATUM-v1\\0"+locale,"utf8").digest("hex")
  })).filter(group=>group.workIds.length>=2)
    .sort((a,b)=>a.order.localeCompare(b.order)||a.locale.localeCompare(b.locale));
  const splitByWork=new Map();
  let reservedCalibration=false,reservedTest=false;
  for(const group of localeGroups){
    const [first,second,third]=group.workIds;
    if(splitByWork.size<trainEnd&&!splitByWork.has(first))splitByWork.set(first,"train");
    if(second&&!reservedCalibration){splitByWork.set(second,"calibration");reservedCalibration=true;}
    else if(second&&!reservedTest){splitByWork.set(second,"test");reservedTest=true;}
    if(third&&!reservedTest){splitByWork.set(third,"test");reservedTest=true;}
    else if(third&&!reservedCalibration){splitByWork.set(third,"calibration");reservedCalibration=true;}
  }
  const forcedCounts={train:0,calibration:0,test:0};
  for(const split of splitByWork.values())forcedCounts[split]+=1;
  if(forcedCounts.train>trainEnd||forcedCounts.calibration>calibrationCount||forcedCounts.test>testCount){
    throw new RangeError("La estratificación de pares idioma/variante excede los tamaños de partición.");
  }
  let trainRemaining=trainEnd-forcedCounts.train;
  let calibrationRemaining=calibrationCount-forcedCounts.calibration;
  for(const item of ranked){
    if(splitByWork.has(item.workId))continue;
    if(trainRemaining>0){splitByWork.set(item.workId,"train");trainRemaining-=1;}
    else if(calibrationRemaining>0){splitByWork.set(item.workId,"calibration");calibrationRemaining-=1;}
    else splitByWork.set(item.workId,"test");
  }
  if(splitByWork.size!==ranked.length||trainRemaining!==0||calibrationRemaining!==0){
    throw new Error("La partición estratificada no asignó todas las obras a los tamaños previstos.");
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
      languageVariantUsedForAssignment:true,
      languageVariantOverlap:Object.freeze({
        calibrationWithTrain:Object.freeze([...new Set([...localeByWork].filter(([work,locale])=>
          splitByWork.get(work)==="calibration"&&[...localeByWork].some(([other,otherLocale])=>
            otherLocale===locale&&splitByWork.get(other)==="train")).map(([,locale])=>locale))].sort()),
        testWithTrain:Object.freeze([...new Set([...localeByWork].filter(([work,locale])=>
          splitByWork.get(work)==="test"&&[...localeByWork].some(([other,otherLocale])=>
            otherLocale===locale&&splitByWork.get(other)==="train")).map(([,locale])=>locale))].sort())
      }),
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
