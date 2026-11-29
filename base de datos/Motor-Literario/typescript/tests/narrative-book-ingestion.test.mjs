import test from "node:test";
import assert from "node:assert/strict";
import {
  ingestNarrativeBookText,
  MAX_NARRATIVE_BOOK_TEXT_UNITS,
  MAX_NARRATIVE_BOOK_FILE_BYTES,
  readNarrativeBookFile
} from "../dist/motor-literario.js";

test("ingesta capítulos, párrafos y señales con offsets UTF-16 absolutos", () => {
  const text = "Prólogo\n\nAna llegó al castillo en 1842.\n\n—No entraré —dijo Ana.\n\nCapítulo I\n\nDespués, huyó porque oyó un ruido.";
  const result = ingestNarrativeBookText({
    projectId: "book-1", documentId: "doc-1", revision: 7, baseOffset: 120,
    title: "La prueba", language: "es", text
  });
  assert.equal(result.coverage.chapterCount, 2);
  assert.equal(result.chapters[0].heading, "Prólogo");
  assert.equal(result.chapters[1].heading, "Capítulo I");
  assert.ok(result.paragraphs.length >= 3);
  const arrival = result.signals.find(signal => signal.label === "arrival");
  assert.ok(arrival);
  assert.ok(arrival.evidence.start <= 120 + text.indexOf("llegó"));
  assert.ok(arrival.evidence.end > 120 + text.indexOf("llegó"));
  assert.equal(arrival.evidence.excerpt.includes("llegó"), true);
  assert.equal(result.signals.some(signal => signal.kind === "causal-marker" && signal.surface === "porque"), true);
  assert.equal(result.signals.some(signal => signal.kind === "temporal-reference" && signal.surface.toLowerCase() === "después"), true);
});

test("mantiene las señales como candidatas y no inventa agentes ni causalidad", () => {
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "d", revision: 1,
    text: "María atacó. Pedro cayó porque la puerta se cerró."
  });
  assert.ok(result.signals.length > 0);
  assert.ok(result.signals.every(signal => signal.requiresReview === true));
  assert.ok(result.signals.every(signal => !("agentEntityId" in signal)));
  assert.ok(result.signals.every(signal => !("causeEventId" in signal)));
});

test("rechaza entradas inválidas y textos que exceden el presupuesto", () => {
  assert.throws(() => ingestNarrativeBookText({
    projectId: "p", documentId: "d", revision: -1, text: "texto"
  }));
  assert.throws(() => ingestNarrativeBookText({
    projectId: "p", documentId: "d", revision: 1,
    text: "x".repeat(MAX_NARRATIVE_BOOK_TEXT_UNITS + 1)
  }));
});

test("los IDs y resultados son deterministas para una misma revisión y fuente", () => {
  const input = { projectId: "p", documentId: "d", revision: 3, text: "Alicia llegó. Después salió." };
  const first = ingestNarrativeBookText(input);
  const second = ingestNarrativeBookText(input);
  assert.deepEqual(first, second);
});

test("lee archivos TXT y Markdown UTF-8 mediante APIs estándar", async () => {
  const text = "# Capítulo I\n\nLa niña llegó al puerto. 🌊";
  const bytes = new TextEncoder().encode(text);
  const source = await readNarrativeBookFile({
    name: "novela.md", type: "text/markdown", size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer
  });
  assert.equal(source.mediaType, "text/markdown");
  assert.equal(source.text, text);
  assert.equal(source.byteLength, bytes.byteLength);
  const parsed = ingestNarrativeBookText({
    projectId: "p", documentId: "file-1", revision: 1, text: source.text
  });
  assert.equal(parsed.coverage.wordCount, 7);
  assert.equal(parsed.chapters[0].heading, "Capítulo I");
  assert.ok(parsed.signals.some(signal => signal.label === "arrival"));
});

