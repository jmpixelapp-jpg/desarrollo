import test from "node:test";
import assert from "node:assert/strict";
import {interpretMultilingualText} from "../dist/multilingual-text-interpreter.js";
const snap=(text,language="es")=>({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"});
test("interprets simple Spanish preverbal negation in a complete sentence",()=>{
 const text="Ana no viene.";const r=interpretMultilingualText(snap(text));
 assert.equal(r.findings.length,1);const f=r.findings[0];
 assert.equal(f.status,"supported");assert.equal(f.polarity,"negative");assert.equal(f.ruleId,"NEGATION_PREVERBAL_NO_V1");
 assert.equal(f.negationEvidence.excerpt,"no");assert.equal(f.predicateEvidence.excerpt,"viene");
 assert.equal(text.slice(f.sentenceEvidence.start,f.sentenceEvidence.end),"Ana no viene");
});
test("interprets Portuguese não before a listed finite verb",()=>{
 const r=interpretMultilingualText(snap("João não chegou ontem.","pt"));
 assert.equal(r.findings[0].status,"supported");assert.equal(r.findings[0].predicateEvidence.excerpt,"chegou");
});
test("preserves independent sentence evidence and offsets in multi-sentence text",()=>{
 const text="Ana viene. Pedro no llega. Marta no trabaja.";const r=interpretMultilingualText(snap(text));
 assert.equal(r.findings.length,2);assert.equal(r.findings[0].sentenceEvidence.excerpt,"Pedro no llega");
 assert.equal(r.findings[1].sentenceEvidence.excerpt,"Marta no trabaja");
 assert.equal(text.slice(r.findings[1].negationEvidence.start,r.findings[1].negationEvidence.end),"no");
});
test("does not mistake a sentence-initial discourse response for propositional negation",()=>{
 const r=interpretMultilingualText(snap("No, Ana viene."));
 assert.equal(r.findings[0].status,"ambiguous");assert.equal(r.findings[0].polarity,"unresolved");
});
test("does not promote a negative cue without an immediately following listed verb",()=>{
 const r=interpretMultilingualText(snap("Ana no siempre viene."));
 assert.equal(r.findings[0].status,"insufficient-evidence");assert.equal(r.findings[0].polarity,"unresolved");
});
test("does not infer negation from a positive sentence",()=>{
 const r=interpretMultilingualText(snap("Ana viene."));
 assert.equal(r.findings.length,0);assert.equal(r.counts.negative,0);
});
test("rejects unsupported languages rather than claiming multilingual coverage",()=>{
 assert.throws(()=>interpretMultilingualText(snap("Ana no viene.","zh")),/admite candidatos.*francesa/u);
});
test("recognizes French discontinuous ne...pas negation with exact source evidence",()=>{
 const text="Ana ne vient pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 const f=r.findings[0];
 assert.equal(f.status,"supported");
 assert.equal(f.polarity,"negative");
 assert.equal(f.ruleId,"FRENCH_DISCONTINUOUS_NE_PAS_NEGATION_V1");
 assert.equal(f.negationEvidence.excerpt,"ne");
 assert.equal(f.predicateEvidence.excerpt,"vient");
 assert.equal(text.slice(f.predicateEvidence.start,f.predicateEvidence.end),"vient");
});
test("does not join French ne and pas across a sentence boundary",()=>{
 const text="Elle ne vient. Pas demain.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"insufficient-evidence");
 assert.equal(r.findings[0].polarity,"unresolved");
 assert.equal(r.findings[0].predicateEvidence,undefined);
});
test("abstains on French ne...pas with an intervening object clitic",()=>{
 const text="Elle ne le voit pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"insufficient-evidence");
 assert.equal(r.findings[0].polarity,"unresolved");
 assert.equal(r.findings[0].ruleId,"NEGATION_CUE_WITHOUT_VERIFIED_PREDICATE");
 assert.equal(r.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="voit"),true);
});

test("abstains on French ne...pas when an adverb separates the verb from pas",()=>{
 const text="Elle ne parle souvent pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"insufficient-evidence");
 assert.equal(r.findings[0].polarity,"unresolved");
 assert.equal(r.findings[0].predicateEvidence,undefined);
});

test("emits a conservative French proposition candidate without inventing participant roles",()=>{
 const r=interpretMultilingualText(snap("Ana vient.","fr"));
 assert.equal(r.predicateCandidates.length,1);
 assert.equal(r.predicateCandidates[0].predicateEvidence.excerpt,"vient");
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].status,"candidate");
 assert.deepEqual(r.propositionCandidates[0].unresolvedRoles,["subject","agent","patient","object"]);
});

test("recognizes elided French n'...pas negation and includes the apostrophe in evidence",()=>{
 const text="Ana n'arrive pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 const f=r.findings[0];
 assert.equal(f.status,"supported");
 assert.equal(f.ruleId,"FRENCH_DISCONTINUOUS_NE_PAS_NEGATION_V1");
 assert.equal(f.negationEvidence.excerpt,"n'");
 assert.equal(f.predicateEvidence.excerpt,"arrive");
 assert.equal(text.slice(f.negationEvidence.start,f.negationEvidence.end),"n'");
});

test("recognizes typographic French n’...pas and preserves its UTF-16 evidence span",()=>{
 const text="Ana n’arrive pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].negationEvidence.excerpt,"n’");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"arrive");
 assert.equal(text.slice(r.findings[0].negationEvidence.start,r.findings[0].negationEvidence.end),"n’");
});

test("covers an expanded but explicitly finite French verb inventory in affirmative and ne...pas clauses",()=>{
 const forms=["parle","parlent","aime","aiment","joue","jouent","cherche","cherchent","comprend","comprennent","prend","prennent","répond","répondent","écoute","écoutent","finit","finissent","choisit","choisissent"];
 for(const verb of forms){
  const positive=interpretMultilingualText(snap("Elle "+verb+".","fr"));
  assert.equal(positive.predicateCandidates.length,1,verb);
  assert.equal(positive.predicateCandidates[0].predicateEvidence.excerpt,verb);
  assert.equal(positive.propositionCandidates.length,1,verb);
  const text="Elle ne "+verb+" pas.";
  const negative=interpretMultilingualText(snap(text,"fr"));
  assert.equal(negative.findings.length,1,verb);
  assert.equal(negative.findings[0].status,"supported",verb);
  assert.equal(negative.findings[0].ruleId,"FRENCH_DISCONTINUOUS_NE_PAS_NEGATION_V1",verb);
  assert.equal(negative.findings[0].predicateEvidence.excerpt,verb);
  assert.equal(negative.propositionCandidates[0].polarity,"negative",verb);
  assert.equal(text.slice(negative.findings[0].predicateEvidence.start,negative.findings[0].predicateEvidence.end),verb);
 }
});

test("does not treat French ne without a postverbal pas as ordinary negation",()=>{
 const r=interpretMultilingualText(snap("Ana ne vient.","fr"));
 assert.equal(r.findings[0].status,"insufficient-evidence");
 assert.equal(r.findings[0].polarity,"unresolved");
});

test("rejects malformed document snapshots",()=>{
 assert.throws(()=>interpretMultilingualText({...snap("Ana no viene."),revision:-1}),/inválido/u);
});

