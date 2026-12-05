import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  combineApprovedLanguageSemanticRelationEntries,
  loadApprovedLanguageSemanticRelationsFromPackage,
  loadApprovedLanguageSyntaxFromPackage,
  processLanguageDocument
} from "../dist/index.js";

const SENTENCE = "Mara opened the gate";
const TOKENS = [
  { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
  { id: 2, startUtf16: 5, endUtf16: 11, text: "opened", lemma: "open", upos: "VERB" },
  { id: 3, startUtf16: 12, endUtf16: 15, text: "the", lemma: "the", upos: "DET" },
  { id: 4, startUtf16: 16, endUtf16: 20, text: "gate", lemma: "gate", upos: "NOUN" }
];
const DEPENDENCIES = [
  { dependentId: 1, headId: 2, relation: "nsubj" },
  { dependentId: 2, headId: 0, relation: "root" },
  { dependentId: 3, headId: 4, relation: "det" },
  { dependentId: 4, headId: 2, relation: "obj" }
];

function makePackage(baseLanguage, family, rows, reviewStatus = "approved") {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "language catalog entry exists: " + baseLanguage);
  const resourceId = "semantic-relations-" + baseLanguage;
  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "semantic-relations-test-" + baseLanguage,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Project-owned semantic-relations test " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family,
        relativePath: "semantic-relations/" + baseLanguage + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: baseLanguage,
        variantTags: [baseLanguage],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "grant:" + resourceId,
        creatorReference: "project-test-author",
        sourceReference: "project-authored-test:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        review: {
          status: reviewStatus,
          reviewerReferences: ["synthetic-reviewer-a", "synthetic-reviewer-b"],
          evidenceReference: "synthetic-review-evidence:" + resourceId,
          reviewedAt: "2026-12-04T12:00:00.000Z"
        }
      }]
    }
  };
}

const FRAME_ROWS = [{
  schemaVersion: "1.0.0",
  entryId: "en:open:transitive",
  variantTag: "en",
  predicateLemma: "open",
  frameId: "OPEN_TRANSITIVE",
  frameLabel: "someone causes an object to become accessible",
  mappings: [
    { dependencyRelation: "nsubj", semanticRole: "agent", expectedArgumentUpos: ["PROPN", "NOUN"] },
    { dependencyRelation: "obj", semanticRole: "patient", expectedArgumentUpos: ["NOUN", "PROPN"] }
  ]
}];

async function loadSyntax() {
  const resource = makePackage("en", "syntax", [{
    schemaVersion: "1.0.0",
    entryId: "en:mara-opened-gate",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }]);
  const loaded = await loadApprovedLanguageSyntaxFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  return loaded;
}

async function loadFrames(rows = FRAME_ROWS, reviewStatus = "approved") {
  const resource = makePackage("en", "lexicon", rows, reviewStatus);
  const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  return { resource, loaded };
}

test("reviewed semantic frame maps explicit nsubj/obj dependencies to agent/patient roles", async () => {
  const syntax = await loadSyntax();
  const { loaded } = await loadFrames();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const syntaxSentence = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "en:mara-opened-gate", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: DEPENDENCIES, constituents: [], clauses: [],
      resourceId: syntax.entries[0].resourceId,
      provenance: {
        sourceReference: "test-syntax",
        reviewEvidenceReference: "test-review",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-04T12:00:00.000Z",
        resourceSha256: "a".repeat(64)
      }
    }]
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: syntaxSentence, entries: loaded.entries
  });
  assert.equal(result.status, "complete");
  assert.equal(result.coverage.relationCount, 2);
  assert.deepEqual(result.candidates[0].relations.map(item => item.semanticRole), ["agent", "patient"]);
  assert.deepEqual(result.candidates[0].relations.map(item => item.argument.text), ["Mara", "gate"]);
  assert.ok(result.candidates[0].relations.every(item => item.status === "syntax-supported"));
  for (const relation of result.candidates[0].relations) {
    assert.equal(SENTENCE.slice(relation.predicate.startUtf16, relation.predicate.endUtf16), "opened");
    assert.equal(SENTENCE.slice(relation.argument.startUtf16, relation.argument.endUtf16), relation.argument.text);
  }
});

test("semantic frame is exact-locale scoped and does not leak across languages", async () => {
  const { loaded } = await loadFrames();
  const syntax = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: []
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "es", sentence: syntax, entries: loaded.entries
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-approved-semantic-frame-for-exact-variant");
});

test("loader rejects semantic frame packages that have not passed review", async () => {
  const { loaded } = await loadFrames(FRAME_ROWS, "pending");
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.entries.length, 0);
});

test("loader rejects tampered semantic frame asset bytes", async () => {
  const resource = makePackage("en", "lexicon", FRAME_ROWS);
  const changed = new Uint8Array(resource.bytes);
  changed[changed.length - 3] ^= 1;
  const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: changed }]
  });
  assert.equal(loaded.status, "rejected");
  assert.match(loaded.error.code, /integrity|mismatch/u);
});

