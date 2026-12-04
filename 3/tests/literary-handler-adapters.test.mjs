import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry,
  getSnapshotLiteraryHandlerCoverage,
  LITERARY_OPERATION_IDS
} from "../dist/index.js";

const request = (overrides = {}) => ({
  requestId: "snapshot-adapter-request",
  projectId: "project-a",
  documentIds: ["document-a"],
  operation: "text-quality",
  ...overrides
});

const snapshot = (overrides = {}) => ({
  projectId: "project-a",
  documentId: "document-a",
  revision: 17,
  language: "es",
  title: "Capítulo",
  text: "La casa casa estaba vacía.",
  sourceFormat: "epub",
  ...overrides
});

function providerFor(documents) {
  return (projectId, ids) => ids.map(id => {
    const found = documents.find(item => item.documentId === id);
    if (!found) throw new Error("Snapshot fixture ausente: " + id);
    assert.equal(found.projectId, projectId);
    return found;
  });
}

test("text-quality adapts the exact resolved snapshot and preserves evidence identity", async () => {
  const document = snapshot();
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(request(), createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: providerFor([document])
  });
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "text-quality");
  assert.equal(result.data.data.findings.length, 1);
  const evidence = result.data.data.findings[0].evidence[0];
  assert.equal(evidence.projectId, "project-a");
  assert.equal(evidence.documentId, "document-a");
  assert.equal(evidence.revision, 17);
  assert.equal(evidence.excerpt, "casa");
  assert.equal(document.text.slice(evidence.start, evidence.end), evidence.excerpt);
});

test("style-metrics receives snapshot text and retains its language, revision and format", async () => {
  const document = snapshot({
    text: "Uma frase curta. Outra frase.",
    language: "pt",
    revision: 23,
    sourceFormat: "md"
  });
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(
    request({ operation: "style-metrics" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "style-metrics");
  assert.equal(result.data.data.wordCount, 5);
  assert.equal(result.data.data.sentenceCount, 2);
  // O adaptador não reescreve nem normaliza o snapshot de origem.
  assert.equal(document.text, "Uma frase curta. Outra frase.");
  assert.equal(document.language, "pt");
  assert.equal(document.revision, 23);
  assert.equal(document.sourceFormat, "md");
});

test("only the explicitly requested snapshot-first handler runs", async () => {
  const executor = createLiteraryOperationExecutor();
  const registry = createSnapshotLiteraryHandlerRegistry();
  const result = await executor.execute(
    request({ operation: "style-metrics" }),
    registry,
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "style-metrics");
});

test("snapshot-first handlers reject multi-document requests instead of choosing one", async () => {
  const documents = [
    snapshot(),
    snapshot({ documentId: "document-b", revision: 18, text: "Otro capítulo." })
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({ documentIds: ["document-a", "document-b"] }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor(documents) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /exactamente un documentId/);
});

test("an unregistered narrative operation fails closed without a fallback handler", async () => {
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "unregistered-narrative-audit" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "rejected");
});

test("text-quality keeps partial status and omissions when its finding limit is reached", async () => {
  const document = snapshot({ text: "casa ".repeat(5_002) });
  const result = await createLiteraryOperationExecutor().execute(
    request(),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.equal(result.data.data.truncated, true);
  assert.equal(result.data.data.findings.length, 5_000);
  assert.ok(result.omissions.some(item => item.includes("candidatos omitidos")));
  assert.ok(result.data.omissions.some(item => item.includes("candidatos omitidos")));
});


function objectEventBatchFor(document) {
  const evidence = (excerpt) => {
    const start = document.text.indexOf(excerpt);
    return {
      projectId:document.projectId,documentId:document.documentId,revision:document.revision,
      start,end:start+excerpt.length,excerpt
    };
  };
  return {
    contractVersion:"0.1.0",
    projectId:document.projectId,
    documentId:document.documentId,
    revision:document.revision,
    events:[
      {
        eventId:"lost-"+document.documentId,objectId:"key-1",timelineId:"main",
        chronologyOrder:1,status:"supported",eventKind:"lost",
        evidence:evidence("pierde la llave")
      },
      {
        eventId:"used-"+document.documentId,objectId:"key-1",timelineId:"main",
        chronologyOrder:3,status:"supported",eventKind:"used",
        evidence:evidence("la usa")
      }
    ]
  };
}

function entityDiscovery(document, status = "complete") {
  const makeFinding = (id, start) => ({
    id,
    kind: "entity-mention",
    status: "supported",
    value: {
      projectId: document.projectId,
      surface: "Mara",
      candidates: [{ entityId: "mara", entityKind: "character" }],
      entityIds: ["mara"]
    },
    evidence: [{
      documentId: document.documentId,
      revision: document.revision,
      start,
      end: start + 4,
      excerpt: "Mara"
    }],
    extractor: { name: "narrative-intelligence/entity-mentions", version: "0.1.0" }
  });
  const starts = [document.text.indexOf("Mara"), document.text.lastIndexOf("Mara")];
  return {
    status,
    findings: starts.map((start, index) => makeFinding("mention-" + index, start)),
    processedMentions: starts.length,
    warnings: status === "partial" ? ["El productor alcanzó su límite."] : [],
    omissions: status === "partial" ? ["Menciones posteriores no procesadas."] : []
  };
}

function pronounAntecedentDiscovery(document, status = "complete", pronounForm = "Ella", mentionForm = "Ana", entityId = "ana") {
  const pronoun = pronounForm;
  const mention = mentionForm;
  const pronounStart = document.text.indexOf(pronoun);
  const mentionStart = document.text.indexOf(mention);
  const pronounEvidence = {
    projectId:document.projectId,documentId:document.documentId,revision:document.revision,
    start:pronounStart,end:pronounStart+pronoun.length,excerpt:pronoun
  };
  const mentionEvidence = {
    projectId:document.projectId,documentId:document.documentId,revision:document.revision,
    start:mentionStart,end:mentionStart+mention.length,excerpt:mention
  };
  const candidate = {
    entityId,
    entityKind:"character",
    mention:{entityId,entityKind:"character",matchedForm:mention,matchType:"canonical-name"},
    mentionEvidence,
    pronounEvidence,
    distanceInUtf16:pronounStart-(mentionStart+mention.length),
    grammaticalCompatibility:"not-assessed"
  };
  const findingId = "pronoun-reference:"+document.documentId+":"+document.revision+":"+pronounStart;
  return {
    status,
    findings:[{
      id:findingId,
      kind:"pronoun-antecedent",
      status:"candidate",
      value:{
        projectId:document.projectId,
        role:"speaker",
        pronoun,
        pronounEvidence,
        candidates:[candidate],
        candidateStatus:"single-candidate",
        resolutionStatus:"not-confirmed",
        reviewStatus:"candidate"
      },
      evidence:[mentionEvidence,pronounEvidence],
      explanation:"Candidato de antecedente sin confirmar.",
      limitations:["La proximidad no demuestra correferencia."],
      extractor:{name:"narrative-intelligence/pronoun-antecedents",version:"0.1.0"}
    }],
    processedReferences:1,
    warnings:status==="partial"?["El productor pronominal alcanzó su límite."]:[],
    omissions:status==="partial"?["Referencias posteriores no procesadas."]:[]
  };
}

function narrativeProviderFor(discovery) {
  return (_request, documents) => ({
    producerArea: "narrative-knowledge",
    contractVersion: "1.0.0",
    projectId: documents[0].projectId,
    documentIds: [documents[0].documentId],
    payload: { entityMentionDiscovery: JSON.parse(JSON.stringify(discovery)) }
  });
}

test("full document understanding proposes dialogue speakers from Area 2 entities and cross-checks in-quote pronouns", async () => {
  const document = snapshot({
    language:"en",
    text:'Mara said: “I will return.” Later, Mara smiled.'
  });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding",
      options:{
        pronounAntecedentDiscovery:pronounAntecedentDiscovery(document,"complete","I","Mara","mara")
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider:providerFor([document]),
      narrativeProvider:narrativeProviderFor(entityDiscovery(document))
    }
  );
  assert.equal(result.status,"completed");
  const analysis=result.data.data;
  assert.equal(analysis.upstreamEntityMentions.supportedMentions.length,2);
  assert.equal(analysis.dialogueSpeakerCandidates.candidateCount,1);
  const speaker=analysis.dialogueSpeakerCandidates.candidates[0];
  assert.equal(speaker.speakerEntityId,"mara");
  assert.equal(speaker.reportingVerbEvidence.excerpt,"said");
  assert.ok(speaker.utteranceEvidence.excerpt.includes("I will return"));
  assert.equal(speaker.resolutionStatus,"not-confirmed");
  assert.equal(analysis.dialogueReferenceContext.items.length,1);
  assert.equal(analysis.dialogueReferenceContext.items[0].speakerEntityId,"mara");
  assert.equal(analysis.dialogueReferenceContext.items[0].contextAgreement,"speaker-in-antecedent-candidates");
  assert.equal(analysis.dialogueReferenceContext.items[0].resolutionStatus,"not-confirmed");
});

test("full document understanding joins explicit Folder 2 entity mentions without re-extracting identities", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const discovery = entityDiscovery(document);
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "multilingual-document-understanding" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: narrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.data.documentId, document.documentId);
  assert.equal(result.data.data.upstreamEntityMentions.status, "complete");
  assert.equal(result.data.data.upstreamEntityMentions.source.extractor, "narrative-intelligence/entity-mentions");
  assert.equal(result.data.data.upstreamEntityMentions.recurrence.recurringEntities.length, 1);
  assert.equal(result.data.data.upstreamEntityMentions.recurrence.recurringEntities[0].entityId, "mara");
  assert.equal(result.data.data.upstreamEntityMentions.recurrence.recurringEntities[0].occurrenceCount, 2);
  assert.ok(result.data.data.upstreamEntityMentions.recurrence.recurringEntities[0].evidence.every(item =>
    document.text.slice(item.start,item.end) === item.excerpt
  ));
});

