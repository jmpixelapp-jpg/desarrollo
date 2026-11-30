import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeDomainExtractionAuditHandler,
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  NARRATIVE_DOMAIN_AUDIT_DOMAINS,
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID,
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY,
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT_VERSION,
  NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID,
  getNarrativeModuleById
} from "../dist/index.js";

const projectId = "domain-audit-dag-project";
const snapshots = [
  { projectId, documentId: "chapter-01", revision: 4, language: "es", text: "😀Ana llegó.", sourceFormat: "txt" },
  { projectId, documentId: "chapter-02", revision: 9, language: "es", text: "Bruno salió.", sourceFormat: "txt" }
];
const documentIds = snapshots.map(item => item.documentId);
const documentRevisions = Object.fromEntries(snapshots.map(item => [item.documentId, item.revision]));

function evidenceByDomain(snapshot) {
  const name = snapshot.documentId === "chapter-01" ? "Ana" : "Bruno";
  const start = snapshot.text.indexOf(name);
  return { actions: [{ evidence: {
    documentId: snapshot.documentId, revision: snapshot.revision,
    start, end: start + name.length, excerpt: name
  }}] };
}
function makeEvidencePayload(sourceSnapshots = snapshots, overrides = {}) {
  return {
    contractVersion: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_INPUT_CONTRACT_VERSION,
    documents: sourceSnapshots.map(snapshot => ({
      documentId: snapshot.documentId, revision: snapshot.revision,
      evidenceByDomain: overrides[snapshot.documentId] ?? evidenceByDomain(snapshot)
    }))
  };
}
function hostResult(input, options = {}) {
  const start = input.baseOffset ?? 0;
  const sentenceEvidence = {
    documentId: input.documentId, revision: input.revision,
    start, end: start + input.text.length, excerpt: input.text
  };
  return {
    documentId: input.documentId, revision: input.revision, sourceLength: input.text.length,
    interpretation: "evidence-coverage-not-semantic-completeness",
    domains: NARRATIVE_DOMAIN_AUDIT_DOMAINS.map(domain => {
      const covered = domain === "actions" && (input.evidenceByDomain.actions?.length ?? 0) > 0 ? 1 : 0;
      const uncovered = 1 - covered;
      const truncated = options.truncatedDomain === domain;
      const gaps = uncovered && !truncated ? [{
        id: "domain-gap:" + domain + ":" + input.documentId + ":" + input.revision + ":" + start,
        domain, evidence: sentenceEvidence, reason: "no-evidence-overlap", reviewStatus: "unreviewed"
      }] : [];
      return {
        domain, sentenceCount: 1, coveredSentences: covered, uncoveredSentences: uncovered,
        coverageRatio: covered, gaps, omittedGaps: truncated ? 1 : 0, truncated
      };
    })
  };
}
function makePlan(options = {}) {
  return createNarrativeExecutionPlan({
    requestId: options.requestId ?? "domain-audit-dag-run",
    projectId, documentIds, documentRevisions,
    requestedModuleIds: ["domain-extraction-audit"],
    availableArtifacts: options.availableArtifacts ?? [
      { artifactId: "narrative.document-snapshot-set", projectId, documentRevisions },
      { artifactId: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID, projectId, documentRevisions }
    ],
    availableExternalDependencies: options.availableExternalDependencies ??
      [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY],
    budgetOverrides: options.budgetOverrides
  });
}
function initialArtifacts(sourceSnapshots = snapshots, evidencePayload = makeEvidencePayload(sourceSnapshots)) {
  const revisions = Object.fromEntries(sourceSnapshots.map(item => [item.documentId, item.revision]));
  return [
    { artifactId: "narrative.document-snapshot-set", projectId,
      documentRevisions: revisions, payload: { documents: sourceSnapshots } },
    { artifactId: NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID, projectId,
      documentRevisions: revisions, payload: evidencePayload }
  ];
}
async function execute(overrides = {}) {
  const plan = overrides.plan ?? makePlan();
  let calls = 0;
  const audit = overrides.audit ?? (input => {
    calls += 1;
    return hostResult(input, overrides.auditOptions);
  });
  const handler = createNarrativeDomainExtractionAuditHandler(audit);
  const execution = await executeNarrativeExecutionPlan({
    executionId: "domain-audit-dag-execution",
    plan,
    initialArtifacts: overrides.initialArtifacts ?? initialArtifacts(),
    availableExternalDependencies: overrides.availableExternalDependencies ??
      [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY],
    handlers: { "domain-extraction-audit": handler },
    now: (() => { let value = 0; return () => value++; })()
  });
  return { execution, calls: () => calls };
}