test("combiner accepts only verified semantic relation collections", async () => {
  const { loaded } = await loadFrames();
  assert.ok(combineApprovedLanguageSemanticRelationEntries([loaded.entries]));
  assert.equal(combineApprovedLanguageSemanticRelationEntries([FRAME_ROWS]), null);
});

test("semantic roles require dependency evidence and never invent absent arguments", async () => {
  const { loaded } = await loadFrames();
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const noObject = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "synthetic-no-object", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" },
        { dependentId: 3, headId: 4, relation: "det" },
        { dependentId: 4, headId: 0, relation: "root" }
      ]
    }]
  };
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: noObject, entries: loaded.entries
  });
  assert.equal(result.coverage.relationCount, 1);
  assert.deepEqual(result.candidates[0].relations.map(item => item.semanticRole), ["agent"]);
});

test("public document pipeline exposes semantic relation profiles", async () => {
  const syntaxPackage = makePackage("en", "syntax", [{
    schemaVersion: "1.0.0",
    entryId: "en:mara-opened-gate",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }]);
  const framePackage = makePackage("en", "lexicon", FRAME_ROWS);
  const [syntax, frames] = await Promise.all([
    loadApprovedLanguageSyntaxFromPackage({
      languageTag: "en", manifest: syntaxPackage.manifest,
      assets: [{ resourceId: syntaxPackage.resourceId, bytes: syntaxPackage.bytes }]
    }),
    loadApprovedLanguageSemanticRelationsFromPackage({
      languageTag: "en", manifest: framePackage.manifest,
      assets: [{ resourceId: framePackage.resourceId, bytes: framePackage.bytes }]
    })
  ]);
  assert.equal(syntax.status, "loaded");
  assert.equal(frames.status, "loaded");
  const result = processLanguageDocument({
    projectId: "semantic-relations-runtime",
    documentId: "mara-opened-gate",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(SENTENCE),
    languageTag: "en",
    approvedSyntaxEntries: syntax.entries,
    approvedSemanticRelationEntries: frames.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.capabilities.semanticRelations,
    "optional-reviewed-semantic-frame-mapping-to-explicit-dependencies-with-conservative-evidence");
  assert.equal(result.semanticRelationProfiles.length, 1);
  const analysis = result.semanticRelationProfiles[0].analysis;
  assert.equal(analysis.coverage.relationCount, 2);
  assert.deepEqual(analysis.candidates[0].relations.map(item => item.semanticRole), ["agent", "patient"]);
});

test("semantic role package and mapping contracts run technically for all 30 base locales", async () => {
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const rows = [{
      schemaVersion: "1.0.0",
      entryId: language.tag + ":act-frame",
      variantTag: language.tag,
      predicateLemma: "act",
      frameId: "SYNTHETIC_ACT",
      frameLabel: "synthetic test frame",
      mappings: [{ dependencyRelation: "nsubj", semanticRole: "agent", expectedArgumentUpos: ["NOUN"] }]
    }];
    const resource = makePackage(language.tag, "lexicon", rows);
    const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
      languageTag: language.tag,
      manifest: resource.manifest,
      assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
    });
    assert.equal(loaded.status, "loaded", language.tag);
    const sentence = {
      index: 0, startUtf16: 0, endUtf16: 11, text: "entity acts",
      status: "analyzed",
      candidates: [{
        entryId: "synthetic-syntax",
        annotationKind: "dependency-tree",
        tokens: [
          { id: 1, startUtf16: 0, endUtf16: 6, text: "entity", lemma: "entity", upos: "NOUN" },
          { id: 2, startUtf16: 7, endUtf16: 11, text: "acts", lemma: "act", upos: "VERB" }
        ],
        dependencies: [{ dependentId: 1, headId: 2, relation: "nsubj" }]
      }]
    };
    const result = analyzeLanguageSemanticRelations({
      languageTag: language.tag, sentence, entries: loaded.entries
    });
    assert.equal(result.status, "complete", language.tag);
    assert.equal(result.coverage.supportedRelationCount, 1, language.tag);
  }
});


test("semantic-role evidence preserves UTF-16 token offsets after a supplementary Unicode prefix",async()=>{
  const {analyzeLanguageSemanticRelations}=await import("../dist/index.js");
  const {loaded}=await loadFrames();
  assert.equal(loaded.status,"loaded");
  const prefix="😀 ";
  const shift=prefix.length;
  const text=prefix+SENTENCE;
  const sentence={
    index:0,startUtf16:0,endUtf16:text.length,text,status:"analyzed",
    candidates:[{
      entryId:"synthetic-prefixed-syntax",annotationKind:"dependency-tree",
      tokens:TOKENS.map(token=>({...token,startUtf16:token.startUtf16+shift,endUtf16:token.endUtf16+shift})),
      dependencies:DEPENDENCIES
    }]
  };
  const result=analyzeLanguageSemanticRelations({
    languageTag:"en",sentence,entries:loaded.entries
  });
  assert.equal(result.status,"complete");
  assert.deepEqual(result.candidates[0].relations.map(item=>[
    item.semanticRole,item.argument.startUtf16,item.argument.endUtf16,item.argument.text
  ]),[
    ["agent",3,7,"Mara"],["patient",19,23,"gate"]
  ]);
});