test("full document understanding preserves partial status from the upstream entity extractor", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const discovery = entityDiscovery(document, "partial");
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "multilingual-document-understanding" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: narrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.upstreamEntityMentions.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("Menciones posteriores no procesadas")));
});

test("full document understanding rejects upstream entity spans that do not match the source revision", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const discovery = entityDiscovery(document);
  discovery.findings[0].evidence[0].revision = document.revision + 1;
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "multilingual-document-understanding" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: narrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message,/evidencia exacta|snapshot exacto/u);
});

test("full document understanding consumes explicit upstream pronoun antecedents without confirming coreference", async () => {
  const document = snapshot({ text: "Ana habló. Ella respondió." });
  const discovery = pronounAntecedentDiscovery(document);
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding",
      options:{pronounAntecedentDiscovery:discovery}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"completed");
  const upstream = result.data.data.upstreamPronounAntecedents;
  assert.equal(upstream.status,"complete");
  assert.equal(upstream.references.length,1);
  assert.equal(upstream.references[0].candidateStatus,"single-candidate");
  assert.equal(upstream.references[0].resolutionStatus,"not-confirmed");
  assert.equal(upstream.references[0].reviewStatus,"candidate");
  assert.equal(upstream.references[0].candidates[0].entityId,"ana");
  assert.equal(upstream.references[0].pronounEvidence.excerpt,"Ella");
  assert.equal(document.text.slice(
    upstream.references[0].pronounEvidence.start,
    upstream.references[0].pronounEvidence.end
  ),"Ella");
});

test("full document understanding propagates partial upstream pronoun antecedent coverage", async () => {
  const document = snapshot({ text: "Ana habló. Ella respondió." });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding",
      options:{pronounAntecedentDiscovery:pronounAntecedentDiscovery(document,"partial")}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"partial");
  assert.equal(result.data.upstreamPronounAntecedents.status,"partial");
  assert.ok(result.omissions.some(item=>item.includes("Referencias posteriores no procesadas")));
});

test("full document understanding rejects upstream antecedent evidence from another revision", async () => {
  const document = snapshot({ text: "Ana habló. Ella respondió." });
  const discovery = pronounAntecedentDiscovery(document);
  discovery.findings[0].value.pronounEvidence.revision = document.revision+1;
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding",
      options:{pronounAntecedentDiscovery:discovery}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"failed");
  assert.match(result.error.message,/snapshot exacto/u);
});

test("narrative-entity-recurrence consumes only the explicit Folder 2 mention DTO", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const discovery = entityDiscovery(document);
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-entity-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: narrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.recurrence.recurringEntities.length, 1);
  assert.equal(result.data.recurrence.recurringEntities[0].entityId, "mara");
  assert.equal(result.data.recurrence.recurringEntities[0].occurrenceCount, 2);
  assert.ok(result.data.recurrence.recurringEntities[0].evidence.every(item =>
    item.revision === document.revision &&
    document.text.slice(item.start, item.end) === item.excerpt
  ));
});

test("narrative-entity-recurrence preserves partial upstream status and omissions", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const discovery = entityDiscovery(document, "partial");
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-entity-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: narrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("Menciones posteriores")));
  assert.ok(result.data.omissions.some(item => item.includes("Menciones posteriores")));
});

test("narrative-entity-recurrence fails closed without the upstream DTO", async () => {
  const document = snapshot({ text: "Mara entered. Mara spoke." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-entity-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /DTO explícito de Carpeta 2/);
});

function assertionDiscovery(document, status = "complete") {
  const excerpt = "La llave aparece.";
  const start = document.text.indexOf(excerpt);
  const secondStart = document.text.indexOf(excerpt, start + 1);
  const evidence = position => ({
    projectId: document.projectId,
    documentId: document.documentId,
    revision: document.revision,
    start: position,
    end: position + excerpt.length,
    excerpt
  });
  return {
    status,
    references: [
      { assertionId: "key-appears", assertionKind: "event", status: "supported",
        relation: "initial", evidence: evidence(start) },
      { assertionId: "key-appears", assertionKind: "event", status: "supported",
        relation: "repetition", evidence: evidence(secondStart) }
    ],
    warnings: status === "partial" ? ["La fuente alcanzó su presupuesto."] : [],
    omissions: status === "partial" ? ["Referencias posteriores no procesadas."] : []
  };
}

function assertionNarrativeProviderFor(discovery) {
  return (_request, documents) => ({
    producerArea: "narrative-knowledge",
    contractVersion: "1.0.0",
    projectId: documents[0].projectId,
    documentIds: [documents[0].documentId],
    payload: { assertionDiscovery: JSON.parse(JSON.stringify(discovery)) }
  });
}

test("narrative-assertion-recurrence consumes explicit Folder 2 references and preserves evidence", async () => {
  const document = snapshot({ text: "La llave aparece. Después, La llave aparece." });
  const discovery = assertionDiscovery(document);
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-assertion-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: assertionNarrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.report.repeatedAssertions.length, 1);
  assert.equal(result.data.report.repeatedAssertions[0].assertionId, "key-appears");
  assert.equal(result.data.report.repeatedAssertions[0].occurrenceCount, 2);
  assert.ok(result.data.report.repeatedAssertions[0].occurrences.every(item =>
    document.text.slice(item.evidence.start, item.evidence.end) === item.evidence.excerpt
  ));
});

test("narrative-assertion-recurrence preserves upstream partial status and omissions", async () => {
  const document = snapshot({ text: "La llave aparece. Después, La llave aparece." });
  const discovery = assertionDiscovery(document, "partial");
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-assertion-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: assertionNarrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("Referencias posteriores")));
  assert.ok(result.data.source.omissions.some(item => item.includes("Referencias posteriores")));
});

test("narrative-assertion-recurrence marks ambiguous source references as partial", async () => {
  const document = snapshot({ text: "La llave aparece. Después, La llave aparece." });
  const discovery = assertionDiscovery(document);
  discovery.references[1].status = "ambiguous";
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-assertion-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    {
      documentProvider: providerFor([document]),
      narrativeProvider: assertionNarrativeProviderFor(discovery)
    }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousReferences, 1);
  assert.ok(result.omissions.some(item => item.includes("1 referencias")));
});