test("reconoce encabezados tras BOM UTF-8 y conserva offsets del texto original", async () => {
  const text = "\uFEFF# Capítulo I\n\nAna llegó al puerto.";
  const bytes = new TextEncoder().encode(text);
  const source = await readNarrativeBookFile({
    name: "con-bom.md", type: "text/markdown", size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer
  });
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "bom-book", revision: 1, text: source.text
  });
  assert.equal(result.chapters[0].heading, "Capítulo I");
  const arrival = result.signals.find(signal => signal.surface === "llegó");
  assert.ok(arrival);
  const verbOffset = arrival.evidence.excerpt.indexOf("llegó");
  assert.ok(verbOffset >= 0);
  assert.equal(arrival.evidence.start + verbOffset, text.indexOf("llegó"));
  assert.equal(arrival.evidence.excerpt.slice(verbOffset, verbOffset + "llegó".length), "llegó");
});

test("rechaza extensiones no admitidas, MIME incompatibles y UTF-8 inválido", async () => {
  const validBytes = new TextEncoder().encode("texto");
  await assert.rejects(() => readNarrativeBookFile({
    name: "novela.pdf", arrayBuffer: async () => validBytes.buffer
  }));
  await assert.rejects(() => readNarrativeBookFile({
    name: "novela.txt", type: "application/pdf",
    arrayBuffer: async () => validBytes.buffer
  }));
  const invalid = new Uint8Array([0xc3, 0x28]);
  await assert.rejects(() => readNarrativeBookFile({
    name: "novela.txt", arrayBuffer: async () => invalid.buffer
  }));
});


test("descubre personajes etiquetados en el texto y extrae sus acciones sin fichas previas", () => {
  const text = "Personaje Ana cruzó el puente.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "self-discovery", revision: 3,
    text, baseOffset: 50
  });
  assert.equal(result.observationStatus, "extracted");
  assert.equal(result.entityCandidates.length, 1);
  assert.equal(result.entityCandidates[0].kind, "character");
  assert.equal(result.entityCandidates[0].canonicalName, "Ana");
  assert.equal(result.entityCandidates[0].evidence[0].start, 60);
  assert.equal(result.entityCandidates[0].evidence[0].end, 63);
  assert.equal(result.observations.length, 1);
  assert.equal(result.observations[0].action, "cruzar");
  assert.equal(result.observations[0].singleMentionedCharacterId, result.entityCandidates[0].id);
  assert.equal(result.observations[0].actionEvidence.start, 64);
  assert.equal(result.observations[0].reviewStatus, "candidate");
});

test("la ingesta publica transiciones candidatas de objetos con evidencia absoluta", () => {
  const ana = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const bruno = {
    ...ana, id: "character:bruno", canonicalName: "Bruno", normalizedName: "bruno"
  };
  const sword = {
    projectId: "p", id: "object:sword", kind: "object",
    canonicalName: "Espada Solar", normalizedName: "espada solar", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana entregó la Espada Solar a Bruno.";
  const baseOffset = 300;
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "live-scene", revision: 12,
    text, baseOffset, entities: [ana, bruno, sword]
  });
  assert.equal(result.objectTransitionCandidates.length, 1);
  const transition = result.objectTransitionCandidates[0];
  assert.equal(transition.transition, "transferred");
  assert.equal(transition.objectEntityId, sword.id);
  assert.equal(transition.actorEntityId, ana.id);
  assert.equal(transition.recipientEntityId, bruno.id);
  assert.equal(transition.effectStatus, "candidate");
  assert.equal(transition.reviewStatus, "candidate");
  for (const evidence of [
    transition.actionEvidence, transition.objectEvidence,
    transition.actorEvidence, transition.recipientEvidence
  ]) {
    assert.ok(evidence);
    assert.equal(text.slice(evidence.start - baseOffset, evidence.end - baseOffset), evidence.excerpt);
    assert.equal(evidence.revision, 12);
  }
});

test("la ingesta no inventa transiciones de objeto sin entidades de objeto conocidas", () => {
  const ana = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "live-scene", revision: 1,
    text: "Ana perdió la espada.", entities: [ana]
  });
  assert.deepEqual(result.objectTransitionCandidates, []);
});

