import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeGlobalCoherence, adaptEditorialFindingsForGlobalCoherence, createEditorialFinding } from "../dist/index.js";
const text="A: Ana ocultó la carta. B: Bruno descubrió la verdad. C: La alianza terminó. D: El objetivo cambió. E: El conflicto siguió abierto. F: La promesa fue cumplida. G: La ciudad quedó aislada. H: El grupo regresó. I: La deuda desapareció. J: La decisión fue revisada. K: El pacto se rompió. L: La búsqueda terminó.";
const snapshot={projectId:"p",documentId:"d",revision:3,language:"es",sourceFormat:"txt",text};
function ev(part){const start=text.indexOf(part);assert.notEqual(start,-1);return{projectId:"p",documentId:"d",revision:3,start,end:start+part.length,excerpt:part};}
function obs(id,audit,domain,part,extra={}){return{observationId:id,auditId:audit,domain,subjectIds:["ana"],classification:"observed-change",severity:"moderate",status:"supported",timelineId:"main",chronologyOrder:1,evidence:[ev(part)],...extra};}
function link(id,source,target,part,relation="supports",extra={}){return{linkId:id,sourceObservationId:source,targetObservationId:target,relation,status:"supported",evidence:ev(part),...extra};}
function audit(observations,links){return auditNarrativeGlobalCoherence({requestId:"global-coherence",snapshot,observations,links});}
test("groups observations from different audits into a connected coherence cluster",()=>{const r=audit([obs("o1","character-audit","character","A: Ana ocultó la carta."),obs("o2","plot-audit","subplot","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.")]);assert.equal(r.indexedAudits,2);assert.equal(r.indexedClusters,1);assert.deepEqual(r.clusters[0].domains,["character","subplot"]);assert.equal(r.clusters[0].relationCount,1);});
test("flags an explicitly annotated contradiction without inferring one",()=>{const r=audit([obs("o1","character-audit","character","A: Ana ocultó la carta."),obs("o2","continuity-audit","relationship","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.","contradicts")]);assert.ok(r.signals.some(x=>x.reason==="explicit-observation-contradiction"));assert.equal(r.clusters[0].contradictionCount,1);});
test("does not flag supported links as contradictions",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.","supports")]);assert.ok(!r.signals.some(x=>x.reason==="explicit-observation-contradiction"));});
test("detects a dependency that points forward in the same timeline",()=>{const r=audit([obs("o1","a","goal","A: Ana ocultó la carta.",{chronologyOrder:1}),obs("o2","b","decision","B: Bruno descubrió la verdad.",{chronologyOrder:2})],[link("l1","o1","o2","C: La alianza terminó.","depends-on")]);assert.ok(r.signals.some(x=>x.reason==="dependency-points-forward-in-time"));assert.equal(r.clusters[0].unresolvedDependencyCount,1);});
test("detects dependencies across incompatible timelines",()=>{const r=audit([obs("o1","a","goal","A: Ana ocultó la carta.",{timelineId:"main"}),obs("o2","b","action","B: Bruno descubrió la verdad.",{timelineId:"alternate"})],[link("l1","o1","o2","C: La alianza terminó.","depends-on")]);assert.ok(r.signals.some(x=>x.reason==="dependency-crosses-timelines"));});
test("accepts a dependency whose prerequisite is chronologically earlier",()=>{const r=audit([obs("o1","a","goal","A: Ana ocultó la carta.",{chronologyOrder:3}),obs("o2","b","decision","B: Bruno descubrió la verdad.",{chronologyOrder:1})],[link("l1","o1","o2","C: La alianza terminó.","depends-on")]);assert.ok(!r.signals.some(x=>x.reason==="dependency-points-forward-in-time"));});
test("reports an explicitly supported dependency cycle with exact link evidence only",()=>{
  const observations=[
    obs("o1","character-audit","character","A: Ana ocultó la carta.",{chronologyOrder:1}),
    obs("o2","goal-audit","goal","B: Bruno descubrió la verdad.",{chronologyOrder:2}),
    obs("o3","plot-audit","subplot","C: La alianza terminó.",{chronologyOrder:3})
  ];
  const links=[
    link("l1","o1","o2","D: El objetivo cambió.","depends-on"),
    link("l2","o2","o3","E: El conflicto siguió abierto.","depends-on"),
    link("l3","o3","o1","F: La promesa fue cumplida.","depends-on")
  ];
  const r=audit(observations,links);
  const cycles=r.signals.filter(x=>x.reason==="dependency-cycle");
  assert.equal(cycles.length,1);
  assert.deepEqual(cycles[0].observationIds,["o1","o2","o3"]);
  assert.deepEqual(cycles[0].auditIds,["character-audit","goal-audit","plot-audit"]);
  assert.deepEqual(cycles[0].linkIds,["l1","l2","l3"]);
  assert.deepEqual(cycles[0].evidence.map(x=>x.excerpt).sort(),[
    "D: El objetivo cambió.","E: El conflicto siguió abierto.","F: La promesa fue cumplida."
  ]);
  assert.equal(r.clusters[0].unresolvedDependencyCount,3);
});
test("keeps acyclic branches outside the strongly connected dependency cycle",()=>{
  const observations=[
    obs("o1","a","character","A: Ana ocultó la carta."),
    obs("o2","b","goal","B: Bruno descubrió la verdad."),
    obs("o3","c","subplot","C: La alianza terminó.")
  ];
  const links=[
    link("l1","o1","o2","D: El objetivo cambió.","depends-on"),
    link("l2","o2","o1","E: El conflicto siguió abierto.","depends-on"),
    link("l3","o2","o3","F: La promesa fue cumplida.","depends-on")
  ];
  const r=audit(observations,links);
  const cycles=r.signals.filter(x=>x.reason==="dependency-cycle");
  assert.equal(cycles.length,1);
  assert.deepEqual(cycles[0].observationIds,["o1","o2"]);
  assert.deepEqual(cycles[0].linkIds,["l1","l2"]);
  assert.equal(cycles[0].evidence.length,2);
});
test("does not form a dependency cycle from ambiguous links or acyclic chains",()=>{
  const observations=[
    obs("o1","a","character","A: Ana ocultó la carta."),
    obs("o2","b","goal","B: Bruno descubrió la verdad."),
    obs("o3","c","subplot","C: La alianza terminó.")
  ];
  const links=[
    link("l1","o1","o2","D: El objetivo cambió.","depends-on"),
    link("l2","o2","o3","E: El conflicto siguió abierto.","depends-on"),
    link("l3","o3","o1","F: La promesa fue cumplida.","depends-on",{status:"ambiguous"})
  ];
  const r=audit(observations,links);
  assert.equal(r.excludedAmbiguousItems,1);
  assert.equal(r.signals.filter(x=>x.reason==="dependency-cycle").length,0);
  assert.equal(r.indexedLinks,2);
});
test("finds dependency cycles iteratively on a long chain without call-stack recursion",()=>{
  const count=1200;
  const observations=Array.from({length:count},(_,i)=>
    obs("o"+String(i).padStart(4,"0"),"audit-"+i,"other","A: Ana ocultó la carta."));
  const links=Array.from({length:count},(_,i)=>
    link("l"+String(i).padStart(4,"0"),
      "o"+String(i).padStart(4,"0"),
      "o"+String((i+1)%count).padStart(4,"0"),
      "C: La alianza terminó.","depends-on"));
  const r=audit(observations,links);
  const cycles=r.signals.filter(x=>x.reason==="dependency-cycle");
  assert.equal(cycles.length,1);
  assert.equal(cycles[0].observationIds.length,count);
  assert.equal(cycles[0].linkIds.length,count);
  assert.equal(cycles[0].evidence.length,count);
});
test("reports unknown observation references",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta.")],[link("l1","o1","absent","B: Bruno descubrió la verdad.")]);assert.ok(r.signals.some(x=>x.reason==="link-references-unknown-observation"));assert.equal(r.indexedLinks,0);});
test("does not misreport an ambiguous observation as unknown",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.",{status:"ambiguous"})],[link("l1","o1","o2","C: La alianza terminó.")]);assert.equal(r.excludedAmbiguousItems,1);assert.ok(!r.signals.some(x=>x.reason==="link-references-unknown-observation"));});
test("flags unknown relation classifications",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.","unknown")]);assert.ok(r.signals.some(x=>x.reason==="link-relation-unclassified"));});
test("reports observations without cross-audit context",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[]);assert.equal(r.signals.filter(x=>x.reason==="observation-has-no-cross-audit-context").length,2);});
test("excludes ambiguous links from clusters and metrics",()=>{const r=audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.","supports",{status:"ambiguous"})]);assert.equal(r.excludedAmbiguousItems,1);assert.equal(r.indexedLinks,0);assert.equal(r.indexedClusters,0);});
test("validates exact evidence against project document and revision",()=>{assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta.",{evidence:[{...ev("A: Ana ocultó la carta."),projectId:"other"}]})],[]),/no coincide exactamente/u);});
test("validates IDs, enums, subject uniqueness and self-links",()=>{assert.throws(()=>audit([obs("o1","a","invalid","A: Ana ocultó la carta.")],[]),/domain/u);assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta.",{subjectIds:["x","x"]})],[]),/subjectIds duplicado/u);assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta.")],[link("l1","o1","o1","B: Bruno descubrió la verdad.")]),/misma observación/u);});
test("validates duplicate observation and link identifiers",()=>{assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o1","b","goal","B: Bruno descubrió la verdad.")],[]),/observationId duplicado/u);assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó."),link("l1","o1","o2","D: El objetivo cambió.")]),/linkId duplicado/u);});
test("enforces input limits and returns deterministic deeply frozen reports",()=>{assert.throws(()=>auditNarrativeGlobalCoherence({requestId:"x",snapshot:{...snapshot,text:"x".repeat(2_000_001)},observations:[],links:[]}),/2.000.000/u);assert.throws(()=>auditNarrativeGlobalCoherence({requestId:"x",snapshot,observations:Array(10_001).fill(null),links:[]}),/10.000/u);const os=[obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],ls=[link("l1","o1","o2","C: La alianza terminó.")];const r=audit(os,ls);assert.deepEqual(r,audit(os,ls));assert.ok(Object.isFrozen(r));assert.ok(Object.isFrozen(r.clusters));assert.ok(Object.isFrozen(r.clusters[0].subjectIds));assert.ok(Object.isFrozen(r.signals));});

