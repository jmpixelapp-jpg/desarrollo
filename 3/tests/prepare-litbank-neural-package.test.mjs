import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  prepareLitBankNeuralPackage
} from "../scripts/prepare-litbank-neural-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";

test("prepares private train-only examples from pinned, rights-reviewed LitBank annotations", async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),"comprension30-litbank-"));
  const output=path.join(directory,"litbank-training.jsonl");
  try {
    const report=await prepareLitBankNeuralPackage(output);
    assert.equal(report.sourceId,"litbank");
    assert.equal(report.workId,"litbank-alice-adventures-in-wonderland");
    assert.equal(report.license,"CC-BY-4.0");
    assert.equal(report.split,"train");
    assert.equal(report.rawTextPublished,false);
    assert.ok(report.exampleCount>=40);
    for(const task of ["character","reference","event","dialogue"]) assert.ok(report.taskCounts[task]>0);
    const raw=await readFile(output,"utf8");
    const rows=raw.trimEnd().split("\n").map(line=>JSON.parse(line));
    assert.equal(rows.length,report.exampleCount);
    const accepted=validateNarrativeNeuralRightsReviewedExternalPackage(rows);
    assert.equal(accepted.length,rows.length);
    assert.ok(accepted.every(row=>row.provenance.origin==="external-corpus"&&
      row.provenance.split==="train"&&row.provenance.purpose==="training"&&
      row.provenance.licenseId==="CC-BY-4.0"));
    assert.ok(accepted.every(row=>row.rightsManifest.provider==="LitBank"&&
      row.rightsManifest.annotationLicenseId==="CC-BY-4.0"&&
      row.continuity.sequenceOffset>=0));
    assert.ok(accepted.every(row=>row.annotationProvenance.status==="source-annotation"));
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
});
