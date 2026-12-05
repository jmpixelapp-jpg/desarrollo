import test from "node:test";
import assert from "node:assert/strict";
import { discoverPronounAntecedentCandidates } from "../../../2/dist/index.js";
import { understandMultilingualProject } from "../../dist/multilingual-project-understanding.js";

test("passes Area 2 pronoun antecedent findings into Area 3 project understanding without confirming reference",()=>{
 const snapshot={projectId:"cross-area-dialogue",documentId:"chapter-1",revision:3,language:"es",sourceFormat:"txt",text:"Ana dijo que él volvería."};
 const start=snapshot.text.indexOf("él"),end=start+2;
 const discovery=discoverPronounAntecedentCandidates({
  snapshot,
  entities:[],
  references:[{role:"speaker",pronoun:"él",evidence:{projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt:snapshot.text.slice(start,end)},resolutionStatus:"unresolved"}]
 });
 assert.equal(discovery.findings.length,1);
 assert.equal(discovery.findings[0].value.candidateStatus,"unresolved");
 const report=understandMultilingualProject({
  projectId:snapshot.projectId,
  documents:[{snapshot}],
  pronounAntecedentDiscoveries:[{snapshot,discovery}]
 });
 assert.equal(report.counts.importedPronounAntecedentFindings,1);
 assert.equal(report.pronounAntecedentImports[0].references[0].resolutionStatus,"not-confirmed");
 assert.equal(report.pronounAntecedentImports[0].references[0].candidateStatus,"unresolved");
 assert.equal(report.documents[0].dialogueReferenceContext.unmatchedReferenceCount,1);
 assert.equal(report.documents[0].dialogueReferenceContext.items.length,0);
});

test("retains an empty Area 2 discovery report and its document provenance",()=>{
 const snapshot={projectId:"cross-area-dialogue",documentId:"chapter-empty",revision:1,language:"en",sourceFormat:"txt",text:"No explicit participant pronoun appears."};
 const discovery={status:"complete",findings:[],processedReferences:0,warnings:[],omissions:[]};
 const report=understandMultilingualProject({projectId:snapshot.projectId,documents:[{snapshot}],pronounAntecedentDiscoveries:[{snapshot,discovery}]});
 assert.equal(report.pronounAntecedentImports.length,1);
 assert.equal(report.pronounAntecedentImports[0].references.length,0);
 assert.equal(report.counts.importedPronounAntecedentFindings,0);
});

test("rejects Area 2 pronoun findings from a different snapshot revision",()=>{
 const snapshot={projectId:"cross-area-dialogue",documentId:"chapter-stale",revision:2,language:"es",sourceFormat:"txt",text:"Ana dijo que él volvería."};
 const stale={...snapshot,revision:1};
 const discovery={status:"complete",findings:[],processedReferences:0,warnings:[],omissions:[]};
 assert.throws(()=>understandMultilingualProject({projectId:snapshot.projectId,documents:[{snapshot}],pronounAntecedentDiscoveries:[{snapshot:stale,discovery}]}),/snapshot exacto/u);
});
