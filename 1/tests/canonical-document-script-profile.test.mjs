import test from 'node:test';
import assert from 'node:assert/strict';
import { segmentTextDocument } from '../dist/structural-segmenter.js';
import { buildCanonicalTextDocumentModel } from '../dist/canonical-document-model.js';
import {
  profileCanonicalDocumentScripts as profile,
  MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS,
  MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS
} from '../dist/canonical-document-script-profile.js';

function makeModel(text, options = {}) {
  const projectId = options.projectId ?? 'project-canonical';
  const documentId = options.documentId ?? 'document-canonical';
  const revision = options.revision ?? 7;
  const sourceFormat = options.sourceFormat ?? 'md';
  const fileName = sourceFormat === 'md' ? 'fixture.md' : 'fixture.txt';
  const segmentation = segmentTextDocument({
    projectId, documentId, revision,
    document: { fileName, sourceFormat, text }
  });
  assert.notEqual(segmentation.status, 'rejected', segmentation.status === 'rejected' ? segmentation.error.message : '');
  const byteLength = Buffer.byteLength(text, 'utf8');
  const checkpoints = [{ byteOffset: 0, utf16Offset: 0 }];
  let byteOffset = 0;
  let utf16Offset = 0;
  let nextCheckpoint = 4096;
  for (const character of text) {
    byteOffset += Buffer.byteLength(character, 'utf8');
    utf16Offset += character.length;
    if (byteOffset >= nextCheckpoint) {
      checkpoints.push({ byteOffset, utf16Offset });
      while (nextCheckpoint <= byteOffset) nextCheckpoint += 4096;
    }
  }
  if (checkpoints.at(-1).byteOffset !== byteLength) {
    checkpoints.push({ byteOffset: byteLength, utf16Offset: text.length });
  }
  const document = {
    fileName, sourceFormat, encoding: 'utf-8', bom: 'none',
    byteLength, textLengthUtf16: text.length, text,
    offsetMap: {
      version: 1, encoding: 'utf-8', bomLength: 0, byteLength,
      textLengthUtf16: text.length, checkpointIntervalBytes: 4096,
      checkpoints
    }
  };
  const result = buildCanonicalTextDocumentModel({
    projectId, documentId, revision, document, segmentation
  });
  assert.notEqual(result.status, 'rejected', result.status === 'rejected' ? result.error.message : '');
  return result.model;
}

test('perfíla nodos terminales del orden canónico y preserva procedencia UTF-16', () => {
  const text = '# English title\n\nمرحبا بالعالم.\n\n- 日本語かな\n- தமிழ்\n\nCafe\u0301 😀';
  const model = makeModel(text);
  const result = profile(model);
  assert.equal(result.status, 'complete');
  assert.equal(result.source.projectId, 'project-canonical');
  assert.equal(result.source.documentId, 'document-canonical');
  assert.equal(result.source.revision, 7);
  assert.equal(result.source.documentTextLengthUtf16, text.length);
  assert.equal(result.coverage.structuralCoverageComplete, true);
  assert.equal(result.coverage.profiledBlocks, result.coverage.terminalTextBlocks);
  assert.equal(result.coverage.omittedBlocks, 0);
  assert.equal(result.language.tag, 'und');

  for (const block of result.blocks) {
    assert.equal(block.profile.source.startUtf16, block.startUtf16);
    assert.equal(block.profile.source.endUtf16, block.endUtf16);
    assert.equal(block.profile.source.blockId, block.nodeId);
    assert.equal(block.profile.source.projectId, model.identity.projectId);
    assert.equal(block.profile.source.documentId, model.identity.documentId);
    assert.equal(text.slice(block.startUtf16, block.endUtf16).length, block.profile.source.textLengthUtf16);
  }
});

test('perfila los ítems terminales de listas una sola vez, sin volver a contar el contenedor', () => {
  const text = '- uno\n- two\n';
  const model = makeModel(text);
  const result = profile(model);
  assert.equal(result.status, 'complete');
  assert.equal(result.blocks.length, 2);
  assert.deepEqual(result.blocks.map((block) => block.kind), ['list-item', 'list-item']);
  assert.equal(result.blocks.some((block) => block.kind === 'list'), false);
  assert.equal(result.coverage.terminalTextBlocks, 2);
  assert.ok(result.writingSystem.scripts.some((script) => script.code === 'Latn'));
});

test('agrega escrituras de distintos bloques como mezcla observada, no idioma detectado', () => {
  const model = makeModel('English paragraph.\n\nمرحبا بالعالم.\n');
  const result = profile(model);
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.ok(result.writingSystem.scripts.some((script) => script.code === 'Latn'));
  assert.ok(result.writingSystem.scripts.some((script) => script.code === 'Arab'));
  assert.equal(result.direction.observedFlow, 'mixed');
  assert.equal(result.language.tag, 'und');
  for (const block of result.blocks) assert.equal(block.profile.language.tag, 'und');
});