test("rejects duplicate identifiers even when the first item is ambiguous",()=>{assert.throws(()=>audit([obs("same","a","character","A: Ana ocultó la carta.",{status:"ambiguous"}),obs("same","b","goal","B: Bruno descubrió la verdad.")],[]),/observationId duplicado/u);assert.throws(()=>audit([obs("o1","a","character","A: Ana ocultó la carta."),obs("o2","b","goal","B: Bruno descubrió la verdad.")],[link("same","o1","o2","C: La alianza terminó.","supports",{status:"ambiguous"}),link("same","o1","o2","D: El objetivo cambió.")]),/linkId duplicado/u);});

function editorialFinding(id,status,category="character-continuity",reviewState="unreviewed",parts=["A: Ana ocultó la carta."]){return createEditorialFinding(snapshot,{id,status,domain:"continuity",category,severity:"major",scope:"scene",reviewState,impact:"Revisar continuidad.",evidence:parts.map(ev),explanation:"Hallazgo de prueba.",limitations:[],extractor:{name:"fixture",version:"1.0.0"}});}
test("adapts supported editorial findings and preserves all source evidence",()=>{const finding=editorialFinding("f1","supported","character-continuity","unreviewed",["A: Ana ocultó la carta.","B: Bruno descubrió la verdad."]);const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"character-audit",finding,subjectIds:["ana"]}]);assert.equal(adapted.observations.length,1);assert.equal(adapted.observations[0].observationId,"character-audit::f1");assert.equal(adapted.observations[0].domain,"character");assert.equal(adapted.observations[0].evidence.length,2);assert.ok(Object.isFrozen(adapted.observations[0].evidence));});
test("keeps ambiguous findings explicitly ambiguous",()=>{const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding:editorialFinding("f1","ambiguous"),subjectIds:[]}]);assert.equal(adapted.observations[0].status,"ambiguous");assert.equal(audit(adapted.observations,[]).excludedAmbiguousItems,1);});
test("does not promote candidate or rejected findings into global observations",()=>{const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding:editorialFinding("candidate","candidate"),subjectIds:[]},{auditId:"audit",finding:editorialFinding("rejected","rejected"),subjectIds:[]}]);assert.equal(adapted.observations.length,0);assert.equal(adapted.skippedFindings.length,2);assert.ok(adapted.skippedFindings.every(x=>x.reason==="not-supported"));});
test("excludes findings dismissed by human review",()=>{const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding:editorialFinding("dismissed","supported","character-continuity","dismissed"),subjectIds:[]}]);assert.equal(adapted.observations.length,0);assert.equal(adapted.skippedFindings[0].reason,"dismissed-by-review");});
test("maps editorial categories into narrative domains",()=>{const findings=[["rel","relationship-continuity","relationship"],["time","temporal-continuity","timeline"],["cause","causality","causality"],["thread","open-thread","subplot"],["missing","missing-information","preparation"]];const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,findings.map(([id,category])=>({auditId:"audit-"+id,finding:editorialFinding(id,"supported",category),subjectIds:[]})));assert.deepEqual(adapted.observations.map(x=>x.domain),["relationship","timeline","causality","subplot","preparation"]);});
test("rejects duplicate source finding IDs within one audit",()=>{const finding=editorialFinding("same","supported");assert.throws(()=>adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding,subjectIds:[]},{auditId:"audit",finding,subjectIds:[]}]),/duplicado/u);});
test("rejects invalid source identities and duplicate subject IDs",()=>{const finding=editorialFinding("f1","supported");assert.throws(()=>adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"",finding,subjectIds:[]}]),/auditId/u);assert.throws(()=>adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding,subjectIds:["ana","ana"]}]),/subjectIds duplicado/u);});
test("global audit validates every evidence item from an ingested finding",()=>{const finding=editorialFinding("f1","supported","character-continuity","unreviewed",["A: Ana ocultó la carta.","B: Bruno descubrió la verdad."]);const adapted=adaptEditorialFindingsForGlobalCoherence(snapshot,[{auditId:"audit",finding,subjectIds:[]}]);const bad=[{...adapted.observations[0],evidence:[adapted.observations[0].evidence[0],{...adapted.observations[0].evidence[1],revision:4}]}];assert.throws(()=>audit(bad,[]),/no coincide exactamente/u);});