test("supports an omitted grammatical subject without inventing an agent",()=>{
 const r=interpretMultilingualText(snap("No viene."));
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"viene");
 assert.ok(!("agent" in r.findings[0]));
});
test("keeps UTF-16 source offsets exact when a supplementary character precedes the clause",()=>{
 const text="😀 Ana no viene.";const r=interpretMultilingualText(snap(text));const f=r.findings[0];
 assert.equal(text.slice(f.negationEvidence.start,f.negationEvidence.end),"no");
 assert.equal(text.slice(f.predicateEvidence.start,f.predicateEvidence.end),"viene");
});
test("distinguishes a discourse no from a later clause-level negative",()=>{
 const r=interpretMultilingualText(snap("No, Ana no viene."));
 assert.equal(r.findings.length,2);
 assert.equal(r.findings[0].status,"ambiguous");
 assert.equal(r.findings[1].status,"supported");
 assert.equal(r.counts.negative,1);
});
test("interprets a Portuguese sentence with an omitted subject without adding participant roles",()=>{
 const r=interpretMultilingualText(snap("Não chegou.","pt"));
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"chegou");
 assert.ok(!("participants" in r.findings[0]));
});

test("recognizes a Spanish modal auxiliary plus infinitive but leaves its force unresolved",()=>{
 const r=interpretMultilingualText(snap("Ana puede venir mañana."));
 assert.equal(r.modalFindings.length,1);
 const f=r.modalFindings[0];
 assert.equal(f.status,"supported");assert.equal(f.force,"unresolved");
 assert.deepEqual(f.candidateReadings,["possibility","permission"]);
 assert.equal(f.modalityEvidence.excerpt,"puede");assert.equal(f.predicateEvidence.excerpt,"venir");
});
test("recognizes Spanish obligation/inference ambiguity without choosing one reading",()=>{
 const r=interpretMultilingualText(snap("Ana debe trabajar."));
 const f=r.modalFindings[0];
 assert.deepEqual(f.candidateReadings,["obligation","epistemic-inference"]);
 assert.equal(f.force,"unresolved");
});
test("recognizes Portuguese modal construction and preserves original evidence",()=>{
 const text="João pode chegar cedo.";
 const r=interpretMultilingualText(snap(text,"pt"));const f=r.modalFindings[0];
 assert.equal(f.modalityEvidence.excerpt,"pode");assert.equal(f.predicateEvidence.excerpt,"chegar");
 assert.equal(text.slice(f.sentenceEvidence.start,f.sentenceEvidence.end),"João pode chegar cedo");
});
test("does not infer a modal construction when the infinitive is absent or unlisted",()=>{
 assert.equal(interpretMultilingualText(snap("Ana pode amanhã.")).modalFindings.length,0);
 assert.equal(interpretMultilingualText(snap("Ana puede rápidamente venir.")).modalFindings.length,0);
});
test("keeps negation and modal construction as separate findings without claiming their combined scope",()=>{
 const r=interpretMultilingualText(snap("Ana no puede venir."));
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.modalFindings.length,1);
 assert.equal(r.modalFindings[0].force,"unresolved");
 assert.ok(r.modalFindings[0].limitations.some(x=>x.includes("alcance de negación")));
});

test("reports finite Spanish verb candidates in affirmative and negative complete sentences",()=>{
 const text="Ana viene. Pedro no trabaja.";
 const r=interpretMultilingualText(snap(text));
 assert.equal(r.predicateCandidates.length,2);
 assert.deepEqual(r.predicateCandidates.map(x=>x.predicateEvidence.excerpt),["viene","trabaja"]);
 assert.deepEqual(r.predicateCandidates.map(x=>x.classification),["finite-verb-candidate","finite-verb-candidate"]);
 assert.equal(r.counts.predicateCandidates,2);
 assert.equal(r.counts.finiteVerbCandidates,2);
 assert.equal(r.predicateCandidates[1].sentenceEvidence.excerpt,"Pedro no trabaja");
});
test("separates modal auxiliaries from lexical finite predicate candidates",()=>{
 const r=interpretMultilingualText(snap("Ana puede venir y debe trabajar."));
 assert.equal(r.modalFindings.length,2);
 assert.equal(r.predicateCandidates.length,2);
 assert.deepEqual(r.predicateCandidates.map(x=>x.classification),["modal-auxiliary-candidate","modal-auxiliary-candidate"]);
 assert.equal(r.counts.modalAuxiliaryCandidates,2);
});
test("reports Portuguese finite verb candidates with exact UTF-16 source evidence",()=>{
 const text="😀 João chegou. Maria não trabalha.";
 const r=interpretMultilingualText(snap(text,"pt"));
 assert.deepEqual(r.predicateCandidates.map(x=>x.predicateEvidence.excerpt),["chegou","trabalha"]);
 for(const candidate of r.predicateCandidates){
  assert.equal(text.slice(candidate.predicateEvidence.start,candidate.predicateEvidence.end),candidate.predicateEvidence.excerpt);
 }
});
test("does not invent predicate candidates for unlisted forms or unsupported languages",()=>{
 assert.equal(interpretMultilingualText(snap("Ana talvez caminhe.")).predicateCandidates.length,0);
 assert.equal(interpretMultilingualText(snap("Ana walks.","fr")).predicateCandidates.length,0);
});

test("increments interpreter contract version and publishes its exact coverage identifier",()=>{
 const r=interpretMultilingualText(snap("Ana viene."));
 assert.equal(r.version,"0.25.0");
 assert.equal(r.coverage,"initial-eight-language-limited-proposition-candidates-with-english-spanish-portuguese-french-german-italian-dutch-and-swedish-lexicons-and-negation-rules");
});
test("keeps a negated modal auxiliary as a candidate without resolving semantic scope",()=>{
 const r=interpretMultilingualText(snap("Ana no puede venir."));
 assert.equal(r.findings[0].polarity,"negative");
 assert.equal(r.modalFindings[0].force,"unresolved");
 assert.equal(r.predicateCandidates[0].classification,"modal-auxiliary-candidate");
 assert.equal(r.predicateCandidates[0].predicateEvidence.excerpt,"puede");
});

test("composes a sentence-level proposition candidate from one finite predicate",()=>{
 const text="Ana viene.";const r=interpretMultilingualText(snap(text));
 assert.equal(r.propositionCandidates.length,1);
 const p=r.propositionCandidates[0];
 assert.equal(p.status,"candidate");
 assert.equal(p.predicateEvidence.excerpt,"viene");
 assert.equal(p.predicateKind,"lexical-finite-candidate");
 assert.equal(p.polarity,"unresolved");
 assert.deepEqual(p.unresolvedRoles,["subject","agent","patient","object"]);
 assert.equal(text.slice(p.sentenceEvidence.start,p.sentenceEvidence.end),"Ana viene");
});
test("links negation and modal readings to a modal infinitive without resolving force",()=>{
 const r=interpretMultilingualText(snap("Ana no puede venir."));
 const p=r.propositionCandidates[0];
 assert.equal(p.status,"candidate");
 assert.equal(p.predicateEvidence.excerpt,"venir");
 assert.equal(p.predicateKind,"modal-infinitive-candidate");
 assert.equal(p.polarity,"negative");
 assert.equal(p.negationEvidence.excerpt,"no");
 assert.equal(p.modalityEvidence.excerpt,"puede");
 assert.deepEqual(p.modalReadings,["possibility","permission"]);
});
test("segments coordinated multi-predicate Spanish sentences into clause candidates",()=>{
 const r=interpretMultilingualText(snap("Ana viene y Pedro trabaja."));
 assert.equal(r.propositionCandidates.length,2);
 assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),["Ana viene","Pedro trabaja"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.status),["candidate","candidate"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.predicateEvidence.excerpt),["viene","trabaja"]);
 assert.equal(r.counts.ambiguousPropositions,0);
});
test("composes Portuguese proposition candidates and preserves original offsets",()=>{
 const text="João não trabalha.";const r=interpretMultilingualText(snap(text,"pt"));
 const p=r.propositionCandidates[0];
 assert.equal(p.predicateEvidence.excerpt,"trabalha");
 assert.equal(p.polarity,"negative");
 assert.equal(text.slice(p.predicateEvidence.start,p.predicateEvidence.end),"trabalha");
});
test("does not create a proposition candidate when no listed predicate is present",()=>{
 const r=interpretMultilingualText(snap("Ana talvez caminhe."));
 assert.equal(r.propositionCandidates.length,0);
});

