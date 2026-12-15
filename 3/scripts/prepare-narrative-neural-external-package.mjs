/** External text preparation is disabled in COMPRENSIÓN-30 by the 2026-12-12 policy addendum. */
import path from "node:path";
import { pathToFileURL } from "node:url";
export const COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED = false;
const message = "COMPRENSIÓN-30 bloquea la lectura, preparación y procesamiento de corpus externos según la adenda operativa vigente.";
function blocked(){throw new Error(message);}
export function resolveTranscriptionLicenseEvidence(){return blocked();}
export function extractNarrativeSpans(){return blocked();}
export function capExternalExamplesByWorkTask(){return blocked();}
export function buildNarrativeExternalExamplesFromArea2Wikisource(){return blocked();}
export async function runArea2WikisourceNarrativePackagePreparation(){return blocked();}
const invoked=process.argv[1]?pathToFileURL(path.resolve(process.argv[1])).href:"";
if(invoked&&import.meta.url===invoked){try{await runArea2WikisourceNarrativePackagePreparation();}catch(error){process.stderr.write(String(error?.message??error)+"\\n");process.exitCode=1;}}