test("la ingesta publica afirmaciones de estado de personajes con evidencia y revisión", () => {
  const ana = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana está herida. Después, Ana ya no está herida.";
  const baseOffset = 75;
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "state-scene", revision: 9,
    text, baseOffset, entities: [ana]
  });
  assert.equal(result.characterStateCandidates.length, 2);
  assert.deepEqual(result.characterStateCandidates.map(item => [
    item.state, item.polarity, item.aspect
  ]), [
    ["injured", "affirmed", "ordinary"],
    ["injured", "negated", "ordinary"]
  ]);
  for (const candidate of result.characterStateCandidates) {
    assert.equal(candidate.entityId, ana.id);
    assert.equal(candidate.reviewStatus, "candidate");
    assert.equal(candidate.evidence.start >= baseOffset, true);
    assert.equal(
      text.slice(candidate.evidence.start - baseOffset, candidate.evidence.end - baseOffset),
      candidate.evidence.excerpt
    );
  }
});

test("la ingesta extrae movimientos de personajes hacia lugares con evidencia explícita", () => {
  const ana = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const port = {
    projectId: "p", id: "location:puerto", kind: "location",
    canonicalName: "puerto", normalizedName: "puerto", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana llegó al puerto.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "location-scene", revision: 2,
    text, entities: [ana, port]
  });
  assert.equal(result.locationTransitionCandidates.length, 1);
  assert.equal(result.locationTransitionCandidates[0].transition, "arrived");
  assert.equal(result.locationTransitionCandidates[0].locationEntityId, port.id);
  assert.equal(result.locationTransitionCandidates[0].contextEvidence.excerpt, text);
});

test("la ingesta extrae presencia locativa explícita y la incluye en la cobertura", () => {
  const ana = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const castle = {
    projectId: "p", id: "location:castle", kind: "location",
    canonicalName: "castillo", normalizedName: "castillo", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana está en el castillo.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "presence-scene", revision: 4,
    text, entities: [ana, castle]
  });
  assert.equal(result.locationPresenceCandidates.length, 1);
  assert.equal(result.locationPresenceCandidates[0].characterEntityId, ana.id);
  assert.equal(result.locationPresenceCandidates[0].locationEntityId, castle.id);
  assert.equal(result.extractionAudit.sentencesWithAnyExtractedEvidence, 1);
  assert.deepEqual(result.extractionAudit.uncoveredSentences, []);
});

test("la ingesta extrae fechas y referencias temporales sin resolver anclas relativas", () => {
  const text = "Ana llegó el 1945-03-12 al puerto. Al día siguiente salió.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "temporal-scene", revision: 3, text
  });
  const date = result.temporalReferences.find(item => item.kind === "calendar-date");
  const relative = result.temporalReferences.find(item => item.relation === "next-day-after");
  assert.equal(date.normalizedDate, "1945-03-12");
  assert.equal(relative.anchorRequired, true);
  assert.equal(relative.absoluteResolution, "unresolved-relative");
  assert.equal(result.temporalReferenceStatus, "extracted");
  assert.equal(result.extractionAudit.sentencesWithAnyExtractedEvidence, 2);
});

test("no infiere entidades de nombres propios sin etiqueta explícita", () => {
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "no-name-guess", revision: 1,
    text: "Ana cruzó el puente."
  });
  assert.deepEqual(result.entityCandidates, []);
  assert.equal(result.observationStatus, "no-entities");
  assert.deepEqual(result.observations, []);
});

test("enriquece la ingesta con acciones vinculadas a personajes ya identificados", () => {
  const character = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana cruzó el puente.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "chapter-1", revision: 4,
    text, baseOffset: 80, entities: [character]
  });
  assert.equal(result.observationStatus, "extracted");
  assert.equal(result.observations.length, 1);
  assert.equal(result.observations[0].action, "cruzar");
  assert.equal(result.observations[0].singleMentionedCharacterId, character.id);
  assert.equal(result.observations[0].actionEvidence.start, 84);
  assert.equal(result.observations[0].actionEvidence.excerpt, "cruzó");
});

