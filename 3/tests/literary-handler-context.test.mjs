import test from "node:test";
import assert from "node:assert/strict";
import { createLiteraryHandlerContext } from "../dist/literary-handler-context.js";

const execution = () => ({
  requestId: "handler-context-1",
  deadlineAt: 5000,
  signal: {
    cancelled: false,
    reason: "",
    throwIfCancelled() {},
    onCancel() { return () => undefined; }
  },
  remainingMs: () => 4000,
  throwIfCancelled() {}
});

const document = (documentId, overrides = {}) => ({
  projectId: "project-a",
  documentId,
  revision: 4,
  language: "es",
  text: "Texto de " + documentId,
  sourceFormat: "epub",
  ...overrides
});

const narrative = (overrides = {}) => ({
  producerArea: "narrative-knowledge",
  contractVersion: "1.1.0",
  projectId: "project-a",
  documentIds: ["doc-a"],
  payload: { mentions: [{ entityId: "entity-a" }] },
  ...overrides
});

test("combines execution controls, immutable snapshots, and optional Folder 2 DTO", () => {
  const sourceDocument = document("doc-a");
  const input = narrative();
  const context = createLiteraryHandlerContext(execution(), "project-a", [sourceDocument], input);
  assert.equal(context.requestId, "handler-context-1");
  assert.equal(context.remainingMs(), 4000);
  assert.equal(context.documents[0].text, sourceDocument.text);
  assert.ok(Object.isFrozen(context));
  assert.ok(Object.isFrozen(context.documents));
  assert.ok(Object.isFrozen(context.documents[0]));
  assert.ok(Object.isFrozen(context.narrative));
  assert.ok(Object.isFrozen(context.narrative.documentIds));
  assert.equal(Object.isFrozen(sourceDocument), false);
});

test("preserves the exact manuscript and delegates cancellation checks", () => {
  let cancellationChecks = 0;
  const base = execution();
  const context = createLiteraryHandlerContext({
    ...base,
    throwIfCancelled() { cancellationChecks += 1; }
  }, "project-a", [document("doc-a", { text: "  Texto sin normalizar.\n" })]);
  context.throwIfCancelled();
  assert.equal(cancellationChecks, 1);
  assert.equal(context.documents[0].text, "  Texto sin normalizar.\n");
});

test("rejects empty or cross-project document sets", () => {
  assert.throws(() => createLiteraryHandlerContext(execution(), "project-a", []), /al menos un snapshot/u);
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a"), document("doc-b", { projectId: "project-b" })]),
    /proyecto de la solicitud/u
  );
});

test("rejects duplicate document IDs", () => {
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a"), document("doc-a")]),
    /duplicados/u
  );
});

test("rejects narrative data from a different project or referencing an unresolved document", () => {
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ projectId: "project-b" })),
    /proyecto/u
  );
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ documentIds: ["doc-b"] })),
    /fuera del conjunto/u
  );
});

test("requires a versioned Folder 2 DTO envelope", () => {
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ producerArea: "literary-quality" })),
    /Carpeta 2/u
  );
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ contractVersion: "" })),
    /versión de contrato/u
  );
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ payload: [] })),
    /objeto DTO/u
  );
});

test("does not require narrative context for text-only operations", () => {
  const context = createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")]);
  assert.equal(context.narrative, undefined);
});

test("deep-copies and freezes the narrative DTO without freezing producer-owned data", () => {
  const payload = { mentions: [{ entityId: "entity-a" }] };
  const context = createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ payload }));
  assert.notEqual(context.narrative.payload, payload);
  assert.notEqual(context.narrative.payload.mentions, payload.mentions);
  assert.ok(Object.isFrozen(context.narrative.payload));
  assert.ok(Object.isFrozen(context.narrative.payload.mentions));
  assert.ok(Object.isFrozen(context.narrative.payload.mentions[0]));
  assert.equal(Object.isFrozen(payload), false);
});

test("rejects circular and accessor-bearing narrative DTOs without running getters", () => {
  const circular = {};
  circular.self = circular;
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ payload: circular })),
    /circulares/u
  );
  let getterCalls = 0;
  const payload = {};
  Object.defineProperty(payload, "secret", {
    enumerable: true,
    get() { getterCalls += 1; return "hidden"; }
  });
  assert.throws(
    () => createLiteraryHandlerContext(execution(), "project-a", [document("doc-a")], narrative({ payload })),
    /accesores/u
  );
  assert.equal(getterCalls, 0);
});

test("rejects non-canonical document and project identifiers",()=>{
 for(const documentId of [" doc-a","doc-a ",""]) {
  assert.throws(()=>createLiteraryHandlerContext(execution(),"project-a",[document(documentId)]),/proyecto|snapshot inválido/u);
 }
 assert.throws(()=>createLiteraryHandlerContext(execution()," project-a",[document("doc-a")]),/projectId/u);
});
test("rejects negative or unsafe snapshot revisions",()=>{
 for(const revision of [-1,Number.MAX_SAFE_INTEGER+1,1.5]) {
  assert.throws(()=>createLiteraryHandlerContext(execution(),"project-a",[document("doc-a",{revision})]),/snapshot inválido/u);
 }
});
test("rejects duplicate and non-canonical narrative document identifiers",()=>{
 for(const documentIds of [["doc-a","doc-a"],["doc-a"," doc-a"],["doc-a",""]]) {
  assert.throws(()=>createLiteraryHandlerContext(execution(),"project-a",[document("doc-a")],narrative({documentIds})),/documentIds/u);
 }
});
test("rejects malformed executor identity and deadline metadata",()=>{
 for(const patch of [{requestId:" request "},{deadlineAt:-1},{deadlineAt:Infinity}]) {
  assert.throws(()=>createLiteraryHandlerContext({...execution(),...patch},"project-a",[document("doc-a")]),/executor literario/u);
 }
});
test("rejects non-canonical contract versions",()=>{
 for(const contractVersion of [" 1.1.0","1.1.0 ",""]) {
  assert.throws(()=>createLiteraryHandlerContext(execution(),"project-a",[document("doc-a")],narrative({contractVersion})),/versión de contrato/u);
 }
});


test("accepts plain null-prototype DTO records and freezes the copied payload", () => {
  const payload = Object.create(null);
  payload.evidence = { text: "literal" };
  const context = createLiteraryHandlerContext(
    execution(),
    "project-a",
    [document("doc-a")],
    narrative({ payload })
  );
  assert.notEqual(context.narrative.payload, payload);
  assert.equal(context.narrative.payload.evidence.text, "literal");
  assert.ok(Object.isFrozen(context.narrative.payload));
  assert.ok(Object.isFrozen(context.narrative.payload.evidence));
  assert.equal(Object.isFrozen(payload), false);
});