test("registers the host audit as a schedulable DAG stage with explicit evidence and snapshot artifacts", () => {
  const descriptor = getNarrativeModuleById("domain-extraction-audit");
  assert.ok(descriptor);
  const plan = makePlan();
  assert.equal(plan.status, "schedulable");
  assert.deepEqual(plan.includedModuleIds, ["domain-extraction-audit"]);
  const stage = plan.stages[0];
  assert.equal(stage.status, "schedulable");
  assert.deepEqual(stage.requiredArtifacts, [
    "narrative.document-snapshot-set",
    NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID
  ]);
  assert.deepEqual(stage.requiredExternalDependencies, [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY]);
  assert.deepEqual(stage.missingArtifacts, []);
});

test("blocks planning when the host function dependency or evidence artifact is not confirmed", () => {
  const missingHost = makePlan({ availableExternalDependencies: [] });
  assert.equal(missingHost.status, "blocked");
  assert.deepEqual(missingHost.stages[0].missingExternalDependencies, [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_HOST_DEPENDENCY]);
  const missingEvidence = makePlan({
    availableArtifacts: [{ artifactId: "narrative.document-snapshot-set", projectId, documentRevisions }]
  });
  assert.equal(missingEvidence.status, "blocked");
  assert.deepEqual(missingEvidence.stages[0].missingArtifacts, [NARRATIVE_DOMAIN_EXTRACTION_AUDIT_EVIDENCE_ARTIFACT_ID]);
});

test("executes the injected host audit through the DAG runner and publishes a revision-scoped artifact", async () => {
  const { execution, calls } = await execute();
  assert.equal(execution.status, "complete");
  assert.equal(execution.stages[0].status, "completed");
  assert.equal(calls(), snapshots.length);
  const artifact = execution.artifacts.find(item => item.artifactId === NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID);
  assert.ok(artifact);
  assert.equal(artifact.producedBy, "domain-extraction-audit");
  assert.deepEqual({ ...artifact.documentRevisions }, documentRevisions);
  assert.equal(artifact.payload.contractVersion, "1.0.0");
  assert.deepEqual(artifact.payload.documents.map(item => item.documentId), documentIds);
  assert.equal(Object.isFrozen(artifact.payload.documents), true);
});

test("preserves per-document partial reports while the report-generation stage completes", async () => {
  const { execution } = await execute({ auditOptions: { truncatedDomain: "objects" } });
  assert.equal(execution.status, "complete");
  assert.equal(execution.stages[0].status, "completed");
  const artifact = execution.artifacts.find(item => item.artifactId === NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID);
  assert.ok(artifact);
  assert.ok(artifact.payload.documents.every(item => item.status === "partial"));
  assert.ok(execution.stages[0].warnings.some(item => item.includes("gaps omitidos")));
  assert.ok(execution.stages[0].omissions.length > 0);
  assert.equal(artifact.payload.documents[0].result.domains.find(item => item.domain === "objects").omittedGaps, 1);
});

test("rejects stale document evidence before invoking the host function", async () => {
  const badPayload = makeEvidencePayload(snapshots, {
    "chapter-01": { actions: [{ evidence: {
      documentId: "chapter-01", revision: 3, start: 2, end: 5, excerpt: "Ana"
    }}] }
  });
  const { execution, calls } = await execute({
    initialArtifacts: initialArtifacts(snapshots, badPayload)
  });
  assert.equal(execution.status, "failed");
  assert.equal(execution.stages[0].status, "failed");
  assert.equal(calls(), 0);
  assert.equal(execution.artifacts.some(item => item.artifactId === NARRATIVE_DOMAIN_EXTRACTION_AUDIT_ARTIFACT_ID), false);
});

test("rejects document/revision mismatch in evidence before callback execution", async () => {
  const payload = makeEvidencePayload();
  payload.documents[1].revision -= 1;
  const { execution, calls } = await execute({
    initialArtifacts: initialArtifacts(snapshots, payload)
  });
  assert.equal(execution.status, "failed");
  assert.equal(calls(), 0);
});

test("enforces DAG text and evidence budgets before invoking the host function", async () => {
  const textPlan = makePlan({ budgetOverrides: { "domain-extraction-audit": { textUnits: 1 } } });
  const textRun = await execute({ plan: textPlan });
  assert.equal(textRun.execution.status, "failed");
  assert.equal(textRun.calls(), 0);

  const evidencePlan = makePlan({ budgetOverrides: { "domain-extraction-audit": { evidenceItems: 1 } } });
  const evidenceRun = await execute({ plan: evidencePlan });
  assert.equal(evidenceRun.execution.status, "failed");
  assert.equal(evidenceRun.calls(), 0);
});

test("refuses to construct a host-bound handler without an injected function", () => {
  assert.throws(() => createNarrativeDomainExtractionAuditHandler(undefined), /inyectar/u);
});

test("requires the host function dependency to be reconfirmed at execution", async () => {
  const plan = makePlan();
  await assert.rejects(
    () => execute({ plan, availableExternalDependencies: [] }),
    /Falta reconfirmar en ejecución la dependencia externa/u
  );
});