test("segments complete propositions across line breaks and preserves UTF-16 source spans",()=>{
 const text="Ana viene\nPedro no llega.";
 const r=interpretMultilingualText(snap(text));
 assert.equal(r.counts.sentences,2);
 assert.equal(r.propositionCandidates.length,2);
 assert.equal(r.propositionCandidates[0].sentenceEvidence.excerpt,"Ana viene");
 assert.equal(r.propositionCandidates[1].sentenceEvidence.excerpt,"Pedro no llega");
 assert.equal(r.propositionCandidates[1].polarity,"negative");
 assert.equal(text.slice(r.propositionCandidates[1].predicateEvidence.start,r.propositionCandidates[1].predicateEvidence.end),"llega");
});

test("keeps decimal points inside a sentence while building later proposition candidates",()=>{
 const text="Ana tiene 3.14 puntos. Ana viene.";
 const r=interpretMultilingualText(snap(text));
 assert.equal(r.counts.sentences,2);
 assert.equal(r.propositionCandidates.length,2);
 assert.equal(r.propositionCandidates[0].sentenceEvidence.excerpt,"Ana tiene 3.14 puntos");
 assert.equal(r.propositionCandidates[1].predicateEvidence.excerpt,"viene");
});

test("shares closing-quote boundaries with the multilingual segmenter",()=>{
 const text="«Ana viene.» Pedro llega.";
 const r=interpretMultilingualText(snap(text));
 assert.equal(r.counts.sentences,2);
 assert.equal(r.propositionCandidates.length,2);
 assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,"viene");
 assert.equal(r.propositionCandidates[1].predicateEvidence.excerpt,"llega");
});

test("composes long documents with sentence-indexed evidence without losing proposition order",()=>{
 const text=Array.from({length:1200},(_,i)=>"Ana viene.").join(" ");
 const r=interpretMultilingualText(snap(text));
 assert.equal(r.counts.sentences,1200);
 assert.equal(r.propositionCandidates.length,1200);
 assert.equal(r.propositionCandidates[0].sentenceEvidence.excerpt,"Ana viene");
 assert.equal(r.propositionCandidates.at(-1).sentenceEvidence.excerpt,"Ana viene");
 assert.equal(r.propositionCandidates[1199].id,"es:proposition:"+text.lastIndexOf("Ana")+":"+(text.lastIndexOf("Ana")+"Ana viene".length));
});

test("interprets Spanish nunca immediately before a listed finite verb",()=>{
 const text="Ana nunca viene.";const r=interpretMultilingualText(snap(text));
 assert.equal(r.findings.length,1);assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].ruleId,"NEGATION_PREVERBAL_ADVERB_V1");
 assert.equal(r.findings[0].negationEvidence.excerpt,"nunca");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"viene");
 assert.equal(text.slice(r.findings[0].negationEvidence.start,r.findings[0].negationEvidence.end),"nunca");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
});
test("recognizes accented Spanish jamás and preserves UTF-16 evidence offsets",()=>{
 const text="Ana jamás llegó.";const r=interpretMultilingualText(snap(text));const f=r.findings[0];
 assert.equal(f.status,"supported");assert.equal(f.negationEvidence.excerpt,"jamás");
 assert.equal(text.slice(f.negationEvidence.start,f.negationEvidence.end),"jamás");
 assert.equal(f.predicateEvidence.excerpt,"llegó");
});
test("recognizes Portuguese nunca and jamais without conflating the source spans",()=>{
 for(const cue of ["nunca","jamais"]){
  const text="João "+cue+" chegou.";const r=interpretMultilingualText(snap(text,"pt"));
  assert.equal(r.findings[0].status,"supported");assert.equal(r.findings[0].ruleId,"NEGATION_PREVERBAL_ADVERB_V1");
  assert.equal(r.findings[0].negationEvidence.excerpt,cue);assert.equal(r.findings[0].predicateEvidence.excerpt,"chegou");
  assert.equal(text.slice(r.findings[0].negationEvidence.start,r.findings[0].negationEvidence.end),cue);
 }
});
test("abstains on Portuguese nunca + ter/haver + listed participle instead of treating the auxiliary as lexical predicate",()=>{
 for(const [text,auxiliary,participle] of [
  ["João nunca tinha chegado.","tinha","chegado"],
  ["Maria nunca tinha trabalhado.","tinha","trabalhado"],
  ["Ana nunca terá visto isso.","terá","visto"],
  ["Ana nunca havia chegado.","havia","chegado"]
 ]){
  const r=interpretMultilingualText(snap(text,"pt"));
  assert.equal(r.findings.length,1,text);
  assert.equal(r.findings[0].status,"ambiguous",text);
  assert.equal(r.findings[0].polarity,"unresolved",text);
  assert.equal(r.findings[0].ruleId,"PORTUGUESE_COMPOUND_PERFECT_REQUIRES_ASPECT_ANALYSIS",text);
  assert.equal("predicateEvidence" in r.findings[0],false,text);
  assert.equal(r.predicateCandidates.some(x=>x.predicateEvidence.excerpt===auxiliary),false,text);
  assert.equal(r.predicateCandidates.some(x=>x.predicateEvidence.excerpt===participle),false,text);
  assert.equal(r.propositionCandidates.length,0,text);
 }
});
test("does not promote a negative adverb without an immediately following listed verb",()=>{
 const r=interpretMultilingualText(snap("Ana nunca quizá viene."));
 assert.equal(r.findings[0].status,"insufficient-evidence");assert.equal(r.findings[0].polarity,"unresolved");
});

test("attaches a clause-local negation only to its coordinated clause",()=>{
 const r=interpretMultilingualText(snap("Ana no viene y Pedro trabaja."));
 assert.equal(r.propositionCandidates.length,2);
 const [first,second]=r.propositionCandidates;
 assert.equal(first.status,"candidate");assert.equal(first.predicateKind,"lexical-finite-candidate");
 assert.equal(first.polarity,"negative");assert.equal(first.negationEvidence.excerpt,"no");
 assert.equal(second.status,"candidate");assert.equal(second.polarity,"unresolved");
 assert.equal("negationEvidence" in second,false);
 assert.equal(r.findings[0].status,"supported");
});
test("keeps a modal construction local when a second coordinated clause follows",()=>{
 const r=interpretMultilingualText(snap("Ana puede venir y Pedro trabaja."));
 assert.equal(r.propositionCandidates.length,2);
 assert.equal(r.propositionCandidates[0].predicateKind,"modal-infinitive-candidate");
 assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,"venir");
 assert.equal(r.propositionCandidates[0].modalityEvidence.excerpt,"puede");
 assert.equal(r.propositionCandidates[1].predicateKind,"lexical-finite-candidate");
 assert.equal(r.propositionCandidates[1].predicateEvidence.excerpt,"trabaja");
 assert.equal("modalityEvidence" in r.propositionCandidates[1],false);
 assert.equal(r.modalFindings.length,1);
});