test("narrative-assertion-recurrence fails closed without the upstream DTO", async () => {
  const document = snapshot({ text: "La llave aparece." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-assertion-recurrence" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /DTO explícito de Carpeta 2/);
});



function openThreadReport(document, overrides = {}) {
  const excerpt = "Bruno prometió devolver el anillo.";
  const start = document.text.indexOf(excerpt);
  return {
    assessments: [{
      threadId: "promise-return-ring",
      kind: "promise",
      label: "Devolver el anillo",
      status: "unresolved-candidate",
      openingEvidence: [{
        documentId: document.documentId,
        revision: document.revision,
        start,
        end: start + excerpt.length,
        excerpt
      }],
      developmentEvidence: [],
      partialResolutionEvidence: [],
      resolutionEvidence: [],
      contradictionEvidence: [],
      firstChapterOrder: 1,
      lastChapterOrder: 1,
      interveningChapterOrders: [],
      conclusion: "No se aportó resolución verificable.",
      limitations: ["La asociación de evidencias procede de la fuente."],
      reviewStatus: "candidate"
    }],
    status: "complete",
    inspectedThreads: 1,
    ...overrides
  };
}

test("narrative-open-thread-findings exposes the existing adapter through an explicit executor request", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-open-thread-findings", options: { report: openThreadReport(document) } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.convertedAssessmentCount, 1);
  assert.equal(result.data.findings[0].status, "candidate");
  assert.equal(result.data.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.data.findings[0].value.category, "unresolved-arc");
  assert.equal(result.data.findings[0].evidence[0].excerpt, "Bruno prometió devolver el anillo.");
});

test("narrative-open-thread-findings preserves partial coverage from the upstream limit", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-open-thread-findings", options: {
      report: openThreadReport(document, { status: "limit-reached" })
    } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("alcanzó su límite")));
});

test("narrative-open-thread-findings skips stale evidence and reports an omission", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const report = openThreadReport(document);
  report.assessments[0].openingEvidence[0].revision -= 1;
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-open-thread-findings", options: { report } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.skippedAssessmentCount, 1);
  assert.equal(result.data.findings.length, 0);
  assert.ok(result.omissions.length > 0);
});

test("narrative-open-thread-findings fails closed when no explicit upstream report is supplied", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-open-thread-findings", options: {} }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /options.report/);
});


function editorialSource(sourceId, status = "complete", warnings = [], omissions = []) {
  return { sourceId, result: { status, findings: [], warnings, omissions, limitations: [] } };
}

test("editorial-prioritized-report aggregates independent source batches through the executor", async () => {
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-prioritized-report",
      options: { sources: [editorialSource("pronoun-audit"), editorialSource("open-threads")] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.version, "1.1.0");
  assert.equal(result.data.batch.sources.length, 2);
  assert.equal(result.data.report.version, "1.0.0");
  assert.equal(result.data.report.totalFindings, 0);
  assert.equal(result.data.report.status, "complete");
});

test("editorial-prioritized-report preserves partial sources and namespaces diagnostics", async () => {
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-prioritized-report",
      options: { sources: [
        editorialSource("limited-dialogue", "partial",
          ["Se alcanzó el límite del analizador."],
          ["Quedaron pasajes sin revisar."]),
        editorialSource("open-threads")
      ] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.status, "partial");
  assert.deepEqual(result.warnings, ["limited-dialogue: Se alcanzó el límite del analizador."]);
  assert.deepEqual(result.omissions, ["limited-dialogue: Quedaron pasajes sin revisar."]);
});

test("editorial-prioritized-report rejects duplicate sources and missing source payload", async () => {
  const duplicate = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-prioritized-report",
      options: { sources: [editorialSource("same"), editorialSource("same")] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(duplicate.status, "failed");
  assert.match(duplicate.error.message, /sourceId duplicado/);
  const missing = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-prioritized-report", options: {} }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(missing.status, "failed");
  assert.match(missing.error.message, /options.sources/);
});

test("editorial-prioritized-report honors cancellation before report composition", async () => {
  const document = snapshot();
  const context = {
    documents: [document],
    requestId: "snapshot-adapter-request",
    deadlineAt: Number.MAX_SAFE_INTEGER,
    signal: { cancelled: true, reason: "cancelled by test",
      throwIfCancelled() { throw new Error("cancelled by test"); },
      onCancel() { return () => {}; } },
    remainingMs() { return 0; },
    throwIfCancelled() { throw new Error("cancelled by test"); }
  };
  const handler = createSnapshotLiteraryHandlerRegistry()["editorial-prioritized-report"];
  assert.throws(() => handler(
    request({ operation: "editorial-prioritized-report", options: { sources: [] } }),
    context
  ), /cancelled by test/);
});


test("editorial-analysis-workflow ejecuta solo las fuentes explícitas y consolida hallazgos de perspectivas e hilos", async () => {
  const text = "Bruno prometió devolver el anillo. La puerta quedó cerrada. Mara mencionó la llave.";
  const document = snapshot({ text });
  const evidence = excerpt => {
    const start = text.indexOf(excerpt);
    return {
      projectId: document.projectId,
      documentId: document.documentId,
      revision: document.revision,
      start,
      end: start + excerpt.length,
      excerpt
    };
  };
  const events = [
    {
      eventId: "concealment-1", perspectiveId: "reader-1", perspectiveKind: "reader",
      informationId: "secret-1", timelineId: "main", chronologyOrder: 1,
      status: "supported", eventKind: "concealed", evidence: evidence("La puerta quedó cerrada.")
    },
    {
      eventId: "reference-1", perspectiveId: "reader-1", perspectiveKind: "reader",
      informationId: "secret-1", timelineId: "main", chronologyOrder: 2,
      status: "supported", eventKind: "referenced", evidence: evidence("Mara mencionó la llave.")
    }
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: {
        sourceRequests: [
          { sourceId: "perspectives", operation: "narrative-perspective-audit", options: { events } },
          { sourceId: "open-threads", operation: "narrative-open-thread-findings",
            options: { report: openThreadReport(document) } }
        ]
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.sources.length, 2);
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.report.items.map(item => item.sourceId).sort(), ["open-threads", "perspectives"]);
  assert.ok(result.data.report.items.every(item => item.evidence.every(e =>
    e.projectId === document.projectId &&
    e.documentId === document.documentId &&
    e.revision === document.revision &&
    text.slice(e.start, e.end) === e.excerpt
  )));
  assert.ok(result.data.report.items.some(item => item.domain === "plot"));
  assert.ok(result.data.report.items.some(item => item.domain === "continuity"));
});

test("editorial-analysis-workflow propaga cobertura parcial de las fuentes", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: {
        sourceRequests: [{
          sourceId: "open-threads",
          operation: "narrative-open-thread-findings",
          options: { report: openThreadReport(document, { status: "limit-reached" }) }
        }]
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("alcanzó su límite")));
});

test("editorial-analysis-workflow rechaza fuentes duplicadas y operaciones no admitidas", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const duplicate = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [
        { sourceId: "same", operation: "narrative-open-thread-findings",
          options: { report: openThreadReport(document) } },
        { sourceId: "same", operation: "narrative-perspective-audit", options: { events: [] } }
      ] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(duplicate.status, "failed");
  assert.match(duplicate.error.message, /sourceId duplicado/);

  const unsupported = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [
        { sourceId: "quality", operation: "text-quality", options: {} }
      ] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(unsupported.status, "failed");
  assert.match(unsupported.error.message, /operación admitida/);
});

test("editorial-analysis-workflow no se ejecuta si la solicitud ya está cancelada", async () => {
  const document = snapshot({ text: "Bruno prometió devolver el anillo." });
  const context = {
    documents: [document],
    requestId: "snapshot-adapter-request",
    deadlineAt: Number.MAX_SAFE_INTEGER,
    signal: { cancelled: true, reason: "cancelled by test",
      throwIfCancelled() { throw new Error("cancelled by test"); },
      onCancel() { return () => {}; } },
    remainingMs() { return 0; },
    throwIfCancelled() { throw new Error("cancelled by test"); }
  };
  const handler = createSnapshotLiteraryHandlerRegistry()["editorial-analysis-workflow"];
  await assert.rejects(
    Promise.resolve(handler(request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [] }
    }), context)),
    /cancelled by test/
  );
});


