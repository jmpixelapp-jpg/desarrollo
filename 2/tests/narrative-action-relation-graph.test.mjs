import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates,
  projectReviewedNarrativeActionRelationsToGraph,
  reviewNarrativeActionRelationCandidates
} from "../dist/index.js";

const source = {
  projectId: "novel-graph",
  documentId: "chapter-graph",
  revision: 4,
  language: "es",
  text: "Ana abrió la puerta y sonrió. Ana cerró la ventana y esperó.",
  sourceFormat: "txt"
};
const entities = [{
  projectId: source.projectId,
  id: "ana",
  kind: "character",
  canonicalName: "Ana",
  aliases: []
}];
const objects = [
  { projectId: source.projectId, id: "door", canonicalName: "la puerta", aliases: [] },
  { projectId: source.projectId, id: "window", canonicalName: "la ventana", aliases: [] }
];
const actions = [
  { phrase: "abrió", eventKind: "used" },
  { phrase: "cerró", eventKind: "used" }
];

function discover(snapshot = source) {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot,
    objects,
    actionLexicon: actions
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot,
    entities
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot,
    objectDiscovery,
    sharedSubjectDiscovery
  });
}

function review(snapshot = source, decisions = []) {
  const discovery = discover(snapshot);
  return reviewNarrativeActionRelationCandidates({
    snapshot,
    discovery,
    decisions
  });
}

const reviewMetadata = {
  reviewId: "review-graph-4",
  reviewerId: "reviewer-graph",
  reviewedAt: "2026-11-30T21:00:00.000Z"
};

test("projects only accepted human associations into a document-scoped graph", () => {
  const discovery = discover();
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 2);
  const decisions = [{
    candidateId: discovery.candidates[0].id,
    outcome: "accept"
  }];
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions
  });
  const graph = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    review: result
  });
  assert.equal(graph.contractVersion, "1.0.0");
  assert.equal(graph.projectId, source.projectId);
  assert.equal(graph.documentId, source.documentId);
  assert.equal(graph.revision, source.revision);
  assert.equal(graph.acceptedCount, 1);
  assert.equal(graph.pendingCount, 1);
  assert.equal(graph.rejectedCount, 0);
  assert.equal(graph.excludedCount, 1);
  assert.equal(graph.nodes.length, 2);
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.edges[0].kind, "reviewed-action-object-association");
  assert.equal(graph.edges[0].sourceCandidateId, discovery.candidates[0].id);
  assert.equal(graph.edges[0].reviewId, reviewMetadata.reviewId);
  assert.equal(graph.edges[0].reviewerId, reviewMetadata.reviewerId);
  assert.equal(graph.edges[0].evidence.person.excerpt, "Ana");
  assert.equal(graph.edges[0].evidence.action.excerpt, "abrió");
  assert.equal(graph.edges[0].evidence.objectEvent.excerpt, "abrió la puerta");
  assert.ok(graph.edges[0].limitations.some(item => /no confirma un rol sintáctico/u.test(item)));
  assert.ok(graph.omissions.some(item => /1 relaciones rechazadas o pendientes/u.test(item)));
});

test("rejects impossible calendar dates and clock values in review timestamps", () => {
  const discovery = discover();
  const review = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  });
  for (const reviewedAt of [
    "2026-02-30T12:00:00Z",
    "2026-13-01T12:00:00Z",
    "2026-12-01T24:00:00Z",
    "2026-12-01T12:60:00Z",
    "2026-12-01T12:00:60Z",
    "2026-12-01T12:00:00+01:60"
  ]) {
    assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
      snapshot: source,
      ...reviewMetadata,
      reviewedAt,
      review
    }), /fecha y hora ISO 8601 válida/u);
  }
  const validLeapDay = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    reviewedAt: "2024-02-29T23:59:59.123-03:00",
    review
  });
  assert.equal(validLeapDay.reviewedAt, "2024-02-29T23:59:59.123-03:00");
});

