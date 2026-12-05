import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeStorylineContextReport } from "./narrative-storyline-context.js";

export const NARRATIVE_WORK_CONTEXT_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_WORK_DOCUMENT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_WORK_TOTAL_TEXT_UNITS = 50_000_000;
export interface NarrativeWorkDocumentRecord {
  readonly documentId: string;
  readonly revision: number;
  /** Orden editorial explícito del capítulo; nunca se infiere del ID ni del orden de entrada. */
  readonly documentOrder?: number;
  readonly language: string;
  readonly title?: string;
  readonly eventIds: readonly string[];
}
export interface NarrativeWorkCharacterRecord {
  readonly scopedCharacterId: string;
  readonly sourceCharacterId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly cooccurringEventIds: readonly string[];
  readonly sourceImpactIds: readonly string[];
  readonly targetImpactIds: readonly string[];
  readonly identityStatus: "not-cross-document-verified" | "supported-link" | "ambiguous-link";
}
export interface NarrativeWorkCharacterIdentityAssertion {
  readonly assertionId: string;
  readonly sourceScopedCharacterId: string;
  readonly targetScopedCharacterId: string;
  readonly status: "supported" | "ambiguous";
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
}
export type NarrativeWorkCharacterIdentityLink = NarrativeWorkCharacterIdentityAssertion;
export interface NarrativeWorkContextReport {
  readonly version: typeof NARRATIVE_WORK_CONTEXT_VERSION;
  readonly projectId: string;
  readonly documents: readonly NarrativeWorkDocumentRecord[];
  readonly events: NarrativeStorylineContextReport["events"];
  readonly temporalEdges: NarrativeStorylineContextReport["temporalEdges"];
  readonly causalEdges: NarrativeStorylineContextReport["causalEdges"];
  readonly characterImpacts: NarrativeStorylineContextReport["characterImpacts"];
  readonly characters: readonly NarrativeWorkCharacterRecord[];
  readonly characterIdentityLinks: readonly NarrativeWorkCharacterIdentityLink[];
  readonly counts: Readonly<{documents:number; events:number; temporalEdges:number; causalEdges:number; correlationEdges:number; characterImpacts:number; characters:number; characterIdentityLinks:number; ambiguousCharacterIdentityLinks:number}>;
  readonly limitations: readonly string[];
}
function validId(value: unknown, field: string): asserts value is string {
  if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256) throw new TypeError(field+" debe ser un ID canónico.");
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, field: string): void {
  const splitsSurrogatePair = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 && snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 && snapshot.text.charCodeAt(offset) <= 0xdfff;
  if(!e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||e.revision!==snapshot.revision||
    !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
    e.end>snapshot.text.length||splitsSurrogatePair(e.start)||splitsSurrogatePair(e.end)||
    snapshot.text.slice(e.start,e.end)!==e.excerpt) {
    throw new RangeError(field+" no coincide exactamente con el snapshot inventariado o divide un par sustituto Unicode.");
  }
}
/**
 * Integra informes por documento dentro de una obra. No ordena capítulos ni
 * fusiona identidades entre documentos por coincidencia de IDs. Los vínculos
 * explícitos requieren dos evidencias exactas, una por documento.
 */
