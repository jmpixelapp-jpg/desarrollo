import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";
import {resolve} from "node:path";import {fileURLToPath} from "node:url";
import {auditEltecRomRightsReviewedAcquisition} from "../scripts/audit-eltec-rom-rights-reviewed-acquisition.mjs";
const DATA=fileURLToPath(new URL("../data/source-corpus-intake/",import.meta.url));
async function load(n){return JSON.parse(await readFile(resolve(DATA,n),"utf8"));}
test("ELTeC rights manifest pins five private-acquisition candidates and keeps training disabled",async()=>{
 const manifest=await load("eltec-rom-rights-reviewed-acquisition-manifest-2026-12-15.json"),catalog=await load("eltec-rom-metadata-candidate-catalog-2026-12-15.json");
 const r=auditEltecRomRightsReviewedAcquisition({manifest,catalog});assert.equal(r.approvedForPrivateAcquisition,5);assert.equal(r.heldCandidates,4);assert.equal(r.trainingAuthorized,false);
});
test("ELTeC rights audit rejects changed pins and any training authorization",async()=>{
 const manifest=await load("eltec-rom-rights-reviewed-acquisition-manifest-2026-12-15.json"),catalog=await load("eltec-rom-metadata-candidate-catalog-2026-12-15.json");
 const changed=structuredClone(manifest);changed.entries[0].trainingAuthorized=true;
 assert.throws(()=>auditEltecRomRightsReviewedAcquisition({manifest:changed,catalog}),/exact pin, Brazil term, license or training gate/u);
 const pin=structuredClone(manifest);pin.entries[0].sourceGitBlobSha1="0".repeat(40);
 assert.throws(()=>auditEltecRomRightsReviewedAcquisition({manifest:pin,catalog}),/exact pin, Brazil term, license or training gate/u);
});