test("la ingesta no mezcla entidades de otro libro ni oculta el límite del análisis de observaciones", () => {
  const foreign = {
    projectId: "other", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  assert.throws(() => ingestNarrativeBookText({
    projectId: "p", documentId: "d", revision: 1, text: "Ana corrió.",
    entities: [foreign]
  }));
});

test("limita la negación al contexto de la acción y no a la oración anterior", () => {
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "negation-scope", revision: 1,
    text: "Ana no cruzó el puente. Pedro llegó al pueblo. María nunca salió."
  });
  const actionSignals = result.signals.filter(signal => signal.kind === "action");
  const crossed = actionSignals.find(signal => signal.surface === "cruzó");
  const arrived = actionSignals.find(signal => signal.surface === "llegó");
  const departed = actionSignals.find(signal => signal.surface === "salió");
  assert.equal(crossed?.polarity, "negated");
  assert.equal(arrived?.polarity, "affirmed");
  assert.equal(departed?.polarity, "negated");
});

test("la ingesta enlaza acciones solo mediante marcadores textuales explícitos", () => {
  const character = {
    projectId: "p", id: "character:ana", kind: "character",
    canonicalName: "Ana", normalizedName: "ana", aliases: [],
    evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
  };
  const text = "Ana entró en la casa. Después Ana corrió hacia la puerta.";
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "chapter-links", revision: 2,
    text, entities: [character]
  });
  assert.equal(result.observations.length, 2);
  assert.equal(result.actionLinks.length, 1);
  assert.equal(result.actionLinks[0].markerKind, "temporal");
  assert.equal(result.actionLinks[0].marker, "Después");
  assert.equal(text.slice(
    result.actionLinks[0].evidence.start,
    result.actionLinks[0].evidence.end
  ), "Después");
});

test("reconoce acciones de movimiento y llegada en varios tiempos sin aceptar prefijos", () => {
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "verb-tenses", revision: 1,
    text: "Ana camina hacia el puerto. Mañana llegará. El caminante observó la llegada."
  });
  const actions = result.signals.filter(signal => signal.kind === "action");
  assert.deepEqual(actions.map(signal => signal.surface), ["camina", "llegará"]);
  assert.ok(actions.every(signal => signal.label === "movement" || signal.label === "arrival"));
});

test("la ingesta expone acontecimientos declarados y participantes con evidencia absoluta", () => {
  const text = "Personaje Ana\nACONTECIMIENTO: Ana desaparece mañana.";
  const baseOffset = 240;
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "chapter-events", revision: 6,
    text, baseOffset
  });
  assert.equal(result.entityCandidates.length, 1);
  assert.equal(result.eventCandidates.length, 1);
  const event = result.eventCandidates[0];
  assert.equal(event.label, "Ana desaparece mañana.");
  assert.deepEqual(event.participants, [result.entityCandidates[0].id]);
  assert.equal(
    text.slice(event.evidence[0].start - baseOffset, event.evidence[0].end - baseOffset),
    event.label
  );
  assert.equal(event.evidence[0].start, baseOffset + text.indexOf(event.label));
});

test("la ingesta no inventa acontecimientos cuando falta la etiqueta explícita", () => {
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "ordinary-prose", revision: 1,
    text: "Personaje Ana desaparece mañana."
  });
  assert.deepEqual(result.eventCandidates, []);
});


