import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativePronounAntecedents } from "../dist/index.js";

const text = "Ana habló con Bruno. Ella respondió. Bruno salió.";
const snapshot = {
  projectId: "project-a",
  documentId: "chapter-a",
  revision: 7,
  language: "es",
  sourceFormat: "txt",
  text
};

function evidence(surface, start, overrides = {}) {
  return {
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + surface.length,
    excerpt: surface,
    ...overrides
  };
}

function candidate(entityId, surface, start, overrides = {}) {
  const mentionEvidence = evidence(surface, start);
  return {
    entityId,
    entityKind: "character",
    mention: {
      entityId,
      entityKind: "character",
      matchedForm: overrides.matchedForm ?? surface,
      matchType: overrides.matchType ?? "canonical-name"
    },
    mentionEvidence,
    pronounEvidence: evidence("Ella", text.indexOf("Ella")),
    distanceInUtf16: text.indexOf("Ella") - mentionEvidence.end,
    grammaticalCompatibility: "not-assessed"
  };
}

function finding(status = "candidate", overrides = {}) {
  const pronounEvidence = evidence("Ella", text.indexOf("Ella"));
  const candidates = overrides.candidates ?? [candidate("ana", "Ana", text.indexOf("Ana"))];
  return {
    id: "pronoun-antecedent:" + JSON.stringify([
      snapshot.projectId, snapshot.documentId, snapshot.revision,
      pronounEvidence.start, pronounEvidence.end
    ]),
    kind: "pronoun-antecedent",
    status,
    value: {
      projectId: snapshot.projectId,
      role: "speaker",
      pronoun: "Ella",
      pronounEvidence,
      candidates,
      candidateStatus: status === "candidate" ? "single-candidate" :
        status === "ambiguous" ? "ambiguous" : "unresolved",
      resolutionStatus: "not-confirmed",
      reviewStatus: "candidate"
    },
    evidence: [
      ...candidates.map(item => item.mentionEvidence),
      pronounEvidence
    ].sort((a, b) => a.start - b.start),
    explanation: "Candidato no confirmado.",
    limitations: ["La proximidad no demuestra correferencia."],
    extractor: {
      name: "narrative-intelligence/pronoun-antecedents",
      version: "0.1.0"
    },
    ...overrides.findingOverrides
  };
}

function discovery(findings, overrides = {}) {
  return {
    findings,
    status: "complete",
    warnings: [],
    omissions: [],
    processedReferences: findings.length,
    ...overrides
  };
}

function adapt(result) {
  return adaptNarrativePronounAntecedents({ snapshot, discovery: result });
}

test("adapts a single preceding character candidate without confirming coreference", () => {
  const result = adapt(discovery([finding()]));
  assert.equal(result.status, "complete");
  assert.equal(result.references.length, 1);
  assert.equal(result.references[0].candidateStatus, "single-candidate");
  assert.equal(result.references[0].resolutionStatus, "not-confirmed");
  assert.equal(result.references[0].candidates[0].entityId, "ana");
  assert.equal(result.references[0].pronounEvidence.projectId, snapshot.projectId);
});

test("preserves ambiguous candidates instead of selecting one", () => {
  const second = candidate("bruno", "Bruno", text.indexOf("Bruno"));
  const result = adapt(discovery([
    finding("ambiguous", { candidates: [
      candidate("ana", "Ana", text.indexOf("Ana")), second
    ] })
  ]));
  assert.equal(result.source.ambiguousCount, 1);
  assert.equal(result.references[0].candidates.length, 2);
  assert.deepEqual(result.references[0].candidates.map(item => item.entityId), ["ana", "bruno"]);
});

test("preserves unresolved pronouns with zero candidates", () => {
  const result = adapt(discovery([finding("insufficient-evidence", { candidates: [] })]));
  assert.equal(result.source.unresolvedCount, 1);
  assert.equal(result.references[0].candidateStatus, "unresolved");
  assert.deepEqual(result.references[0].candidates, []);
});

test("preserves partial upstream status, warnings, and omissions", () => {
  const result = adapt(discovery([finding()], {
    status: "partial",
    warnings: ["Se alcanzó el límite."],
    omissions: ["Referencias posteriores no evaluadas."]
  }));
  assert.equal(result.status, "partial");
  assert.deepEqual(result.source.warnings, ["Se alcanzó el límite."]);
  assert.deepEqual(result.source.omissions, ["Referencias posteriores no evaluadas."]);
});

