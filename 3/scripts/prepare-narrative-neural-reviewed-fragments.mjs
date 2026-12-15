/** External text adaptation is disabled in COMPRENSIÓN-30 by the 2026-12-12 policy addendum. */
import path from "node:path";
import { pathToFileURL } from "node:url";
export const COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED = false;
const message = "COMPRENSIÓN-30 bloquea la lectura, adaptación y procesamiento de fragmentos de corpus externos según la adenda operativa vigente.";
function blocked(){throw new Error(message);}
export function buildNarrativeExternalExamplesFromReviewedFragments(){return blocked();}
export async function runReviewedFragmentsPreparation(){return blocked();}
const invoked=process.argv[1]?pathToFileURL(path.resolve(process.argv[1])).href:"";
if(invoked&&import.meta.url===invoked){try{await runReviewedFragmentsPreparation();}catch(error){process.stderr.write(String(error?.message??error)+"\\n");process.exitCode=1;}}