test("integra ideas detectadas en la ingesta y las incorpora a la auditoría de cobertura", () => {
  const text = [
    "La historia gira en torno a la pérdida de la memoria.",
    "El protagonista busca recuperar su identidad."
  ].join("\n");
  const baseOffset = 500;
  const result = ingestNarrativeBookText({
    projectId: "p", documentId: "idea-ingestion", revision: 8,
    text, baseOffset
  });

  assert.equal(result.ideaDiscoveryStatus, "extracted");
  assert.equal(result.ideaCandidates.length, 2);
  assert.equal(result.coverage.ideaCandidateCount, 2);
  assert.deepEqual(result.ideaCandidates.map(item => item.kind), ["theme", "goal"]);
  assert.ok(result.ideaCandidates.every(item => item.reviewStatus === "candidate"));
  for (const candidate of result.ideaCandidates) {
    assert.equal(
      text.slice(candidate.evidence.start - baseOffset, candidate.evidence.end - baseOffset),
      candidate.evidence.excerpt
    );
    assert.equal(
      text.slice(candidate.mention.start - baseOffset, candidate.mention.end - baseOffset),
      candidate.mention.excerpt
    );
  }
  assert.equal(result.extractionAudit.sentencesWithAdditionalEvidence, 2);
  assert.equal(result.extractionAudit.sentencesWithAnyExtractedEvidence, 2);
  assert.deepEqual(result.extractionAudit.uncoveredSentences, []);
});


test("decodifica UTF-16LE y UTF-16BE con BOM y conserva la lectura del capítulo", async () => {
  const original = "Capítulo I\nAna llegó al puerto.";
  const encodeUtf16 = (littleEndian) => {
    const bytes = new Uint8Array(2 + original.length * 2);
    bytes[0] = littleEndian ? 0xff : 0xfe;
    bytes[1] = littleEndian ? 0xfe : 0xff;
    for (let index = 0; index < original.length; index += 1) {
      const unit = original.charCodeAt(index);
      bytes[2 + index * 2] = littleEndian ? unit & 0xff : unit >>> 8;
      bytes[3 + index * 2] = littleEndian ? unit >>> 8 : unit & 0xff;
    }
    return bytes;
  };

  for (const littleEndian of [true, false]) {
    const bytes = encodeUtf16(littleEndian);
    const source = await readNarrativeBookFile({
      name: "novela.txt",
      size: bytes.byteLength,
      arrayBuffer: async () => bytes.buffer
    });
    const parsed = ingestNarrativeBookText({
      projectId: "encoding-project",
      documentId: littleEndian ? "utf16le" : "utf16be",
      revision: 1,
      text: source.text
    });
    assert.equal(parsed.chapters[0].heading, "Capítulo I");
    assert.ok(parsed.signals.some(signal => signal.surface === "llegó"));
    assert.equal(source.byteLength, bytes.byteLength);
  }
});

test("respeta Windows-1252 cuando se declara en el MIME", async () => {
  const bytes = new Uint8Array([0x45, 0x6c, 0x20, 0x63, 0x61, 0x66, 0xe9, 0x2e]);
  const source = await readNarrativeBookFile({
    name: "acentos.txt",
    type: "text/plain; charset=windows-1252",
    size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer
  });
  assert.equal(source.text, "El café.");
});

test("consume archivos por bloques sin solicitar arrayBuffer", async () => {
  const original = "Capítulo I\n\nEl texto llega en varios bloques.";
  const bytes = new TextEncoder().encode(original);
  const chunks = [bytes.slice(0, 5), bytes.slice(5, 19), bytes.slice(19)];
  const source = await readNarrativeBookFile({
    name: "stream.txt",
    stream: () => new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      }
    }),
    arrayBuffer: async () => {
      throw new Error("No se debe usar arrayBuffer cuando existe stream.");
    }
  });
  assert.equal(source.text, original);
  assert.equal(source.byteLength, bytes.byteLength);
});

test("rechaza un tamaño declarado excesivo antes de abrir el flujo", async () => {
  let streamOpened = false;
  await assert.rejects(() => readNarrativeBookFile({
    name: "excesivo.txt",
    size: MAX_NARRATIVE_BOOK_FILE_BYTES + 1,
    stream: () => {
      streamOpened = true;
      throw new Error("El flujo no debía abrirse.");
    },
    arrayBuffer: async () => new ArrayBuffer(0)
  }), /supera el límite/u);
  assert.equal(streamOpened, false);
});