test("editorial-analysis-workflow integra auditoría temporal con evidencia y conserva la interpretación no lineal", async () => {
  const text = "La llegada ocurrió al amanecer. La partida ocurrió al anochecer.";
  const document = snapshot({ text });
  const evidence = excerpt => {
    const start = text.indexOf(excerpt);
    return {
      projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt
    };
  };
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "timeline", operation: "narrative-timeline-audit",
        options: { events: [
          { assertionId: "arrival", timelineId: "main", status: "supported",
            chronologyOrder: 2, evidence: evidence("La llegada ocurrió al amanecer.") },
          { assertionId: "departure", timelineId: "main", status: "supported",
            chronologyOrder: 1, evidence: evidence("La partida ocurrió al anochecer.") }
        ] }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.totalFindings, 1);
  assert.equal(result.data.report.items[0].category, "temporal-continuity");
  assert.equal(result.data.report.items[0].reviewState, "unreviewed");
  assert.equal(result.data.report.items[0].evidenceStatus, "candidate");
  assert.ok(result.data.report.items[0].recommendation.includes("flashback"));
  assert.ok(result.data.report.items[0].evidence.every(e =>
    text.slice(e.start, e.end) === e.excerpt
  ));
});

test("editorial-analysis-workflow propaga parcialidad al excluir eventos temporales ambiguos", async () => {
  const text = "El viajero regresó.";
  const document = snapshot({ text });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "timeline", operation: "narrative-timeline-audit",
        options: { events: [{
          assertionId: "return", timelineId: "main", status: "ambiguous",
          chronologyOrder: 1,
          evidence: {
            projectId: document.projectId, documentId: document.documentId,
            revision: document.revision, start: 0, end: text.length, excerpt: text
          }
        }] }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("eventos temporales ambiguos")));
});


test("editorial-analysis-workflow preserves partial pronoun discovery coverage", async () => {
  const document = snapshot({ text: "Mara habló. Leo respondió. Ella se fue." });
  const discovery = pronounReferenceDiscovery(document);
  discovery.status = "partial";
  discovery.warnings = ["El productor alcanzó su límite."];
  discovery.omissions = ["Referencias posteriores no procesadas."];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "pronouns", operation: "narrative-pronoun-reference-findings",
        options: { discovery }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("Referencias posteriores no procesadas")));
});


function pronounReferenceDiscovery(document) {
  const text = document.text;
  const evidence = excerpt => {
    const start = text.indexOf(excerpt);
    return { projectId: document.projectId, documentId: document.documentId, revision: document.revision,
      start, end: start + excerpt.length, excerpt };
  };
  const pronounEvidence = evidence("Ella");
  const candidate = (entityId, name) => {
    const mentionEvidence = evidence(name);
    return {
      entityId, entityKind: "character",
      mention: { entityId, entityKind: "character", matchedForm: name, matchType: "canonical-name" },
      mentionEvidence, pronounEvidence,
      distanceInUtf16: pronounEvidence.start - mentionEvidence.end,
      grammaticalCompatibility: "not-assessed"
    };
  };
  const candidates = [candidate("mara", "Mara"), candidate("leo", "Leo")];
  return {
    status: "complete", processedReferences: 1, warnings: [], omissions: [],
    findings: [{
      id: "pronoun-finding-1", kind: "pronoun-antecedent", status: "ambiguous",
      value: { projectId: document.projectId, role: "speaker", pronoun: "Ella",
        pronounEvidence, candidates, candidateStatus: "ambiguous",
        resolutionStatus: "not-confirmed", reviewStatus: "candidate" },
      evidence: [pronounEvidence, ...candidates.map(item => item.mentionEvidence)],
      extractor: { name: "narrative-intelligence/pronoun-antecedents", version: "0.1.0" }
    }]
  };
}

function descriptiveReferenceDiscovery(document, sourceSnapshots) {
  const evidence = (snapshot, excerpt) => {
    const start = snapshot.text.indexOf(excerpt);
    return { documentId: snapshot.documentId, revision: snapshot.revision,
      start, end: start + excerpt.length, excerpt };
  };
  const candidates = sourceSnapshots.map((profile, index) => ({
    entityId: index === 0 ? "mara" : "leo", entityKind: "character",
    approvedLabel: "brave", formKind: "base",
    reviewId: index === 0 ? "review-mara" : "review-leo",
    reviewedAt: 1_764_000_000_000,
    profileEvidence: evidence(profile, "brave")
  }));
  return {
    status: "complete", processedProfileLabels: 2, warnings: [], omissions: [],
    findings: [{
      id: "descriptive-finding-1", kind: "descriptive-reference", status: "ambiguous",
      value: { projectId: document.projectId, surface: "brave",
        normalizedLabel: "brave", reviewStatus: "candidate",
        entityIds: ["leo", "mara"], candidates },
      evidence: [evidence(document, "brave")],
      extractor: { name: "narrative-intelligence/reviewed-descriptive-references", version: "0.1.0" }
    }]
  };
}

test("editorial-analysis-workflow connects Folder 2 pronoun candidates through both adapters", async () => {
  const document = snapshot({ text: "Mara habló. Leo respondió. Ella se fue." });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "pronouns", operation: "narrative-pronoun-reference-findings",
        options: { discovery: pronounReferenceDiscovery(document) }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.totalFindings, 1);
  const finding = result.data.report.items[0];
  assert.equal(finding.category, "ambiguity");
  assert.equal(finding.domain, "linguistic");
  assert.equal(finding.reviewState, "unreviewed");
  assert.equal(finding.evidence.length, 3);
  assert.ok(finding.evidence.every(item =>
    document.text.slice(item.start, item.end) === item.excerpt
  ));
});

test("editorial-analysis-workflow connects reviewed descriptive references with historical snapshots", async () => {
  const document = snapshot({ text: "The brave woman entered.", language: "en" });
  const sourceSnapshots = [
    { projectId: document.projectId, documentId: "profile-mara", revision: 1,
      language: "en", sourceFormat: "txt", text: "Mara is brave." },
    { projectId: document.projectId, documentId: "profile-leo", revision: 2,
      language: "en", sourceFormat: "txt", text: "Leo is brave." }
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "descriptive-references", operation: "narrative-descriptive-reference-findings",
        options: {
          discovery: descriptiveReferenceDiscovery(document, sourceSnapshots),
          sourceSnapshots
        }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.totalFindings, 1);
  const finding = result.data.report.items[0];
  assert.equal(finding.category, "ambiguity");
  assert.equal(finding.domain, "continuity");
  assert.equal(finding.relatedEvidence.length, 2);
  assert.deepEqual(finding.relatedEvidence.map(item => item.documentId), [
    "profile-mara", "profile-leo"
  ]);
  assert.ok(finding.evidence.every(item =>
    document.text.slice(item.start, item.end) === item.excerpt
  ));
});

test("editorial-analysis-workflow rejects descriptive evidence without its historical source snapshot", async () => {
  const document = snapshot({ text: "The brave woman entered.", language: "en" });
  const sourceSnapshots = [
    { projectId: document.projectId, documentId: "profile-mara", revision: 1,
      language: "en", sourceFormat: "txt", text: "Mara is brave." },
    { projectId: document.projectId, documentId: "profile-leo", revision: 2,
      language: "en", sourceFormat: "txt", text: "Leo is brave." }
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "descriptive-references", operation: "narrative-descriptive-reference-findings",
        options: {
          discovery: descriptiveReferenceDiscovery(document, sourceSnapshots),
          sourceSnapshots: sourceSnapshots.slice(0, 1)
        }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /instantánea de origen exacta/u);
});

test("editorial-analysis-workflow preserves partial pronoun discovery coverage", async () => {
  const document = snapshot({ text: "Mara habló. Leo respondió. Ella se fue." });
  const discovery = pronounReferenceDiscovery(document);
  discovery.status = "partial";
  discovery.warnings = ["El productor alcanzó su límite."];
  discovery.omissions = ["Referencias posteriores no procesadas."];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "editorial-analysis-workflow",
      options: { sourceRequests: [{
        sourceId: "pronouns", operation: "narrative-pronoun-reference-findings",
        options: { discovery }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("Referencias posteriores no procesadas")));
});

function causalWorkflowEvents(document, ambiguous = false) {
  const evidence = excerpt => {
    const start = document.text.indexOf(excerpt);
    return { projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt };
  };
  return [
    { eventId: "bridge-fell", timelineId: "main", status: "supported",
      chronologyOrder: 1, causeAssessment: "unknown", evidence: evidence("El puente cayó") },
    { eventId: "rain-arrived", timelineId: "main", status: ambiguous ? "ambiguous" : "supported",
      chronologyOrder: 2, causeAssessment: "unknown", evidence: evidence("La lluvia llegó") }
  ];
}

test("editorial-analysis-workflow integrates causal annotations and preserves all three evidence spans", async () => {
  const document = snapshot({ text: "El puente cayó. La lluvia llegó después." });
  const excerpt = "La lluvia llegó después";
  const start = document.text.indexOf(excerpt);
  const links = [{ linkId: "link-rain-bridge", causeEventId: "rain-arrived",
    effectEventId: "bridge-fell", relation: "causes", status: "supported",
    evidence: { projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt } }];
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "causality", operation: "narrative-causality-findings",
      options: { coverage: "complete-document", events: causalWorkflowEvents(document), links }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.totalFindings, 1);
  const finding = result.data.report.items[0];
  assert.equal(finding.category, "temporal-continuity");
  assert.equal(finding.reviewState, "unreviewed");
  assert.equal(finding.evidence.length, 3);
  assert.ok(finding.evidence.every(item => document.text.slice(item.start, item.end) === item.excerpt));
});

