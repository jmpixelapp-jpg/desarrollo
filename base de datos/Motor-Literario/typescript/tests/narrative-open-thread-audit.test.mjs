import test from "node:test";
import assert from "node:assert/strict";
import {
  auditNarrativeOpenThreads,
  MAX_NARRATIVE_OPEN_THREAD_AUDIT_THREADS
} from "../dist/motor-literario.js";

const projectId = "project-1";
const documentId = "book-1";
const revision = 4;
function evidence(text, start) {
  return { documentId, revision, start, end: start + text.length, excerpt: text };
}
function item(id, role, text, chapterOrder, chapterLabel) {
  const start = source.indexOf(text);
  return {
    id, role, chapterOrder,
    ...(chapterLabel ? { chapterLabel } : {}),
    evidence: evidence(text, start)
  };
}
let source = "";

test("marca una resolución explícita como posible, no definitiva", () => {
  source = "¿Quién dejó la carta?\n\nAna encontró la carta.";
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{
      id: "question-1", kind: "question", label: "Origen de la carta",
      evidence: [
        item("open", "opening", "¿Quién dejó la carta?", 0, "Capítulo 1"),
        item("resolve", "resolution", "Ana encontró la carta.", 4, "Capítulo 5")
      ]
    }]
  });
  assert.equal(result.assessments[0].status, "possible-resolution");
  assert.equal(result.assessments[0].resolutionEvidence.length, 1);
  assert.ok(result.assessments[0].conclusion.includes("no una confirmación automática"));
});

test("distingue resolución parcial de resolución completa", () => {
  source = "El mapa tenía dos claves.\n\nAna encontró la primera clave.";
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{
      id: "mystery-1", kind: "mystery", label: "Las dos claves",
      evidence: [
        item("open", "opening", "El mapa tenía dos claves.", 1),
        item("partial", "partial-resolution", "Ana encontró la primera clave.", 3)
      ]
    }]
  });
  assert.equal(result.assessments[0].status, "partial-resolution");
});

test("no convierte falta de resolución aportada en abandono", () => {
  source = "Bruno prometió devolver el anillo.";
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{
      id: "promise-1", kind: "promise", label: "Devolver el anillo",
      evidence: [item("open", "opening", source, 2)]
    }]
  });
  assert.equal(result.assessments[0].status, "unresolved-candidate");
  assert.ok(result.assessments[0].conclusion.includes("no como abandono"));
});

test("prioriza evidencia contradictoria incluso si existe resolución", () => {
  source = "La deuda quedó saldada.\n\nEl acreedor exigió el pago otra vez.";
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{
      id: "conflict-1", kind: "conflict", label: "La deuda",
      evidence: [
        item("open", "opening", "La deuda quedó saldada.", 1),
        item("contradiction", "contradiction", "El acreedor exigió el pago otra vez.", 5)
      ]
    }]
  });
  assert.equal(result.assessments[0].status, "contradictory-evidence");
});

test("registra capítulos intermedios sin evidencia asociada sin inferir ausencia narrativa", () => {
  source = "El reloj desapareció.\n\nEl reloj apareció en la estación.";
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{
      id: "object-1", kind: "object", label: "El reloj",
      evidence: [
        item("open", "opening", "El reloj desapareció.", 1),
        item("return", "development", "El reloj apareció en la estación.", 5)
      ]
    }]
  });
  assert.deepEqual(result.assessments[0].interveningChapterOrders, [2, 3, 4]);
  assert.equal(result.assessments[0].status, "unresolved-candidate");
  assert.ok(result.assessments[0].limitations.some(value => value.includes("no demuestra")));
});

test("rechaza evidencia ajena al texto, otra revisión e IDs duplicados", () => {
  source = "Una pregunta quedó abierta.";
  const good = item("e1", "opening", source, 0);
  const base = {
    projectId, documentId, revision, text: source,
    threads: [{ id: "t1", kind: "question", label: "Pregunta", evidence: [good] }]
  };
  assert.throws(() => auditNarrativeOpenThreads({
    ...base, threads: [{ ...base.threads[0], evidence: [{
      ...good, evidence: evidence("texto falso", 0)
    }] }]
  }));
  assert.throws(() => auditNarrativeOpenThreads({
    ...base, threads: [{ ...base.threads[0], evidence: [good, good] }]
  }));
  assert.throws(() => auditNarrativeOpenThreads({
    ...base, revision: revision + 1
  }));
});

test("valida offsets base y rótulos y no acepta un hilo sin evidencia", () => {
  source = "El objetivo era escapar.";
  const good = item("e1", "opening", source, 0);
  assert.throws(() => auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source, baseOffset: -1,
    threads: [{ id: "t", kind: "goal", label: "Objetivo", evidence: [good] }]
  }));
  assert.throws(() => auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{ id: "t", kind: "goal", label: " ", evidence: [good] }]
  }));
  assert.throws(() => auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads: [{ id: "t", kind: "goal", label: "Objetivo", evidence: [] }]
  }));
});

test("limita la cantidad de hilos y declara truncamiento", () => {
  source = "Primera pregunta. Segunda pregunta.";
  const threads = Array.from({ length: 2 }, (_, index) => ({
    id: "t" + index, kind: "question", label: "Pregunta " + index,
    evidence: [item("e" + index, "opening", index ? "Segunda pregunta." : "Primera pregunta.", index)]
  }));
  const result = auditNarrativeOpenThreads({
    projectId, documentId, revision, text: source,
    threads, maxThreads: 1
  });
  assert.equal(result.assessments.length, 1);
  assert.equal(result.status, "limit-reached");
  assert.equal(result.inspectedThreads, 1);
  assert.ok(MAX_NARRATIVE_OPEN_THREAD_AUDIT_THREADS > 0);
});
