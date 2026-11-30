import test from "node:test";
import assert from "node:assert/strict";
import {
  invokeAndCreateNarrativeDomainExtractionAuditArtifact,
  NARRATIVE_DOMAIN_AUDIT_DOMAINS,
  MAX_NARRATIVE_DOMAIN_AUDIT_EVIDENCE_PER_DOMAIN,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

const source = {
  projectId: "domain-audit-project", documentId: "chapter-01", revision: 7,
  language: "es", text: "😀Ana llegó.", sourceFormat: "txt"
};
function auditInput(snapshot = source) {
  const baseOffset = 2;
  const localText = snapshot.text.slice(baseOffset);
  const name = localText.includes("Ana") ? "Ana" : "Bruno";
  const start = snapshot.text.indexOf(name);
  return {
    documentId: snapshot.documentId, revision: snapshot.revision,
    text: localText, baseOffset,
    evidenceByDomain: {
      actions: [{ evidence: {
        documentId: snapshot.documentId, revision: snapshot.revision,
        start, end: start + name.length, excerpt: name
      }}]
    }
  };
}
function hostAuditResult(input, options = {}) {
  const start = input.baseOffset ?? 0;
  const sentence = { documentId: input.documentId, revision: input.revision,
    start, end: start + input.text.length, excerpt: input.text };
  return {
    documentId: input.documentId, revision: input.revision, sourceLength: input.text.length,
    interpretation: "evidence-coverage-not-semantic-completeness",
    domains: NARRATIVE_DOMAIN_AUDIT_DOMAINS.map(domain => {
      const covered = domain === "actions" && (input.evidenceByDomain.actions?.length ?? 0) > 0 ? 1 : 0;
      const uncovered = 1 - covered;
      const truncated = options.truncatedDomain === domain;
      const gaps = uncovered && !truncated ? [{
        id: "domain-gap:" + domain + ":" + input.documentId + ":" + input.revision + ":" + start,
        domain, evidence: sentence, reason: "no-evidence-overlap", reviewStatus: "unreviewed"
      }] : [];
      return { domain, sentenceCount: 1, coveredSentences: covered,
        uncoveredSentences: uncovered, coverageRatio: covered,
        gaps, omittedGaps: truncated ? 1 : 0, truncated };
    })
  };
}
function invoke(snapshot = source, input = auditInput(snapshot), options = {}) {
  return invokeAndCreateNarrativeDomainExtractionAuditArtifact({
    documents: [{ snapshot, auditInput: input, audit: actual => options.output ?? hostAuditResult(actual, options) }]
  });
}

test("invokes the host callback and projects all nine domains into a revision-scoped artifact", () => {
  let calls = 0;
  const input = auditInput();
  const artifact = invokeAndCreateNarrativeDomainExtractionAuditArtifact({
    documents: [{ snapshot: source, auditInput: input, audit: actual => {
      calls += 1; assert.equal(actual.baseOffset, 2); assert.equal(Object.isFrozen(actual), true);
      return hostAuditResult(actual);
    }}]
  });
  assert.equal(calls, 1);
  assert.equal(artifact.artifactId, "narrative.domain-extraction-audit");
  assert.equal(artifact.projectId, source.projectId);
  assert.deepEqual(artifact.documentRevisions, { "chapter-01": 7 });
  assert.equal(artifact.payload.producer, "narrative-domain-extraction-audit");
  assert.equal(artifact.payload.contractVersion, "1.0.0");
  assert.deepEqual(artifact.payload.documents[0].result.domains.map(x => x.domain), [...NARRATIVE_DOMAIN_AUDIT_DOMAINS]);
  assert.equal(artifact.payload.documents[0].result.domains[0].coverageRatio, 1);
  assert.equal(artifact.payload.documents[0].result.domains[1].coverageRatio, 0);
  assert.equal(artifact.payload.documents[0].result.domains[1].gaps[0].evidence.start, 2);
});
test("marks a document partial when gap evidence is omitted by the host budget", () => {
  const artifact = invoke(source, auditInput(), { truncatedDomain: "objects" });
  const objects = artifact.payload.documents[0].result.domains.find(x => x.domain === "objects");
  assert.equal(artifact.payload.documents[0].status, "partial");
  assert.equal(objects.uncoveredSentences, 1);
  assert.equal(objects.gaps.length, 0);
  assert.equal(objects.omittedGaps, 1);
  assert.equal(objects.truncated, true);
});
test("keeps uncovered sentences as evidence-coverage gaps, never as semantic absence", () => {
  const events = invoke().payload.documents[0].result.domains.find(x => x.domain === "events");
  assert.equal(events.gaps[0].reason, "no-evidence-overlap");
  assert.equal(events.gaps[0].reviewStatus, "unreviewed");
  assert.equal(events.gaps[0].evidence.excerpt, "Ana llegó.");
});
test("preflights all documents before invoking callbacks and enforces one project", () => {
  const other = { ...source, documentId: "chapter-02", projectId: "foreign" };
  let calls = 0;
  const entry = snapshot => ({ snapshot, auditInput: auditInput(snapshot), audit: input => { calls++; return hostAuditResult(input); } });
  assert.throws(() => invokeAndCreateNarrativeDomainExtractionAuditArtifact({ documents: [entry(source), entry(other)] }), /mismo proyecto/u);
  assert.equal(calls, 0);
});
test("rejects duplicate document IDs before invoking a callback", () => {
  let calls = 0;
  const entry = { snapshot: source, auditInput: auditInput(), audit: input => { calls++; return hostAuditResult(input); } };
  assert.throws(() => invokeAndCreateNarrativeDomainExtractionAuditArtifact({ documents: [entry, entry] }), /repite documentId/u);
  assert.equal(calls, 0);
});
test("rejects stale, foreign, altered or malformed input evidence before callback", () => {
  const base = auditInput(), original = base.evidenceByDomain.actions[0].evidence;
  const invalid = [
    { ...original, revision: 6 },
    { ...original, excerpt: "falso" },
    { ...original, status: "stale" },
    { ...original, start: 0, end: 3, excerpt: "😀A" }
  ];
  for (const evidence of invalid) {
    let calls = 0;
    const input = { ...base, evidenceByDomain: { actions: [{ evidence }] } };
    assert.throws(() => invokeAndCreateNarrativeDomainExtractionAuditArtifact({
      documents: [{ snapshot: source, auditInput: input, audit: actual => { calls++; return hostAuditResult(actual); } }]
    }));
    assert.equal(calls, 0);
  }
});
test("requires an exact snapshot span with boundaries outside UTF-16 surrogate pairs", () => {
  const base = auditInput();
  const invalid = [
    { ...base, text: "Bna llegó." },
    { ...base, text: source.text.slice(1), baseOffset: 1 },
    { ...base, text: source.text.slice(0, 1) },
    { ...base, text: "Ana", baseOffset: Number.MAX_SAFE_INTEGER },
    { ...base, baseOffset: -1 },
    { ...base, baseOffset: 1.5 }
  ];
  for (const auditInput of invalid) assert.throws(() => invoke(source, auditInput));
});
test("rejects unknown domains, sparse arrays and over-budget evidence before callback", () => {
  const base = auditInput();
  const sparse = []; sparse.length = 1;
  const malformed = [
    { ...base, evidenceByDomain: { unknown: [] } },
    { ...base, evidenceByDomain: { actions: sparse } }
  ];
  for (const auditInput of malformed) assert.throws(() => invoke(source, auditInput));
  const tooMany = Array.from({ length: MAX_NARRATIVE_DOMAIN_AUDIT_EVIDENCE_PER_DOMAIN + 1 },
    () => ({ evidence: base.evidenceByDomain.actions[0].evidence }));
  let called = false;
  assert.throws(() => invokeAndCreateNarrativeDomainExtractionAuditArtifact({
    documents: [{
      snapshot: source,
      auditInput: { ...base, evidenceByDomain: { actions: tooMany } },
      audit: actual => { called = true; return hostAuditResult(actual); }
    }]
  }), /límite/u);
  assert.equal(called, false);
});
test("rejects missing, duplicate or reordered output domains", () => {
  const base = hostAuditResult(auditInput());
  const outputs = [
    { ...base, domains: base.domains.slice(1) },
    { ...base, domains: [...base.domains.slice(0, 1), base.domains[0], ...base.domains.slice(2)] },
    { ...base, domains: [...base.domains].reverse() }
  ];
  for (const output of outputs) assert.throws(() => invoke(source, auditInput(), { output }));
});
test("rejects inconsistent counts, ratios, omitted gaps and truncation flags", () => {
  const base = hostAuditResult(auditInput());
  const outputs = [
    { ...base, domains: base.domains.map((d, i) => i === 0 ? { ...d, uncoveredSentences: 1 } : d) },
    { ...base, domains: base.domains.map((d, i) => i === 0 ? { ...d, coverageRatio: 0.25 } : d) },
    { ...base, domains: base.domains.map((d, i) => i === 1 ? { ...d, omittedGaps: 1 } : d) },
    { ...base, domains: base.domains.map((d, i) => i === 1 ? { ...d, truncated: true } : d) }
  ];
  for (const output of outputs) assert.throws(() => invoke(source, auditInput(), { output }));
});
test("rejects gap evidence that is altered or from another revision", () => {
  const base = hostAuditResult(auditInput());
  const output = { ...base, domains: base.domains.map((d, i) => i === 1 ? {
    ...d, gaps: [{ ...d.gaps[0], evidence: { ...d.gaps[0].evidence, excerpt: "changed" } }]
  } : d) };
  assert.throws(() => invoke(source, auditInput(), { output }), /no coincide/u);
});
test("rejects asynchronous auditors", () => {
  assert.throws(() => invokeAndCreateNarrativeDomainExtractionAuditArtifact({
    documents: [{ snapshot: source, auditInput: auditInput(), audit: async input => hostAuditResult(input) }]
  }), /síncrona/u);
});
test("supports multiple documents from one project with revision-scoped mapping", () => {
  const second = { ...source, documentId: "chapter-02", revision: 3, text: "😀Bruno salió." };
  const artifact = invokeAndCreateNarrativeDomainExtractionAuditArtifact({
    documents: [source, second].map(snapshot => ({
      snapshot, auditInput: auditInput(snapshot), audit: input => hostAuditResult(input)
    }))
  });
  assert.deepEqual(artifact.documentRevisions, { "chapter-01": 7, "chapter-02": 3 });
  assert.deepEqual(artifact.payload.documents.map(x => x.documentId), ["chapter-01", "chapter-02"]);
});
test("advertises and validates the explicit domain-audit operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("narrative-domain-extraction-audit.host-invocation"));
  assert.ok(adapter.getCapabilities().includes("narrative-domain-extraction-audit.evidence-coverage-not-semantic-completeness"));
  assert.ok(adapter.getInputContracts().includes("narrative-domain-extraction-audit-evidence.v1.0.0"));
  assert.equal(adapter.version, "0.12.25");
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "domain-audit-request", projectId: source.projectId,
    documentIds: [source.documentId], operation: "narrative-domain-extraction-audit"
  }));
});
