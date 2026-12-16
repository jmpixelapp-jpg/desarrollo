import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralWeakLabelQualityGate,
  NARRATIVE_NEURAL_QUALITY_GATE_TASKS
} from "../dist/narrative-neural-training-quality-gate.js";

function metrics({
  positiveTruePositive=8,
  negativeTruePositive=8,
  positiveSupport=10,
  negativeSupport=10,
  positivePredicted=positiveSupport,
  negativePredicted=negativeSupport,
  accuracy
}={}) {
  const examples=positiveSupport+negativeSupport;
  return {
    examples,
    accuracy:accuracy??(positiveTruePositive+negativeTruePositive)/examples,
    byLabel:{
      "signal-present":{support:positiveSupport,predicted:positivePredicted,truePositive:positiveTruePositive},
      "signal-absent":{support:negativeSupport,predicted:negativePredicted,truePositive:negativeTruePositive}
    }
  };
}
function allTasks(value) {
  return Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.map(task=>[task,value]));
}

test("accepts all eight heads when positive recovery and balanced accuracy beat chance",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()));
  assert.equal(result.passed,true);
  assert.equal(result.tasksEvaluated,8);
  assert.deepEqual(result.failures,[]);
});

test("rejects high raw accuracy when a head predicts only the majority class",()=>{
  const rows=allTasks(metrics({
    positiveTruePositive:0,
    negativeTruePositive:90,
    positiveSupport:10,
    negativeSupport:90,
    positivePredicted:0,
    negativePredicted:100
  }));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("memory: recall positivo cero")));
  assert.ok(result.failures.some(message=>message.includes("balanced accuracy 0.5000")));
});

test("accepts a useful minority-class detector even when raw accuracy is below majority accuracy",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics({
    positiveTruePositive:6,
    negativeTruePositive:70,
    positiveSupport:10,
    negativeSupport:90
  })));
  assert.equal(result.passed,true);
});

test("rejects high recall when positive precision does not beat prevalence by 1.5x",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics({
    positiveTruePositive:8,
    negativeTruePositive:20,
    positiveSupport:10,
    negativeSupport:90,
    positivePredicted:80,
    negativePredicted:20
  })));
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("memory: precision positiva insuficiente")));
});

test("rejects chance-level balanced accuracy and incomplete task coverage",()=>{
  const rows=allTasks(metrics({positiveTruePositive:0,negativeTruePositive:10}));
  delete rows.coherence;
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.includes("balanced accuracy")));
  assert.ok(result.failures.some(message=>message.startsWith("coherence: faltan métricas")));
});

test("rejects inconsistent predicted counts instead of trusting aggregate accuracy",()=>{
  const rows=allTasks(metrics({positivePredicted:9,negativePredicted:10}));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("character: soporte o conteos")));
});

test("rejects inconsistent per-class counts instead of trusting aggregate accuracy",()=>{
  const rows=allTasks(metrics({accuracy:0.99}));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("character: exactitud agregada inconsistente")));
});

test("rejects array-shaped aggregate and class metrics",()=>{
  assert.equal(evaluateNarrativeNeuralWeakLabelQualityGate([]).passed,false);
  const rows=allTasks(metrics());
  rows.character=[];
  assert.equal(evaluateNarrativeNeuralWeakLabelQualityGate(rows).passed,false);
  const malformed=allTasks(metrics());
  malformed.memory={...metrics(),byLabel:[]};
  assert.equal(evaluateNarrativeNeuralWeakLabelQualityGate(malformed).passed,false);
});

test("accepts the exact minimum 1.5x positive-precision enrichment boundary",()=>{
  const rows=allTasks(metrics({
    positiveTruePositive:3,
    negativeTruePositive:64,
    positiveSupport:10,
    negativeSupport:90,
    positivePredicted:20,
    negativePredicted:80
  }));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,true);
});

function allTaskLanguageVariantCells() {
  const value=metrics({
    positiveTruePositive:4,
    negativeTruePositive:4,
    positiveSupport:5,
    negativeSupport:5
  });
  return Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.flatMap(task=>
    ["es/es-ES","pt/pt-BR"].map(pair=>[task+"/"+pair,value])));
}

test("requires every observed task and language-variant cell to pass the weak-label gate",()=>{
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(
    allTasks(metrics()),allTaskLanguageVariantCells(),["es/es-ES","pt/pt-BR"]);
  assert.equal(result.passed,true);
  assert.equal(result.languageVariantCellsEvaluated,16);
  const rows=allTaskLanguageVariantCells();
  rows["memory/pt/pt-BR"]=metrics({positiveTruePositive:0,negativeTruePositive:5,positiveSupport:5,negativeSupport:5});
  const failed=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),rows,["es/es-ES","pt/pt-BR"]);
  assert.equal(failed.passed,false);
  assert.ok(failed.failures.some(message=>message.startsWith("memory [pt/pt-BR]: recall positivo cero")));
});