test("rejects another project, document, or revision", () => {
  const wrongProject = finding();
  wrongProject.value.projectId = "other";
  assert.throws(() => adapt(discovery([wrongProject])), /proyecto/u);

  const legacyEvidence = finding();
  delete legacyEvidence.value.pronounEvidence.projectId;
  const legacyResult = adapt(discovery([legacyEvidence]));
  assert.equal(legacyResult.references[0].pronounEvidence.projectId, snapshot.projectId);

  const wrongEvidenceProject = finding();
  wrongEvidenceProject.value.pronounEvidence.projectId = "other";
  assert.throws(() => adapt(discovery([wrongEvidenceProject])), /snapshot exacto/u);

  const wrongDocument = finding();
  wrongDocument.value.pronounEvidence.documentId = "other";
  assert.throws(() => adapt(discovery([wrongDocument])), /snapshot exacto/u);

  const wrongRevision = finding();
  wrongRevision.value.pronounEvidence.revision = 6;
  assert.throws(() => adapt(discovery([wrongRevision])), /snapshot exacto/u);
});

test("rejects altered pronoun and mention evidence", () => {
  const wrongPronoun = finding();
  wrongPronoun.value.pronounEvidence.excerpt = "EllaX";
  assert.throws(() => adapt(discovery([wrongPronoun])), /snapshot exacto/u);

  const wrongMention = finding();
  wrongMention.value.candidates[0].mentionEvidence.excerpt = "Eva";
  assert.throws(() => adapt(discovery([wrongMention])), /snapshot exacto/u);
});

test("rejects mismatched candidate distances and mentions after the pronoun", () => {
  const wrongDistance = finding();
  wrongDistance.value.candidates[0].distanceInUtf16 += 1;
  assert.throws(() => adapt(discovery([wrongDistance])), /distancia/u);

  const after = finding();
  after.value.candidates[0].mentionEvidence = evidence("Bruno", text.lastIndexOf("Bruno"));
  after.value.candidates[0].mention.matchedForm = "Bruno";
  after.value.candidates[0].distanceInUtf16 = text.indexOf("Ella") - after.value.candidates[0].mentionEvidence.end;
  assert.throws(() => adapt(discovery([after])), /distancia/u);
});

test("rejects candidate status and candidate count mismatches", () => {
  const wrong = finding();
  wrong.value.candidateStatus = "ambiguous";
  assert.throws(() => adapt(discovery([wrong])), /ambiguous/u);

  const emptyCandidate = finding();
  emptyCandidate.value.candidates = [];
  assert.throws(() => adapt(discovery([emptyCandidate])), /single-candidate/u);
});

test("rejects non-character candidates and repeated entity candidates", () => {
  const nonCharacter = finding();
  nonCharacter.value.candidates[0].entityKind = "place";
  assert.throws(() => adapt(discovery([nonCharacter])), /personaje/u);

  const duplicate = finding("ambiguous", {
    candidates: [
      candidate("ana", "Ana", text.indexOf("Ana")),
      candidate("ana", "Ana", text.indexOf("Ana"))
    ]
  });
  assert.throws(() => adapt(discovery([duplicate])), /repite/u);
});

test("rejects distinct candidate identities claiming the same textual mention", () => {
  const duplicateRange = finding("ambiguous", {
    candidates: [
      candidate("ana", "Ana", text.indexOf("Ana")),
      candidate("eva", "Ana", text.indexOf("Ana"))
    ]
  });
  assert.throws(
    () => adapt(discovery([duplicateRange])),
    /misma aparición textual/u
  );
});

test("validates the complete evidence set and stable extractor provenance", () => {
  const missingEvidence = finding();
  missingEvidence.evidence = [];
  assert.throws(() => adapt(discovery([missingEvidence])), /evidencia por candidato/u);

  const wrongSource = finding();
  wrongSource.extractor.name = "another-extractor";
  assert.throws(() => adapt(discovery([wrongSource])), /procedencia/u);
});

test("preserves case-insensitive source matching without altering literal evidence", () => {
  const upper = finding();
  upper.value.candidates[0].mention.matchedForm = "ANA";
  const result = adapt(discovery([upper]));
  assert.equal(result.references[0].candidates[0].matchedForm, "ANA");
  assert.equal(result.references[0].candidates[0].mentionEvidence.excerpt, "Ana");
});

test("rejects count mismatch, malformed status, and excessive findings", () => {
  assert.throws(() => adapt(discovery([finding()], { processedReferences: 0 })), /processedReferences/u);
  assert.throws(() => adapt(discovery([], { status: "unknown" })), /status/u);
  assert.throws(() => adapt(discovery(new Array(5_001))), /límite/u);
});