test("recognizes a negative infinitive between a Spanish modal and its predicate",()=>{
 const text="Ana puede no venir.";const r=interpretMultilingualText(snap(text));
 assert.equal(r.modalFindings.length,1);
 assert.equal(r.modalFindings[0].modalityEvidence.excerpt,"puede");
 assert.equal(r.modalFindings[0].negationEvidence.excerpt,"no");
 assert.equal(r.modalFindings[0].predicateEvidence.excerpt,"venir");
 assert.equal(r.findings[0].ruleId,"NEGATION_POSTMODAL_INFINITIVE_V1");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"venir");
 assert.equal(r.propositionCandidates[0].predicateKind,"modal-infinitive-candidate");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
 assert.equal(r.propositionCandidates[0].negationEvidence.excerpt,"no");
});
test("recognizes Portuguese nunca between modal pode and an enumerated infinitive",()=>{
 const text="João pode nunca chegar.";const r=interpretMultilingualText(snap(text,"pt"));
 assert.equal(r.modalFindings.length,1);
 assert.equal(r.modalFindings[0].negationEvidence.excerpt,"nunca");
 assert.equal(r.modalFindings[0].predicateEvidence.excerpt,"chegar");
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"chegar");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
});
test("does not infer post-modal negation when the following infinitive is not enumerated",()=>{
 const r=interpretMultilingualText(snap("Ana puede no caminar."));
 assert.equal(r.modalFindings.length,0);
 assert.equal(r.findings[0].status,"insufficient-evidence");
 assert.equal(r.propositionCandidates[0].predicateKind,"lexical-finite-candidate");
});

test("does not choose one negation cue when a modal clause contains multiple supported negative cues",()=>{
 const r=interpretMultilingualText(snap("Ana no puede no venir."));
 assert.equal(r.findings.filter(x=>x.status==="supported").length,2);
 assert.equal(r.propositionCandidates.length,1);
 const p=r.propositionCandidates[0];
 assert.equal(p.status,"ambiguous");
 assert.equal(p.predicateKind,"modal-infinitive-candidate");
 assert.equal(p.polarity,"unresolved");
 assert.equal("negationEvidence" in p,false);
 assert.equal(p.ruleId,"PROPOSITION_MULTIPLE_NEGATION_CUES_UNRESOLVED_V1");
});

test("does not treat inherited object keys as Spanish modal auxiliaries",()=>{
 for(const token of ["constructor","__proto__","toString"]){
  const r=interpretMultilingualText(snap("Ana "+token+" venir."));
  assert.equal(r.modalFindings.length,0,token);
 }
});
test("does not treat inherited object keys as modal context for post-modal negation",()=>{
 for(const token of ["constructor","__proto__","toString"]){
  const r=interpretMultilingualText(snap("Ana "+token+" no venir."));
  assert.equal(r.modalFindings.length,0,token);
  assert.equal(r.findings[0].status,"insufficient-evidence",token);
 }
});

test("interprets English never before a listed finite verb",()=>{
 const r=interpretMultilingualText(snap("Ana never comes.","en"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].polarity,"negative");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"comes");
 assert.equal(r.findings[0].ruleId,"NEGATION_PREVERBAL_ADVERB_V1");
});
test("links English modal negation to an enumerated infinitive without resolving modal force",()=>{
 const r=interpretMultilingualText(snap("Ana may not go.","en"));
 assert.equal(r.modalFindings.length,1);
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].polarity,"negative");
 assert.equal(r.modalFindings[0].negationEvidence.excerpt,"not");
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].predicateKind,"modal-infinitive-candidate");
 assert.deepEqual(r.modalFindings[0].candidateReadings,["possibility","permission"]);
});
test("preserves English modal ambiguity for a non-negated clause",()=>{
 const r=interpretMultilingualText(snap("Ana should go.","en"));
 assert.equal(r.modalFindings.length,1);
 assert.deepEqual(r.modalFindings[0].candidateReadings,["obligation"]);
 assert.equal(r.propositionCandidates.length,1);
});

test("recognizes finite forms present in the original 90-sample drafts",()=>{
 const cases=[
  ["La biblioteca ocupaba la antigua estación.","es","ocupaba"],
  ["En la sala principal, la luz entraba por los ventanales.","es","entraba"],
  ["Inés encontró un billete de tranvía.","es","encontró"],
  ["As redes secavam junto às portas.","pt","secavam"],
  ["Rita encontrou uma carta dentro de uma caixa.","pt","encontrou"],
  ["Nora found a folded map inside the library book.","en","found"],
  ["A pencilled line led from the river to a house.","en","led"],
  ["The last lamp still needs a new wick.","en","needs"]
 ];
 for(const [text,language,expected] of cases){
  const r=interpretMultilingualText(snap(text,language));
  assert.ok(r.predicateCandidates.some(x=>x.predicateEvidence.excerpt.toLocaleLowerCase("und")===expected),language+":"+expected);
 }
});

test("links English do-support negation to the infinitive rather than the auxiliary",()=>{
 const r=interpretMultilingualText(snap("A pencilled line did not appear on any plan.","en"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].ruleId,"NEGATION_DO_SUPPORT_NOT_V1");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"appear");
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].predicateKind,"do-support-infinitive-candidate");
 assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,"appear");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
});
test("selects the lexical participle candidate rather than duplicating its English perfect auxiliary",()=>{
 const r=interpretMultilingualText(snap("The old station clock had stopped.","en"));
 assert.equal(r.predicateCandidates.length,1);
 assert.equal(r.predicateCandidates[0].predicateEvidence.excerpt,"stopped");
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].status,"candidate");
 assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,"stopped");
});

test("recognizes expanded Portuguese poder/dever inflections as modal candidates without choosing force",()=>{
 const cases=[
  ["podia","possibility","permission"],["podiam","possibility","permission"],
  ["poderia","possibility","permission"],["poderiam","possibility","permission"],
  ["poderá","possibility","permission"],["poderão","possibility","permission"],
  ["devia","obligation","epistemic-inference"],["deviam","obligation","epistemic-inference"],
  ["deveria","obligation","epistemic-inference"],["deveriam","obligation","epistemic-inference"],
  ["deverá","obligation","epistemic-inference"],["deverão","obligation","epistemic-inference"]
 ];
 for(const [modal,...readings] of cases){
  const text="João "+modal+" chegar cedo.";
  const report=interpretMultilingualText(snap(text,"pt"));
  assert.equal(report.modalFindings.length,1,modal);
  assert.equal(report.modalFindings[0].modalityEvidence.excerpt,modal);
  assert.deepEqual(report.modalFindings[0].candidateReadings,readings,modal);
  assert.equal(report.modalFindings[0].force,"unresolved",modal);
  assert.equal(report.modalFindings[0].predicateEvidence.excerpt,"chegar",modal);
 }
});

