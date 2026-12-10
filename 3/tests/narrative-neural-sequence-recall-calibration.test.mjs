import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,
  selectNarrativeNeuralRecallAwareThreshold
} from "../dist/narrative-neural-sequence-engine.js";

test("F2 calibration recovers positives without dropping negative recall below 50%",()=>{
  const rows=[
    {probability:0.21,positive:true},
    {probability:0.36,positive:true},
    {probability:0.20,positive:false},
    {probability:0.35,positive:false},
    {probability:0.40,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(NARRATIVE_NEURAL_CALIBRATION_POSITIVE_F_BETA,2);
  assert.equal(threshold,0.36);
  const tp=rows.filter(row=>row.positive&&row.probability>=threshold).length;
  const fp=rows.filter(row=>!row.positive&&row.probability>=threshold).length;
  const negatives=rows.filter(row=>!row.positive).length;
  assert.equal(tp,1);
  assert.ok(tp/(tp+fp)>=2/5);
  assert.ok((negatives-fp)/negatives>=0.5);
});

test("one-class calibration keeps the neutral threshold",()=>{
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.9,positive:true},{probability:0.8,positive:true}
  ]),0.5);
  assert.equal(selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.1,positive:false},{probability:0.2,positive:false}
  ]),0.5);
});

test("invalid calibration scores and empty inputs are rejected",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([]),/vacía/u);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:1.1,positive:true}
  ]),/inválida/u);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.2,positive:"yes"}
  ]),/inválida/u);
});
test("searches observed low-probability boundaries when rare positives are genuinely separable",()=>{
  const rows=[
    {probability:0.001,positive:true},
    {probability:0.002,positive:true},
    ...Array.from({length:8},(_,index)=>({probability:0.0001+index*0.0001,positive:false}))
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.ok(threshold>0.0008&&threshold<=0.001);
  assert.equal(rows.filter(row=>row.positive&&row.probability>=threshold).length,2);
  assert.equal(rows.filter(row=>!row.positive&&row.probability>=threshold).length,0);
});


test("prior-adjusted F2 corrects positive-enriched calibration toward DATA-77 prevalence",()=>{
  const rows=[
    {probability:0.9,positive:true},{probability:0.65,positive:true},
    {probability:0.45,positive:true},{probability:0.3,positive:true},
    {probability:0.7,positive:false},{probability:0.6,positive:false},
    {probability:0.5,positive:false},{probability:0.4,positive:false},
    {probability:0.2,positive:false},{probability:0.1,positive:false}
  ];
  const unweighted=selectNarrativeNeuralRecallAwareThreshold(rows);
  const targetPositivePrior=0.1, calibrationPositivePrior=0.4;
  const weighted=rows.map(row=>({...row,weight:row.positive
    ? targetPositivePrior/calibrationPositivePrior
    : (1-targetPositivePrior)/(1-calibrationPositivePrior)}));
  const adjusted=selectNarrativeNeuralRecallAwareThreshold(weighted);
  assert.ok(adjusted>=unweighted,
    "Una prevalencia positiva real menor debe elevar la frontera frente a una calibración enriquecida en positivos.");
  assert.ok(adjusted>=0.6,
    "La corrección de prevalencia debe conservar el ajuste hacia el prior positivo de DATA-77.");
  let tp=0,fp=0,tn=0;
  for(const row of weighted){
    const predicted=row.probability>=adjusted;
    const weight=row.weight;
    if(row.positive&&predicted)tp+=weight;
    else if(!row.positive&&predicted)fp+=weight;
    else if(!row.positive)tn+=weight;
  }
  assert.ok(tp/(tp+fp)>=targetPositivePrior,
    "La precisión positiva debe superar la prevalencia real ajustada.");
  assert.ok(tn/(tn+fp)>=0.5,
    "La calibración no debe sacrificar más de la mitad de los negativos.");
});

test("rejects invalid importance weights during threshold calibration",()=>{
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold([
    {probability:0.2,positive:true,weight:0},
    {probability:0.8,positive:false}
  ]),/inválida/u);
});


test("maximizes positive F2 only when precision beats prevalence and negative recall stays at least 50%",()=>{
  const rows=[
    {probability:0.61,positive:true},
    {probability:0.31,positive:true},
    {probability:0.71,positive:false},
    {probability:0.21,positive:false},
    {probability:0.11,positive:false},
    {probability:0.06,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(threshold,0.31);
  const predicted=rows.filter(row=>row.probability>=threshold);
  const tp=predicted.filter(row=>row.positive).length;
  const fp=predicted.filter(row=>!row.positive).length;
  const negatives=rows.filter(row=>!row.positive).length;
  assert.ok(tp/(tp+fp)>=2/6);
  assert.ok((negatives-fp)/negatives>=0.5);
});

test("falls back conservatively when no threshold beats the positive-prior baseline",()=>{
  const rows=[
    {probability:0.1,positive:true},
    {probability:0.2,positive:true},
    {probability:0.8,positive:false},
    {probability:0.9,positive:false}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.ok(threshold>=0.8);
  assert.equal(rows.filter(row=>row.positive&&row.probability>=threshold).length,0);
});