test("editorial-analysis-workflow propagates partial coverage when causal events are ambiguous", async () => {
  const document = snapshot({ text: "El puente cayó. La lluvia llegó después." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "causality", operation: "narrative-causality-findings",
      options: { coverage: "partial", events: causalWorkflowEvents(document, true), links: [] }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("eventos causales ambiguos")));
});

test("editorial-analysis-workflow rejects causal sources without explicit coverage and links", async () => {
  const document = snapshot({ text: "El puente cayó." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "causality", operation: "narrative-causality-findings", options: { events: [] }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /coverage explícitos/u);
});

function characterRelationshipWorkflowEvents(document, ambiguous = false) {
  const evidence = excerpt => {
    const start = document.text.indexOf(excerpt);
    return { projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt };
  };
  return [
    { eventId: "bond-formed", relationshipId: "mara-leo", observerCharacterId: "mara",
      otherCharacterId: "leo", timelineId: "main", chronologyOrder: 1,
      status: "supported", relationshipKind: "friendship", eventKind: "established",
      evidence: evidence("Mara confió en Leo") },
    { eventId: "bond-betrayed", relationshipId: "mara-leo", observerCharacterId: "mara",
      otherCharacterId: "leo", timelineId: "main", chronologyOrder: 2,
      status: ambiguous ? "ambiguous" : "supported", relationshipKind: "enmity",
      eventKind: "betrayed", evidence: evidence("Leo traicionó a Mara") }
  ];
}

test("editorial-analysis-workflow integrates explicit character relationship transitions", async () => {
  const document = snapshot({ text: "Mara confió en Leo. Leo traicionó a Mara." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "character-relationships", operation: "character-relationship-findings",
      options: { events: characterRelationshipWorkflowEvents(document) }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.totalFindings, 1);
  const finding = result.data.report.items[0];
  assert.equal(finding.category, "relationship-continuity");
  assert.equal(finding.domain, "continuity");
  assert.equal(finding.reviewState, "unreviewed");
  assert.equal(finding.evidence.length, 2);
  assert.ok(finding.evidence.every(item => document.text.slice(item.start, item.end) === item.excerpt));
});

test("editorial-analysis-workflow preserves partial relationship coverage for ambiguous events", async () => {
  const document = snapshot({ text: "Mara confió en Leo. Leo traicionó a Mara." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "character-relationships", operation: "character-relationship-findings",
      options: { events: characterRelationshipWorkflowEvents(document, true) }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("eventos relacionales ambiguos")));
});

test("editorial-analysis-workflow rejects malformed relationship event collections", async () => {
  const document = snapshot({ text: "Mara confió en Leo." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "editorial-analysis-workflow", options: { sourceRequests: [{
      sourceId: "character-relationships", operation: "character-relationship-findings",
      options: { events: [{ eventId: "invalid" }] }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /relationshipId|observerCharacterId|otherCharacterId/u);
});


function globalCoherenceEvidence(document, excerpt) {
  const start = document.text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: document.projectId, documentId: document.documentId,
    revision: document.revision, start, end: start + excerpt.length, excerpt };
}
function globalCoherenceTransport(document, observations, links, overrides = {}) {
  return {
    contractVersion: "1.0.0",
    producerArea: "literary-host",
    producerId: "host-editorial-review",
    projectId: document.projectId,
    documentId: document.documentId,
    revision: document.revision,
    observations,
    links,
    ...overrides
  };
}
function globalCoherenceObservation(document, observationId, auditId, excerpt, status = "supported") {
  return { observationId, auditId, domain: "character", subjectIds: ["mara"],
    classification: "character-state-observation", severity: "moderate", status,
    timelineId: "main", chronologyOrder: 1, evidence: [globalCoherenceEvidence(document, excerpt)] };
}
test("narrative-global-coherence-audit reports only explicit cross-audit contradictions", async () => {
  const document = snapshot({ text: "Mara guardó la carta. Mara nunca guardó la carta." });
  const observations = [
    globalCoherenceObservation(document, "obs-first", "audit-character", "Mara guardó la carta."),
    globalCoherenceObservation(document, "obs-second", "audit-object", "Mara nunca guardó la carta.")
  ];
  const links = [{ linkId: "link-contradiction", sourceObservationId: "obs-first",
    targetObservationId: "obs-second", relation: "contradicts", status: "supported",
    evidence: globalCoherenceEvidence(document, "Mara nunca guardó la carta.") }];
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-global-coherence-audit", options: { globalCoherence: globalCoherenceTransport(document, observations, links) } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.indexedObservations, 2);
  assert.ok(result.data.report.signals.some(x => x.reason === "explicit-observation-contradiction"));
  assert.ok(result.data.report.signals.every(x => x.evidence.every(e =>
    document.text.slice(e.start, e.end) === e.excerpt)));
});
test("narrative-global-coherence-audit excludes ambiguous observations as partial", async () => {
  const document = snapshot({ text: "Mara guardó la carta. Quizá nunca la guardó." });
  const observations = [
    globalCoherenceObservation(document, "obs-first", "audit-character", "Mara guardó la carta."),
    globalCoherenceObservation(document, "obs-uncertain", "audit-object", "Quizá nunca la guardó.", "ambiguous")
  ];
  const links = [{ linkId: "link-uncertain", sourceObservationId: "obs-first",
    targetObservationId: "obs-uncertain", relation: "contradicts", status: "supported",
    evidence: globalCoherenceEvidence(document, "Quizá nunca la guardó.") }];
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-global-coherence-audit", options: { globalCoherence: globalCoherenceTransport(document, observations, links) } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousItems, 1);
  assert.ok(!result.data.report.signals.some(x => x.reason === "explicit-observation-contradiction"));
  assert.ok(result.omissions.some(x => x.includes("ambiguos")));
});
test("narrative-global-coherence-audit rejects a missing versioned transport", async () => {
  const document = snapshot();
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-global-coherence-audit", options: {} }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /globalCoherence debe ser un DTO/u);
});

test("narrative-global-coherence-audit rejects a transport from another document revision", async () => {
  const document = snapshot();
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-global-coherence-audit", options: {
      globalCoherence: globalCoherenceTransport(document, [], [], { revision: document.revision + 1 })
    } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /no coincide con el proyecto, documento y revisión/u);
});
test("narrative-global-coherence-audit exposes transport provenance", async () => {
  const document = snapshot({ text: "Mara guardó la carta." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-global-coherence-audit", options: {
      globalCoherence: globalCoherenceTransport(document, [
        globalCoherenceObservation(document, "obs", "audit-character", "Mara guardó la carta.")
      ], [])
    } }),
    createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed");
  assert.equal(result.data.transport.contractVersion, "1.0.0");
  assert.equal(result.data.transport.producerId, "host-editorial-review");
});


test("multilingual-document-understanding runs as an executable snapshot-first operation", async () => {
  const document = snapshot({
    language: "es",
    text: 'Ana dijo: “No puede volver porque llueve”.',
    revision: 31,
    sourceFormat: "txt"
  });
  const result = await createLiteraryOperationExecutor().execute(
    request({operation: "multilingual-document-understanding"}),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider: providerFor([document])}
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "multilingual-document-understanding");
  assert.equal(result.data.data.language, "es");
  assert.ok(result.data.data.counts.sentences > 0);
  assert.ok(result.data.data.dialogueAttribution.candidates.some(item => item.speechCue === "dijo"));
  assert.equal(result.data.data.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  assert.equal(document.text, 'Ana dijo: “No puede volver porque llueve”.');
});


test("full document understanding consumes explicit object event batches and surfaces object continuity findings", async () => {
  const document=snapshot({
    documentId:"object-chapter",revision:301,language:"es",
    text:"Ana pierde la llave. Luis la encuentra y la usa."
  });
  const result=await createLiteraryOperationExecutor().execute(
    request({
      documentIds:["object-chapter"],
      operation:"multilingual-document-understanding",
      options:{narrativeObjectEventBatch:objectEventBatchFor(document)}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"completed");
  const audit=result.data.data.upstreamObjectEvents;
  assert.equal(audit.indexedEvents,2);
  assert.equal(audit.indexedObjects,1);
  assert.equal(audit.reviewItems.length,1);
  assert.equal(typeof audit.reviewItems[0].reason,"string");
  assert.ok(JSON.stringify(audit.reviewItems[0]).includes("la usa"));
});

test("batch understanding aggregates explicit object event audits by chapter language", async () => {
  const first=snapshot({
    documentId:"object-es",revision:302,language:"es",
    text:"Ana pierde la llave. Luis la encuentra y la usa."
  });
  const second=snapshot({
    documentId:"plain-en",revision:303,language:"en",
    text:"The rain stopped. Mara returned."
  });
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["object-es","plain-en"],
      options:{objectEventBatchesByDocument:{"object-es":objectEventBatchFor(first)}}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([first,second])}
  );
  assert.equal(result.status,"completed");
  const data=result.data.data;
  assert.equal(data.reports[0].upstreamObjectEvents.reviewItems.length,1);
  assert.equal(data.reports[1].upstreamObjectEvents,undefined);
  assert.equal(data.byLanguage.es.indexedObjectEvents,2);
  assert.equal(data.byLanguage.es.indexedObjects,1);
  assert.equal(data.byLanguage.es.objectReviewItems,1);
  assert.equal(data.byLanguage.en.indexedObjectEvents,0);
});

test("batch object event map rejects snapshots outside the requested chapters", async () => {
  const document=snapshot({
    documentId:"object-only",revision:304,language:"es",
    text:"Ana pierde la llave. Luis la encuentra y la usa."
  });
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["object-only"],
      options:{objectEventBatchesByDocument:{"not-requested":objectEventBatchFor(document)}}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"failed");
  assert.match(result.error.message,/documentId no solicitado/u);
});

test("batch understanding preserves character IDs and dialogue-reference evidence across explicitly mapped chapters", async () => {
  const first = snapshot({
    documentId:"chapter-one",revision:201,language:"en",
    text:'Mara said: “I will return.” Later, Mara smiled.'
  });
  const second = snapshot({
    documentId:"chapter-two",revision:202,language:"en",
    text:"Mara entered the hall. Mara stayed."
  });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-one","chapter-two"],
      options:{
        entityMentionDiscoveriesByDocument:{
          "chapter-one":entityDiscovery(first),
          "chapter-two":entityDiscovery(second)
        },
        pronounAntecedentDiscoveriesByDocument:{
          "chapter-one":pronounAntecedentDiscovery(first,"complete","I","Mara","mara")
        }
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([first,second])}
  );
  assert.equal(result.status,"completed");
  const data=result.data.data;
  assert.equal(data.documentCount,2);
  assert.equal(data.reports[0].upstreamEntityMentions.supportedMentions.length,2);
  assert.equal(data.reports[0].upstreamPronounAntecedents.references.length,1);
  assert.equal(data.reports[0].dialogueSpeakerCandidates.candidateCount,1);
  assert.equal(data.reports[0].dialogueReferenceContext.items.length,1);
  const recurrence=data.entityIdRecurrence;
  assert.equal(recurrence.status,"same-upstream-entity-id-observed-not-identity-adjudicated");
  assert.equal(recurrence.groups.length,1);
  assert.equal(recurrence.groups[0].entityId,"mara");
  assert.equal(recurrence.groups[0].entityKind,"character");
  assert.equal(recurrence.groups[0].documentCount,2);
  assert.equal(recurrence.groups[0].occurrenceCount,4);
  assert.deepEqual(
    recurrence.groups[0].mentions.map(item=>item.documentId).sort(),
    ["chapter-one","chapter-one","chapter-two","chapter-two"]
  );
});

