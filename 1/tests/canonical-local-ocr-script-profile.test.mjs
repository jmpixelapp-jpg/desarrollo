import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLocalOcrPageEvidence } from '../dist/local-ocr-evidence.js';
import { profileLocalOcrPageWritingSystems } from '../dist/canonical-local-ocr-script-profile.js';

const HASH='a'.repeat(64);
const box=(x,y,width,height)=>({x,y,width,height});
const token=(id,text,startUtf16,endUtf16,x,y)=>({id,text,startUtf16,endUtf16,box:box(x,y,Math.max(8,(endUtf16-startUtf16)*8),10)});
function fixture(overrides={}) {
 return {
  projectId:'project-ocr-test',documentId:'document-ocr-test',revision:7,
  sourcePdf:{fileName:'sample.pdf',byteLength:4096,sha256:HASH},
  page:{pageNumber:2,widthPoints:612,heightPoints:792,rotation:0},
  raster:{format:'png',widthPixels:1200,heightPixels:1600,dpi:144,sha256:'b'.repeat(64),rotationApplied:false},
  engine:{id:'local-test-adapter',version:'1.0.0',execution:'local',modelId:'test-model',modelVersion:'1',modelSha256:'c'.repeat(64),requestedLanguageTags:['es','ar']},
  blocks:[{id:'block-1',order:0,role:'paragraph',box:box(10,10,500,60),lines:[
   {id:'line-1',order:0,text:'Hola mundo',box:box(11,11,220,15),tokens:[token('word-1','Hola',0,4,12,12),token('word-2','mundo',5,10,52,12)]},
   {id:'line-2',order:1,text:'مرحبا',box:box(11,30,200,15),tokens:[token('word-3','مرحبا',0,5,12,31)]}
  ]}],
  ...overrides
 };
}
function makeEvidence(overrides={}) {
 const result=buildLocalOcrPageEvidence(fixture(overrides));
 assert.notEqual(result.status,'rejected',JSON.stringify(result));
 return result.page;
}
function makeEvidenceFrom(input) {
 const result=buildLocalOcrPageEvidence(input);
 assert.notEqual(result.status,'rejected',JSON.stringify(result));
 return result.page;
}