test("produces deterministic output without mutating upstream findings", () => {
  const sourceFinding = finding();
  const input = discovery([sourceFinding]);
  const before = JSON.stringify(input);
  const first = adapt(input);
  const second = adapt(input);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), before);
});


test("rejects candidate-level pronoun evidence that differs from the assessed reference", () => {
  const item = finding();
  item.value.candidates[0].pronounEvidence = evidence("Ana", text.indexOf("Ana"));
  assert.throws(() => adapt(discovery([item])), /evidencia pronominal/u);
});


test("rejects an oversized evidence list before processing its contents", () => {
  const item = finding();
  item.evidence.push(...new Array(1_000).fill(item.evidence[0]));
  assert.throws(() => adapt(discovery([item])), /exactamente una evidencia/u);
});
test("rejects duplicate finding identifiers and repeated pronoun ranges", () => {
  const first = finding();
  const second = finding();
  second.id = first.id;
  assert.throws(
    () => adapt(discovery([first, second])),
    /identificador de hallazgo pronominal/u
  );

  const distinctIds = [finding(), finding()];
  distinctIds[1].id = distinctIds[0].id + ":duplicate";
  assert.throws(
    () => adapt(discovery(distinctIds)),
    /misma referencia pronominal/u
  );
});



test("documents that UTF-16 gap is not sentence or discourse distance", () => {
  const result = adapt(discovery([finding()]));
  const candidateResult = result.references[0].candidates[0];
  assert.equal(candidateResult.distanceInUtf16,
    text.indexOf("Ella") - (text.indexOf("Ana") + "Ana".length));
  assert.ok(result.limitations.some(item => item.includes("no equivale a distancia entre oraciones")));
  assert.ok(result.limitations.some(item => item.includes("saliencia discursiva")));
});


test("rejects foreign evidence projects and binds legacy project-less evidence to the exact snapshot", () => {
  const wrongProject = finding();
  wrongProject.value.pronounEvidence.projectId = "other-project";
  assert.throws(() => adapt(discovery([wrongProject])), /snapshot exacto/u);

  const missingProject = finding();
  delete missingProject.value.candidates[0].mentionEvidence.projectId;
  const result = adapt(discovery([missingProject]));
  assert.equal(result.references[0].candidates[0].mentionEvidence.projectId, snapshot.projectId);
});

test("rejects evidence offsets that split a Unicode surrogate pair", () => {
  const unicodeText = "😀Ella respondió.";
  const unicodeSnapshot = { ...snapshot, text: unicodeText };
  const pronounStart = unicodeText.indexOf("Ella");
  const mention = {
    entityId: "emoji-name", entityKind: "character",
    mention: { entityId: "emoji-name", entityKind: "character", matchedForm: unicodeText.slice(0, 1), matchType: "canonical-name" },
    mentionEvidence: { projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision, start: 0, end: 1, excerpt: unicodeText.slice(0, 1) },
    pronounEvidence: { projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision, start: pronounStart, end: pronounStart + 4, excerpt: "Ella" },
    distanceInUtf16: pronounStart - 1,
    grammaticalCompatibility: "not-assessed"
  };
  const item = finding("candidate", { candidates: [mention] });
  item.value.pronounEvidence = mention.pronounEvidence;
  item.value.pronoun = "Ella";
  item.evidence = [mention.mentionEvidence, mention.pronounEvidence];
  assert.throws(() => adaptNarrativePronounAntecedents({
    snapshot: unicodeSnapshot, discovery: discovery([item])
  }), /snapshot exacto/u);
});


test("rejects non-canonical project, document, finding, and entity identifiers", () => {
  const paddedProject = { ...snapshot, projectId: " project-a " };
  assert.throws(() => adaptNarrativePronounAntecedents({
    snapshot: paddedProject, discovery: discovery([finding()])
  }), /identificador canónico/u);

  const paddedDocument = { ...snapshot, documentId: " chapter-a " };
  assert.throws(() => adaptNarrativePronounAntecedents({
    snapshot: paddedDocument, discovery: discovery([finding()])
  }), /identificador canónico/u);

  const paddedFinding = finding();
  paddedFinding.id = " " + paddedFinding.id;
  assert.throws(() => adapt(discovery([paddedFinding])), /identificador canónico/u);

  const paddedEntity = finding();
  paddedEntity.value.candidates[0].entityId = " ana ";
  paddedEntity.value.candidates[0].mention.entityId = " ana ";
  assert.throws(() => adapt(discovery([paddedEntity])), /identificador canónico/u);
});