test("rejects global observation evidence offsets that split a UTF-16 surrogate pair",()=>{
  const emojiText="😀 evidencia";
  const emojiSnapshot={...snapshot,text:emojiText};
  const split={projectId:"p",documentId:"d",revision:3,start:1,end:2,
    excerpt:String.fromCharCode(0xde00)};
  const item={...obs("emoji","audit","character","A: Ana ocultó la carta."),
    evidence:[split]};
  assert.throws(()=>auditNarrativeGlobalCoherence({requestId:"unicode-global",
    snapshot:emojiSnapshot,observations:[item],links:[]}),/Unicode/u);
});

test("rejects global link evidence offsets that split a UTF-16 surrogate pair",()=>{
  const emojiText="😀 evidencia";
  const emojiSnapshot={...snapshot,text:emojiText};
  const split={projectId:"p",documentId:"d",revision:3,start:1,end:2,
    excerpt:String.fromCharCode(0xde00)};
  const observations=[
    obs("source","audit-a","character","A: Ana ocultó la carta."),
    obs("target","audit-b","goal","B: Bruno descubrió la verdad.")
  ];
  const invalidLink={...link("emoji-link","source","target","C: La alianza terminó."),
    evidence:split};
  assert.throws(()=>auditNarrativeGlobalCoherence({requestId:"unicode-link",
    snapshot:emojiSnapshot,observations,links:[invalidLink]}),/Unicode/u);
});

