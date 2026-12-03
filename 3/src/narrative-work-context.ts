import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeStorylineContextReport } from "./narrative-storyline-context.js";

export const NARRATIVE_WORK_CONTEXT_VERSION = "0.1.0" as const;
export interface NarrativeWorkDocumentRecord {
  readonly documentId: string;
  readonly revision: number;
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
  readonly identityStatus: "not-cross-document-verified";
}
export interface NarrativeWorkContextReport {
  readonly version: typeof NARRATIVE_WORK_CONTEXT_VERSION;
  readonly projectId: string;
  readonly documents: readonly NarrativeWorkDocumentRecord[];
  readonly events: NarrativeStorylineContextReport["events"];
  readonly temporalEdges: NarrativeStorylineContextReport["temporalEdges"];
  readonly causalEdges: NarrativeStorylineContextReport["causalEdges"];
  readonly characterImpacts: NarrativeStorylineContextReport["characterImpacts"];
  readonly characters: readonly NarrativeWorkCharacterRecord[];
  readonly counts: Readonly<{documents:number; events:number; temporalEdges:number; causalEdges:number; correlationEdges:number; characterImpacts:number; characters:number}>;
  readonly limitations: readonly string[];
}
function validId(value: unknown, field: string): asserts value is string {
  if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256) throw new TypeError(field+" debe ser un ID canónico.");
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, field: string): void {
  if(!e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||e.revision!==snapshot.revision||
    !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
    e.end>snapshot.text.length||snapshot.text.slice(e.start,e.end)!==e.excerpt) {
    throw new RangeError(field+" no coincide exactamente con el snapshot inventariado.");
  }
}
/**
 * Integra informes por documento dentro de una obra. No ordena capítulos ni
 * fusiona identidades entre documentos: esas relaciones requieren evidencia y
 * una anotación explícita que este contrato todavía no recibe.
 */