test("batch understanding propagates partial entity and pronoun DTO coverage for the affected chapters", async () => {
  const first=snapshot({
    documentId:"chapter-partial",revision:221,language:"en",
    text:'Mara said: “I will return.” Later, Mara smiled.'
  });
  const second=snapshot({
    documentId:"chapter-complete",revision:222,language:"en",
    text:"Mara entered the hall. Mara stayed."
  });
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-partial","chapter-complete"],
      options:{
        entityMentionDiscoveriesByDocument:{
          "chapter-partial":entityDiscovery(first,"partial"),
          "chapter-complete":entityDiscovery(second)
        },
        pronounAntecedentDiscoveriesByDocument:{
          "chapter-partial":pronounAntecedentDiscovery(first,"partial","I","Mara","mara")
        }
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([first,second])}
  );
  assert.equal(result.status,"partial");
  assert.equal(result.data.documentCount,2);
  assert.equal(result.data.reports[0].upstreamEntityMentions.status,"partial");
  assert.equal(result.data.reports[0].upstreamPronounAntecedents.status,"partial");
  assert.equal(result.data.reports[1].upstreamEntityMentions.status,"complete");
  assert.ok(result.omissions.some(item=>item.includes("Menciones posteriores no procesadas")));
  assert.ok(result.omissions.some(item=>item.includes("Referencias posteriores no procesadas")));
});

test("batch understanding rejects entity DTOs for chapters outside the explicit request", async () => {
  const document=snapshot({documentId:"chapter-only",revision:211,language:"en",text:"Mara entered."});
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-only"],
      options:{entityMentionDiscoveriesByDocument:{"chapter-not-requested":{findings:[]}}}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"failed");
  assert.match(result.error.message,/documentId no solicitado/u);
});

test("multilingual-document-understanding-batch executes explicitly requested chapters in the snapshot-first motor", async () => {
  const documents = [
    snapshot({ documentId:"chapter-es", revision:41, language:"es",
      text:'Ana dijo: “Ella no puede volver porque llueve”.' }),
    snapshot({ documentId:"chapter-en", revision:42, language:"en",
      text:'Mara opened the door because it was unlocked. Later, Mara left.' })
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-es","chapter-en"]
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor(documents)}
  );
  assert.equal(result.status,"completed");
  assert.equal(result.data.operation,"multilingual-document-understanding-batch");
  assert.equal(result.data.data.mode,"document-batch");
  assert.equal(result.data.data.documentCount,2);
  assert.equal(result.data.data.languageCount,2);
  assert.deepEqual(result.data.data.languages,["en","es"]);
  assert.equal(result.data.data.reports[0].documentId,"chapter-es");
  assert.equal(result.data.data.reports[1].documentId,"chapter-en");
  assert.ok(result.data.data.byLanguage.es.pronounReferenceCandidates>0);
  assert.ok(result.data.data.byLanguage.es.narrativeEventCandidates>0);
  assert.ok(result.data.data.byLanguage.en.narrativeSentences>0);
  assert.ok(result.data.data.byLanguage.en.temporalRelationCandidates>0);
  assert.ok(result.data.data.byLanguage.en.connectiveCandidates>0);
  assert.equal(documents[0].text,'Ana dijo: “Ella no puede volver porque llueve”.');
});

test("multilingual-document-understanding-batch rejects duplicate chapter IDs before analysis", async () => {
  const documents = [
    snapshot({documentId:"chapter-a",revision:1}),
    snapshot({documentId:"chapter-b",revision:2})
  ];
  const duplicate = await createLiteraryOperationExecutor().execute(
    request({operation:"multilingual-document-understanding-batch",documentIds:["chapter-a","chapter-a"]}),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor(documents)}
  );
  assert.equal(duplicate.status,"failed");
  assert.match(duplicate.error.message,/documentIds duplicados/u);
});