export function buildNarrativeWorkContext(input: {
  readonly snapshots: readonly DocumentSnapshot[];
  readonly reports: readonly NarrativeStorylineContextReport[];
  /** Índices editoriales 0-based por documentId; los documentos sin índice quedan sin orden narrativo confirmado. */
  readonly documentOrderByDocument?: Readonly<Record<string, number>>;
  /** Vínculos de identidad entre capítulos; requieren dos evidencias exactas y nunca se infieren por IDs coincidentes. */
  readonly characterIdentityAssertions?: readonly NarrativeWorkCharacterIdentityAssertion[];
}): NarrativeWorkContextReport {
  if(!input||!Array.isArray(input.snapshots)||!Array.isArray(input.reports)) throw new TypeError("Se requieren snapshots y reportes por documento.");
  if(input.snapshots.length===0||input.snapshots.length>10000) throw new RangeError("snapshots debe contener entre 1 y 10.000 documentos.");
  if(input.reports.length>10000) throw new RangeError("reports supera 10.000 elementos.");
  const projectId=input.snapshots[0]!.projectId; validId(projectId,"projectId");
  const snapshots=new Map<string,DocumentSnapshot>();
  let totalTextUnits = 0;
  for(const snapshot of input.snapshots){
    if(!snapshot||snapshot.projectId!==projectId) throw new RangeError("Todos los snapshots deben pertenecer al mismo proyecto.");
    validId(snapshot.documentId,"documentId");
    if(!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||typeof snapshot.text!=="string") throw new TypeError("Snapshot documental inválido.");
    if(snapshot.text.length>MAX_NARRATIVE_WORK_DOCUMENT_TEXT_UNITS) throw new RangeError("Un documento supera el límite de 2.000.000 unidades UTF-16.");
    totalTextUnits += snapshot.text.length;
    if(totalTextUnits > MAX_NARRATIVE_WORK_TOTAL_TEXT_UNITS) throw new RangeError("La obra supera el límite total de 50.000.000 unidades UTF-16.");
    if(snapshots.has(snapshot.documentId)) throw new RangeError("documentId duplicado: se requiere una sola revisión por documento en esta compilación.");
    snapshots.set(snapshot.documentId,snapshot);
  }
  const editorialOrders=new Map<string,number>();
  if(input.documentOrderByDocument!==undefined){
    if(!input.documentOrderByDocument||typeof input.documentOrderByDocument!=="object"||Array.isArray(input.documentOrderByDocument)) throw new TypeError("documentOrderByDocument debe ser un mapa por documentId.");
    const usedOrders=new Set<number>();
    for(const [documentId,order] of Object.entries(input.documentOrderByDocument)){
      validId(documentId,"documentOrderByDocument.documentId");
      if(!snapshots.has(documentId)) throw new RangeError("El orden editorial referencia un documento no inventariado.");
      if(!Number.isSafeInteger(order)||order<0) throw new TypeError("El orden editorial debe ser un entero seguro no negativo.");
      if(usedOrders.has(order)) throw new RangeError("El orden editorial no puede repetirse entre documentos.");
      usedOrders.add(order); editorialOrders.set(documentId,order);
    }
  }
  const reportDocuments=new Set<string>();
  const eventIds=new Set<string>(), temporalIds=new Set<string>(), causalIds=new Set<string>(), impactIds=new Set<string>();
  const eventById=new Map<string, NarrativeStorylineContextReport["events"][number]>();
  const events: NarrativeStorylineContextReport["events"][number][]=[];
  const temporalEdges: NarrativeStorylineContextReport["temporalEdges"][number][]=[];
  const causalEdges: NarrativeStorylineContextReport["causalEdges"][number][]=[];
  const impacts: NarrativeStorylineContextReport["characterImpacts"][number][]=[];
  const characters: NarrativeWorkCharacterRecord[]=[];
  const documentEventIds=new Map<string,string[]>();
  for(const report of input.reports){
    if(!report||report.projectId!==projectId||!Array.isArray(report.events)||!Array.isArray(report.temporalEdges)||!Array.isArray(report.causalEdges)||!Array.isArray(report.characterImpacts)||!Array.isArray(report.characters)) throw new RangeError("Reporte narrativo inválido o de otro proyecto.");
    const reportDocs=new Set<string>(report.events.map((e:NarrativeStorylineContextReport["events"][number])=>e.evidence.documentId));
    if(reportDocs.size!==1) throw new RangeError("Cada reporte debe corresponder a exactamente un documento; reportes vacíos requieren una entrada explícita sin reporte.");
    const documentId=[...reportDocs][0]!;
    if(reportDocuments.has(documentId)) throw new RangeError("Hay más de un reporte para el mismo documento.");
    reportDocuments.add(documentId);
    const snapshot=snapshots.get(documentId);
    if(!snapshot) throw new RangeError("El reporte referencia un documento ausente del inventario.");
    const ids:string[]=[]; const reportEventIds=new Set<string>(); const reportImpactIds=new Set<string>();
    for(const event of report.events){
      validId(event.eventId,"eventId");
      if(eventIds.has(event.eventId)) throw new RangeError("eventId repetido entre documentos; use IDs globales únicos.");
      eventIds.add(event.eventId); validateEvidence(event.evidence,snapshot,"event evidence"); ids.push(event.eventId); reportEventIds.add(event.eventId); events.push(event); eventById.set(event.eventId,event);
    }
    documentEventIds.set(documentId,ids);
    for(const edge of report.temporalEdges){
      if(temporalIds.has(edge.relationId)) throw new RangeError("relationId temporal duplicado entre documentos.");
      temporalIds.add(edge.relationId);
      const from=eventById.get(edge.fromEventId),to=eventById.get(edge.toEventId);
      if(!from||!to) throw new RangeError("Una relación temporal cruza documentos o apunta a un evento no inventariado; no se acepta como continuidad confirmada.");
      if(from.evidence.documentId!==documentId||to.evidence.documentId!==documentId) throw new RangeError("La relación temporal excede el ámbito documental de su reporte.");
      validateEvidence(edge.evidence,snapshot,"temporal evidence"); temporalEdges.push(edge);
    }
    for(const edge of report.causalEdges){
      if(causalIds.has(edge.linkId)) throw new RangeError("linkId causal duplicado entre documentos.");
      causalIds.add(edge.linkId);
      const cause=eventById.get(edge.causeEventId),effect=eventById.get(edge.effectEventId);
      if(!cause||!effect||cause.evidence.documentId!==documentId||effect.evidence.documentId!==documentId) throw new RangeError("Vínculo causal fuera del documento auditado.");
      validateEvidence(edge.evidence,snapshot,"causal evidence"); causalEdges.push(edge);
    }
    for(const impact of report.characterImpacts){
      if(impactIds.has(impact.impactId)) throw new RangeError("impactId duplicado entre documentos.");
      impactIds.add(impact.impactId); reportImpactIds.add(impact.impactId);
      const event=eventById.get(impact.eventId);
      if(!event||event.evidence.documentId!==documentId) throw new RangeError("Impacto fuera del documento auditado.");
      validateEvidence(impact.evidence,snapshot,"impact evidence"); impacts.push(impact);
    }
    const reportCharacterIds=new Set<string>();
    for(const character of report.characters){
      validId(character.characterId,"characterId");
      if(reportCharacterIds.has(character.characterId)) throw new RangeError("characterId duplicado dentro del reporte documental.");
      reportCharacterIds.add(character.characterId);
      for(const [field,ids,allowed] of [["cooccurringEventIds",character.cooccurringEventIds,reportEventIds],["sourceImpactIds",character.sourceImpactIds,reportImpactIds],["targetImpactIds",character.targetImpactIds,reportImpactIds]] as const){
        if(!Array.isArray(ids)||new Set(ids).size!==ids.length) throw new RangeError(field+" no puede contener referencias duplicadas.");
        for(const id of ids) if(!allowed.has(id)) throw new RangeError((field === "sourceImpactIds" ? "impacto fuente inexistente o fuera del reporte: " : field === "targetImpactIds" ? "impacto destino inexistente o fuera del reporte: " : "evento de coocurrencia inexistente o fuera del reporte: ")+id+".");
      }
      const scopedCharacterId=documentId+"@"+snapshot.revision+"::"+character.characterId;
      characters.push(Object.freeze({scopedCharacterId,sourceCharacterId:character.characterId,documentId,revision:snapshot.revision,
        cooccurringEventIds:Object.freeze([...character.cooccurringEventIds]),sourceImpactIds:Object.freeze([...character.sourceImpactIds]),
        targetImpactIds:Object.freeze([...character.targetImpactIds]),identityStatus:"not-cross-document-verified" as const}));
    }
  }
  const characterByScopedId = new Map(characters.map(character => [character.scopedCharacterId, character]));
  const assertionIds = new Set<string>();
  const identityPairs = new Set<string>();
  const identityStatusByCharacter = new Map<string, "supported-link" | "ambiguous-link">();
  const characterIdentityLinks: NarrativeWorkCharacterIdentityLink[] = [];
  const assertions = input.characterIdentityAssertions ?? [];
  if(!Array.isArray(assertions) || assertions.length > 20000) throw new RangeError("characterIdentityAssertions debe ser una lista de hasta 20.000 vínculos.");
  for(const assertion of assertions) {
    if(!assertion || typeof assertion !== "object") throw new TypeError("Afirmación de identidad inválida.");
    validId(assertion.assertionId, "assertionId");
    validId(assertion.sourceScopedCharacterId, "sourceScopedCharacterId");
    validId(assertion.targetScopedCharacterId, "targetScopedCharacterId");
    if(assertionIds.has(assertion.assertionId)) throw new RangeError("assertionId de identidad duplicado.");
    assertionIds.add(assertion.assertionId);
    const identityPair = [assertion.sourceScopedCharacterId, assertion.targetScopedCharacterId].sort().join("\\u0000");
    if(identityPairs.has(identityPair)) throw new RangeError("No se permiten afirmaciones duplicadas o contradictorias para el mismo par de personajes documentales.");
    identityPairs.add(identityPair);
    if(assertion.sourceScopedCharacterId === assertion.targetScopedCharacterId) throw new RangeError("Un vínculo de identidad requiere dos menciones documentales distintas.");
    if(assertion.status !== "supported" && assertion.status !== "ambiguous") throw new TypeError("Estado de identidad no admitido.");
    const source = characterByScopedId.get(assertion.sourceScopedCharacterId);
    const target = characterByScopedId.get(assertion.targetScopedCharacterId);
    if(!source || !target) throw new RangeError("El vínculo de identidad referencia un personaje documental inexistente.");
    if(source.documentId === target.documentId) throw new RangeError("Los vínculos de identidad de obra deben conectar documentos distintos.");
    const sourceSnapshot = snapshots.get(source.documentId)!;
    const targetSnapshot = snapshots.get(target.documentId)!;
    validateEvidence(assertion.sourceEvidence, sourceSnapshot, "sourceEvidence");
    validateEvidence(assertion.targetEvidence, targetSnapshot, "targetEvidence");
    const identityStatus = assertion.status === "supported" ? "supported-link" : "ambiguous-link";
    for(const scopedId of [source.scopedCharacterId, target.scopedCharacterId]) {
      const previous = identityStatusByCharacter.get(scopedId);
      identityStatusByCharacter.set(scopedId, previous === "ambiguous-link" || identityStatus === "ambiguous-link" ? "ambiguous-link" : identityStatus);
    }
    characterIdentityLinks.push(Object.freeze({...assertion}));
  }
  const charactersWithIdentity = characters.map(character => Object.freeze({...character,
    identityStatus: identityStatusByCharacter.get(character.scopedCharacterId) ?? "not-cross-document-verified" as const}));
  charactersWithIdentity.sort((a,b)=>a.scopedCharacterId.localeCompare(b.scopedCharacterId));
  for(const id of reportDocuments) if(!snapshots.has(id)) throw new RangeError("Documento de reporte no inventariado.");
  const documents=[...snapshots.values()].map(snapshot=>Object.freeze({documentId:snapshot.documentId,revision:snapshot.revision,
    ...(editorialOrders.has(snapshot.documentId)?{documentOrder:editorialOrders.get(snapshot.documentId)!}:{}),language:snapshot.language,...(snapshot.title!==undefined?{title:snapshot.title}:{}),eventIds:Object.freeze([...(documentEventIds.get(snapshot.documentId)??[])])}))
    .sort((a,b)=>a.documentOrder!==undefined&&b.documentOrder!==undefined?a.documentOrder-b.documentOrder:a.documentOrder!==undefined?-1:b.documentOrder!==undefined?1:a.documentId.localeCompare(b.documentId));
  const documentOrderRank = new Map(documents.map((document, index) => [document.documentId, index]));
  events.sort((a,b)=>(documentOrderRank.get(a.evidence.documentId)!-documentOrderRank.get(b.evidence.documentId)!)||
    a.evidence.start-b.evidence.start||a.eventId.localeCompare(b.eventId));
  const eventOrder = (eventId: string) => {
    const event = eventById.get(eventId)!;
    return [documentOrderRank.get(event.evidence.documentId)!, event.evidence.start] as const;
  };
  const compareEventPair = (leftFrom: string, leftTo: string, rightFrom: string, rightTo: string) => {
    const leftStart = eventOrder(leftFrom), rightStart = eventOrder(rightFrom);
    const leftEnd = eventOrder(leftTo), rightEnd = eventOrder(rightTo);
    return leftStart[0]-rightStart[0] || leftStart[1]-rightStart[1] ||
      leftEnd[0]-rightEnd[0] || leftEnd[1]-rightEnd[1];
  };
  temporalEdges.sort((a,b)=>compareEventPair(a.fromEventId,a.toEventId,b.fromEventId,b.toEventId)||a.relationId.localeCompare(b.relationId));
  causalEdges.sort((a,b)=>compareEventPair(a.causeEventId,a.effectEventId,b.causeEventId,b.effectEventId)||a.linkId.localeCompare(b.linkId));
  impacts.sort((a,b)=>{
    const left=eventOrder(a.eventId),right=eventOrder(b.eventId);
    return left[0]-right[0]||left[1]-right[1]||a.impactId.localeCompare(b.impactId);
  });
  characters.sort((a,b)=>a.scopedCharacterId.localeCompare(b.scopedCharacterId));
  return Object.freeze({version:NARRATIVE_WORK_CONTEXT_VERSION,projectId,documents:Object.freeze(documents),events:Object.freeze(events),
    temporalEdges:Object.freeze(temporalEdges),causalEdges:Object.freeze(causalEdges),characterImpacts:Object.freeze(impacts),
    characters:Object.freeze(charactersWithIdentity),characterIdentityLinks:Object.freeze(characterIdentityLinks),counts:Object.freeze({documents:documents.length,events:events.length,temporalEdges:temporalEdges.length,
      causalEdges:causalEdges.filter(e=>e.relation!=="correlates-with").length,correlationEdges:causalEdges.filter(e=>e.relation==="correlates-with").length,
      characterImpacts:impacts.length,characters:characters.length,characterIdentityLinks:characterIdentityLinks.length,
      ambiguousCharacterIdentityLinks:characterIdentityLinks.filter(link=>link.status==="ambiguous").length}),
    limitations:Object.freeze(["La obra se compila desde informes independientes por documento y revisión.", "El orden editorial solo se establece para documentos con documentOrderByDocument explícito; los demás se ordenan de forma estable por ID sin afirmar cronología.",
      "No se crean relaciones temporales o causales entre documentos; los enlaces actuales deben permanecer dentro del documento de su reporte.",
      "Los IDs de personaje se aíslan por documento y revisión: compartir el mismo texto de ID no demuestra identidad entre capítulos.",
      "La identidad entre documentos solo se enlaza mediante dos evidencias exactas y una afirmación explícita; los vínculos ambiguos no se convierten en identidad confirmada ni fusionan registros.",
      "No se fusionan revisiones alternativas del mismo documento dentro de una sola compilación.", "Los documentos sin eventos permanecen en el inventario, sin inferir que carezcan de contenido narrativo.",
      "La evidencia de cada evento, enlace e impacto se verifica contra el snapshot exacto inventariado.", "El resultado es una consolidación estructural y requiere revisión humana; no acredita comprensión validada en 30 idiomas."])});
}