test('perfila escritura independientemente en bloque, línea y token',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence());
 assert.equal(result.status,'complete');
 assert.equal(result.coverage.sourceBlocks,1);
 assert.equal(result.coverage.sourceLines,2);
 assert.equal(result.coverage.sourceTokens,3);
 assert.equal(result.coverage.allGranularitiesComplete,true);
 assert.equal(result.blocks[0].profile.writingSystem.status,'mixed-script');
 assert.equal(result.blocks[0].profile.direction.flow,'mixed');
 assert.equal(result.blocks[0].lines[0].profile.writingSystem.scripts[0].code,'Latn');
 assert.equal(result.blocks[0].lines[1].profile.writingSystem.scripts[0].code,'Arab');
 assert.equal(result.blocks[0].lines[1].tokens[0].profile.writingSystem.scripts[0].code,'Arab');
});
test('conserva offsets UTF-16 absolutos en tokens de líneas posteriores',()=>{
 const evidence=makeEvidence(),result=profileLocalOcrPageWritingSystems(evidence);
 assert.equal(evidence.text,'Hola mundo\nمرحبا');
 assert.equal(result.blocks[0].lines[1].startUtf16,11);
 assert.equal(result.blocks[0].lines[1].tokens[0].startUtf16,11);
 assert.equal(result.blocks[0].lines[1].tokens[0].endUtf16,16);
 assert.equal(evidence.text.slice(result.blocks[0].lines[1].tokens[0].startUtf16,result.blocks[0].lines[1].tokens[0].endUtf16),'مرحبا');
});
test('no convierte escritura Unicode en una detección de idioma',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence());
 assert.equal(result.language.tag,'und');
 assert.equal(result.language.status,'undetermined');
 for(const block of result.blocks){assert.equal(block.profile.language.tag,'und');for(const line of block.lines){assert.equal(line.profile.language.tag,'und');for(const word of line.tokens)assert.equal(word.profile.language.tag,'und');}}
});
test('evalúa claims de escritura y dirección coherentes con el texto',()=>{
 const input=fixture();input.blocks[0].scriptTag='Latn';input.blocks[0].writingDirection='ltr';input.blocks[0].lines=[input.blocks[0].lines[0]];
 const result=profileLocalOcrPageWritingSystems(makeEvidenceFrom(input));
 assert.equal(result.blocks[0].scriptClaimAssessment,'consistent');
 assert.equal(result.blocks[0].directionClaimAssessment,'consistent');
});
test('marca claims incompatibles sin reemplazar el perfil derivado del texto',()=>{
 const input=fixture();input.blocks[0].scriptTag='Arab';input.blocks[0].writingDirection='rtl';input.blocks[0].lines=[input.blocks[0].lines[0]];
 const result=profileLocalOcrPageWritingSystems(makeEvidenceFrom(input));
 assert.equal(result.blocks[0].scriptClaimAssessment,'conflict');
 assert.equal(result.blocks[0].directionClaimAssessment,'conflict');
 assert.equal(result.blocks[0].profile.writingSystem.scripts[0].code,'Latn');
});
test('distingue escritura conocida mezclada con letras de escritura no clasificada',()=>{
 const input=fixture();input.blocks[0].lines=[{id:'line-mixed',order:0,text:'Hola გამარჯობა',box:box(11,11,240,15),tokens:[]}];
 const result=profileLocalOcrPageWritingSystems(makeEvidenceFrom(input));
 assert.equal(result.blocks[0].profile.writingSystem.status,'mixed-script');
 assert.ok(result.blocks[0].profile.writingSystem.unclassifiedLetterCount>0);
 assert.equal(result.blocks[0].profile.direction.flow,'partially-determined');
 assert.ok(result.warnings.includes('one-or-more-ocr-block-letters-use-unclassified-scripts'));
});
test('el límite de bloques produce cobertura parcial y contabiliza descendientes omitidos',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence(),{maxBlocks:0});
 assert.equal(result.status,'partial');assert.equal(result.coverage.profiledBlocks,0);
 assert.equal(result.coverage.omittedBlocks,1);assert.equal(result.coverage.omittedLines,2);
 assert.equal(result.coverage.omittedTokens,3);assert.equal(result.omissions[0].reason,'block-budget-exceeded');
});
test('el límite de líneas conserva el bloque y declara línea y token omitidos',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence(),{maxLines:1});
 assert.equal(result.status,'partial');assert.equal(result.coverage.profiledBlocks,1);
 assert.equal(result.coverage.profiledLines,1);assert.equal(result.coverage.omittedLines,1);
 assert.equal(result.coverage.omittedTokens,1);assert.equal(result.blocks[0].omittedLineCount,1);
});
test('el límite de tokens no oculta la omisión de palabras',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence(),{maxTokens:1});
 assert.equal(result.status,'partial');assert.equal(result.coverage.profiledTokens,1);
 assert.equal(result.coverage.omittedTokens,2);assert.equal(result.coverage.tokenCoverageComplete,false);
 assert.equal(result.blocks[0].lines[0].tokens.length,1);
});
test('el presupuesto compartido de texto se aplica a las tres granularidades',()=>{
 const result=profileLocalOcrPageWritingSystems(makeEvidence(),{maxTotalAnalyzedTextUnits:16});
 assert.equal(result.status,'partial');assert.equal(result.coverage.profiledBlockTextUnitsUtf16,16);
 assert.equal(result.coverage.profiledLineTextUnitsUtf16,0);assert.equal(result.coverage.profiledTokenTextUnitsUtf16,0);
 assert.equal(result.coverage.totalAnalyzedTextUnitsUtf16,16);assert.equal(result.coverage.omittedLines,2);
});
test('rechaza límites inválidos en lugar de ignorarlos',()=>{
 const evidence=makeEvidence();
 assert.equal(profileLocalOcrPageWritingSystems(evidence,{maxTokens:-1}).status,'rejected');
 assert.equal(profileLocalOcrPageWritingSystems(evidence,null).status,'rejected');
});
test('rechaza evidencia ausente o malformada',()=>{
 const result=profileLocalOcrPageWritingSystems(null);
 assert.equal(result.status,'rejected');assert.equal(result.source,null);
 assert.equal(result.error.code,'invalid-local-ocr-page-evidence');
});
test('rechaza offsets de token alterados fuera de la línea fuente',()=>{
 const tampered=structuredClone(makeEvidence());
 tampered.blocks[0].lines[1].tokens[0].startUtf16=0;tampered.blocks[0].lines[1].tokens[0].endUtf16=5;
 const result=profileLocalOcrPageWritingSystems(tampered);
 assert.equal(result.status,'rejected');assert.equal(result.error.code,'invalid-canonical-ocr-token');
});
test('rechaza extractos de token que no coinciden con el texto canónico',()=>{
 const tampered=structuredClone(makeEvidence());
 tampered.blocks[0].lines[0].tokens[0].text='Adiós';tampered.blocks[0].lines[0].tokens[0].excerpt='Adiós';
 const result=profileLocalOcrPageWritingSystems(tampered);
 assert.equal(result.status,'rejected');assert.equal(result.error.code,'invalid-canonical-ocr-token');
});
test('reconcilia contadores de integridad antes de crear perfiles',()=>{
 const tampered=structuredClone(makeEvidence());tampered.integrity.tokenCount+=1;
 const result=profileLocalOcrPageWritingSystems(tampered);
 assert.equal(result.status,'rejected');assert.equal(result.error.code,'ocr-evidence-integrity-mismatch');
});
test('rechaza geometría de token fuera del contrato raster',()=>{
 const tampered=structuredClone(makeEvidence());tampered.blocks[0].lines[0].tokens[0].box.width=0;
 const result=profileLocalOcrPageWritingSystems(tampered);
 assert.equal(result.status,'rejected');assert.equal(result.error.code,'invalid-canonical-ocr-token');
});
test('propaga la parcialidad de la evidencia OCR sin afirmar cobertura completa',()=>{
 const evidence=makeEvidence({omittedRegions:1,warnings:['Una región de la página quedó fuera del presupuesto.']});
 const result=profileLocalOcrPageWritingSystems(evidence);
 assert.equal(evidence.status,'partial');assert.equal(result.status,'partial');
 assert.equal(result.coverage.evidenceCoverageComplete,false);assert.equal(result.coverage.allGranularitiesComplete,false);
});
test('acepta una página sin texto sin fabricar bloques ni idioma',()=>{
 const evidence=makeEvidence({blocks:[]}),result=profileLocalOcrPageWritingSystems(evidence);
 assert.equal(evidence.status,'no-text');assert.equal(evidence.text,'');assert.equal(result.status,'complete');
 assert.equal(result.writingSystem.status,'no-letters');assert.equal(result.language.tag,'und');
 assert.equal(result.coverage.sourceBlocks,0);
});
test('produce el mismo resultado tras serialización JSON',()=>{
 const original=makeEvidence(),roundTrip=JSON.parse(JSON.stringify(original));
 const first=profileLocalOcrPageWritingSystems(original),second=profileLocalOcrPageWritingSystems(roundTrip);
 assert.equal(JSON.stringify(first),JSON.stringify(second));
});
test('congela su salida sin congelar ni modificar la entrada del llamador',()=>{
 const input=JSON.parse(JSON.stringify(makeEvidence())),result=profileLocalOcrPageWritingSystems(input);
 assert.equal(result.status,'complete');assert.equal(Object.isFrozen(input),false);
 assert.equal(Object.isFrozen(input.blocks[0].box),false);assert.equal(Object.isFrozen(result),true);
 assert.equal(Object.isFrozen(result.blocks),true);assert.equal(Object.isFrozen(result.blocks[0].box),true);
});