test('la escritura desconocida permanece no clasificada también en el agregado', () => {
  const result = profile(makeModel('ሰላም'));
  assert.equal(result.writingSystem.status, 'unclassified');
  assert.equal(result.writingSystem.unclassifiedLetterCount, 3);
  assert.equal(result.direction.observedFlow, 'unclassified');
  assert.equal(result.direction.blocksUnclassified, 1);
});

test('una escritura conocida junto a una no soportada queda marcada como mezcla', () => {
  const result = profile(makeModel('A ሰ'));
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.equal(result.direction.observedFlow, 'partially-determined');
  assert.equal(result.direction.blocksPartiallyDetermined, 1);
});

test('el agregado conserva la incertidumbre aunque observe también LTR y RTL', () => {
  const result = profile(makeModel('A ሰ\n\nمرحبا'));
  assert.equal(result.direction.observedFlow, 'mixed');
  assert.equal(result.direction.blocksPartiallyDetermined, 1);
  assert.equal(result.writingSystem.unclassifiedLetterCount, 1);
});

test('los bloques sin letras son neutrales y no alteran la dirección agregada', () => {
  const result = profile(makeModel('12345 — …\n\n😀👩‍🚀'));
  assert.equal(result.writingSystem.status, 'no-letters');
  assert.equal(result.writingSystem.blocksWithoutLetters, result.blocks.length);
  assert.equal(result.direction.observedFlow, 'neutral');
});

test('documento vacío o compuesto solo por separadores produce cero perfiles', () => {
  const result = profile(makeModel('\n\n'));
  assert.equal(result.status, 'complete');
  assert.equal(result.coverage.terminalTextBlocks, 0);
  assert.equal(result.coverage.profiledBlocks, 0);
  assert.equal(result.blocks.length, 0);
  assert.equal(result.direction.observedFlow, 'neutral');
});

test('conserva los offsets UTF-16 con caracteres astrales y marcas combinantes', () => {
  const text = '😀 Café e\u0301.\n\nעברית';
  const model = makeModel(text);
  const result = profile(model);
  for (const block of result.blocks) {
    assert.equal(text.slice(block.startUtf16, block.endUtf16).length, block.endUtf16 - block.startUtf16);
    assert.equal(block.profile.source.textLengthUtf16, block.endUtf16 - block.startUtf16);
  }
  assert.equal(result.direction.observedFlow, 'mixed');
});

test('un modelo estructural parcial no se promociona a completo', () => {
  const model = structuredClone(makeModel('Uno.\n\nDos.'));
  model.status = 'partial';
  const result = profile(model);
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.structuralCoverageComplete, false);
  assert.equal(result.direction.hasUnprocessedBlocks, true);
  assert.ok(result.warnings.includes('canonical-document-structure-is-partial'));
});

test('el límite de bloques omite con razón sin truncar contenido silenciosamente', () => {
  const result = profile(makeModel('Uno.\n\nDos.\n\nTres.'), { maxBlocks: 1 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledBlocks, 1);
  assert.equal(result.coverage.omittedBlocks, 2);
  assert.equal(result.omissions.length, 2);
  assert.ok(result.omissions.every((item) => item.reason === 'block-budget-exceeded'));
  assert.equal(result.direction.hasUnprocessedBlocks, true);
});

test('cuando ningún bloque puede procesarse no se informa falsamente que no hay letras', () => {
  const result = profile(makeModel('English'), { maxBlocks: 0 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledBlocks, 0);
  assert.equal(result.coverage.omittedBlocks, 1);
  assert.equal(result.writingSystem.status, 'not-profiled');
  assert.equal(result.writingSystem.coverageComplete, false);
  assert.equal(result.direction.observedFlow, 'partially-determined');
});

test('el límite total de texto conserva offsets y declara el bloque omitido', () => {
  const result = profile(makeModel('a\n\nb'), { maxTotalTextUnits: 2 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledBlocks, 1);
  assert.equal(result.coverage.omittedBlocks, 1);
  assert.equal(result.coverage.profiledTextUnitsUtf16, 2);
  assert.equal(result.coverage.omittedTextUnitsUtf16, 1);
  assert.equal(result.omissions[0].reason, 'document-text-budget-exceeded');
});

test('un bloque sobre el presupuesto de perfil individual se omite completo', () => {
  const model = makeModel('a'.repeat(256 * 1024 + 1), { sourceFormat: 'txt' });
  const result = profile(model);
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledBlocks, 0);
  assert.equal(result.coverage.omittedBlocks, 1);
  assert.equal(result.coverage.omittedTextUnitsUtf16, 256 * 1024 + 1);
  assert.equal(result.omissions[0].reason, 'block-exceeds-profile-limit');
});

test('los bloques individuales sobredimensionados consumen el presupuesto de bloques', () => {
  const text = 'a'.repeat(256 * 1024 + 1) + '\n\nb';
  const result = profile(makeModel(text, { sourceFormat: 'txt' }), { maxBlocks: 1 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledBlocks, 0);
  assert.equal(result.coverage.omittedBlocks, 2);
  assert.equal(result.omissions[0].reason, 'block-exceeds-profile-limit');
  assert.equal(result.omissions[1].reason, 'block-budget-exceeded');
});

test('valida extractos y no acepta un rango que difiera de la fuente canónica', () => {
  const model = structuredClone(makeModel('Texto fuente.'));
  const node = model.structure.nodes.find((item) => item.kind === 'paragraph');
  node.sourceRange.excerpt = 'Texto manipulado.';
  const result = profile(model);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-node');
});

test('rechaza métricas de cobertura completas cuando los nodos raíz dejan texto fuera', () => {
  const model = structuredClone(makeModel('Texto fuente.'));
  const node = model.structure.nodes.find((item) => item.kind === 'paragraph');
  node.sourceRange.endUtf16--;
  node.sourceRange.excerpt = model.text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16);
  const result = profile(model);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'canonical-integrity-mismatch');
});

test('rechaza un contenedor de lista cuyos ítems no cubren todo su rango', () => {
  const model = structuredClone(makeModel('- uno\n- dos\n'));
  const listItem = model.structure.nodes.find((item) => item.kind === 'list-item');
  listItem.sourceRange.endUtf16--;
  listItem.sourceRange.excerpt = model.text.slice(listItem.sourceRange.startUtf16, listItem.sourceRange.endUtf16);
  const result = profile(model);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'incomplete-canonical-container-coverage');
});

