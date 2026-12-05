import test from "node:test";
import assert from "node:assert/strict";
import {LANGUAGE_CATALOG} from "../dist/index.js";
import {auditRuntime30HumanValidation,buildRuntime30HumanValidationKit,RUNTIME30_HUMAN_REVIEW_DIMENSIONS,RUNTIME30_HUMAN_REVIEW_LANGUAGES,RUNTIME30_HUMAN_REVIEW_VARIANT_TAGS} from "../scripts/runtime-30-human-validation-intake.mjs";
const stamp="2026-12-05T12:00:00.000Z";
const item=(languageTag="en",dimension="morphology",caseId="case-1")=>({schemaVersion:"1.0.0",caseId,languageTag,dimension,inputText:"authentic language excerpt",expectedValue:{annotation:"review independently"},sourceReference:"source:"+caseId});
const review=(x,slot,who)=>({schemaVersion:"1.0.0",caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,reviewerSlot:slot,reviewerReference:who,competenceEvidenceReference:"competence:"+who,variantExpertiseEvidenceReference:"variant:"+who,reviewEvidenceReference:"review:"+who,independenceDeclaration:true,decision:"accept",reviewedAt:stamp});
const adjudication=(x,who="adjudicator-3")=>({schemaVersion:"1.0.0",caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,adjudicatorReference:who,competenceEvidenceReference:"competence:"+who,adjudicationEvidenceReference:"adjudication:"+who,decision:"accept",reviewedAt:stamp});
const jsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+"\n";
test("review kit covers 30 languages and five validation dimensions",()=>{const kit=buildRuntime30HumanValidationKit({cases:[item("en","morphology","case-a"),item("ta","pragmatics-cultural","case-b")]});assert.equal(kit.languageCount,30);assert.equal(kit.variantCount,97);assert.equal(kit.dimensionCount,5);assert.equal(kit.coverageMatrix.length,485);assert.equal(kit.requiredIndependentReviews,4);assert.equal(kit.requiredAdjudications,2);assert.equal(kit.humanValidationStatus,"pending-external-review");assert.deepEqual(RUNTIME30_HUMAN_REVIEW_DIMENSIONS,["morphology","syntax","contextual-sense","semantic-relations","pragmatics-cultural"]);assert.ok(RUNTIME30_HUMAN_REVIEW_LANGUAGES.includes("ta"));assert.equal(RUNTIME30_HUMAN_REVIEW_VARIANT_TAGS.length,97);});
test("two reviewers and a separate adjudicator yield consensus only pending external authentication",()=>{const x=item(),r=auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:jsonl([review(x,1,"speaker-a"),review(x,2,"speaker-b")]),adjudicationsText:jsonl([adjudication(x)])});assert.equal(r.reviewConsensusAwaitingExternalAuthentication,1);assert.equal(r.cases[0].status,"review-consensus-awaiting-external-authentication");assert.equal(r.speakerValidation.status,"not-certified");assert.equal(r.speakerValidation.nativeSpeakerStatusAuthenticated,false);assert.equal(r.acceptance.accreditedLanguages,0);});
test("missing reviewer pair and missing adjudication remain independent blockers",()=>{const x=item();const a=auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:"",adjudicationsText:""});assert.equal(a.cases[0].status,"awaiting-two-independent-reviews");const b=auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:jsonl([review(x,1,"reviewer-a"),review(x,2,"reviewer-b")]),adjudicationsText:""});assert.equal(b.cases[0].status,"awaiting-independent-adjudication");});
test("duplicate reviewers, slots and non-independent adjudicators are rejected",()=>{const x=item();assert.throws(()=>auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:jsonl([review(x,1,"reviewer-a"),review(x,1,"reviewer-b")]),adjudicationsText:""}),/duplicate reviewer slot/u);assert.throws(()=>auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:jsonl([review(x,1,"reviewer-a"),review(x,2,"reviewer-a")]),adjudicationsText:""}),/duplicate reviewer identity/u);assert.throws(()=>auditRuntime30HumanValidation({casesText:jsonl([x]),reviewsText:jsonl([review(x,1,"reviewer-a"),review(x,2,"reviewer-b")]),adjudicationsText:jsonl([adjudication(x,"reviewer-a")])}),/adjudicator must be independent/u);});

test("the review target allowlist equals all 97 exact tags in the 30-language runtime catalog",()=>{
 const expected=LANGUAGE_CATALOG.flatMap(item=>[item.tag,...item.variants]);
 assert.deepEqual(RUNTIME30_HUMAN_REVIEW_VARIANT_TAGS,expected);
 assert.equal(new Set(expected).size,97);
 assert.equal(LANGUAGE_CATALOG.length,30);
});
test("regional review cases retain exact variant tags and map to their declared base language",()=>{
 const cases=[item("es-MX","morphology","case-es-mx"),item("zh-Hant-TW","syntax","case-zh-hant-tw"),item("nb","contextual-sense","case-nb"),item("ta-SG","pragmatics-cultural","case-ta-sg")];
 const kit=buildRuntime30HumanValidationKit({cases});
 assert.equal(kit.variantCount,97);
 for(const tag of ["es-MX","zh-Hant-TW","nb","ta-SG"])assert.ok(kit.coverageMatrix.some(row=>row.languageTag===tag));
 const report=auditRuntime30HumanValidation({casesText:jsonl(cases),reviewsText:"",adjudicationsText:""});
 assert.equal(report.variantCount,97);
 assert.equal(report.coverageMatrix.length,485);
 assert.equal(report.coverageMatrix.find(row=>row.languageTag==="nb"&&row.dimension==="contextual-sense").baseLanguage,"no");
 assert.equal(report.coverageMatrix.find(row=>row.languageTag==="es-MX"&&row.dimension==="morphology").caseCount,1);
 assert.equal(report.acceptance.accreditedVariants,0);
});
test("unlisted BCP 47 extensions cannot be used to bypass exact variant validation",()=>{
 assert.throws(()=>buildRuntime30HumanValidationKit({cases:[item("es-MX-x-private","morphology","case-private")]}),/invalid gold case\/source\/language\/dimension/u);
});