test("rejects syntax candidates whose token spans do not match the sentence source",async()=>{
  const {analyzeLanguageSemanticRelations}=await import("../dist/index.js");
  const {loaded}=await loadFrames();
  assert.equal(loaded.status,"loaded");
  const sentence={
    index:0,startUtf16:0,endUtf16:SENTENCE.length,text:SENTENCE,status:"analyzed",
    candidates:[{
      entryId:"synthetic-misaligned-token-span",annotationKind:"dependency-tree",
      tokens:TOKENS.map(token=>token.id===1
        ?{...token,startUtf16:token.startUtf16+1,endUtf16:token.endUtf16+1}
        :{...token}),
      dependencies:DEPENDENCIES
    }]
  };
  const result=analyzeLanguageSemanticRelations({
    languageTag:"en",sentence,entries:loaded.entries
  });
  assert.equal(result.status,"partial");
  assert.equal(result.coverage.matchedFrameCount,0);
  assert.equal(result.coverage.relationCount,0);
  assert.deepEqual(result.candidates,[]);
});


test("rejects syntax candidates with dangling dependency endpoints",async()=>{
  const {analyzeLanguageSemanticRelations}=await import("../dist/index.js");
  const {loaded}=await loadFrames();
  assert.equal(loaded.status,"loaded");
  const sentence={
    index:0,startUtf16:0,endUtf16:SENTENCE.length,text:SENTENCE,status:"analyzed",
    candidates:[{
      entryId:"synthetic-dangling-dependency",annotationKind:"dependency-tree",
      tokens:TOKENS,
      dependencies:[...DEPENDENCIES,{...DEPENDENCIES[0],dependentId:99999}]
    }]
  };
  const result=analyzeLanguageSemanticRelations({
    languageTag:"en",sentence,entries:loaded.entries
  });
  assert.equal(result.status,"partial");
  assert.equal(result.coverage.matchedFrameCount,0);
  assert.equal(result.coverage.relationCount,0);
  assert.deepEqual(result.candidates,[]);
});


test("rejects malformed token and dependency records without throwing",async()=>{
  const {analyzeLanguageSemanticRelations}=await import("../dist/index.js");
  const {loaded}=await loadFrames();
  assert.equal(loaded.status,"loaded");
  const malformedCandidates=[
    null,
    "not-a-syntax-candidate",
    {annotationKind:"dependency-tree",tokens:TOKENS,dependencies:DEPENDENCIES},
    {entryId:"synthetic-constituent-only",annotationKind:"constituent-spans",tokens:TOKENS,dependencies:DEPENDENCIES},
    {entryId:"synthetic-null-token",annotationKind:"dependency-tree",
      tokens:[...TOKENS,null],dependencies:DEPENDENCIES},
    {entryId:"synthetic-null-dependency",annotationKind:"dependency-tree",
      tokens:TOKENS,dependencies:[...DEPENDENCIES,null]},
    {entryId:"synthetic-null-token-collection",annotationKind:"dependency-tree",
      tokens:null,dependencies:DEPENDENCIES},
    {entryId:"synthetic-null-dependency-collection",annotationKind:"dependency-tree",
      tokens:TOKENS,dependencies:null}
  ];
  for(const candidate of malformedCandidates){
    const sentence={
      index:0,startUtf16:0,endUtf16:SENTENCE.length,text:SENTENCE,status:"analyzed",
      candidates:[candidate]
    };
    const result=analyzeLanguageSemanticRelations({
      languageTag:"en",sentence,entries:loaded.entries
    });
    assert.equal(result.status,"partial");
    assert.equal(result.coverage.matchedFrameCount,0);
    assert.equal(result.coverage.relationCount,0);
    assert.deepEqual(result.candidates,[]);
  }
});


test("rejects duplicate and empty dependency arcs before semantic-role extraction",async()=>{
  const {analyzeLanguageSemanticRelations}=await import("../dist/index.js");
  const {loaded}=await loadFrames();
  assert.equal(loaded.status,"loaded");
  const malformed=[
    [...DEPENDENCIES,DEPENDENCIES[0]],
    [{...DEPENDENCIES[0],relation:"   "}]
  ];
  for(const dependencies of malformed){
    const sentence={
      index:0,startUtf16:0,endUtf16:SENTENCE.length,text:SENTENCE,status:"analyzed",
      candidates:[{
        entryId:"synthetic-invalid-dependency-arc",annotationKind:"dependency-tree",
        tokens:TOKENS,dependencies
      }]
    };
    const result=analyzeLanguageSemanticRelations({
      languageTag:"en",sentence,entries:loaded.entries
    });
    assert.equal(result.status,"partial");
    assert.equal(result.coverage.matchedFrameCount,0);
    assert.equal(result.coverage.relationCount,0);
    assert.deepEqual(result.candidates,[]);
  }
});