test("preserves Portuguese negation evidence separately from expanded modal force",()=>{
 const text="João não deverá sair.";
 const report=interpretMultilingualText(snap(text,"pt"));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"supported");
 assert.equal(report.findings[0].predicateEvidence.excerpt,"deverá");
 assert.equal(report.modalFindings.length,1);
 assert.equal(report.modalFindings[0].modalityEvidence.excerpt,"deverá");
 assert.equal(report.modalFindings[0].predicateEvidence.excerpt,"sair");
 assert.equal(report.modalFindings[0].force,"unresolved");
 assert.equal(text.slice(report.findings[0].negationEvidence.start,report.findings[0].negationEvidence.end),"não");
});


test("does not count an English have-auxiliary as a second lexical predicate before an inventoried past participle",()=>{
 const text="The old clock had stopped. The train had used the platform.";
 const r=interpretMultilingualText(snap(text,"en"));
 assert.deepEqual(r.predicateCandidates.map(x=>x.predicateEvidence.excerpt),["stopped","used"]);
 assert.equal(r.propositionCandidates.length,2);
 assert.deepEqual(r.propositionCandidates.map(x=>x.status),["candidate","candidate"]);
 for(const candidate of r.propositionCandidates){
  assert.equal(text.slice(candidate.predicateEvidence.start,candidate.predicateEvidence.end),candidate.predicateEvidence.excerpt);
 }
});

test("keeps have as a lexical predicate candidate when no inventoried participle follows",()=>{
 const r=interpretMultilingualText(snap("Nora had a folded map.","en"));
 assert.deepEqual(r.predicateCandidates.map(x=>x.predicateEvidence.excerpt),["had"]);
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].status,"candidate");
});


test("recognizes French pouvoir and devoir modal candidates without choosing force",()=>{
 const cases=[["Elle peut venir.","peut","venir",["possibility","permission"]],["Ils pourraient travailler.","pourraient","travailler",["possibility","permission"]],["Elle doit partir.","doit","partir",["obligation","epistemic-inference"]],["Ils devraient répondre.","devraient","répondre",["obligation","epistemic-inference"]]];
 for(const [text,modal,infinitive,readings] of cases){
  const r=interpretMultilingualText(snap(text,"fr"));
  assert.equal(r.modalFindings.length,1,text);
  const m=r.modalFindings[0];
  assert.equal(m.modalityEvidence.excerpt,modal,text);
  assert.equal(m.predicateEvidence.excerpt,infinitive,text);
  assert.deepEqual(m.candidateReadings,readings,text);
  assert.equal(m.force,"unresolved",text);
  assert.equal(r.propositionCandidates.length,1,text);
  assert.equal(r.propositionCandidates[0].predicateKind,"modal-infinitive-candidate",text);
  assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,infinitive,text);
 }
});

test("recognizes French negation with a modal but leaves modal scope unresolved",()=>{
 const r=interpretMultilingualText(snap("Elle ne peut pas venir.","fr"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.modalFindings.length,1);
 assert.equal(r.modalFindings[0].force,"unresolved");
 assert.equal(r.propositionCandidates[0].predicateKind,"modal-infinitive-candidate");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
 assert.equal(r.propositionCandidates[0].modalityEvidence.excerpt,"peut");
});


test("segments coordinated Spanish clauses and keeps negation local to the first clause",()=>{
 const text="Ana no viene y Pedro trabaja.";
 const r=interpretMultilingualText(snap(text,"es"));
 assert.equal(r.propositionCandidates.length,2);
 const [first,second]=r.propositionCandidates;
 assert.equal(first.sentenceEvidence.excerpt,"Ana no viene");
 assert.equal(first.predicateEvidence.excerpt,"viene");
 assert.equal(first.polarity,"negative");
 assert.equal(first.negationEvidence.excerpt,"no");
 assert.equal(second.sentenceEvidence.excerpt,"Pedro trabaja");
 assert.equal(second.predicateEvidence.excerpt,"trabaja");
 assert.equal(second.polarity,"unresolved");
 assert.equal("negationEvidence" in second,false);
 assert.equal(r.counts.ambiguousPropositions,0);
});

test("segments coordinated Portuguese and French clauses with source-exact spans",()=>{
 const pt="João não chegou e Maria trabalha.";
 const pr=interpretMultilingualText(snap(pt,"pt"));
 assert.equal(pr.propositionCandidates.length,2);
 assert.equal(pr.propositionCandidates[0].sentenceEvidence.excerpt,"João não chegou");
 assert.equal(pr.propositionCandidates[0].polarity,"negative");
 assert.equal(pr.propositionCandidates[1].sentenceEvidence.excerpt,"Maria trabalha");
 const fr="Elle ne vient pas et Marie travaille.";
 const frReport=interpretMultilingualText(snap(fr,"fr"));
 assert.equal(frReport.propositionCandidates.length,2);
 assert.equal(frReport.propositionCandidates[0].sentenceEvidence.excerpt,"Elle ne vient pas");
 assert.equal(frReport.propositionCandidates[0].polarity,"negative");
 assert.equal(frReport.propositionCandidates[1].sentenceEvidence.excerpt,"Marie travaille");
 for(const p of [...pr.propositionCandidates,...frReport.propositionCandidates]){
  assert.equal(p.sentenceEvidence.excerpt.length,p.sentenceEvidence.end-p.sentenceEvidence.start);
 }
});

test("does not split on a coordinator unless listed predicates occur on both sides",()=>{
 const r=interpretMultilingualText(snap("Ana viene y quizá mañana."));
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].status,"candidate");
 assert.equal(r.propositionCandidates[0].sentenceEvidence.excerpt,"Ana viene y quizá mañana");
});


test("segments English, Spanish, Portuguese and French adversative coordination",()=>{
 const cases=[
  ["Nora works but Omar reads.","en",["Nora works","Omar reads"]],
  ["Ana viene pero Pedro trabaja.","es",["Ana viene","Pedro trabaja"]],
  ["João chega mas Maria trabalha.","pt",["João chega","Maria trabalha"]],
  ["Elle vient mais Marie travaille.","fr",["Elle vient","Marie travaille"]]
 ];
 for(const [text,language,expected] of cases){
  const r=interpretMultilingualText(snap(text,language));
  assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),expected,text);
  assert.deepEqual(r.propositionCandidates.map(x=>x.status),expected.map(()=>"candidate"),text);
  for(const p of r.propositionCandidates){
   assert.equal(text.slice(p.sentenceEvidence.start,p.sentenceEvidence.end),p.sentenceEvidence.excerpt,text);
   assert.equal(text.slice(p.predicateEvidence.start,p.predicateEvidence.end),p.predicateEvidence.excerpt,text);
  }
 }
});

test("segments three coordinated clauses in order and preserves clause-local negation",()=>{
 const text="Ana no viene y Pedro trabaja pero Luis llega.";
 const r=interpretMultilingualText(snap(text,"es"));
 assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),["Ana no viene","Pedro trabaja","Luis llega"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.polarity),["negative","unresolved","unresolved"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.predicateEvidence.excerpt),["viene","trabaja","llega"]);
 assert.equal(r.propositionCandidates[0].negationEvidence.excerpt,"no");
 assert.equal("negationEvidence" in r.propositionCandidates[1],false);
 assert.equal("negationEvidence" in r.propositionCandidates[2],false);
});