test("batch engine analyzes one explicitly identified document for each target language", async () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  const documents = languages.map((language,index) => snapshot({
    documentId:"chapter-"+language, revision:100+index, language, text:"🙂."
  }));
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:documents.map(document=>document.documentId)
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor(documents)}
  );
  assert.equal(result.status,"completed");
  assert.equal(result.data.data.documentCount,30);
  assert.equal(result.data.data.languageCount,30);
  for (const language of languages) {
    assert.equal(result.data.data.byLanguage[language].documents,1,language);
    assert.ok(result.data.data.byLanguage[language].narrativeSentences>=0,language);
  }
});


function semanticAnnotationsFor(document) {
  const base={projectId:document.projectId,documentId:document.documentId,revision:document.revision};
  const evidence=(start,end)=>({...base,start,end,excerpt:document.text.slice(start,end)});
  return {
    clauseGraph:{version:"0.1.0",...base,language:document.language,propositionIds:["prop1"],relations:[],
      roots:["prop1"],unreachablePropositionIds:[],isolatedPropositionIds:["prop1"],cycles:[],
      counts:{propositions:1,relations:0,roots:1,unreachable:0,isolated:1,cyclicComponents:0,propositionsInCycles:0}},
    entities:{version:"0.1.0",...base,propositionEntityLinks:[{
      mentionId:"m1",propositionId:"prop1",entityId:"ana",evidence:evidence(0,3),annotationOrigin:"synthetic-test"
    }],counts:{mentions:1,entities:1,syntheticMentions:1,humanAuthoredMentions:0}},
    propositionFrames:{version:"0.1.0",...base,language:document.language,propositions:[{
      propositionId:"prop1",propositionEvidence:evidence(0,document.text.length),
      frame:{propositionId:"prop1",participants:[]},operatorPairs:[],operatorCues:[]
    }],counts:{propositions:1,expressedParticipants:0,operatorPairs:0,propositionsWithOperatorPairs:0}},
    eventParticipants:{version:"0.1.0",...base,links:[],counts:{
      links:0,eventEntityLinks:0,entityDependencyLinks:0,unmatchedEventLinks:0,
      unmatchedDependencyLinks:0,ambiguousLinks:0,syntheticLinks:0,humanAuthoredLinks:0
    }},
    concordance:{version:"0.1.0",...base,language:document.language,concordances:[],counts:{
      concordances:0,eventParticipants:0,expressedFrameParticipants:0,unmatchedEventParticipants:0,
      unmatchedFrameParticipants:0,ambiguousConcordances:0,sameRoleLabels:0,differentRoleLabels:0,
      syntheticConcordances:0,humanAuthoredConcordances:0
    }}
  };
}

test("single-document adapter passes explicitly supplied semantic annotations into the interpretation ledger", async () => {
  const document=snapshot({text:"Ana abre la puerta."});
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding",
      options:{semanticAnnotations:semanticAnnotationsFor(document)}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"completed");
  assert.equal(result.data.data.interpretationLedger.counts.propositions,1);
  assert.equal(result.data.data.counts.annotatedEntityMentions,1);
  assert.equal(result.data.data.counts.annotationCompletionTasks,5);
  assert.equal(result.data.data.annotationCompletionQueue.tasks.length,5);
  assert.equal(result.data.data.interpretationLedger.propositions[0].entityMentions[0].entityId,"ana");
});

test("batch adapter validates semantic annotation bundles by exact documentId and exposes per-language coverage", async () => {
  const document=snapshot({documentId:"chapter-semantic",text:"Ana abre la puerta."});
  const result=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-semantic"],
      options:{semanticAnnotationsByDocument:{"chapter-semantic":semanticAnnotationsFor(document)}}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(result.status,"completed");
  assert.equal(result.data.data.reports[0].interpretationLedger.counts.propositions,1);
  assert.equal(result.data.data.byLanguage.es.annotatedDocuments,1);
  assert.equal(result.data.data.byLanguage.es.annotatedPropositions,1);
  assert.equal(result.data.data.byLanguage.es.annotationCompletionTasks,5);
  assert.equal(result.data.data.byLanguage.es.annotationTasksByChannel["event-participants"],1);
  assert.equal(result.data.data.reports[0].annotationCompletionQueue.tasks.length,5);
  const rejected=await createLiteraryOperationExecutor().execute(
    request({
      operation:"multilingual-document-understanding-batch",
      documentIds:["chapter-semantic"],
      options:{semanticAnnotationsByDocument:{"unrequested-document":semanticAnnotationsFor(document)}}
    }),
    createSnapshotLiteraryHandlerRegistry(),
    {documentProvider:providerFor([document])}
  );
  assert.equal(rejected.status,"failed");
  assert.match(rejected.error.message,/documentId no solicitado/u);
});

test("character-motivation-audit adapts explicit motivation transitions to reviewable findings", async () => {
  const document = snapshot({ text: "Quiero encontrar a mi hermano. La búsqueda se vuelve peligrosa." });
  const evidence = excerpt => {
    const start = document.text.indexOf(excerpt);
    return {
      projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt
    };
  };
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "character-motivation-audit",
      options: { references: [
        { characterId: "ana", motivationId: "find-brother", status: "supported",
          phase: "initial", evidence: evidence("Quiero encontrar a mi hermano.") },
        { characterId: "ana", motivationId: "find-brother", status: "supported",
          phase: "challenged", evidence: evidence("La búsqueda se vuelve peligrosa.") }
      ] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.indexedReferences, 2);
  assert.equal(result.data.convertedTransitionCount, 1);
  assert.equal(result.data.findings[0].status, "candidate");
  assert.equal(result.data.findings[0].value.reviewState, "unreviewed");
});