test("los párrafos reconstruidos conservan exactamente los separadores originales", () => {
  const text = "# Capítulo I\r\n\r\nAna llegó al puerto,\r\ny buscó refugio.\r\n\r\nLa noche cayó.";
  const baseOffset = 120;
  const result = ingestNarrativeBookText({
    projectId: "paragraph-source",
    documentId: "crlf-book",
    revision: 3,
    text,
    baseOffset
  });
  const joined = result.paragraphs.find(paragraph => paragraph.text.includes("Ana llegó"));
  assert.ok(joined);
  assert.equal(
    joined.text,
    text.slice(joined.start - baseOffset, joined.end - baseOffset)
  );
  assert.ok(joined.text.includes("\r\n"));
  assert.ok(joined.text.includes("y buscó refugio."));
});


test("rechaza un archivo que contiene únicamente una marca BOM", async () => {
  const bomOnly = new Uint8Array([0xff, 0xfe]);
  await assert.rejects(() => readNarrativeBookFile({
    name: "vacio.txt",
    arrayBuffer: async () => bomOnly.buffer
  }), /no contiene contenido textual/u);
});


test("trata CRLF y LF como unidades de salto y exige dos saltos para separar párrafos", () => {
  const text = "Primera línea\r\ncontinuación\r\n\r\nSegundo párrafo\n\nTercero";
  const result = ingestNarrativeBookText({
    projectId: "newline-project",
    documentId: "newline-document",
    revision: 1,
    text
  });
  assert.deepEqual(result.paragraphs.map(item => item.text), [
    "Primera línea\r\ncontinuación",
    "Segundo párrafo",
    "Tercero"
  ]);
});


test("detecta divisiones editoriales no convencionales con evidencia tipográfica", () => {
  const text = [
    "PRIMERA PARTE", "", "La llegada de Ana.", "",
    "I. El umbral", "", "Ana cruzó la puerta.", "",
    "Escena 3: La tormenta", "", "El viento golpeó las ventanas.", "",
    "SEGUNDA PARTE", "", "La búsqueda continúa."
  ].join("\n");
  const result = ingestNarrativeBookText({ projectId: "p", documentId: "editorial-forms", revision: 1, baseOffset: 200, text });
  assert.equal(result.coverage.chapterCount, 2);
  assert.equal(result.chapters[0].title, "Contenido previo al primer encabezado");
  assert.ok(result.chapters[0].wordCount > 0, "el contenido anterior al primer capítulo no debe perderse");
  assert.deepEqual(result.structuralMarkers.map(item => item.kind), [
    "part", "numbered-heading", "scene", "part"
  ]);
  assert.deepEqual(result.structuralMarkers.map(item => item.title), [
    "PRIMERA PARTE", "I. El umbral", "Escena 3: La tormenta", "SEGUNDA PARTE"
  ]);
  assert.equal(result.structuralMarkers[0].start, 200);
  assert.equal(result.structuralMarkerStatus, "complete");
});

test("reconoce encabezados numerados arábigos y rótulos de acto o sección", () => {
  const text = [
    "1) La partida", "", "Ana salió al amanecer.", "",
    "ACTO II: El juicio", "", "El tribunal abrió la sesión.", "",
    "Sección 4 — La respuesta", "", "Nadie respondió."
  ].join("\n");
  const result = ingestNarrativeBookText({ projectId: "p", documentId: "numbered-forms", revision: 1, text });
  assert.equal(result.coverage.chapterCount, 2);
  assert.deepEqual(result.chapters.map(item => item.heading), [
    "1) La partida", "Sección 4 — La respuesta"
  ]);
  assert.deepEqual(result.structuralMarkers.map(item => item.kind), [
    "numbered-heading", "act", "section"
  ]);
});

test("no convierte frases narrativas breves y aisladas en encabezados por defecto", () => {
  const text = "La noche cayó.\n\nAna miró la puerta.\n\nDespués salió.";
  const result = ingestNarrativeBookText({ projectId: "p", documentId: "false-heading", revision: 1, text });
  assert.equal(result.coverage.chapterCount, 1);
  assert.equal(result.chapters[0].heading, null);
});