test("segments postposed subordinate clauses and exposes connective evidence in all four supported languages",()=>{
 const cases=[
  ["Nora works because Omar reads.","en",["Nora works","Omar reads"],"because"],
  ["Ana viene porque Pedro trabaja.","es",["Ana viene","Pedro trabaja"],"porque"],
  ["João chega porque Maria trabalha.","pt",["João chega","Maria trabalha"],"porque"],
  ["Elle vient lorsque Marie arrive.","fr",["Elle vient","Marie arrive"],"lorsque"]
 ];
 for(const [text,language,expected,connector] of cases){
  const r=interpretMultilingualText(snap(text,language));
  assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),expected,text);
  assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"],text);
  assert.equal(r.propositionCandidates[1].connectiveEvidence.excerpt,connector,text);
  for(const p of r.propositionCandidates){
   assert.equal(text.slice(p.sentenceEvidence.start,p.sentenceEvidence.end),p.sentenceEvidence.excerpt,text);
   assert.equal(text.slice(p.predicateEvidence.start,p.predicateEvidence.end),p.predicateEvidence.excerpt,text);
  }
 }
});

test("keeps negation attached to the subordinate clause rather than the main clause",()=>{
 const text="Ana trabaja porque Pedro no viene.";
 const r=interpretMultilingualText(snap(text,"es"));
 assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.polarity),["unresolved","negative"]);
 assert.equal(r.propositionCandidates[1].negationEvidence.excerpt,"no");
 assert.equal("negationEvidence" in r.propositionCandidates[0],false);
});

test("does not infer a subordinate relation without recognized predicate candidates on both sides",()=>{
 const text="Ana trabaja porque mañana.";
 const r=interpretMultilingualText(snap(text,"es"));
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].clauseRelation,"independent");
 assert.equal(r.propositionCandidates[0].sentenceEvidence.excerpt,"Ana trabaja porque mañana");
});

test("segments French multiword causal and concessive subordinators with exact connective spans",()=>{
 const cases=[
  ["Elle vient parce que Marie arrive.",["Elle vient","Marie arrive"],"parce que"],
  ["Elle vient bien que Marie arrive.",["Elle vient","Marie arrive"],"bien que"]
 ];
 for(const [text,expected,connector] of cases){
  const r=interpretMultilingualText(snap(text,"fr"));
  assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),expected,text);
  assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"],text);
  const evidence=r.propositionCandidates[1].connectiveEvidence;
  assert.equal(evidence.excerpt,connector,text);
  assert.equal(text.slice(evidence.start,evidence.end),connector,text);
  for(const p of r.propositionCandidates){
   assert.equal(text.slice(p.sentenceEvidence.start,p.sentenceEvidence.end),p.sentenceEvidence.excerpt,text);
   assert.equal(text.slice(p.predicateEvidence.start,p.predicateEvidence.end),p.predicateEvidence.excerpt,text);
  }
 }
});

test("keeps French negation local inside a multiword subordinate clause",()=>{
 const text="Elle vient parce que Marie ne travaille pas.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.polarity),["unresolved","negative"]);
 assert.equal(r.propositionCandidates[1].negationEvidence.excerpt,"ne");
 assert.equal("negationEvidence" in r.propositionCandidates[0],false);
});


test("segments preposed subordinate clauses before the main clause in all four supported languages",()=>{
 const cases=[
  ["Because Omar reads, Nora works.","en","Because Omar reads","Nora works","Because"],
  ["Porque Ana trabaja, Pedro viene.","es","Porque Ana trabaja","Pedro viene","Porque"],
  ["Porque João trabalha, Maria chega.","pt","Porque João trabalha","Maria chega","Porque"],
  ["Parce que Marie travaille, elle arrive.","fr","Parce que Marie travaille","elle arrive","Parce que"]
 ];
 for(const [text,language,subordinate,main,connector] of cases){
  const r=interpretMultilingualText(snap(text,language));
  assert.deepEqual(r.propositionCandidates.map(x=>x.sentenceEvidence.excerpt),[subordinate,main],text);
  assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["subordinate","independent"],text);
  const evidence=r.propositionCandidates[0].connectiveEvidence;
  assert.equal(evidence.excerpt,connector,text);
  assert.equal(text.slice(evidence.start,evidence.end),connector,text);
  for(const p of r.propositionCandidates){
   assert.equal(text.slice(p.sentenceEvidence.start,p.sentenceEvidence.end),p.sentenceEvidence.excerpt,text);
   assert.equal(text.slice(p.predicateEvidence.start,p.predicateEvidence.end),p.predicateEvidence.excerpt,text);
  }
 }
});

test("keeps negation local in a preposed Spanish subordinate clause",()=>{
 const text="Porque Ana no viene, Pedro trabaja.";
 const r=interpretMultilingualText(snap(text,"es"));
 assert.deepEqual(r.propositionCandidates.map(x=>x.clauseRelation),["subordinate","independent"]);
 assert.deepEqual(r.propositionCandidates.map(x=>x.polarity),["negative","unresolved"]);
 assert.equal(r.propositionCandidates[0].negationEvidence.excerpt,"no");
 assert.equal("negationEvidence" in r.propositionCandidates[1],false);
});

test("does not split a preposed subordinate pattern when either side lacks a predicate candidate",()=>{
 const subordinateWithoutMain=interpretMultilingualText(snap("Porque Ana trabaja, mañana.","es"));
 assert.equal(subordinateWithoutMain.propositionCandidates.length,1);
 assert.equal(subordinateWithoutMain.propositionCandidates[0].clauseRelation,"independent");
 const mainWithoutSubordinate=interpretMultilingualText(snap("Porque mañana, Pedro trabaja.","es"));
 assert.equal(mainWithoutSubordinate.propositionCandidates.length,1);
 assert.equal(mainWithoutSubordinate.propositionCandidates[0].clauseRelation,"independent");
});