export function buildNarrativeWorkContext(input: {
  readonly snapshots: readonly DocumentSnapshot[];
  readonly reports: readonly NarrativeStorylineContextReport[];
}): NarrativeWorkContextReport {
  if(!input||!Array.isArray(input.snapshots)||!Array.isArray(input.reports)) throw new TypeError("Se requieren snapshots y reportes por documento.");
  if(input.snapshots.length===0||input.snapshots.length>10000) throw new RangeError("snapshots debe contener entre 1 y 10.000 documentos.");
  if(input.reports.length>10000) throw new RangeError("reports supera 10.000 elementos.");
  const projectId=input.snapshots[0]!.projectId; validId(projectId,"projectId");
  const snapshots=new Map<string,DocumentSnapshot>();
  for(const snapshot of input.snapshots){
    if(!snapshot||snapshot.projectId!==projectId) throw new RangeError("Todos los snapshots deben pertenecer al mismo proyecto.");
    validId(snapshot.documentId,"documentId");
    if(!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||typeof snapshot.text!=="string") throw new TypeError("Snapshot documental inválido.");
    if(snapshots.has(snapshot.documentId)) throw new RangeError("documentId duplicado: se requiere una sola revisión por documento en esta compilación.");
    snapshots.set(snapshot.documentId,snapshot);
  }
  const reportDocuments=new Set<string>();
  const eventIds=new Set<string>(), temporalIds=new Set<string>(), causalIds=new Set<string>(), impactIds=new Set<string>();
  const eventById=new Map<string, NarrativeStorylineContextReport["events"][number]>();
  const events: NarrativeStorylineContextReport["events"][number][]=[];
  const temporalEdges: NarrativeStorylineContextReport["temporalEdges"][number][]=[];
  const causalEdges: NarrativeStorylineContextReport["causalEdges"][number][]=[];
  const impacts: NarrativeStorylineContextReport["characterImpacts"][number][]=[];
  const impactById=new Map<string,NarrativeStorylineContextReport["characterImpacts"][number]>();
  const impactDocumentById=new Map<string,string>();
  const characters: NarrativeWorkCharacterRecord[]=[];
  const scopedCharacterIds=new Set<string>();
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
    const ids:string[]=[]; const reportEventById=new Map<string, NarrativeStorylineContextReport["events"][number]>(); const reportImpactIds=new Set<string>();
    const reportTemporalById=new Map<string, NarrativeStorylineContextReport["temporalEdges"][number]>();
    const reportCausalById=new Map<string, NarrativeStorylineContextReport["causalEdges"][number]>();
    const reportImpactById=new Map<string, NarrativeStorylineContextReport["characterImpacts"][number]>();
    for(const event of report.events){
      validId(event.eventId,"eventId");
      if(eventIds.has(event.eventId)) throw new RangeError("eventId repetido entre documentos; use IDs globales únicos.");
      if(!Array.isArray(event.cooccurringEntityIds))throw new TypeError("cooccurringEntityIds debe ser una lista.");
      const cooccurringIds=new Set<string>();for(const characterId of event.cooccurringEntityIds){validId(characterId,"cooccurringEntityId");if(cooccurringIds.has(characterId))throw new RangeError("Un evento contiene personajes coocurrentes duplicados.");cooccurringIds.add(characterId);}
      eventIds.add(event.eventId); validateEvidence(event.evidence,snapshot,"event evidence"); ids.push(event.eventId); reportEventById.set(event.eventId,event); events.push(event); eventById.set(event.eventId,event);
    }
    documentEventIds.set(documentId,ids);
    for(const edge of report.temporalEdges){
      validId(edge.relationId,"relationId");
      if(temporalIds.has(edge.relationId)) throw new RangeError("relationId temporal duplicado entre documentos.");
      temporalIds.add(edge.relationId); reportTemporalById.set(edge.relationId,edge);
      const from=eventById.get(edge.fromEventId),to=eventById.get(edge.toEventId);
      if(!from||!to) throw new RangeError("Una relación temporal cruza documentos o apunta a un evento no inventariado; no se acepta como continuidad confirmada.");
      if(from.evidence.documentId!==documentId||to.evidence.documentId!==documentId) throw new RangeError("La relación temporal excede el ámbito documental de su reporte.");
      validateEvidence(edge.evidence,snapshot,"temporal evidence"); temporalEdges.push(edge);
    }
    for(const edge of report.causalEdges){
      validId(edge.linkId,"linkId");
      if(causalIds.has(edge.linkId)) throw new RangeError("linkId causal duplicado entre documentos.");
      causalIds.add(edge.linkId); reportCausalById.set(edge.linkId,edge);
      const cause=eventById.get(edge.causeEventId),effect=eventById.get(edge.effectEventId);
      if(!cause||!effect||cause.evidence.documentId!==documentId||effect.evidence.documentId!==documentId) throw new RangeError("Vínculo causal fuera del documento auditado.");
      validateEvidence(edge.evidence,snapshot,"causal evidence"); causalEdges.push(edge);
    }
    for(const impact of report.characterImpacts){
      validId(impact.impactId,"impactId");validId(impact.sourceCharacterId,"sourceCharacterId");validId(impact.targetCharacterId,"targetCharacterId");
      if(!Array.isArray(impact.parentImpactIds)||impact.parentImpactIds.length>100)throw new RangeError("parentImpactIds debe contener hasta 100 IDs.");
      const parentIds=new Set<string>();
      for(const parentId of impact.parentImpactIds){
        validId(parentId,"parentImpactId");
        if(parentId===impact.impactId||parentIds.has(parentId))throw new RangeError("parentImpactIds contiene autorreferencia o duplicados.");
        parentIds.add(parentId);
      }
      if(impactIds.has(impact.impactId)) throw new RangeError("impactId duplicado entre documentos.");
      impactIds.add(impact.impactId); reportImpactIds.add(impact.impactId); reportImpactById.set(impact.impactId,impact);
      impactById.set(impact.impactId,impact);impactDocumentById.set(impact.impactId,documentId);
      const event=eventById.get(impact.eventId);
      if(!event||event.evidence.documentId!==documentId) throw new RangeError("Impacto fuera del documento auditado.");
      validateEvidence(impact.evidence,snapshot,"impact evidence"); impacts.push(impact);
    }
    const reportCharacterIds=new Set<string>();
    const reportCharacterById=new Map<string,NarrativeStorylineContextReport["characters"][number]>();
    for(const character of report.characters){
      if(!character||typeof character!=="object")throw new TypeError("Registro de personaje inválido.");
      validId(character.characterId,"characterId");
      if(reportCharacterIds.has(character.characterId))throw new RangeError("characterId duplicado dentro del reporte documental.");
      reportCharacterIds.add(character.characterId);reportCharacterById.set(character.characterId,character);
      if(!Array.isArray(character.cooccurringEventIds)||!Array.isArray(character.sourceImpactIds)||!Array.isArray(character.targetImpactIds))throw new TypeError("Los índices de personaje deben ser listas.");
      for(const [field,values] of [["cooccurringEventIds",character.cooccurringEventIds],["sourceImpactIds",character.sourceImpactIds],["targetImpactIds",character.targetImpactIds]] as const){
        const unique=new Set<string>();
        for(const value of values){validId(value,field);if(unique.has(value))throw new RangeError(field+" contiene referencias duplicadas.");unique.add(value);}
      }
      for(const id of character.cooccurringEventIds){const event=reportEventById.get(id);if(!event)throw new RangeError("El índice de personaje referencia un evento ajeno al documento.");if(!event.cooccurringEntityIds.includes(character.characterId))throw new RangeError("El evento no incluye al personaje declarado como coocurrente.");}
      for(const id of character.sourceImpactIds){const impact=reportImpactById.get(id);if(!impact)throw new RangeError("El índice de personaje referencia un impacto fuente inexistente.");if(impact.sourceCharacterId!==character.characterId)throw new RangeError("El impacto fuente no pertenece al personaje indexado.");}
      for(const id of character.targetImpactIds){const impact=reportImpactById.get(id);if(!impact)throw new RangeError("El índice de personaje referencia un impacto destino inexistente.");if(impact.targetCharacterId!==character.characterId)throw new RangeError("El impacto destino no pertenece al personaje indexado.");}
      const scopedCharacterId=documentId+"@"+snapshot.revision+"::"+character.characterId;
      if(scopedCharacterIds.has(scopedCharacterId))throw new RangeError("scopedCharacterId compuesto duplicado; los IDs de documento/personaje colisionan con el separador reservado.");
      scopedCharacterIds.add(scopedCharacterId);
      characters.push(Object.freeze({scopedCharacterId,sourceCharacterId:character.characterId,documentId,revision:snapshot.revision,
        cooccurringEventIds:Object.freeze([...character.cooccurringEventIds]),sourceImpactIds:Object.freeze([...character.sourceImpactIds]),
        targetImpactIds:Object.freeze([...character.targetImpactIds]),identityStatus:"not-cross-document-verified" as const}));
    }
    for(const event of report.events){
      for(const characterId of event.cooccurringEntityIds){
        const character=reportCharacterById.get(characterId);
        if(!character)throw new RangeError("El evento referencia un personaje ausente del índice de personajes.");
        if(!character.cooccurringEventIds.includes(event.eventId))throw new RangeError("El índice del personaje no devuelve el evento que lo declara coocurrente.");
      }
    }
    for(const event of report.events){
      const indexes=[
        ["incomingTemporalRelationIds",event.incomingTemporalRelationIds,"incoming-temporal"],
        ["outgoingTemporalRelationIds",event.outgoingTemporalRelationIds,"outgoing-temporal"],
        ["incomingCausalLinkIds",event.incomingCausalLinkIds,"incoming-causal"],
        ["outgoingCausalLinkIds",event.outgoingCausalLinkIds,"outgoing-causal"],
        ["impactIds",event.impactIds,"impact"]
      ] as const;
      for(const [field,values,kind] of indexes){
        if(!Array.isArray(values))throw new TypeError(field+" debe ser una lista.");
        const unique=new Set<string>();
        for(const id of values){
          validId(id,field);
          if(unique.has(id))throw new RangeError(field+" contiene referencias duplicadas.");
          unique.add(id);
          if(kind==="incoming-temporal"){const edge=reportTemporalById.get(id);if(!edge||edge.toEventId!==event.eventId)throw new RangeError("El índice temporal entrante no coincide con las aristas del evento.");}
          else if(kind==="outgoing-temporal"){const edge=reportTemporalById.get(id);if(!edge||edge.fromEventId!==event.eventId)throw new RangeError("El índice temporal saliente no coincide con las aristas del evento.");}
          else if(kind==="incoming-causal"){const edge=reportCausalById.get(id);if(!edge||edge.effectEventId!==event.eventId)throw new RangeError("El índice causal entrante no coincide con las aristas del evento.");}
          else if(kind==="outgoing-causal"){const edge=reportCausalById.get(id);if(!edge||edge.causeEventId!==event.eventId)throw new RangeError("El índice causal saliente no coincide con las aristas del evento.");}
          else {const impact=reportImpactById.get(id);if(!impact||impact.eventId!==event.eventId)throw new RangeError("El índice de impactos del evento no coincide con sus impactos.");}
        }
      }
    }
    for(const edge of report.temporalEdges){
      const from=reportEventById.get(edge.fromEventId),to=reportEventById.get(edge.toEventId);
      if(!from?.outgoingTemporalRelationIds.includes(edge.relationId)||!to?.incomingTemporalRelationIds.includes(edge.relationId))throw new RangeError("La arista temporal no figura en los índices de entrada y salida de sus eventos.");
    }
    for(const edge of report.causalEdges){
      const cause=reportEventById.get(edge.causeEventId),effect=reportEventById.get(edge.effectEventId);
      if(!cause?.outgoingCausalLinkIds.includes(edge.linkId)||!effect?.incomingCausalLinkIds.includes(edge.linkId))throw new RangeError("La arista causal no figura en los índices de entrada y salida de sus eventos.");
    }
    for(const impact of report.characterImpacts){
      const source=reportCharacterById.get(impact.sourceCharacterId),target=reportCharacterById.get(impact.targetCharacterId),event=reportEventById.get(impact.eventId);
      if(!source||!target)throw new RangeError("Un impacto referencia un personaje ausente del índice documental.");
      if(!source.sourceImpactIds.includes(impact.impactId))throw new RangeError("El impacto no figura en el índice fuente de su personaje.");
      if(!target.targetImpactIds.includes(impact.impactId))throw new RangeError("El impacto no figura en el índice destino de su personaje.");
      if(!event?.impactIds.includes(impact.impactId))throw new RangeError("El impacto no figura en el índice de impactos de su evento.");
    }
  }
  for(const id of reportDocuments) if(!snapshots.has(id)) throw new RangeError("Documento de reporte no inventariado.");
  for(const impact of impacts){
    const documentId=impactDocumentById.get(impact.impactId)!;
    for(const parentId of impact.parentImpactIds){
      const parent=impactById.get(parentId);
      if(!parent)throw new RangeError("parentImpactId referencia un impacto no inventariado.");
      if(impactDocumentById.get(parentId)!==documentId)throw new RangeError("parentImpactId cruza documentos; la continuidad entre capítulos requiere una identidad y un enlace interdocumental revisados explícitamente.");
      if(parent.targetCharacterId!==impact.sourceCharacterId)throw new RangeError("parentImpactId no termina en el personaje fuente del impacto derivado.");
    }
  }
  const documents=[...snapshots.values()].map(snapshot=>Object.freeze({documentId:snapshot.documentId,revision:snapshot.revision,
    language:snapshot.language,...(snapshot.title!==undefined?{title:snapshot.title}:{}),eventIds:Object.freeze([...(documentEventIds.get(snapshot.documentId)??[])])}))
    .sort((a,b)=>a.documentId.localeCompare(b.documentId));
  events.sort((a,b)=>a.evidence.documentId.localeCompare(b.evidence.documentId)||a.evidence.start-b.evidence.start||a.eventId.localeCompare(b.eventId));
  temporalEdges.sort((a,b)=>a.relationId.localeCompare(b.relationId));
  causalEdges.sort((a,b)=>a.linkId.localeCompare(b.linkId));
  impacts.sort((a,b)=>a.impactId.localeCompare(b.impactId));
  characters.sort((a,b)=>a.scopedCharacterId.localeCompare(b.scopedCharacterId));
  return Object.freeze({version:NARRATIVE_WORK_CONTEXT_VERSION,projectId,documents:Object.freeze(documents),events:Object.freeze(events),
    temporalEdges:Object.freeze(temporalEdges),causalEdges:Object.freeze(causalEdges),characterImpacts:Object.freeze(impacts),
    characters:Object.freeze(characters),counts:Object.freeze({documents:documents.length,events:events.length,temporalEdges:temporalEdges.length,
      causalEdges:causalEdges.filter(e=>e.relation!=="correlates-with").length,correlationEdges:causalEdges.filter(e=>e.relation==="correlates-with").length,
      characterImpacts:impacts.length,characters:characters.length}),
    limitations:Object.freeze(["La obra se compila desde informes independientes por documento y revisión.", "No se deduce orden de capítulos a partir del orden de entrada ni del ID documental.",
      "No se crean relaciones temporales o causales entre documentos; los enlaces actuales deben permanecer dentro del documento de su reporte.",
      "Los IDs de personaje se aíslan por documento y revisión: compartir el mismo texto de ID no demuestra identidad entre capítulos.",
      "No se fusionan revisiones alternativas del mismo documento dentro de una sola compilación.", "Los documentos sin eventos permanecen en el inventario, sin inferir que carezcan de contenido narrativo.",
      "La evidencia de cada evento, enlace e impacto se verifica contra el snapshot exacto inventariado.", "El resultado es una consolidación estructural y requiere revisión humana; no acredita comprensión validada en 30 idiomas."])});
}
