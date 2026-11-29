import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeCommitments,
  MAX_NARRATIVE_COMMITMENT_CANDIDATES
} from "../dist/motor-literario.js";

const projectId = "project-1";
const documentId = "book-1";
const revision = 2;
function entity(id, canonicalName, aliases = []) {
  return {
    projectId, id, kind: "character", canonicalName,
    normalizedName: canonicalName.toLocaleLowerCase("es"),
    aliases, evidence: [], firstSeenAt: 0, lastSeenAt: 0,
    extractionVersion: 1
  };
}
const characters = [
  entity("ana", "Ana", ["Anita"]),
  entity("luis", "Luis"),
  entity("bruno", "Bruno")
];
function discoverResult(text, entities = characters, baseOffset) {
  return discoverNarrativeCommitments({
    projectId, documentId, revision, text, entities, baseOffset
  });
}
function discover(text, entities = characters, baseOffset) {
  return discoverResult(text, entities, baseOffset).candidates;
}

test("extrae promesa y distingue emisor, destinatario y contenido", () => {
  const text = "Ana prometió a Luis que volvería antes del amanecer.";
  const found = discover(text);
  assert.equal(found.length, 1);
  const item = found[0];
  assert.equal(item.kind, "promise");
  assert.equal(item.speaker.entityId, "ana");
  assert.equal(item.speaker.resolution, "resolved");
  assert.equal(item.addressee.entityId, "luis");
  assert.equal(item.contentEvidence.excerpt, "volvería antes del amanecer.");
  assert.equal(item.polarity, "affirmed");
  assert.equal(text.slice(item.evidence.start, item.evidence.end), item.evidence.excerpt);
});

test("reconoce promesa en diálogo referido y mantiene el emisor candidato", () => {
  const text = "Ana dijo: «Te prometo que volveré»";
  const found = discover(text);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, "promise");
  assert.equal(found[0].speaker.entityId, "ana");
  assert.equal(found[0].epistemicFrame, "direct-quote-or-dialogue");
  assert.equal(found[0].contentEvidence.excerpt, "volveré»");
});

test("reconoce amenazas, advertencias, ofertas y compromisos como actos distintos", () => {
  const text = [
    "Bruno amenazó a Ana con revelar el secreto.",
    "Ana advirtió a Luis que la puerta estaba cerrada.",
    "Luis ofreció a Ana ayudarla.",
    "Bruno se comprometió a regresar."
  ].join("\n");
  const found = discover(text);
  assert.deepEqual(found.map(item => item.kind), [
    "threat", "warning", "offer", "commitment"
  ]);
  assert.equal(found[0].speaker.entityId, "bruno");
  assert.equal(found[0].addressee.entityId, "ana");
  assert.equal(found[0].contentEvidence.excerpt, "revelar el secreto.");
  assert.equal(found[1].addressee.entityId, "luis");
  assert.equal(found[2].addressee.entityId, "ana");
  assert.equal(found[3].contentEvidence.excerpt, "regresar.");
});

test("conserva condiciones y negación sin convertirlas en hechos cumplidos", () => {
  const text = [
    "Ana prometió que volvería si encontraba el mapa.",
    "Bruno no prometió entregar la llave."
  ].join("\n");
  const found = discover(text);
  assert.equal(found[0].modality, "conditional");
  assert.equal(found[0].conditionEvidence.excerpt, "si");
  assert.equal(found[1].polarity, "negated");
  assert.equal(found[1].modality, "negated");
  assert.equal(found[1].polarityEvidence.excerpt, "no");
});

test("no inventa hablante cuando la frase no identifica uno", () => {
  const text = "—Te prometo que volveré.";
  const found = discover(text);
  assert.equal(found.length, 1);
  assert.equal(found[0].speaker.resolution, "unresolved");
  assert.equal(found[0].confidence, "low");
  assert.equal(found[0].epistemicFrame, "direct-quote-or-dialogue");
});

test("mantiene ambigüedad si dos identidades comparten el nombre mencionado", () => {
  const text = "Ana prometió que regresaría.";
  const ambiguous = [...characters, entity("ana-2", "Ana")];
  const found = discover(text, ambiguous);
  assert.equal(found.length, 1);
  assert.equal(found[0].speaker.resolution, "ambiguous");
  assert.deepEqual(found[0].speaker.candidateEntityIds, ["ana", "ana-2"]);
});

test("reconoce alias y conserva offsets absolutos de ventanas", () => {
  const prefix = "Prólogo.\n";
  const text = "Anita prometió a Luis regresar.";
  const found = discover(text, characters, prefix.length);
  assert.equal(found.length, 1);
  assert.equal(found[0].speaker.entityId, "ana");
  assert.equal(found[0].speaker.evidence.excerpt, "Anita");
  assert.equal(found[0].speaker.evidence.start, prefix.length);
  assert.equal(found[0].contentEvidence.start,
    prefix.length + text.indexOf("regresar"));
  assert.equal(found[0].evidence.start, prefix.length);
});

test("rechaza entidades de otro proyecto, duplicados y offsets inválidos", () => {
  const text = "Ana prometió volver.";
  assert.throws(() => discover(text, [
    ...characters, { ...entity("other", "Eva"), projectId: "other-project" }
  ]));
  assert.throws(() => discover(text, [...characters, characters[0]]));
  assert.throws(() => discover(text, characters, -1));
  assert.throws(() => discover(text, characters, Number.MAX_SAFE_INTEGER));
});

test("no clasifica verbos sin acto de compromiso explícito", () => {
  assert.deepEqual(discover(
    "Ana volvió a casa. Bruno encontró la carta. Luis pensó en el viaje."
  ), []);
});


test("no confunde al destinatario con el hablante en diálogo atribuido", () => {
  const text = "Ana le dijo a Luis: «Te prometo que volveré».";
  const found = discover(text);
  assert.equal(found.length, 1);
  assert.equal(found[0].speaker.entityId, "ana");
  assert.equal(found[0].addressee.entityId, "luis");
  assert.equal(found[0].contentEvidence.excerpt, "volveré»");
});


test("reconoce marcadores ingleses y portugueses sin traducir el contenido", () => {
  const text = [
    "Bruno promised to return before dawn.",
    "Ana ofereceu a Luis ajuda imediata."
  ].join("\\n");
  const found = discover(text);
  assert.deepEqual(found.map(item => item.kind), ["promise", "offer"]);
  assert.equal(found[0].contentEvidence.excerpt, "return before dawn.");
  assert.equal(found[1].speaker.entityId, "ana");
  assert.equal(found[1].addressee.entityId, "luis");
  assert.equal(found[1].contentEvidence.excerpt, "ajuda imediata.");
});


test("declara truncamiento cuando supera el límite de candidatos", () => {
  const text = Array.from({ length: MAX_NARRATIVE_COMMITMENT_CANDIDATES + 1 },
    () => "Ana prometió volver.").join("\\n");
  const result = discoverResult(text);
  assert.equal(result.status, "limit-reached");
  assert.equal(result.candidates.length, MAX_NARRATIVE_COMMITMENT_CANDIDATES);
  assert.equal(result.scannedSegments, MAX_NARRATIVE_COMMITMENT_CANDIDATES + 1);
});