test("abstains on Spanish negated haber + listed participle while preserving existential haber",()=>{
 const compound=interpretMultilingualText(snap("Lucía nunca había llegado.","es"));
 assert.equal(compound.findings.length,1);
 assert.equal(compound.findings[0].status,"ambiguous");
 assert.equal(compound.findings[0].polarity,"unresolved");
 assert.equal(compound.findings[0].ruleId,"SPANISH_COMPOUND_PERFECT_REQUIRES_ASPECT_ANALYSIS");
 assert.equal("predicateEvidence" in compound.findings[0],false);
 assert.equal(compound.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="había"),false);
 assert.equal(compound.propositionCandidates.length,0);
 const presentPerfect=interpretMultilingualText(snap("No ha terminado.","es"));
 assert.equal(presentPerfect.findings[0].status,"ambiguous");
 assert.equal(presentPerfect.findings[0].ruleId,"SPANISH_COMPOUND_PERFECT_REQUIRES_ASPECT_ANALYSIS");
 assert.equal(presentPerfect.propositionCandidates.length,0);
 const existential=interpretMultilingualText(snap("No había solución.","es"));
 assert.equal(existential.findings[0].status,"supported");
 assert.equal(existential.findings[0].predicateEvidence.excerpt,"había");
 assert.equal(existential.propositionCandidates.length,1);
 assert.equal(existential.propositionCandidates[0].polarity,"negative");
 const positive=interpretMultilingualText(snap("Lucía había llegado.","es"));
 assert.equal(positive.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="había"),false);
});
test("recognizes Portuguese haver as a finite lexical predicate unless a listed participle follows",()=>{
 const lexical=interpretMultilingualText(snap("Não havia solução.","pt"));
 assert.equal(lexical.findings.length,1);
 assert.equal(lexical.findings[0].status,"supported");
 assert.equal(lexical.findings[0].predicateEvidence.excerpt,"havia");
 assert.equal(lexical.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="havia"),true);
 assert.equal(lexical.propositionCandidates.length,1);
 assert.equal(lexical.propositionCandidates[0].polarity,"negative");
 const auxiliary=interpretMultilingualText(snap("Ana havia chegado.","pt"));
 assert.equal(auxiliary.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="havia"),false);
});
test("does not suppress Portuguese lexical tinha when no listed participle follows",()=>{
 const text="João não tinha medo.";
 const r=interpretMultilingualText(snap(text,"pt"));
 assert.equal(r.findings.length,1);
 assert.equal(r.findings[0].status,"supported");
 assert.equal(r.findings[0].predicateEvidence.excerpt,"tinha");
 assert.equal(r.predicateCandidates.some(x=>x.predicateEvidence.excerpt==="tinha"),true);
 assert.equal(r.propositionCandidates.length,1);
 assert.equal(r.propositionCandidates[0].predicateEvidence.excerpt,"tinha");
 assert.equal(r.propositionCandidates[0].polarity,"negative");
 const never=interpretMultilingualText(snap("João nunca tinha medo.","pt"));
 assert.equal(never.findings.length,1);
 assert.equal(never.findings[0].status,"supported");
 assert.equal(never.findings[0].predicateEvidence.excerpt,"tinha");
 assert.equal(never.propositionCandidates.length,1);
 assert.equal(never.propositionCandidates[0].polarity,"negative");
});

test("retains French ne evidence on a negated modal construction and links it to the proposition",()=>{
 const text="Elle ne peut pas venir.";
 const r=interpretMultilingualText(snap(text,"fr"));
 assert.equal(r.modalFindings.length,1);
 const modal=r.modalFindings[0];
 assert.equal(modal.modalityEvidence.excerpt,"peut");
 assert.equal(modal.predicateEvidence.excerpt,"venir");
 assert.equal(modal.negationEvidence?.excerpt,"ne");
 assert.equal(text.slice(modal.negationEvidence.start,modal.negationEvidence.end),"ne");
 assert.equal(r.propositionCandidates.length,1);
 const proposition=r.propositionCandidates[0];
 assert.equal(proposition.predicateEvidence.excerpt,"venir");
 assert.equal(proposition.polarity,"negative");
 assert.equal(proposition.negationEvidence?.excerpt,"ne");
});


test("validates every emitted evidence span against the immutable source across all four implemented languages",()=>{
 const cases=[
  ["😀 Nora does not work because Omar reads.","en"],
  ["😀 Ana no viene y Pedro trabaja.","es"],
  ["😀 João não pode sair porque Maria trabalha.","pt"],
  ["😀 Elle ne peut pas venir parce que Marie travaille.","fr"]
 ];
 for(const [text,language] of cases){
  const report=interpretMultilingualText(snap(text,language));
  for(const collection of [report.findings,report.modalFindings,report.predicateCandidates,report.propositionCandidates]){
   for(const finding of collection){
    for(const key of ["sentenceEvidence","negationEvidence","predicateEvidence","modalityEvidence","connectiveEvidence"]){
     const item=finding[key];
     if(!item)continue;
     assert.ok(Number.isSafeInteger(item.start),language+":"+key);
     assert.ok(Number.isSafeInteger(item.end),language+":"+key);
     assert.ok(item.start>=0&&item.end>item.start&&item.end<=text.length,language+":"+key);
     assert.equal(text.slice(item.start,item.end),item.excerpt,language+":"+key);
     assert.equal(item.projectId,"p",language+":"+key);
     assert.equal(item.documentId,"d",language+":"+key);
     assert.equal(item.revision,1,language+":"+key);
    }
   }
  }
  assert.equal(report.counts.modalConstructions,report.modalFindings.length,language);
  assert.equal(report.counts.predicateCandidates,report.predicateCandidates.length,language);
  assert.equal(report.counts.propositionCandidates,report.propositionCandidates.length,language);
  assert.equal(report.counts.ambiguousPropositions,report.propositionCandidates.filter(x=>x.status==="ambiguous").length,language);
 }
});


test("adds conservative German finite, postverbal negation, modal and clause candidates",()=>{
 const negativeText="Mara arbeitet nicht.";
 const negative=interpretMultilingualText(snap(negativeText,"de"));
 assert.equal(negative.findings.length,1);
 assert.equal(negative.findings[0].status,"supported");
 assert.equal(negative.findings[0].ruleId,"GERMAN_POSTVERBAL_NICHT_NEGATION_CANDIDATE_V1");
 assert.equal(negative.findings[0].predicateEvidence.excerpt,"arbeitet");
 assert.equal(negative.propositionCandidates.length,1);
 assert.equal(negative.propositionCandidates[0].polarity,"negative");
 const modalText="Mara kann nicht kommen.";
 const modal=interpretMultilingualText(snap(modalText,"de"));
 assert.equal(modal.modalFindings.length,1);
 assert.equal(modal.modalFindings[0].modalityEvidence.excerpt,"kann");
 assert.equal(modal.modalFindings[0].predicateEvidence.excerpt,"kommen");
 assert.equal(modal.propositionCandidates.length,1);
 assert.equal(modal.predicateCandidates.length,1);
 assert.equal(modal.predicateCandidates[0].classification,"modal-auxiliary-candidate");
 assert.equal(modal.propositionCandidates[0].predicateEvidence.excerpt,"kommen");
 assert.equal(modal.propositionCandidates[0].polarity,"negative");
 const coordinated=interpretMultilingualText(snap("Mara arbeitet und Lena kommt.","de"));
 assert.equal(coordinated.propositionCandidates.length,2);
 assert.deepEqual(coordinated.propositionCandidates.map(x=>x.clauseRelation),["independent","coordinated"]);
});

test("adds conservative Italian preverbal negation, modal and coordinated proposition candidates",()=>{
 const negativeText="Luca non lavora.";
 const negative=interpretMultilingualText(snap(negativeText,"it"));
 assert.equal(negative.findings.length,1);
 assert.equal(negative.findings[0].status,"supported");
 assert.equal(negative.findings[0].predicateEvidence.excerpt,"lavora");
 assert.equal(negative.propositionCandidates.length,1);
 assert.equal(negative.propositionCandidates[0].polarity,"negative");
 const modalText="Luca può venire.";
 const modal=interpretMultilingualText(snap(modalText,"it"));
 assert.equal(modal.modalFindings.length,1);
 assert.equal(modal.modalFindings[0].modalityEvidence.excerpt,"può");
 assert.equal(modal.modalFindings[0].predicateEvidence.excerpt,"venire");
 assert.equal(modal.propositionCandidates.length,1);
 assert.equal(modal.propositionCandidates[0].predicateEvidence.excerpt,"venire");
 const coordinated=interpretMultilingualText(snap("Luca lavora e Maria viene.","it"));
 assert.equal(coordinated.propositionCandidates.length,2);
 assert.deepEqual(coordinated.propositionCandidates.map(x=>x.clauseRelation),["independent","coordinated"]);
});

