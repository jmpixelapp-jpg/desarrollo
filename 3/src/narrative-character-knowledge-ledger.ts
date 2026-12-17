/** COMPRENSIÓN-30: append-only, evidence-grounded character knowledge memory. */
export type NarrativeKnowledgeStance = "knows" | "believes" | "suspects" | "rejects";
export type NarrativeKnowledgeChannel = "witnessed" | "told" | "read" | "inferred";
export interface NarrativeKnowledgeRecord {
  readonly id:string; readonly workId:string; readonly characterId:string;
  readonly propositionId:string; readonly proposition:string; readonly stance:NarrativeKnowledgeStance;
  readonly acquiredAtSequenceIndex:number; readonly evidenceSequenceIndex:number; readonly evidenceId:string;
  readonly channel:NarrativeKnowledgeChannel; readonly sourceCharacterId?:string; readonly confidence:number;
}
export interface NarrativeKnowledgeConflict {
  readonly workId:string; readonly characterId:string; readonly propositionId:string; readonly proposition:string;
  readonly earlier:NarrativeKnowledgeRecord; readonly later:NarrativeKnowledgeRecord;
  readonly status:"unresolved-opposing-attributions";
}
export interface NarrativeKnowledgeOpposition {
  readonly workId:string; readonly characterId:string; readonly propositionId:string; readonly proposition:string;
  readonly earlier:NarrativeKnowledgeRecord; readonly later:NarrativeKnowledgeRecord;
  readonly status:"historical-opposition";
}
const STANCES=new Set<NarrativeKnowledgeStance>(["knows","believes","suspects","rejects"]);
const CHANNELS=new Set<NarrativeKnowledgeChannel>(["witnessed","told","read","inferred"]);
const NEGATIVE=new Set<NarrativeKnowledgeStance>(["rejects"]);
function canonical(value:unknown,field:string):asserts value is string {
  if(typeof value!=="string"||!value.length||value.trim()!==value)throw new TypeError(field+" debe ser una cadena canónica no vacía.");
}
function index(value:unknown,field:string):asserts value is number {
  if(!Number.isSafeInteger(value)||(value as number)<0)throw new TypeError(field+" debe ser un índice narrativo entero no negativo.");
}
/** Immutable ledger: later corrections never erase earlier beliefs or evidence. */
export class NarrativeCharacterKnowledgeLedger {
  readonly #records:readonly NarrativeKnowledgeRecord[];
  constructor(records:readonly NarrativeKnowledgeRecord[]=[]){
    if(!Array.isArray(records))throw new TypeError("Los registros de conocimiento deben ser una lista.");
    const ids=new Set<string>(), propositions=new Map<string,string>(), copy:NarrativeKnowledgeRecord[]=[];
    for(const r of records){
      this.#validate(r);
      if(ids.has(r.id))throw new TypeError("ID de conocimiento duplicado: "+r.id);
      ids.add(r.id);
      const key=r.workId+"\u0000"+r.propositionId, known=propositions.get(key);
      if(known!==undefined&&known!==r.proposition)throw new TypeError("Un propositionId no puede identificar proposiciones distintas.");
      propositions.set(key,r.proposition); copy.push(Object.freeze({...r}));
    }
    copy.sort((a,b)=>a.acquiredAtSequenceIndex-b.acquiredAtSequenceIndex||
      a.evidenceSequenceIndex-b.evidenceSequenceIndex||a.id.localeCompare(b.id));
    this.#records=Object.freeze(copy);
  }
  #validate(r:NarrativeKnowledgeRecord):void{
    if(!r||typeof r!=="object")throw new TypeError("Registro de conocimiento inválido.");
    for(const [v,n] of [[r.id,"id"],[r.workId,"workId"],[r.characterId,"characterId"],
      [r.propositionId,"propositionId"],[r.proposition,"proposition"],[r.evidenceId,"evidenceId"]] as const)canonical(v,n);
    if(!STANCES.has(r.stance))throw new TypeError("Postura epistémica no admitida.");
    if(!CHANNELS.has(r.channel))throw new TypeError("Canal de adquisición no admitido.");
    index(r.acquiredAtSequenceIndex,"acquiredAtSequenceIndex"); index(r.evidenceSequenceIndex,"evidenceSequenceIndex");
    if(r.evidenceSequenceIndex>r.acquiredAtSequenceIndex)throw new TypeError("Fuga temporal: un personaje no puede adquirir evidencia antes de que ocurra.");
    if(!Number.isFinite(r.confidence)||r.confidence<0||r.confidence>1)throw new TypeError("La confianza debe estar entre 0 y 1.");
    if(r.channel==="told")canonical(r.sourceCharacterId,"sourceCharacterId");
    else if(r.sourceCharacterId!==undefined)canonical(r.sourceCharacterId,"sourceCharacterId");
  }
  get size():number{return this.#records.length;}
  all():readonly NarrativeKnowledgeRecord[]{return this.#records;}
  append(record:NarrativeKnowledgeRecord):NarrativeCharacterKnowledgeLedger{return new NarrativeCharacterKnowledgeLedger([...this.#records,record]);}
  knowledgeAt(workId:string,characterId:string,sequenceIndex:number):readonly NarrativeKnowledgeRecord[]{
    canonical(workId,"workId");canonical(characterId,"characterId");index(sequenceIndex,"sequenceIndex");
    return Object.freeze(this.#records.filter(r=>r.workId===workId&&r.characterId===characterId&&r.acquiredAtSequenceIndex<=sequenceIndex));
  }
  /**
   * Returns the latest acquired attribution for each proposition at a narrative cut.
   * Same-sequence competing attributions are all retained; history remains available via knowledgeAt().
   */
  stateAt(workId:string,characterId:string,sequenceIndex:number):readonly NarrativeKnowledgeRecord[]{
    const history=this.knowledgeAt(workId,characterId,sequenceIndex);
    const latest=new Map<string,number>();
    for(const r of history){const previous=latest.get(r.propositionId);if(previous===undefined||r.acquiredAtSequenceIndex>previous)latest.set(r.propositionId,r.acquiredAtSequenceIndex);}
    return Object.freeze(history.filter(r=>r.acquiredAtSequenceIndex===latest.get(r.propositionId))
      .slice().sort((a,b)=>a.propositionId.localeCompare(b.propositionId)||a.id.localeCompare(b.id)));
  }
  /** Current unresolved conflicts use only each proposition's latest acquired state. */
  conflictsAt(workId:string,sequenceIndex:number):readonly NarrativeKnowledgeConflict[]{
    canonical(workId,"workId");index(sequenceIndex,"sequenceIndex");
    const groups=new Map<string,NarrativeKnowledgeRecord[]>();
    for(const r of this.#records)if(r.workId===workId&&r.acquiredAtSequenceIndex<=sequenceIndex){
      const key=r.characterId+"\\u0000"+r.propositionId,group=groups.get(key)??[];group.push(r);groups.set(key,group);
    }
    const out:NarrativeKnowledgeConflict[]=[];
    for(const group of groups.values()){
      const latestIndex=Math.max(...group.map(r=>r.acquiredAtSequenceIndex));
      const current=group.filter(r=>r.acquiredAtSequenceIndex===latestIndex)
        .sort((a,b)=>a.evidenceSequenceIndex-b.evidenceSequenceIndex||a.id.localeCompare(b.id));
      for(let i=0;i<current.length;i++)for(let j=i+1;j<current.length;j++){
        const earlier=current[i]!,later=current[j]!;
        if(NEGATIVE.has(earlier.stance)!==NEGATIVE.has(later.stance))out.push(Object.freeze({
          workId,characterId:earlier.characterId,propositionId:earlier.propositionId,proposition:earlier.proposition,
          earlier,later,status:"unresolved-opposing-attributions"
        }));
      }
    }
    return Object.freeze(out);
  }
  /** Full opposition history remains queryable after a character revises a belief. */
  oppositionHistoryAt(workId:string,sequenceIndex:number):readonly NarrativeKnowledgeOpposition[]{
    canonical(workId,"workId");index(sequenceIndex,"sequenceIndex");
    const groups=new Map<string,NarrativeKnowledgeRecord[]>();
    for(const r of this.#records)if(r.workId===workId&&r.acquiredAtSequenceIndex<=sequenceIndex){
      const key=r.characterId+"\\u0000"+r.propositionId,group=groups.get(key)??[];group.push(r);groups.set(key,group);
    }
    const out:NarrativeKnowledgeOpposition[]=[];
    for(const group of groups.values()){
      const ordered=[...group].sort((a,b)=>a.acquiredAtSequenceIndex-b.acquiredAtSequenceIndex||
        a.evidenceSequenceIndex-b.evidenceSequenceIndex||a.id.localeCompare(b.id));
      for(let i=0;i<ordered.length;i++)for(let j=i+1;j<ordered.length;j++){
        const earlier=ordered[i]!,later=ordered[j]!;
        if(NEGATIVE.has(earlier.stance)!==NEGATIVE.has(later.stance))out.push(Object.freeze({
          workId,characterId:earlier.characterId,propositionId:earlier.propositionId,proposition:earlier.proposition,
          earlier,later,status:"historical-opposition"
        }));
      }
    }
    return Object.freeze(out);
  }
}
