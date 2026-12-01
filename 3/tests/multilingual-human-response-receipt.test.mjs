import test from "node:test";
import assert from "node:assert/strict";
import {
  assessMultilingualHumanResponseReceipt,
  MULTILINGUAL_HUMAN_RESPONSE_RECEIPT_VERSION
} from "../dist/multilingual-human-response-receipt.js";

const good = {
  responseId: "response:es-mx:0001",
  intakeId: "intake:es-mx:0001",
  language: "es",
  variantTag: "es-MX",
  responseArtifactReference: "vault:responses/es-mx/0001",
  privateCustodyReference: "vault:custody/0001",
  responseSha256: "a".repeat(64),
  responseByteLength: 512,
  authorReference: "vault:authors/pseudonym-0001",
  consentRecordReference: "vault:consent/0001",
  consentScope: "Uso voluntario para evaluación lingüística del proyecto descrito al participante.",
  consentStatus: "granted",
  consentRecordedAt: "2026-12-01T12:00:00Z",
  originalityAttestationReference: "vault:originality/0001",
  receivedAt: "2026-12-01T12:10:00Z",
  digestIndependentlyVerified: true,
  sourceIsThirdPartyMaterial: false,
  translatedFromSharedSeed: false,
  privatePayloadIncluded: false
};

test("un recibo completo queda solo en espera de verificación independiente", () => {
  const result = assessMultilingualHumanResponseReceipt(good);
  assert.equal(result.version, MULTILINGUAL_HUMAN_RESPONSE_RECEIPT_VERSION);
  assert.equal(result.status, "awaiting-independent-verification");
  assert.equal(result.countsAsHumanCorpus, false);
  assert.deepEqual(result.reasons, []);
});

test("bloquea recibos sin consentimiento expreso o con consentimiento retirado", () => {
  for (const consentStatus of ["pending", "withdrawn", "rejected"]) {
    const result = assessMultilingualHumanResponseReceipt({ ...good, consentStatus });
    assert.equal(result.status, "blocked");
    assert.ok(result.reasons.includes("consent-must-be-explicitly-granted"));
  }
});

test("bloquea variantes fuera de catálogo y ausencia de integridad verificada", () => {
  const result = assessMultilingualHumanResponseReceipt({
    ...good, variantTag: "es-CL", digestIndependentlyVerified: false
  });
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("variant-not-in-declared-target-scope"));
  assert.ok(result.reasons.includes("response-digest-must-be-independently-verified"));
});

test("no permite incluir el texto privado en el manifiesto", () => {
  const result = assessMultilingualHumanResponseReceipt({ ...good, privatePayloadIncluded: true });
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("private-response-text-must-not-be-included-in-receipt"));
});

test("rechaza material de terceros, traducción de semilla y referencias de identidad inválidas", () => {
  const result = assessMultilingualHumanResponseReceipt({
    ...good, sourceIsThirdPartyMaterial: true, translatedFromSharedSeed: true,
    authorReference: "nombre real participante"
  });
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("third-party-material-is-prohibited"));
  assert.ok(result.reasons.includes("shared-seed-translation-is-not-independent-original"));
  assert.ok(result.reasons.includes("private-author-reference-required"));
});

test("entrada ausente queda bloqueada sin filtrar datos privados", () => {
  const result = assessMultilingualHumanResponseReceipt(null);
  assert.equal(result.status, "blocked");
  assert.equal(result.responseId, null);
  assert.equal(result.countsAsHumanCorpus, false);
});