test("rejects partially overlapping candidate mention evidence ranges", () => {
  const item = finding("ambiguous", {
    candidates: [
      candidate("ana", "Ana", text.indexOf("Ana")),
      candidate("eva", "na ", text.indexOf("Ana") + 1)
    ]
  });
  item.value.candidates[1].mentionEvidence.excerpt = "na ";
  item.value.candidates[1].mention.matchedForm = "na ";
  item.value.candidates[1].distanceInUtf16 =
    item.value.pronounEvidence.start - item.value.candidates[1].mentionEvidence.end;
  item.evidence = [
    ...item.value.candidates.map(x => x.mentionEvidence),
    item.value.pronounEvidence
  ];
  assert.throws(() => adapt(discovery([item])), /rangos de aparición textual solapados/u);
});

test("rejects non-canonical project and document identifiers in the snapshot", () => {
  assert.throws(() => adaptNarrativePronounAntecedents({
    snapshot: { ...snapshot, projectId: " project-a " },
    discovery: discovery([finding()])
  }), /identificador canónico/u);
  assert.throws(() => adaptNarrativePronounAntecedents({
    snapshot: { ...snapshot, documentId: " chapter-a " },
    discovery: discovery([finding()])
  }), /identificador canónico/u);
});

test("rejects negative, fractional, and unsafe snapshot revisions", () => {
  for (const revision of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => adaptNarrativePronounAntecedents({
      snapshot: { ...snapshot, revision },
      discovery: discovery([])
    }), /revisión y texto válidos/u);
  }
});

test("preserves alias labels as unverified upstream metadata without confirming identity", () => {
  const aliasCandidate = candidate("traveler", "Bruno", text.indexOf("Bruno"), {
    matchType: "alias",
    matchedForm: "Bruno"
  });
  const result = adapt(discovery([finding("candidate", { candidates: [aliasCandidate] })]));
  const adapted = result.references[0].candidates[0];
  assert.equal(adapted.matchType, "alias");
  assert.equal(adapted.matchTypeVerification, "upstream-unverified");
  assert.equal(adapted.mentionEvidence.excerpt, "Bruno");
  assert.equal(result.references[0].resolutionStatus, "not-confirmed");
  assert.ok(result.limitations.some(item => item.includes("no valida la relación entre alias y personaje")));
});

test("keeps candidate order while checking mention overlaps independently of input order", () => {
  const later = candidate("bruno", "Bruno", text.indexOf("Bruno"));
  const earlier = candidate("ana", "Ana", text.indexOf("Ana"));
  const result = adapt(discovery([
    finding("ambiguous", { candidates: [later, earlier] })
  ]));
  assert.deepEqual(result.references[0].candidates.map(item => item.entityId), ["bruno", "ana"]);
  const overlapping = finding("ambiguous", {
    candidates: [
      candidate("ana", "Ana", text.indexOf("Ana")),
      candidate("eva", "na ", text.indexOf("Ana") + 1)
    ]
  });
  overlapping.value.candidates[1].mentionEvidence.excerpt = "na ";
  overlapping.value.candidates[1].mention.matchedForm = "na ";
  overlapping.value.candidates[1].distanceInUtf16 =
    overlapping.value.pronounEvidence.start - overlapping.value.candidates[1].mentionEvidence.end;
  overlapping.evidence = [
    ...overlapping.value.candidates.map(item => item.mentionEvidence),
    overlapping.value.pronounEvidence
  ];
  assert.throws(() => adapt(discovery([overlapping])), /rangos de aparición textual solapados/u);
});

test("rejects aggregate candidate expansion before adapting individual findings", () => {
  const findings = Array.from({ length: 21 }, (_, index) => ({
    value: { candidates: new Array(5_000) },
    id: "oversized-" + index
  }));
  assert.throws(
    () => adapt(discovery(findings)),
    /límite total de 100\.000 candidatos/u
  );
});


test("rejects Unicode control characters in pronoun and candidate metadata", () => {
  const invalidPronoun = finding();
  invalidPronoun.value.pronoun = "Ella\u0085";
  assert.throws(() => adapt(discovery([invalidPronoun])), /pronoun/u);

  const invalidEntityKind = finding();
  invalidEntityKind.value.candidates[0].entityKind = "character\u009f";
  assert.throws(() => adapt(discovery([invalidEntityKind])), /entityKind/u);

  const invalidMatchedForm = finding();
  invalidMatchedForm.value.candidates[0].mention.matchedForm = "Ana\u0085";
  assert.throws(() => adapt(discovery([invalidMatchedForm])), /matchedForm/u);
});
