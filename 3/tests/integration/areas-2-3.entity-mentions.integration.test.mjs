import test from "node:test";
import assert from "node:assert/strict";

import {
  discoverEntityMentions,
  discoverPronounAntecedentCandidates,
  discoverReviewedDescriptiveReferences
} from "../../../2/dist/index.js";
import {
  adaptNarrativeEntityMentions,
  adaptNarrativePronounAntecedents,
  adaptPronounAntecedentReportToEditorialFindings,
  adaptNarrativeDescriptiveReferences,
  adaptNarrativeDescriptiveReferencesToEditorialFindings
} from "../../dist/index.js";

/**
 * Simula el límite real entre paquetes: solo cruza datos que sobreviven
 * JSON.stringify/parse. La salida siempre la produce Carpeta 2 en esta prueba.
 */
function serializedArea2Fixture(label, producerResult) {
  const serialized = JSON.stringify(producerResult);
  assert.equal(typeof serialized, "string", label + " debe ser serializable.");
  const fixture = JSON.parse(serialized);
  assert.deepEqual(JSON.parse(JSON.stringify(fixture)), fixture,
    label + " debe conservar una representación JSON estable.");
  assert.ok(fixture && typeof fixture === "object",
    label + " debe producir un DTO JSON.");
  return fixture;
}

function snapshot(text, documentId = "chapter-1") {
  return {
    projectId: "project-2-3",
    documentId,
    revision: 1,
    language: "en",
    sourceFormat: "txt",
    text
  };
}

test("passes real Folder 2 entity findings into Folder 3 recurrence analysis", () => {
  const document = snapshot("Mara entered the hall. Mara greeted Leo. He left.");
  const discovery = discoverEntityMentions({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara", kind: "character", canonicalName: "Mara" },
      { projectId: document.projectId, id: "leo", kind: "character", canonicalName: "Leo" }
    ]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.processedMentions, 3);
  const result = adaptNarrativeEntityMentions({
    requestId: "2-to-3-entity-recurrence",
    snapshot: document,
    discovery: serializedArea2Fixture("menciones nominales", discovery)
  });
  assert.equal(result.status, "complete");
  assert.equal(result.recurrence.processedMentions, 3);
  const mara = result.recurrence.recurringEntities.find(item => item.entityId === "mara");
  assert.ok(mara);
  assert.equal(mara.occurrenceCount, 2);
  assert.ok(mara.evidence.every(item =>
    item.projectId === document.projectId &&
    item.documentId === document.documentId &&
    item.revision === document.revision &&
    document.text.slice(item.start, item.end) === item.excerpt
  ));
});

test("keeps homonymous identities ambiguous at the Folder 2 → Folder 3 boundary", () => {
  const document = snapshot("Mara entered. Mara spoke.", "chapter-homonym");
  const discovery = discoverEntityMentions({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara-a", kind: "character", canonicalName: "Mara" },
      { projectId: document.projectId, id: "mara-b", kind: "character", canonicalName: "Mara" }
    ]
  });
  assert.ok(discovery.findings.length > 0);
  assert.ok(discovery.findings.every(item => item.status === "ambiguous"));
  const result = adaptNarrativeEntityMentions({
    requestId: "2-to-3-ambiguous-entities",
    snapshot: document,
    discovery: serializedArea2Fixture("menciones ambiguas", discovery)
  });
  assert.equal(result.recurrence.recurringEntities.length, 0);
  assert.equal(result.recurrence.excludedAmbiguousMentions, discovery.findings.length);
});

test("passes explicit ambiguous pronoun candidates through both areas into editorial findings", () => {
  const text = "Mara habló. Leo escuchó. Ella sonrió.";
  const document = { ...snapshot(text, "chapter-pronouns"), language: "es" };
  const pronounStart = text.indexOf("Ella");
  const discovery = discoverPronounAntecedentCandidates({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara", kind: "character", canonicalName: "Mara" },
      { projectId: document.projectId, id: "leo", kind: "character", canonicalName: "Leo" }
    ],
    references: [{
      role: "speaker",
      pronoun: "Ella",
      resolutionStatus: "unresolved",
      evidence: {
        projectId: document.projectId,
        documentId: document.documentId,
        revision: document.revision,
        start: pronounStart,
        end: pronounStart + "Ella".length,
        excerpt: "Ella"
      }
    }]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.processedReferences, 1);
  const adapted = adaptNarrativePronounAntecedents({
    snapshot: document,
    discovery: serializedArea2Fixture("antecedentes pronominales", discovery)
  });
  assert.equal(adapted.references.length, 1);
  assert.equal(adapted.references[0].candidateStatus, "ambiguous");
  assert.equal(adapted.references[0].resolutionStatus, "not-confirmed");
  assert.equal(adapted.references[0].candidates.length, 2);
  const findings = adaptPronounAntecedentReportToEditorialFindings({
    auditId: "e2e-pronoun-audit",
    snapshot: document,
    report: adapted
  });
  assert.equal(findings.convertedAmbiguousCount, 1);
  assert.equal(findings.findings[0].status, "candidate");
  assert.equal(findings.findings[0].value.reviewState, "unreviewed");
  assert.equal(findings.findings[0].evidence.length, 3);
});

