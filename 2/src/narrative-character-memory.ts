import { validateNarrativeSupervisionRecord, type NarrativeSupervisionRecord } from "./narrative-supervision.js";
export type NarrativeCharacterMentionKind = "name" | "pronoun" | "description";
export type NarrativeCharacterResolution = "supported" | "candidate" | "ambiguous";
export interface NarrativeCharacterMentionInput {
 readonly mentionId:string; readonly documentId:string; readonly revision:number;
 readonly start:number; readonly end:number; readonly excerpt:string;
 readonly kind:NarrativeCharacterMentionKind; readonly resolution:NarrativeCharacterResolution;
 readonly characterId:string|null; readonly antecedentMentionId:string|null;
}
export interface NarrativeCharacterMemoryEntry {
 readonly characterId:string; readonly mentions:readonly NarrativeCharacterMentionInput[];
 readonly supportedMentionCount:number; readonly candidateMentionCount:number;
 readonly documentIds:readonly string[];
}
export interface NarrativeCharacterMemory {
 readonly storyId:string; readonly mentionCount:number; readonly resolvedCharacterCount:number;
 readonly unresolvedMentionCount:number; readonly characters:readonly NarrativeCharacterMemoryEntry[];
 readonly unresolvedMentions:readonly NarrativeCharacterMentionInput[];
 readonly limitation:"annotated-identity-ledger-not-automatic-coreference";
}
function requireText(value:unknown,label:string,max=512):string {
 if(typeof value!=="string"||value.length===0||value!==value.trim()||value.length>max)
  throw new TypeError(label+" debe ser texto no vacío, recortado y acotado.");
 return value;
}
/** Validates and groups explicit identity hypotheses; it does not resolve coreference. */
export function buildNarrativeCharacterMemory(recordValue:unknown, mentionValues:readonly NarrativeCharacterMentionInput[]):NarrativeCharacterMemory {
 const record:NarrativeSupervisionRecord=validateNarrativeSupervisionRecord(recordValue);
 if(!Array.isArray(mentionValues)||mentionValues.length>100_000) throw new RangeError("mentions debe contener como máximo 100000 elementos.");
 const documents=new Map(record.documents.map((document,order)=>[document.documentId,{document,order}]));
 const mentionById=new Map<string,NarrativeCharacterMentionInput>();
 const ordered:{mention:NarrativeCharacterMentionInput;documentOrder:number}[]=[];
 for(let index=0;index<mentionValues.length;index+=1) {
  const raw=mentionValues[index];
  if(!raw||typeof raw!=="object") throw new TypeError("Mención inválida en posición "+index+".");
  const mentionId=requireText(raw.mentionId,"mentionId");
  if(mentionById.has(mentionId)) throw new TypeError("mentionId duplicado: "+mentionId);
  const location=documents.get(raw.documentId);
  if(!location||raw.revision!==location.document.revision||!Number.isSafeInteger(raw.start)||
   !Number.isSafeInteger(raw.end)||raw.start<0||raw.end<=raw.start||raw.end>location.document.text.length||
   typeof raw.excerpt!=="string"||location.document.text.slice(raw.start,raw.end)!==raw.excerpt)
   throw new TypeError("Mención sin documento, revisión, offsets o extracto exactos: "+mentionId);
  if(!["name","pronoun","description"].includes(raw.kind)||!["supported","candidate","ambiguous"].includes(raw.resolution))
   throw new TypeError("Tipo o estado de resolución inválido: "+mentionId);
  if(raw.resolution==="ambiguous"&&raw.characterId!==null) throw new TypeError("Una mención ambigua no puede fijar characterId: "+mentionId);
  if(raw.resolution==="ambiguous"&&raw.antecedentMentionId!==null)
   throw new TypeError("Una mención ambigua no puede fijar un antecedente: "+mentionId);
  if(raw.resolution!=="ambiguous") requireText(raw.characterId,"characterId");
  // An unresolved ambiguous pronoun must remain unlinked; only supported or
  // candidate pronouns need an explicit proposed antecedent.
  if(raw.kind==="pronoun"&&raw.resolution!=="ambiguous"&&raw.antecedentMentionId===null)
   throw new TypeError("Un pronombre resuelto debe declarar su antecedente propuesto: "+mentionId);
  if(raw.antecedentMentionId!==null) requireText(raw.antecedentMentionId,"antecedentMentionId");
  const mention=Object.freeze({...raw}); mentionById.set(mentionId,mention); ordered.push({mention,documentOrder:location.order});
 }
 // Canonicalize independently of caller array order: document order then source offsets.
 ordered.sort((left,right)=>left.documentOrder-right.documentOrder||
  left.mention.start-right.mention.start||left.mention.end-right.mention.end||
  left.mention.mentionId.localeCompare(right.mention.mentionId));
 const position=new Map(ordered.map((item,index)=>[item.mention.mentionId,index]));
 for(const {mention} of ordered) {
  if(mention.antecedentMentionId===null) continue;
  const antecedent=mentionById.get(mention.antecedentMentionId), current=position.get(mention.mentionId)!;
  const prior=position.get(mention.antecedentMentionId);
  const antecedentLocation=antecedent?documents.get(antecedent.documentId):undefined;
  const currentLocation=documents.get(mention.documentId);
  const precedes=antecedent&&antecedentLocation&&currentLocation&&
   (antecedentLocation.order<currentLocation.order||
    (antecedent.documentId===mention.documentId&&antecedent.start<mention.start));
  if(!antecedent||prior===undefined||prior>=current||!precedes)
   throw new TypeError("El antecedente debe existir y preceder a la mención: "+mention.mentionId);
  if(mention.characterId!==null&&antecedent.characterId!==null&&mention.characterId!==antecedent.characterId)
   throw new TypeError("El antecedente propuesto pertenece a otro characterId: "+mention.mentionId);
 }
 const groups=new Map<string,NarrativeCharacterMentionInput[]>(), unresolved:NarrativeCharacterMentionInput[]=[];
 for(const {mention} of ordered) {
  if(mention.characterId===null) { unresolved.push(mention); continue; }
  const group=groups.get(mention.characterId); if(group) group.push(mention); else groups.set(mention.characterId,[mention]);
 }
 const characters=[...groups.entries()].map(([characterId,mentions])=>Object.freeze({
  characterId,mentions:Object.freeze(mentions),
  supportedMentionCount:mentions.filter(m=>m.resolution==="supported").length,
  candidateMentionCount:mentions.filter(m=>m.resolution==="candidate").length,
  documentIds:Object.freeze([...new Set(mentions.map(m=>m.documentId))])
 }));
 return Object.freeze({storyId:record.storyId,mentionCount:ordered.length,resolvedCharacterCount:characters.length,
  unresolvedMentionCount:unresolved.length,characters:Object.freeze(characters),unresolvedMentions:Object.freeze(unresolved),
  limitation:"annotated-identity-ledger-not-automatic-coreference"});
}
