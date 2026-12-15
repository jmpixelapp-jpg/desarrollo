import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeNeuralExternalPackage, validateNarrativeNeuralRightsReviewedExternalPackage, validateNarrativeNeuralPdCc0ExternalPackage } from "../dist/index.js";
const blocked=/COMPRENSIÓN-30 bloquea corpus externos/u;
test("external neural package validators fail closed under the current Area 3 policy",()=>{
 const placeholder=[{id:"fixture-only",task:"event",text:"synthetic placeholder",label:"event",language:"es",variant:"es-ES",provenance:{origin:"external-corpus"}}];
 assert.throws(()=>validateNarrativeNeuralExternalPackage(placeholder),blocked);
 assert.throws(()=>validateNarrativeNeuralRightsReviewedExternalPackage(placeholder),blocked);
 assert.throws(()=>validateNarrativeNeuralPdCc0ExternalPackage(placeholder),blocked);
});