test("retains single-class variant cells in coverage and aggregate reconstruction without inventing balanced accuracy",()=>{
  const oneClass=(label)=>({
    examples:10,accuracy:0.8,
    byLabel:{
      [label]:{support:10,predicted:10,truePositive:8}
    }
  });
  const rows=allTasks(metrics());
  const cells=Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.flatMap(task=>[
    [task+"/es/es-ES",oneClass("signal-present")],
    [task+"/pt/pt-BR",oneClass("signal-absent")]
  ]));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows,cells,["es/es-ES","pt/pt-BR"]);
  assert.equal(result.passed,true);
  assert.equal(result.languageVariantCellsEvaluated,0);
  assert.equal(result.languageVariantCellsObserved,16);
  assert.equal(result.languageVariantCellsSingleClass,16);
});

test("counts predicted minority labels in a single-gold-class cell when reconstructing aggregate confusion",()=>{
  const rows=allTasks(metrics());
  const cells=Object.fromEntries(NARRATIVE_NEURAL_QUALITY_GATE_TASKS.flatMap(task=>[
    [task+"/es/es-ES",{examples:10,accuracy:0.8,byLabel:{
      "signal-present":{support:10,predicted:8,truePositive:8},
      "signal-absent":{support:0,predicted:2,truePositive:0}
    }}],
    [task+"/pt/pt-BR",{examples:10,accuracy:0.8,byLabel:{
      "signal-present":{support:0,predicted:2,truePositive:0},
      "signal-absent":{support:10,predicted:8,truePositive:8}
    }}]
  ]));
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows,cells,["es/es-ES","pt/pt-BR"]);
  assert.equal(result.passed,true);
  assert.equal(result.languageVariantCellsObserved,16);
  assert.equal(result.languageVariantCellsSingleClass,16);
});

test("rejects malformed task-language-variant groups and empty cell coverage",()=>{
  const empty=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),{},["es/es-ES","pt/pt-BR"]);
  assert.equal(empty.passed,false);
  const malformed=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),{"unknown/es-ES":metrics()},["es/es-ES","pt/pt-BR"]);
  assert.equal(malformed.passed,false);
  assert.ok(malformed.failures.some(message=>message.includes("Grupo tarea/idioma-variante inválido")));
});

test("rejects missing task-language-variant cells that do not partition aggregate examples",()=>{
  const cells=allTaskLanguageVariantCells();
  delete cells["coherence/pt/pt-BR"];
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),cells,["es/es-ES","pt/pt-BR"]);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>message.startsWith("coherence: cobertura idioma-variante incompleta")));
});

test("requires an explicit exact target-pair catalog and rejects missing or extra cells",()=>{
  const rows=allTaskLanguageVariantCells();
  const missingCatalog=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),rows);
  assert.equal(missingCatalog.passed,false);
  assert.ok(missingCatalog.failures.some(message=>message.includes("catálogo esperado")));
  const missingCell={...rows};
  delete missingCell["memory/pt/pt-BR"];
  const missing=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),missingCell,["es/es-ES","pt/pt-BR"]);
  assert.ok(missing.failures.some(message=>message.includes("Falta celda obligatoria tarea/idioma-variante: memory/pt/pt-BR")));
  const extra={...rows,"memory/fr/fr-FR":metrics()};
  const unexpected=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),extra,["es/es-ES","pt/pt-BR"]);
  assert.ok(unexpected.failures.some(message=>message.includes("fuera del catálogo objetivo")));
  const duplicateCatalog=evaluateNarrativeNeuralWeakLabelQualityGate(allTasks(metrics()),rows,["es/es-ES","es/es-ES"]);
  assert.ok(duplicateCatalog.failures.some(message=>message.includes("catálogo esperado")));
});

test("rejects per-variant class totals that do not reconstruct aggregate confusion counts",()=>{
  const cells=allTaskLanguageVariantCells();
  cells["event/pt/pt-BR"]=metrics({
    positiveTruePositive:3,
    negativeTruePositive:4,
    positiveSupport:5,
    negativeSupport:5
  });
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(
    allTasks(metrics()),cells,["es/es-ES","pt/pt-BR"]);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>
    message.startsWith("event: la matriz por variante no reconstruye los conteos agregados de signal-present")));
});

test("rejects aggregate task keys outside the eight-head catalog",()=>{
  const rows={...allTasks(metrics()),unexpected:metrics()};
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>
    message.includes("Tarea agregada fuera del catálogo: unexpected")));
});

test("rejects extra labels in a binary task confusion matrix",()=>{
  const rows=allTasks(metrics());
  rows.memory={
    ...metrics(),
    byLabel:{
      ...metrics().byLabel,
      ambiguous:{support:1,predicted:1,truePositive:1}
    }
  };
  const result=evaluateNarrativeNeuralWeakLabelQualityGate(rows);
  assert.equal(result.passed,false);
  assert.ok(result.failures.some(message=>
    message.startsWith("memory: el catálogo de clases debe contener exactamente")));
});