test("does not mistake a same-audit relation for cross-audit context",()=>{const r=audit([obs("o1","same-audit","character","A: Ana ocultó la carta."),obs("o2","same-audit","goal","B: Bruno descubrió la verdad.")],[link("l1","o1","o2","C: La alianza terminó.")]);assert.equal(r.indexedClusters,1);assert.equal(r.signals.filter(x=>x.reason==="observation-has-no-cross-audit-context").length,2);});


test("agrupa miles de componentes pequeños asignando cada vínculo una sola vez", () => {
  const pairCount = 1500;
  const observations = [];
  const links = [];
  for (let index = 0; index < pairCount; index++) {
    const left = "component-left-" + index;
    const right = "component-right-" + index;
    observations.push(
      obs(left, "audit-left-" + index, "character", "A: Ana ocultó la carta."),
      obs(right, "audit-right-" + index, "goal", "B: Bruno descubrió la verdad.")
    );
    links.push(link(
      "component-link-" + index,
      left,
      right,
      "C: La alianza terminó.",
      "supports"
    ));
  }
  const result = audit(observations, links);
  assert.equal(result.indexedObservations, pairCount * 2);
  assert.equal(result.indexedLinks, pairCount);
  assert.equal(result.indexedClusters, pairCount);
  assert.ok(result.clusters.every(cluster => cluster.relationCount === 1));
});