test("character-motivation-audit preserves partial status for ambiguous source references", async () => {
  const document = snapshot({ text: "Quiero encontrar a mi hermano." });
  const start = 0;
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "character-motivation-audit",
      options: { references: [{
        characterId: "ana", motivationId: "find-brother", status: "ambiguous",
        phase: "initial", evidence: {
          projectId: document.projectId, documentId: document.documentId,
          revision: document.revision, start, end: document.text.length,
          excerpt: document.text
        }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousReferences, 1);
  assert.equal(result.data.findings.length, 0);
});

test("character-development-audit adapts explicit aspect changes and preserves ambiguity omissions", async () => {
  const document = snapshot({ text: "Mara valora la honestidad. Mara desafía la honestidad." });
  const evidence = excerpt => {
    const start = document.text.indexOf(excerpt);
    return {
      projectId: document.projectId, documentId: document.documentId,
      revision: document.revision, start, end: start + excerpt.length, excerpt
    };
  };
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "character-development-audit",
      options: { events: [
        { eventId: "before", characterId: "mara", aspectId: "honesty",
          aspectKind: "value", timelineId: "main", chronologyOrder: 1,
          status: "supported", eventKind: "introduced",
          evidence: evidence("Mara valora la honestidad.") },
        { eventId: "after", characterId: "mara", aspectId: "honesty",
          aspectKind: "value", timelineId: "main", chronologyOrder: 2,
          status: "supported", eventKind: "challenged",
          evidence: evidence("Mara desafía la honestidad.") }
      ] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.report.indexedEvents, 2);
  assert.equal(result.data.convertedTransitionCount, 1);
  assert.equal(result.data.findings[0].status, "candidate");
});

test("character-action-audit is dispatched from the exact snapshot and keeps findings reviewable", async () => {
  const document = snapshot({ text: "Ana entrega el mapa al enemigo." });
  const start = 0;
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "character-action-audit",
      options: { references: [{
        characterId: "ana", actionId: "give-map", motivationId: "protect-city",
        status: "supported", motivationRelation: "conflicts",
        evidence: { projectId: document.projectId, documentId: document.documentId,
          revision: document.revision, start, end: document.text.length, excerpt: document.text }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.report.reviewItems.length, 1);
  assert.equal(result.data.findings[0].status, "candidate");
});

test("character-knowledge-audit preserves partial status for ambiguous events", async () => {
  const document = snapshot({ text: "Mara oye un rumor." });
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "character-knowledge-audit",
      options: { events: [{
        eventId: "rumor", characterId: "mara", knowledgeId: "secret",
        timelineId: "main", chronologyOrder: 1, status: "ambiguous",
        eventKind: "acquired", epistemicKind: "rumor",
        evidence: { projectId: document.projectId, documentId: document.documentId,
          revision: document.revision, start: 0, end: document.text.length, excerpt: document.text }
      }] }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousEvents, 1);
  assert.ok(result.omissions.some(item => item.includes("eventos ambiguos")));
});

test("character-memory-audit preserves ambiguity as partial instead of confirming a memory", async () => {
  const document = snapshot({ text: "Mara recuerda la carta." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-memory-audit", options: { events: [{
      eventId: "memory", characterId: "mara", memoryId: "letter",
      timelineId: "main", chronologyOrder: 1, status: "ambiguous",
      eventKind: "formed", originKind: "personal-experience",
      evidence: { projectId: document.projectId, documentId: document.documentId,
        revision: document.revision, start: 0, end: document.text.length, excerpt: document.text }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.data.findings, []);
});

test("character-dialogue-audit dispatches explicit speaker and recipient annotations", async () => {
  const document = snapshot({ text: "Ana pregunta a Luis por la carta." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-dialogue-audit", options: { events: [{
      utteranceId: "question", speakerId: "ana", recipientId: "luis",
      timelineId: "main", chronologyOrder: 1, status: "ambiguous",
      eventKind: "question", evidence: {
        projectId: document.projectId, documentId: document.documentId,
        revision: document.revision, start: 0, end: document.text.length, excerpt: document.text
      }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousUtterances, 1);
  assert.deepEqual(result.data.findings, []);
});

test("conversation-flow-audit dispatches explicit turns and excludes ambiguous turns", async () => {
  const document = snapshot({ text: "Ana responde a Luis." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "conversation-flow-audit", options: { turns: [{
      turnId: "turn-1", speakerId: "ana", recipientId: "luis",
      sceneId: "scene-1", turnOrder: 1, status: "ambiguous",
      turnFunction: "answer",
      evidence: { projectId: document.projectId, documentId: document.documentId,
        revision: document.revision, start: 0, end: document.text.length, excerpt: document.text }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousTurns, 1);
  assert.deepEqual(result.data.findings, []);
});

test("dialogue-quality-audit preserves ambiguous utterances as partial", async () => {
  const document = snapshot({ text: "¿Vienes mañana?" });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "dialogue-quality-audit", options: { utterances: [{
      utteranceId: "u-1", speakerId: "ana", sceneId: "scene-1",
      turnOrder: 1, status: "ambiguous", kind: "question",
      evidence: { projectId: document.projectId, documentId: document.documentId,
        revision: document.revision, start: 0, end: document.text.length, excerpt: document.text }
    }] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.report.excludedAmbiguousUtterances, 1);
  assert.deepEqual(result.data.findings, []);
});

test("character-conflict-interaction-audit dispatches explicit annotation collections", async () => {
  const document = snapshot({ text: "Ana discute con Luis." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-conflict-interaction-audit",
      options: { conflictEvents: [], interactions: [] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.deepEqual(result.data.findings, []);
});

test("character-consequence-propagation-audit dispatches explicit impact collection", async () => {
  const document = snapshot({ text: "La decisión cambia la ciudad." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-consequence-propagation-audit", options: { impacts: [] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.deepEqual(result.data.findings, []);
});

test("character-narrative-agency-audit preserves partial coverage", async () => {
  const document = snapshot({ text: "Ana decide marcharse." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-narrative-agency-audit",
      options: { coverage: "partial", events: [] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.ok(result.omissions.some(item => item.includes("cobertura parcial")));
});

test("character-goal-decision-audit requires and dispatches explicit complete annotation sets", async () => {
  const document = snapshot({ text: "Ana decide marcharse." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "character-goal-decision-audit",
      options: { coverage: "complete-document", goals: [], decisions: [], consequences: [] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.deepEqual(result.data.findings, []);
});

test("narrative-context-gap-audit dispatches an explicit dependency set", async () => {
  const document = snapshot({ text: "La puerta se abre." });
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-context-gap-audit", options: { dependencies: [] } }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.deepEqual(result.data.findings, []);
});

test("narrative-exposition-audit dispatches explicit block annotations", async () => {
  const document = snapshot({ text: "Ana habla." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-exposition-audit", options: { blocks: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-preparation-audit dispatches explicit beats", async () => {
  const document = snapshot({ text: "Ana vuelve." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-preparation-audit", options: { beats: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-subplot-audit preserves partial coverage", async () => {
  const document = snapshot({ text: "La historia continúa." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-subplot-audit", options: { coverage: "partial", events: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "partial"); assert.equal(result.data.status, "partial");
});

test("narrative-rhythm-audit dispatches explicit scene annotations", async () => {
  const document = snapshot({ text: "La noche cae." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-rhythm-audit", options: { scenes: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-conflict-audit preserves partial coverage", async () => {
  const document = snapshot({ text: "El conflicto sigue." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-conflict-audit", options: { coverage: "partial", events: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "partial"); assert.equal(result.data.status, "partial");
});

test("narrative-thread-impact-audit dispatches explicit event and link annotations", async () => {
  const document = snapshot({ text: "Dos tramas se cruzan." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-thread-impact-audit", options: { events: [], links: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-relationship-audit dispatches explicit reference annotations", async () => {
  const document = snapshot({ text: "Ana decide quedarse." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-relationship-audit", options: { references: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-relationship-audit resolves a supported relationship through the snapshot handler", async () => {
  const text = "La puerta estaba abierta. Después, la puerta quedó cerrada.";
  const document = snapshot({ text });
  const evidence = (excerpt) => {
    const start = text.indexOf(excerpt);
    assert.notEqual(start, -1);
    return {
      projectId: document.projectId,
      documentId: document.documentId,
      revision: document.revision,
      start,
      end: start + excerpt.length,
      excerpt
    };
  };
  const result = await createLiteraryOperationExecutor().execute(
    request({
      operation: "narrative-relationship-audit",
      options: {
        references: [
          {
            assertionId: "door-open",
            assertionKind: "event",
            status: "supported",
            relation: "initial",
            evidence: evidence("La puerta estaba abierta.")
          },
          {
            assertionId: "door-closed",
            assertionKind: "event",
            status: "supported",
            relation: "development",
            relatedAssertionId: "door-open",
            evidence: evidence("Después, la puerta quedó cerrada.")
          }
        ]
      }
    }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.report.resolvedInInput.length, 1);
  assert.equal(result.data.report.resolvedInInput[0].sourceAssertionId, "door-closed");
  assert.equal(result.data.report.resolvedInInput[0].targetAssertionId, "door-open");
  assert.equal(result.data.report.resolvedInInput[0].relation, "development");
  assert.deepEqual(result.data.findings, []);
});

test("narrative-timeline-audit dispatches explicit temporal events", async () => {
  const document = snapshot({ text: "Ana llegó." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-timeline-audit", options: { events: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete");
});

test("character-relationship-audit dispatches explicit relationship events", async () => {
  const document = snapshot({ text: "Ana confía en Luis." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "character-relationship-audit", options: { events: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("narrative-causality-audit dispatches explicit causal events and links", async () => {
  const document = snapshot({ text: "Ana se marcha." });
  const result = await createLiteraryOperationExecutor().execute(request({ operation: "narrative-causality-audit", options: { coverage: "complete-document", events: [], links: [] } }), createSnapshotLiteraryHandlerRegistry(), { documentProvider: providerFor([document]) });
  assert.equal(result.status, "completed"); assert.equal(result.data.status, "complete"); assert.deepEqual(result.data.findings, []);
});

test("reports implemented and pending handlers against the canonical operation catalog",()=>{
 const report=getSnapshotLiteraryHandlerCoverage();
 const registry=createSnapshotLiteraryHandlerRegistry();
 assert.equal(report.totalOperationCount,LITERARY_OPERATION_IDS.length);
 assert.equal(report.implementedOperationCount,Object.keys(registry).length);
 assert.equal(report.pendingOperationCount,report.totalOperationCount-report.implementedOperationCount);
 assert.deepEqual([...report.implementedOperationIds].sort(),Object.keys(registry).sort());
 assert.deepEqual([...report.implementedOperationIds,...report.pendingOperationIds].sort(),[...LITERARY_OPERATION_IDS].sort());
 assert.ok(Object.isFrozen(report));
 assert.ok(Object.isFrozen(report.implementedOperationIds));
 assert.ok(Object.isFrozen(report.pendingOperationIds));
});
