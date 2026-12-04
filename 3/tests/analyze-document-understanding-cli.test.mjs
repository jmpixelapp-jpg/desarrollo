import test from "node:test";
import assert from "node:assert/strict";
import { analyzeDocumentSnapshotJSON, analyzeDocumentBatchJSON, runDocumentUnderstandingCli } from "../scripts/analyze-document-understanding.mjs";

const snapshot = {
  projectId: "cli-project",
  documentId: "chapter-1",
  revision: 4,
  language: "es",
  sourceFormat: "txt",
  text: 'Ana dijo: “Ella no puede volver porque llueve”.'
};

test("accepts one original snapshot JSON and returns document-level evidence", () => {
  const report = analyzeDocumentSnapshotJSON(JSON.stringify(snapshot));
  assert.equal(report.projectId, snapshot.projectId);
  assert.equal(report.documentId, snapshot.documentId);
  assert.equal(report.revision, snapshot.revision);
  assert.equal(report.language, "es");
  assert.ok(report.counts.sentences > 0);
  assert.ok(report.dialogueAttribution.candidates.some(item => item.speechCue === "dijo"));
});

test("rejects malformed JSON and non-object snapshots", () => {
  assert.throws(() => analyzeDocumentSnapshotJSON("{"), /JSON válido/u);
  assert.throws(() => analyzeDocumentSnapshotJSON("[]"), /objeto/u);
});

test("stdin mode emits a machine-readable report without changing source", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const errors = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli([], {
    stdinText: JSON.stringify(snapshot),
    stdout: output,
    stderr: errors
  });
  assert.equal(code, 0);
  assert.equal(errors.value, "");
  const report = JSON.parse(output.value);
  assert.equal(report.documentId, "chapter-1");
  assert.equal(snapshot.text, 'Ana dijo: “Ella no puede volver porque llueve”.');
});

test("help mode documents file and stdin usage", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli(["--help"], {stdout:output});
  assert.equal(code, 0);
  assert.match(output.value, /snapshot\.json/u);
  assert.match(output.value, /stdin/u);
});

test("invalid payload returns a nonzero result and a readable error", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const errors = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli([], {stdinText:"not-json",stdout:output,stderr:errors});
  assert.equal(code, 1);
  assert.match(errors.value, /JSON válido/u);
});


test("runs a project manifest through cross-document continuity and work-context integration", () => {
  const second = {...snapshot, documentId:"chapter-2", revision:5,
    language:"en", text:"Ana returned."};
  const project = {
    projectId:"cli-project",
    documents:[
      {snapshot, entityMentions:[{
        entityId:"ana", entityKind:"character", status:"supported",
        annotationOrigin:"human-authored",
        evidence:{projectId:snapshot.projectId,documentId:snapshot.documentId,
          revision:snapshot.revision,start:0,end:3,excerpt:"Ana"}
      }]},
      {snapshot:second, entityMentions:[{
        entityId:"ana", entityKind:"character", status:"supported",
        annotationOrigin:"human-authored",
        evidence:{projectId:second.projectId,documentId:second.documentId,
          revision:second.revision,start:0,end:3,excerpt:"Ana"}
      }]}
    ]
  };
  const result = analyzeDocumentBatchJSON(JSON.stringify(project));
  assert.equal(result.mode,"project");
  assert.equal(result.projectId,"cli-project");
  assert.equal(result.counts.documents,2);
  assert.equal(result.counts.languages,2);
  assert.equal(result.counts.recurringCharacters,1);
  assert.equal(result.continuity.recurringCharacters[0].documentCount,2);
  assert.ok(result.documents.every(item => item.interpretationStatus ===
    "surface-evidence-collected-semantic-resolution-pending"));
});

test("project CLI mode preserves a machine-readable report and validates malformed project manifests", async () => {
  const output = {value:"",write(chunk){this.value+=chunk;}};
  const errors = {value:"",write(chunk){this.value+=chunk;}};
  const project = {projectId:"cli-project",documents:[{snapshot}]};
  const code = await runDocumentUnderstandingCli([], {
    stdinText:JSON.stringify(project),stdout:output,stderr:errors
  });
  assert.equal(code,0);
  assert.equal(errors.value,"");
  const report = JSON.parse(output.value);
  assert.equal(report.mode,"project");
  assert.equal(report.counts.documents,1);
  assert.throws(() => analyzeDocumentBatchJSON(JSON.stringify({
    projectId:"cli-project",documents:[{snapshot:{...snapshot,projectId:"other"}}]
  })),/projectId/u);
});

test("runs chapter snapshots as an isolated batch and aggregates by language", () => {
  const second = {...snapshot, documentId:"chapter-2", language:"en", text:"Mara opened the door. Later, Mara left."};
  const result = analyzeDocumentBatchJSON(JSON.stringify({snapshots:[snapshot,second]}));
  assert.equal(result.mode,"document-batch");
  assert.equal(result.documentCount,2);
  assert.equal(result.languageCount,2);
  assert.equal(result.reports[0].documentId,"chapter-1");
  assert.equal(result.reports[1].documentId,"chapter-2");
  assert.equal(result.byLanguage.es.documents,1);
  assert.equal(result.byLanguage.en.documents,1);
  assert.ok(result.byLanguage.es.pronounReferenceCandidates>0);
  assert.ok(result.byLanguage.es.narrativeEventCandidates>0);
  assert.ok(result.byLanguage.en.narrativeSentences>0);
  assert.ok(result.byLanguage.en.temporalRelationCandidates>0);
  assert.ok(result.reports.every(report=>report.interpretationStatus==="surface-evidence-collected-semantic-resolution-pending"));
});

test("accepts JSON arrays and rejects duplicate snapshot revisions", () => {
  const second = {...snapshot, documentId:"chapter-2"};
  assert.equal(analyzeDocumentBatchJSON(JSON.stringify([snapshot,second])).documentCount,2);
  assert.throws(()=>analyzeDocumentBatchJSON(JSON.stringify([snapshot,snapshot])),/duplicado/u);
  assert.throws(()=>analyzeDocumentBatchJSON(JSON.stringify({documents:[]})),/entre 1 y 10.000/u);
});

test("CLI stdin emits a batch result when given multiple document snapshots", async () => {
  const output = {value:"",write(chunk){this.value+=chunk;}};
  const errors = {value:"",write(chunk){this.value+=chunk;}};
  const second = {...snapshot,documentId:"chapter-2",language:"en",text:"Mara opened the door. Later, Mara left."};
  const code=await runDocumentUnderstandingCli([],{
    stdinText:JSON.stringify([snapshot,second]),stdout:output,stderr:errors
  });
  assert.equal(code,0);
  assert.equal(errors.value,"");
  const report=JSON.parse(output.value);
  assert.equal(report.mode,"document-batch");
  assert.equal(report.documentCount,2);
});


test("batch runner processes all 30 target language codes in one invocation",()=>{
 const languages=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
 const documents=languages.map((language,index)=>({
  ...snapshot,documentId:"lang-"+language,revision:index+1,language,text:"🙂."
 }));
 const report=analyzeDocumentBatchJSON(JSON.stringify(documents));
 assert.equal(report.documentCount,30);
 assert.equal(report.languageCount,30);
 for(const language of languages) assert.equal(report.byLanguage[language].documents,1,language);
});
