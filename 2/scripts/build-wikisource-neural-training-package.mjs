/**
 * DATA-30 to COMPRENSIÓN-30 external package bridge disabled by Area 3 policy addendum 2026-12-12.
 * Area 2 may maintain its own source records, but this adapter must not read or
 * transform external text into an Area 3 training package.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
export const COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED = false;
const message = "La transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitada por la política operativa vigente.";
function blocked(){throw new Error(message);}
export function buildWikisourceNeuralTrainingPackage(){return blocked();}
export async function resolveWikisourcePreparedInput(){return blocked();}
async function main(){return blocked();}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname){try{await main();}catch(error){process.stderr.write(String(error?.message??error)+"\\n");process.exitCode=1;}}
