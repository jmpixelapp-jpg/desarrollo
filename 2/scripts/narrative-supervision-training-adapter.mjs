#!/usr/bin/env node
/**
 * Converts approved train-partition narrative QA into autoregressive examples.
 * Calibration and test stories are never emitted by this adapter.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const SOURCE_ID="AREA2-DATA30-NARRATIVE-SUPERVISION";
const SOURCE_VERSION="controlled-pilot-1.0.0";
const LICENSE="CC0-1.0";
const fail=message=>{throw new TypeError("Narrative supervision adapter: "+message);};
const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const sha256=value=>createHash("sha256").update(value,"utf8").digest("hex");

export function adaptNarrativeSupervisionRecords(records) {
 if(!Array.isArray(records)||records.length===0)fail("records must be a non-empty array.");
 const storyIds=new Set(),documentIds=new Set(),outputs=[];
 for(const [index,story] of records.entries()){
  if(!object(story)||typeof story.storyId!=="string"||!story.storyId||storyIds.has(story.storyId))fail("story "+(index+1)+" has a missing or duplicate identity.");
  storyIds.add(story.storyId);
  if(story.split!=="train")continue;
  if(story.provenance?.origin!=="project-authored-controlled-fixture"||
   story.provenance?.license!==LICENSE||story.provenance?.humanGold!==false||
   story.annotationStatus!=="controlled-fixture-not-human-gold")fail("train story "+story.storyId+" has unapproved or overstated provenance.");
  if(typeof story.language!=="string"||typeof story.variant!=="string"||
   !story.variant.startsWith(story.language+"-")||typeof story.narrative!=="string"||
   story.narrative.trim().length<80||!Array.isArray(story.paragraphs)||
   !Array.isArray(story.questions)||!Array.isArray(story.events))fail("train story "+story.storyId+" is incomplete.");
  const paragraphs=new Map(story.paragraphs.map(row=>[row.id,row.text]));
  const events=new Set(story.events.map(row=>row.id));
  for(const [qIndex,q] of story.questions.entries()){
   if(!object(q)||typeof q.id!=="string"||!q.id||
    !["supported","insufficient"].includes(q.answerability)||
    !["explicit","inferred","insufficient"].includes(q.epistemicStatus)||
    typeof q.question!=="string"||!q.question.trim()||
    !Array.isArray(q.evidenceParagraphIds)||!Array.isArray(q.requiredEventIds))fail("question "+qIndex+" in "+story.storyId+" has an invalid supervision contract.");
   if(q.answerability==="supported"&&
    (typeof q.answer!=="string"||!q.answer.trim()||q.evidenceParagraphIds.length===0||q.epistemicStatus==="insufficient"))fail("supported question "+q.id+" lacks a supported answer.");
   if(q.answerability==="insufficient"&&(q.answer!==null||q.epistemicStatus!=="insufficient"))fail("insufficient question "+q.id+" must remain unanswered.");
   if(q.evidenceParagraphIds.some(id=>!paragraphs.has(id))||q.requiredEventIds.some(id=>!events.has(id)))fail("question "+q.id+" refers to evidence outside its story.");
   const evidence=q.evidenceParagraphIds.map(id=>paragraphs.get(id)).join("\n");
   const answer=q.answerability==="insufficient"?"I do not know from the story.":q.answer;
   const text=[
    "Narrative:",
    story.narrative,
    "Question:",
    q.question,
    "Evidence status:",
    q.epistemicStatus,
    "Evidence:",
    evidence,
    "Answer:",
    answer
   ].join("\n");
   const documentId=story.storyId+"::"+q.id;
   if(documentIds.has(documentId))fail("duplicate training example identity "+documentId+".");
   documentIds.add(documentId);
   outputs.push({
    text,language:story.language,variant:story.variant,split:"train",
    documentId,sourceId:SOURCE_ID,sourceVersion:SOURCE_VERSION,
    sourceLicense:LICENSE,provenanceId:documentId,
    narrativeSupervision:{storyId:story.storyId,questionId:q.id,
     task:q.task,answerability:q.answerability,epistemicStatus:q.epistemicStatus,
     evidenceParagraphIds:[...q.evidenceParagraphIds],requiredEventIds:[...q.requiredEventIds],
     humanGold:false,contentClass:"controlled-synthetic"}
   });
  }
 }
 if(outputs.length===0)fail("no approved train-partition questions were available.");
 return outputs;
}

export async function loadNarrativeSupervisionTrainingDocuments({path}={}){
 if(typeof path!=="string"||!path)fail("an explicit JSONL path is required.");
 const content=await readFile(resolve(path),"utf8");
 const records=content.split(/\r?\n/u).filter(line=>line.trim()).map((line,index)=>{
  try{return JSON.parse(line);}catch{fail("invalid JSON on line "+(index+1)+".");}
 });
 return adaptNarrativeSupervisionRecords(records);
}