test("excludes rejected and pending candidates without inventing nodes or edges", () => {
  const discovery = discover();
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions: [{
      candidateId: discovery.candidates[0].id,
      outcome: "reject"
    }]
  });
  const graph = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    review: result
  });
  assert.equal(graph.acceptedCount, 0);
  assert.equal(graph.rejectedCount, 1);
  assert.equal(graph.pendingCount, 1);
  assert.equal(graph.nodes.length, 0);
  assert.equal(graph.edges.length, 0);
});

test("keeps IDs deterministic and separates project-scoped references", () => {
  const discovery = discover();
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  });
  const first = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source, ...reviewMetadata, review: result
  });
  const second = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source, ...reviewMetadata, review: result
  });
  assert.deepEqual(first.nodes.map(item => item.id), second.nodes.map(item => item.id));
  assert.deepEqual(first.edges.map(item => item.id), second.edges.map(item => item.id));

  const otherProject = { ...source, projectId: "novel-other" };
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: otherProject, ...reviewMetadata, review: result
  }), /proyecto/u);
});

test("rejects stale revisions, inconsistent counters and altered evidence", () => {
  const discovery = discover();
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  });
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: { ...source, revision: source.revision + 1 },
    ...reviewMetadata,
    review: result
  }), /documento y revisión/u);
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    review: { ...result, acceptedCount: 9 }
  }), /contadores/u);

  const altered = {
    ...result,
    items: result.items.map(item => item.reviewStatus === "accepted" ? ({
      ...item,
      finding: {
        ...item.finding,
        value: {
          ...item.finding.value,
          actionEvidence: { ...item.finding.value.actionEvidence, excerpt: "cerró" }
        }
      }
    }) : item)
  };
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source, ...reviewMetadata, review: altered
  }), /evidencia|no coincide/u);
});

test("refuses accepted records that are ambiguous even when a malformed DTO claims acceptance", () => {
  const discovery = discover();
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  });
  const malformed = {
    ...result,
    items: result.items.map((item, index) => index === 0 ? ({
      ...item,
      finding: {
        ...item.finding,
        status: "ambiguous",
        value: { ...item.finding.value, status: "ambiguous" }
      }
    }) : item)
  };
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source, ...reviewMetadata, review: malformed
  }), /ambigua o con varios agentes/u);
});


test("projects an action relation graph when action phrase is canonically decomposed", () => {
  const discovery = discover();
  const decomposedDiscovery = {
    ...discovery,
    candidates: discovery.candidates.map((item, index) => index === 0 ? ({
      ...item,
      value: { ...item.value, actionPhrase: "abrio\u0301" }
    }) : item)
  };
  const result = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery: decomposedDiscovery,
    decisions: [{ candidateId: decomposedDiscovery.candidates[0].id, outcome: "accept" }]
  });
  const graph = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    review: result
  });
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.edges[0].evidence.action.excerpt, "abrió");
  assert.equal(source.text.slice(
    graph.edges[0].evidence.action.start,
    graph.edges[0].evidence.action.end
  ), "abrió");
});

test("action relation graph validation has no runtime Unicode normalization calls", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/narrative-action-relation-graph.ts", import.meta.url),
    "utf8"
  );
  assert.equal(source.includes(".normalize("), false);
  assert.equal(source.includes(".toLocaleLowerCase("), false);
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});


test("rejects padded action identifiers before Unicode-equivalent comparison", () => {
  const discovery = discover();
  const paddedDiscovery = {
    ...discovery,
    candidates: discovery.candidates.map((item, index) => index === 0 ? ({
      ...item,
      value: { ...item.value, actionPhrase: " abrió " }
    }) : item)
  };
  const review = reviewNarrativeActionRelationCandidates({
    snapshot: source,
    discovery: paddedDiscovery,
    decisions: [{ candidateId: paddedDiscovery.candidates[0].id, outcome: "accept" }]
  });
  assert.throws(() => projectReviewedNarrativeActionRelationsToGraph({
    snapshot: source,
    ...reviewMetadata,
    review
  }), /cadena no vacía/u);
});
