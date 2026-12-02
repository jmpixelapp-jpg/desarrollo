import test from "node:test";
import assert from "node:assert/strict";
import { collectLanguageEvidenceCandidates } from "../dist/language-evidence-candidates.js";
import {
  selectProvisionalLanguageCandidate,
  DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS,
  DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS,
  DEFAULT_MIN_LANGUAGE_MARKER_LEAD
} from "../dist/language-candidate-selection.js";

const makeInput = (text, overrides = {}) => ({
  projectId: "candidate-selection-project",
  documentId: "chapter-1",
  revision: 1,
  blockId: "paragraph-1",
  startUtf16: 120,
  text,
  ...overrides
});

function collect(text, overrides = {}) {
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text, overrides));
  return { evidenceResult, selection: selectProvisionalLanguageCandidate({ evidenceResult }) };
}

test("suggests English only as a provisional candidate with several distinct markers", () => {
  const { evidenceResult, selection } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  assert.equal(evidenceResult.language.tag, "und");
  assert.equal(selection.status, "candidate");
  assert.equal(selection.language.tag, "und");
  assert.equal(selection.provisionalCandidate?.baseLanguage, "en");
  assert.ok((selection.provisionalCandidate?.distinctMarkerCount ?? 0) >= DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS);
  assert.ok((selection.provisionalCandidate?.markerLead ?? 0) >= DEFAULT_MIN_LANGUAGE_MARKER_LEAD);
  assert.equal(selection.provisionalCandidate?.requiresIndependentReview, true);
});

test("suggests Spanish provisionally and preserves absolute UTF-16 spans", () => {
  const text = "Aunque la puerta estaba cerrada, la llave seguía dentro. Sin embargo, nadie quiso entrar porque la luz parecía apagada.";
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "candidate");
  assert.equal(selection.provisionalCandidate?.baseLanguage, "es");
  for (const span of selection.provisionalCandidate?.evidenceSpans ?? []) {
    assert.equal(text.slice(span.startUtf16 - 120, span.endUtf16 - 120), span.text);
  }
});

test("abstains on a one-word and short text even when a marker exists", () => {
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput("the"));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-text");
  assert.equal(selection.language.tag, "und");
});

test("abstains when the evidence scan is partial", () => {
  const text = "The and with from have this text. ".repeat(10);
  const evidenceResult = collectLanguageEvidenceCandidates(makeInput(text, { limits: { maxTokens: 2 } }));
  const selection = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.equal(evidenceResult.status, "partial");
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "partial-evidence");
});

test("abstains when two languages have insufficient marker separation", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  // Remove any naturally detected German candidate before injecting the
  // controlled tie; otherwise the fixture itself creates a duplicate code.
  const candidates = evidenceResult.candidates
    .filter((candidate) => candidate.baseLanguage !== "de")
    .map((candidate) => ({ ...candidate }));
  const english = candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(english);
  const clone = {
    ...english,
    baseLanguage: "de",
    nameEs: "Alemán",
    evidence: english.evidence.map((span) => ({ ...span })),
    evidenceKinds: [...english.evidenceKinds]
  };
  candidates.push(clone);
  const tied = { ...evidenceResult, candidates };
  const selection = selectProvisionalLanguageCandidate({ evidenceResult: tied });
  assert.equal(selection.status, "abstained");
  assert.equal(selection.abstentionReason, "insufficient-separation");
});

test("rejects malformed source ranges and duplicate candidate codes", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped."
  );
  const first = evidenceResult.candidates.find((candidate) => candidate.baseLanguage === "en");
  assert.ok(first);
  const malformed = {
    ...evidenceResult,
    candidates: [{ ...first, evidence: [{ ...first.evidence[0], endUtf16: first.evidence[0].endUtf16 + 1 }] }]
  };
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: malformed }).status, "rejected");

  const duplicate = { ...evidenceResult, candidates: [first, first] };
  assert.equal(selectProvisionalLanguageCandidate({ evidenceResult: duplicate }).status, "rejected");
});

test("validates threshold limits and preserves immutable result", () => {
  const { evidenceResult } = collect(
    "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge."
  );
  const invalid = selectProvisionalLanguageCandidate({ evidenceResult, limits: { minimumMarkerLead: 33 } });
  assert.equal(invalid.status, "rejected");
  const result = selectProvisionalLanguageCandidate({ evidenceResult });
  assert.ok(Object.isFrozen(result));
  if (result.status !== "rejected") {
    assert.ok(Object.isFrozen(result.thresholds));
    assert.ok(Object.isFrozen(result.warnings));
  }
});