test('rechaza nodos cuyo índice preorden no coincide con su posición en el array', () => {
  const model = structuredClone(makeModel('# Title\n\nParagraph.'));
  const first = model.structure.nodes[1];
  const second = model.structure.nodes[2];
  const original = first.order;
  first.order = second.order;
  second.order = original;
  const result = profile(model);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-node-order');
});

test('rechaza IDs repetidos, contenedores duplicados en readingOrder y omisiones de nodos terminales', () => {
  const duplicate = structuredClone(makeModel('Uno.\n\nDos.'));
  duplicate.structure.readingOrder[1] = duplicate.structure.readingOrder[0];
  assert.equal(profile(duplicate).error.code, 'invalid-canonical-reading-order');

  const missing = structuredClone(makeModel('Uno.\n\nDos.'));
  missing.structure.readingOrder.pop();
  assert.equal(profile(missing).error.code, 'incomplete-canonical-reading-order');
});

test('rechaza una raíz válida por ID pero desplazada de la primera posición', () => {
  const model = structuredClone(makeModel('Texto.'));
  model.structure.nodes.reverse();
  for (let index = 0; index < model.structure.nodes.length; index++) {
    model.structure.nodes[index].order = index;
  }
  const result = profile(model);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-root');
});

test('rechaza raíz, versión e identidad de revisión no válidas', () => {
  const wrongRoot = structuredClone(makeModel('Uno.'));
  wrongRoot.structure.rootId = 'missing';
  assert.equal(profile(wrongRoot).error.code, 'invalid-canonical-root');

  const wrongSchema = structuredClone(makeModel('Uno.'));
  wrongSchema.schemaVersion = '9.0.0';
  assert.equal(profile(wrongSchema).error.code, 'invalid-canonical-model');

  const wrongTextLength = structuredClone(makeModel('Uno.'));
  wrongTextLength.source.textLengthUtf16++;
  assert.equal(profile(wrongTextLength).error.code, 'invalid-canonical-model');
});

test('acepta IDs de nodo canónico largos hasta el límite de la ruta generada', () => {
  const model = makeModel('Long ID.', {
    projectId: 'p'.repeat(512),
    documentId: 'd'.repeat(512)
  });
  const result = profile(model);
  assert.equal(result.status, 'complete');
  assert.ok(result.blocks[0].nodeId.length > 512);
  assert.equal(result.blocks[0].profile.source.blockId, result.blocks[0].nodeId);
});

test('rechaza límites inválidos y no permite aumentar los máximos del módulo', () => {
  const model = makeModel('Uno.');
  assert.equal(profile(model, null).error.code, 'invalid-profile-limits');
  assert.equal(profile(model, { maxBlocks: -1 }).error.code, 'invalid-profile-limits');
  assert.equal(profile(model, { maxBlocks: MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS + 1 }).error.code, 'invalid-profile-limits');
  assert.equal(profile(model, { maxTotalTextUnits: MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS + 1 }).error.code, 'invalid-profile-limits');
});

test('el resultado es determinista, inmutable y aislado por revisión', () => {
  const model = makeModel('English.\n\nمرحبا.');
  const first = profile(model);
  const second = profile(model);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.blocks), true);
  assert.equal(Object.isFrozen(first.blocks[0]), true);
  assert.equal(Object.isFrozen(first.blocks[0].profile), true);
  const otherRevision = profile(makeModel('English.\n\nمرحبا.', { revision: 8 }));
  assert.notEqual(first.source.revision, otherRevision.source.revision);
  assert.notEqual(first.blocks[0].profile.source.revision, otherRevision.blocks[0].profile.source.revision);
});