test("validates source-exact evidence for German and Italian proposition candidates",()=>{
 const cases=[
  ["😀 Mara arbeitet nicht und Lena kommt.","de"],
  ["😀 Luca non può venire e Maria lavora.","it"]
 ];
 for(const [text,language] of cases){
  const report=interpretMultilingualText(snap(text,language));
  for(const collection of [report.findings,report.modalFindings,report.predicateCandidates,report.propositionCandidates]){
   for(const finding of collection){
    for(const key of ["sentenceEvidence","negationEvidence","predicateEvidence","modalityEvidence","connectiveEvidence"]){
     const item=finding[key];
     if(!item)continue;
     assert.equal(text.slice(item.start,item.end),item.excerpt,language+":"+key);
     assert.equal(item.projectId,"p",language+":"+key);
     assert.equal(item.documentId,"d",language+":"+key);
     assert.equal(item.revision,1,language+":"+key);
    }
   }
  }
 }
});


test("recognizes accented Italian postposed and preposed subordinate connectives with exact Unicode boundaries",()=>{
 const postposedText="Luca lavora perché Maria studia.";
 const postposed=interpretMultilingualText(snap(postposedText,"it"));
 assert.deepEqual(postposed.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"]);
 assert.deepEqual(postposed.propositionCandidates.map(x=>x.predicateEvidence.excerpt),["lavora","studia"]);
 assert.equal(postposed.propositionCandidates[1].connectiveEvidence.excerpt,"perché");
 assert.equal(postposedText.slice(postposed.propositionCandidates[1].connectiveEvidence.start,postposed.propositionCandidates[1].connectiveEvidence.end),"perché");

 const preposedText="Perché Luca lavora, Maria studia.";
 const preposed=interpretMultilingualText(snap(preposedText,"it"));
 assert.deepEqual(preposed.propositionCandidates.map(x=>x.clauseRelation),["subordinate","independent"]);
 assert.deepEqual(preposed.propositionCandidates.map(x=>x.predicateEvidence.excerpt),["lavora","studia"]);
 assert.equal(preposed.propositionCandidates[0].connectiveEvidence.excerpt,"Perché");
 assert.equal(preposedText.slice(preposed.propositionCandidates[0].connectiveEvidence.start,preposed.propositionCandidates[0].connectiveEvidence.end),"Perché");
});

test("does not match Italian accented connectives inside larger words or across Unicode letter boundaries",()=>{
 const text="Luca lavora perchéMaria studia.";
 const report=interpretMultilingualText(snap(text,"it"));
 assert.equal(report.propositionCandidates.length,1);
 assert.equal(report.propositionCandidates[0].clauseRelation,"independent");
});


test("adds conservative Dutch finite, postverbal niet, modal and clause candidates",()=>{
 const negativeText="Mara werkt niet.";
 const negative=interpretMultilingualText(snap(negativeText,"nl"));
 assert.equal(negative.findings.length,1);
 assert.equal(negative.findings[0].status,"supported");
 assert.equal(negative.findings[0].ruleId,"DUTCH_POSTVERBAL_NIET_NEGATION_CANDIDATE_V1");
 assert.equal(negative.findings[0].predicateEvidence.excerpt,"werkt");
 assert.equal(negative.propositionCandidates.length,1);
 assert.equal(negative.propositionCandidates[0].polarity,"negative");

 const modalText="Mara kan niet komen.";
 const modal=interpretMultilingualText(snap(modalText,"nl"));
 assert.equal(modal.modalFindings.length,1);
 assert.equal(modal.modalFindings[0].modalityEvidence.excerpt,"kan");
 assert.equal(modal.modalFindings[0].predicateEvidence.excerpt,"komen");
 assert.equal(modal.propositionCandidates.length,1);
 assert.equal(modal.propositionCandidates[0].predicateEvidence.excerpt,"komen");
 assert.equal(modal.propositionCandidates[0].polarity,"negative");

 const coordinated=interpretMultilingualText(snap("Mara werkt en Lena leest.","nl"));
 assert.equal(coordinated.propositionCandidates.length,2);
 assert.deepEqual(coordinated.propositionCandidates.map(x=>x.clauseRelation),["independent","coordinated"]);
 const subordinate=interpretMultilingualText(snap("Mara werkt omdat Lena leest.","nl"));
 assert.deepEqual(subordinate.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"]);
 assert.equal(subordinate.propositionCandidates[1].connectiveEvidence.excerpt,"omdat");
});

test("does not infer Dutch postverbal negation across an intervening adverb",()=>{
 const report=interpretMultilingualText(snap("Mara werkt vandaag niet.","nl"));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"insufficient-evidence");
 assert.equal(report.findings[0].polarity,"unresolved");
 assert.equal(report.findings[0].predicateEvidence,undefined);
});


test("adds conservative Swedish finite, postverbal inte, modal and clause candidates",()=>{
 const negativeText="Mara arbetar inte.";
 const negative=interpretMultilingualText(snap(negativeText,"sv"));
 assert.equal(negative.findings.length,1);
 assert.equal(negative.findings[0].status,"supported");
 assert.equal(negative.findings[0].ruleId,"SWEDISH_POSTVERBAL_INTE_NEGATION_CANDIDATE_V1");
 assert.equal(negative.findings[0].predicateEvidence.excerpt,"arbetar");
 assert.equal(negative.propositionCandidates.length,1);
 assert.equal(negative.propositionCandidates[0].polarity,"negative");

 const modalText="Mara kan inte komma.";
 const modal=interpretMultilingualText(snap(modalText,"sv"));
 assert.equal(modal.modalFindings.length,1);
 assert.equal(modal.modalFindings[0].modalityEvidence.excerpt,"kan");
 assert.equal(modal.modalFindings[0].predicateEvidence.excerpt,"komma");
 assert.equal(modal.propositionCandidates.length,1);
 assert.equal(modal.propositionCandidates[0].predicateEvidence.excerpt,"komma");
 assert.equal(modal.propositionCandidates[0].polarity,"negative");

 const coordinated=interpretMultilingualText(snap("Mara arbetar och Lena läser.","sv"));
 assert.equal(coordinated.propositionCandidates.length,2);
 assert.deepEqual(coordinated.propositionCandidates.map(x=>x.clauseRelation),["independent","coordinated"]);
 const subordinate=interpretMultilingualText(snap("Mara arbetar eftersom Lena läser.","sv"));
 assert.deepEqual(subordinate.propositionCandidates.map(x=>x.clauseRelation),["independent","subordinate"]);
 assert.equal(subordinate.propositionCandidates[1].connectiveEvidence.excerpt,"eftersom");
 const preposed=interpretMultilingualText(snap("Eftersom Lena läser, Mara arbetar.","sv"));
 assert.deepEqual(preposed.propositionCandidates.map(x=>x.clauseRelation),["subordinate","independent"]);
});

test("does not infer Swedish postverbal negation across an intervening adverb",()=>{
 const report=interpretMultilingualText(snap("Mara arbetar ofta inte.","sv"));
 assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].status,"insufficient-evidence");
 assert.equal(report.findings[0].polarity,"unresolved");
 assert.equal(report.findings[0].predicateEvidence,undefined);
});