test("preserves reviewed descriptive profile evidence across documents", () => {
  const current = snapshot("The brave woman entered.", "chapter-descriptive");
  const profileText = "Mara is brave.";
  const profileSnapshot = snapshot(profileText, "character-profile-mara");
  const leoProfileText = "Leo is brave.";
  const leoProfileSnapshot = snapshot(leoProfileText, "character-profile-leo");
  const profileStart = profileText.indexOf("brave");
  const leoProfileStart = leoProfileText.indexOf("brave");
  const sourceSnapshots = [profileSnapshot, leoProfileSnapshot];
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: current,
    sourceSnapshots,
    entities: [
      { projectId: current.projectId, id: "mara", kind: "character", canonicalName: "Mara" },
      { projectId: current.projectId, id: "leo", kind: "character", canonicalName: "Leo" }
    ],
    profiles: [
      {
        entityId: "mara",
        labels: [{
          text: "brave",
          sourceEvidence: {
            documentId: profileSnapshot.documentId,
            revision: profileSnapshot.revision,
            start: profileStart,
            end: profileStart + "brave".length,
            excerpt: "brave"
          },
          review: {
            status: "approved",
            reviewId: "profile-review-mara",
            reviewedAt: 1_764_000_000_000
          }
        }]
      },
      {
        entityId: "leo",
        labels: [{
          text: "brave",
          sourceEvidence: {
            documentId: leoProfileSnapshot.documentId,
            revision: leoProfileSnapshot.revision,
            start: leoProfileStart,
            end: leoProfileStart + "brave".length,
            excerpt: "brave"
          },
          review: {
            status: "approved",
            reviewId: "profile-review-leo",
            reviewedAt: 1_764_000_000_000
          }
        }]
      }
    ]
  });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.findings.length, 1);
  const adapted = adaptNarrativeDescriptiveReferences({
    snapshot: current, sourceSnapshots,
    discovery: serializedArea2Fixture("referencias descriptivas", discovery)
  });
  assert.equal(adapted.status, "complete");
  assert.equal(adapted.references.length, 1);
  assert.equal(adapted.references[0].status, "ambiguous");
  assert.equal(adapted.references[0].reviewStatus, "candidate");
  assert.equal(adapted.references[0].candidates.length, 2);
  assert.equal(adapted.references[0].candidates[0].profileEvidence.excerpt, "brave");
  assert.equal(adapted.references[0].evidence.documentId, "chapter-descriptive");
  const findings = adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "e2e-descriptive-audit",
    snapshot: current,
    sourceSnapshots,
    report: adapted
  });
  assert.equal(findings.convertedAmbiguousCount, 1);
  assert.equal(findings.findings[0].status, "candidate");
  assert.equal(findings.findings[0].value.reviewState, "unreviewed");
  assert.equal(findings.findings[0].evidence[0].documentId, "chapter-descriptive");
  assert.deepEqual(
    findings.findings[0].value.relatedEvidence.map(item => item.documentId),
    ["character-profile-leo", "character-profile-mara"]
  );
});


test("rejects altered serialized Folder 2 evidence at the package boundary", () => {
  const document = snapshot("Mara entered the hall.", "chapter-tampered-fixture");
  const discovery = discoverEntityMentions({
    snapshot: document,
    entities: [
      { projectId: document.projectId, id: "mara", kind: "character", canonicalName: "Mara" }
    ]
  });
  const fixture = serializedArea2Fixture("fixture manipulada", discovery);
  assert.ok(fixture.findings.length > 0);
  fixture.findings[0].evidence[0].excerpt = "MaraX";
  assert.throws(() => adaptNarrativeEntityMentions({
    requestId: "2-to-3-tampered-fixture",
    snapshot: document,
    discovery: fixture
  }), /evidencia|superficie textual/u);
});
