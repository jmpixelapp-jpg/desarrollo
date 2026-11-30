import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalPdfImport } from '../dist/canonical-pdf-adapter.js';
import { buildCanonicalTextDocumentModel } from '../dist/canonical-document-model.js';
import {
  profileCanonicalPdfPagesAndSpatialText as profile,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_PAGES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS
} from '../dist/canonical-pdf-script-profile.js';

const projectId = 'project-pdf';
const documentId = 'pdf-script';
const revision = 4;
const bookId = 'pdf-book';
const bookRevision = 2;
const utf8 = value => new TextEncoder().encode(value);

function makeDocument(text) {
  const bytes = utf8(text);
  const checkpoints = [{ byteOffset: 0, utf16Offset: 0 }];
  let byteOffset = 0;
  let utf16Offset = 0;
  let nextCheckpoint = 4096;
  for (const character of text) {
    byteOffset += utf8(character).length;
    utf16Offset += character.length;
    if (byteOffset >= nextCheckpoint) {
      checkpoints.push({ byteOffset, utf16Offset });
      while (nextCheckpoint <= byteOffset) nextCheckpoint += 4096;
    }
  }
  if (checkpoints.at(-1).byteOffset !== bytes.length) {
    checkpoints.push({ byteOffset: bytes.length, utf16Offset: text.length });
  }
  const lineCount = text.split(/\r\n|\r|\n/u).length;
  const segmentation = {
    contractVersion: '1.0.0',
    engineVersion: '0.1.0',
    operation: 'segment-structural-text',
    status: 'complete',
    source: {
      projectId, documentId, revision, sourceFormat: 'txt',
      textLengthUtf16: text.length, lineCount
    },
    blocks: [{
      id: 'pdf-body', kind: 'paragraph', start: 0, end: text.length,
      lineStart: 1, lineEnd: lineCount, excerpt: text
    }],
    separators: [],
    issues: [],
    omittedIssues: 0,
    reconstruction: {
      exact: true,
      coveredUnitsUtf16: text.length,
      uncoveredUnitsUtf16: 0
    }
  };
  const result = buildCanonicalTextDocumentModel({
    projectId, documentId, revision,
    document: {
      fileName: 'pdf-derived.txt',
      sourceFormat: 'txt',
      encoding: 'utf-8',
      bom: 'none',
      byteLength: bytes.length,
      textLengthUtf16: text.length,
      text,
      offsetMap: {
        version: 1, encoding: 'utf-8', bomLength: 0,
        byteLength: bytes.length, textLengthUtf16: text.length,
        checkpointIntervalBytes: 4096,
        checkpoints
      }
    },
    segmentation
  });
  assert.notEqual(result.status, 'rejected');
  return result.model;
}

function buildPdf(pageTexts, options = {}) {
  const pages = [];
  let text = '';
  let offset = 0;
  let seenTextPage = false;
  for (let index = 0; index < pageTexts.length; index++) {
    const pageText = pageTexts[index];
    let start = offset;
    let end = offset;
    if (pageText.length > 0) {
      if (seenTextPage) {
        text += '\n\n';
        offset += 2;
        start = offset;
      }
      text += pageText;
      offset += pageText.length;
      end = offset;
      seenTextPage = true;
    }
    pages.push({
      pageNumber: index + 1,
      width: 612,
      height: 792,
      rotation: options.rotations?.[index] ?? 0,
      text: pageText,
      start,
      end,
      lineCount: pageText.length === 0 ? 0 : pageText.split(/\r\n|\r|\n/u).length,
      columnEstimate: options.columns?.[index] ?? 1
    });
  }

  const sourceReferences = [];
  if (options.withReferences !== false) {
    for (const page of pages) {
      if (page.text.length === 0) continue;
      const lines = page.text.split(/\r\n|\r|\n/u);
      let localOffset = 0;
      for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];
        if (line.length > 0) {
          sourceReferences.push({
            start: page.start + localOffset,
            end: page.start + localOffset + line.length,
            pageNumber: page.pageNumber,
            lineIndex,
            contentObjectNumber: page.pageNumber * 100 + lineIndex,
            sourceKind: 'page-content',
            x: 54,
            y: 720 - lineIndex * 18,
            width: Math.max(1, line.length * 6),
            height: 12,
            fontSize: 12
          });
        }
        localOffset += line.length + 1;
      }
    }
  }

  const source = {
    fileName: 'writing-sample.pdf',
    mediaType: 'application/pdf',
    byteLength: 4096,
    sourceFormat: 'pdf',
    title: 'Writing Sample',
    language: 'en',
    text,
    pages,
    sourceReferences,
    auxiliaryContent: options.auxiliaryContent ?? [],
    navigationReferences: [],
    outline: [],
    warnings: options.warnings ?? [],
    partial: options.partial ?? false,
    encrypted: false,
    unmappedGlyphs: options.unmappedGlyphs ?? 0,
    unsupportedStreams: options.unsupportedStreams ?? 0
  };
  const result = buildCanonicalPdfImport({
    projectId, documentId, revision, bookId, bookRevision,
    source,
    document: makeDocument(text)
  });
  assert.notEqual(result.status, 'rejected', result.status === 'rejected' ? result.error.message : '');
  return result.result;
}

test('perfila las páginas y referencias espaciales conservando el orden y offsets absolutos', () => {
  const pdf = buildPdf(['First page\nSecond line', 'مرحبا بالعالم']);
  const result = profile(pdf);
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.pages.map(page => page.pageNumber), [1, 2]);
  assert.deepEqual(result.spatialReferences.map(ref => ref.pageNumber), [1, 1, 2]);
  assert.equal(result.coverage.pageCoverageComplete, true);
  assert.equal(result.coverage.spatialReferenceCoverageComplete, true);
  assert.equal(result.coverage.auxiliaryContentCoverageComplete, true);
  assert.equal(result.coverage.unassignedInterPageUnitsUtf16, 2);
  assert.equal(result.language.tag, 'und');
  for (const page of result.pages) {
    assert.equal(page.profile.source.textLengthUtf16, pdf.pages[page.pageNumber - 1].text.length);
    assert.equal(page.profile.source.startUtf16, page.startUtf16);
  }
});

test('identifica escritura RTL en la página árabe sin inferir idioma', () => {
  const result = profile(buildPdf(['مرحبا بالعالم']));
  assert.equal(result.pages[0].profile.direction.flow, 'rtl');
  assert.ok(result.pages[0].profile.writingSystem.scripts.some(script => script.code === 'Arab'));
  assert.equal(result.language.tag, 'und');
});

test('agrega escrituras mixtas dentro de una página', () => {
  const result = profile(buildPdf(['English مرحبا']));
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.equal(result.direction.observedFlow, 'mixed');
  assert.ok(result.writingSystem.scripts.some(script => script.code === 'Latn'));
  assert.ok(result.writingSystem.scripts.some(script => script.code === 'Arab'));
});

test('perfila una referencia espacial y conserva rectángulo, fuente y línea', () => {
  const result = profile(buildPdf(['A Japanese line 日本語']));
  const reference = result.spatialReferences[0];
  assert.equal(reference.excerpt, 'A Japanese line 日本語');
  assert.equal(reference.coordinate.x, 54);
  assert.equal(reference.coordinate.y, 720);
  assert.equal(reference.coordinate.coordinateSpace, 'pdf-page-user-space');
  assert.equal(reference.sourceKind, 'page-content');
  assert.ok(reference.profile.writingSystem.scripts.some(script => script.code === 'Hani'));
});

test('conserva UTF-16 absoluto con emojis y marcas combinantes en página y referencia', () => {
  const text = '😀 Café e\u0301.';
  const result = profile(buildPdf([text]));
  const page = result.pages[0];
  const reference = result.spatialReferences[0];
  assert.equal(page.profile.source.startUtf16, 0);
  assert.equal(page.profile.source.endUtf16, text.length);
  assert.equal(reference.profile.source.startUtf16, 0);
  assert.equal(reference.profile.source.endUtf16, text.length);
  assert.equal(reference.endUtf16 - reference.startUtf16, text.length);
});

test('preserva páginas vacías sin inventar texto ni perder el siguiente offset', () => {
  const pdf = buildPdf(['Page one', '', 'Page three']);
  const result = profile(pdf);
  assert.equal(result.status, 'complete');
  assert.equal(result.pages.length, 3);
  assert.equal(result.pages[1].textLengthUtf16, 0);
  assert.equal(result.pages[1].profile.writingSystem.status, 'no-letters');
  assert.equal(result.pages[2].startUtf16, 'Page one\n\n'.length);
});

test('declara ausencia de evidencia espacial aunque el texto completo de página esté perfilado', () => {
  const result = profile(buildPdf(['No coordinate runs'], { withReferences: false }));
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.pageCoverageComplete, true);
  assert.equal(result.coverage.spatialEvidenceAvailable, false);
  assert.equal(result.coverage.spatialEvidenceCoverageComplete, false);
  assert.ok(result.warnings.includes('pdf-reader-provided-no-spatial-text-references'));
});

test('el presupuesto de páginas omite páginas completas y sus referencias', () => {
  const result = profile(buildPdf(['Page one', 'Page two']), { maxPages: 1 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledPages, 1);
  assert.equal(result.coverage.omittedPages, 1);
  assert.equal(result.coverage.omittedSpatialReferences, 1);
  assert.equal(result.pageOmissions[0].reason, 'page-budget-exceeded');
  assert.equal(result.spatialReferenceOmissions[0].reason, 'parent-page-not-profiled');
});

test('el presupuesto de referencias se comparte entre las páginas', () => {
  const result = profile(buildPdf(['One line', 'Two line']), { maxReferences: 1 });
  assert.equal(result.coverage.profiledSpatialReferences, 1);
  assert.equal(result.coverage.omittedSpatialReferences, 1);
  assert.equal(result.spatialReferenceOmissions[0].reason, 'reference-budget-exceeded');
});

test('el presupuesto de texto cuenta página y referencias, sin reiniciarse', () => {
  const result = profile(buildPdf(['abc']), { maxTotalTextUnits: 3 });
  assert.equal(result.coverage.profiledPages, 1);
  assert.equal(result.coverage.profiledPageTextUnitsUtf16, 3);
  assert.equal(result.coverage.totalProcessedTextUnitsUtf16, 3);
  assert.equal(result.coverage.omittedSpatialReferences, 1);
  assert.equal(result.spatialReferenceOmissions[0].reason, 'total-text-budget-exceeded');
});

test('una página que supera el límite individual se omite íntegra', () => {
  const longText = 'a'.repeat(256 * 1024 + 1);
  const result = profile(buildPdf([longText], { withReferences: false }));
  assert.equal(result.coverage.profiledPages, 0);
  assert.equal(result.coverage.omittedPages, 1);
  assert.equal(result.pageOmissions[0].reason, 'page-text-exceeds-profile-limit');
  assert.equal(result.writingSystem.status, 'not-profiled');
});

test('la cobertura de texto sigue parcial si el PDF importado ya tenía advertencias', () => {
  const pdf = buildPdf(['Recoverable text'], { warnings: ['Unmapped glyphs replaced.'], unmappedGlyphs: 1 });
  const result = profile(pdf);
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.pageCoverageComplete, true);
  assert.equal(result.coverage.sourceExtractionComplete, false);
  assert.equal(result.writingSystem.coverageComplete, false);
});

test('reporta revisión de layout para columnas y páginas rotadas', () => {
  const pdf = buildPdf(['Two columns maybe'], { rotations: [90], columns: [2] });
  const result = profile(pdf);
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.layoutInterpretationComplete, false);
  assert.equal(result.coverage.sourceExtractionComplete, true);
  assert.ok(result.warnings.includes('pdf-page-columns-or-rotation-require-layout-aware-interpretation'));
  assert.equal(result.pages[0].rotation, 90);
  assert.equal(result.pages[0].columnEstimate, 2);
});

test('rechaza geometría inválida en referencias de anotaciones auxiliares', () => {
  const pdf = structuredClone(buildPdf(['Body text']));
  pdf.auxiliaryContent = [{
    kind: 'annotation',
    pageNumber: 1,
    text: 'Note',
    sourceReferences: [{
      startUtf16: 0, endUtf16: 4, excerpt: 'Note', pageNumber: 1,
      contentObjectNumber: 777, sourceKind: 'annotation',
      x: 10, y: 100, width: Number.NaN, height: 10, fontSize: 10,
      lineIndex: 0, coordinateSpace: 'pdf-page-user-space'
    }]
  }];
  const result = profile(pdf);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-auxiliary-reference');
});

test('perfila anotaciones como una capa independiente con referencias y offsets locales', () => {
  const auxiliary = [{
    kind: 'annotation',
    pageNumber: 1,
    text: 'Nota al margen مرحبا',
    sourceReferences: [{
      start: 0, end: 'Nota al margen مرحبا'.length, pageNumber: 1, lineIndex: 0,
      contentObjectNumber: 777, sourceKind: 'annotation',
      x: 10, y: 100, width: 90, height: 10, fontSize: 10
    }]
  }];
  const pdf = buildPdf(['Body text'], { auxiliaryContent: auxiliary });
  const result = profile(pdf);
  assert.equal(result.status, 'complete');
  assert.equal(result.source.auxiliaryContentCount, 1);
  assert.equal(result.source.auxiliaryTextUnitsUtf16, auxiliary[0].text.length);
  assert.equal(result.source.auxiliaryReferenceCount, 1);
  assert.equal(result.coverage.profiledAuxiliaryContents, 1);
  assert.equal(result.coverage.profiledAuxiliaryReferences, 1);
  assert.equal(result.coverage.auxiliaryContentCoverageComplete, true);
  assert.equal(result.auxiliaryContent[0].kind, 'annotation');
  assert.equal(result.auxiliaryContent[0].profile.source.startUtf16, 0);
  assert.equal(result.auxiliaryReferences[0].startUtf16, 0);
  assert.equal(result.auxiliaryReferences[0].endUtf16, auxiliary[0].text.length);
  assert.equal(result.auxiliaryReferences[0].profile.source.startUtf16, 0);
  assert.equal(result.auxiliaryReferences[0].pageNumber, 1);
  assert.ok(result.auxiliaryContent[0].profile.writingSystem.scripts.some(script => script.code === 'Arab'));
  assert.equal(result.pages[0].profile.source.textLengthUtf16, 'Body text'.length);
  assert.equal(result.pages[0].startUtf16, 0);
});

test('perfila campos AcroForm documentales en página cero sin inventar un widget', () => {
  const auxiliary = [{ kind: 'acroform', pageNumber: 0, text: 'author name', sourceReferences: [] }];
  const result = profile(buildPdf(['Body text'], { auxiliaryContent: auxiliary }));
  assert.equal(result.status, 'complete');
  assert.equal(result.auxiliaryContent[0].pageNumber, 0);
  assert.equal(result.auxiliaryContent[0].kind, 'acroform');
  assert.equal(result.auxiliaryContent[0].profile.source.startUtf16, 0);
  assert.equal(result.auxiliaryReferences.length, 0);
  assert.equal(result.coverage.auxiliaryContentCoverageComplete, true);
});

test('el presupuesto propio de bloques auxiliares omite el bloque y sus referencias', () => {
  const auxiliary = [{
    kind: 'annotation', pageNumber: 1, text: 'Note',
    sourceReferences: [{
      start: 0, end: 4, pageNumber: 1, lineIndex: 0,
      contentObjectNumber: 778, sourceKind: 'annotation',
      x: 1, y: 2, width: 10, height: 5, fontSize: 8
    }]
  }];
  const result = profile(buildPdf(['Body text'], { auxiliaryContent: auxiliary }), { maxAuxiliaryContent: 0 });
  assert.equal(result.coverage.omittedAuxiliaryContents, 1);
  assert.equal(result.coverage.omittedAuxiliaryReferences, 1);
  assert.equal(result.auxiliaryContentOmissions[0].reason, 'auxiliary-content-budget-exceeded');
  assert.equal(result.auxiliaryReferenceOmissions[0].reason, 'parent-auxiliary-content-not-profiled');
  assert.equal(result.auxiliaryContent.length, 0);
  assert.equal(result.status, 'partial');
});

test('el presupuesto de referencias auxiliares es independiente del texto del bloque', () => {
  const auxiliary = [{
    kind: 'annotation', pageNumber: 1, text: 'Note',
    sourceReferences: [{
      start: 0, end: 4, pageNumber: 1, lineIndex: 0,
      contentObjectNumber: 779, sourceKind: 'annotation',
      x: 1, y: 2, width: 10, height: 5, fontSize: 8
    }]
  }];
  const result = profile(buildPdf(['Body text'], { auxiliaryContent: auxiliary }), { maxAuxiliaryReferences: 0 });
  assert.equal(result.coverage.profiledAuxiliaryContents, 1);
  assert.equal(result.coverage.omittedAuxiliaryReferences, 1);
  assert.equal(result.auxiliaryContent[0].omittedReferenceCount, 1);
  assert.equal(result.auxiliaryReferenceOmissions[0].reason, 'auxiliary-reference-budget-exceeded');
  assert.equal(result.status, 'partial');
});

test('el presupuesto UTF-16 compartido incluye bloques y referencias auxiliares después del cuerpo', () => {
  const auxiliary = [{
    kind: 'annotation', pageNumber: 1, text: 'note',
    sourceReferences: [{
      start: 0, end: 4, pageNumber: 1, lineIndex: 0,
      contentObjectNumber: 780, sourceKind: 'annotation',
      x: 1, y: 2, width: 10, height: 5, fontSize: 8
    }]
  }];
  const result = profile(buildPdf(['Body'], { auxiliaryContent: auxiliary }), { maxTotalTextUnits: 8 });
  assert.equal(result.coverage.totalProcessedTextUnitsUtf16, 8);
  assert.equal(result.coverage.omittedAuxiliaryContents, 1);
  assert.equal(result.auxiliaryContentOmissions[0].reason, 'total-text-budget-exceeded');
  assert.equal(result.status, 'partial');
});

test('rechaza límites auxiliares por encima del máximo permitido', () => {
  const pdf = buildPdf(['Body text']);
  assert.equal(profile(pdf, {
    maxAuxiliaryContent: MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT + 1
  }).error.code, 'invalid-pdf-script-profile-limits');
  assert.equal(profile(pdf, {
    maxAuxiliaryReferences: MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES + 1
  }).error.code, 'invalid-pdf-script-profile-limits');
});

test('rechaza un rango de página cuyo extracto ya no coincide con el snapshot', () => {
  const pdf = structuredClone(buildPdf(['Valid page']));
  pdf.pages[0].text = 'Tampered page';
  const result = profile(pdf);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-pdf-page');
});

test('rechaza páginas repetidas o fuera de secuencia', () => {
  const pdf = structuredClone(buildPdf(['One', 'Two']));
  pdf.pages[1].pageNumber = 1;
  assert.equal(profile(pdf).error.code, 'invalid-canonical-pdf-page');
});

test('rechaza una referencia cuyo extracto fue alterado', () => {
  const pdf = structuredClone(buildPdf(['Valid reference']));
  pdf.textReferences[0].excerpt = 'Changed';
  assert.equal(profile(pdf).error.code, 'canonical-pdf-spatial-reference-mismatch');
});

test('rechaza una referencia espacial que cae fuera del rango de la página', () => {
  const pdf = structuredClone(buildPdf(['One', 'Two']));
  pdf.textReferences[0].endUtf16 = pdf.pages[1].endUtf16;
  pdf.textReferences[0].excerpt = pdf.document.text.slice(pdf.textReferences[0].startUtf16, pdf.textReferences[0].endUtf16);
  assert.equal(profile(pdf).error.code, 'canonical-pdf-spatial-reference-mismatch');
});

test('rechaza referencias espaciales solapadas', () => {
  const pdf = structuredClone(buildPdf(['First line\nSecond line']));
  pdf.textReferences[1].startUtf16 = pdf.textReferences[0].startUtf16;
  pdf.textReferences[1].excerpt = pdf.document.text.slice(pdf.textReferences[1].startUtf16, pdf.textReferences[1].endUtf16);
  assert.equal(profile(pdf).error.code, 'canonical-pdf-spatial-reference-mismatch');
});

test('rechaza geometría espacial no finita', () => {
  const pdf = structuredClone(buildPdf(['Geometry']));
  pdf.textReferences[0].x = Number.NaN;
  assert.equal(profile(pdf).error.code, 'invalid-canonical-pdf-spatial-reference');
});

test('rechaza estructuras ausentes o raíces malformadas sin lanzar excepciones', () => {
  const missingDocumentStructure = structuredClone(buildPdf(['Missing structure.']));
  delete missingDocumentStructure.document.structure;
  const documentResult = profile(missingDocumentStructure);
  assert.equal(documentResult.status, 'rejected');
  assert.equal(documentResult.error.code, 'invalid-canonical-pdf-import');

  const missingBookChildren = structuredClone(buildPdf(['Missing book children.']));
  delete missingBookChildren.book.structure.nodes[0].childIds;
  const bookResult = profile(missingBookChildren);
  assert.equal(bookResult.status, 'rejected');
  assert.equal(bookResult.error.code, 'invalid-pdf-canonical-book-root');

  const emptyRootId = structuredClone(buildPdf(['Empty root ID.']));
  emptyRootId.book.structure.nodes[0].id = '';
  assert.equal(profile(emptyRootId).error.code, 'invalid-pdf-canonical-book-root');

  const emptyLeafId = structuredClone(buildPdf(['Empty leaf ID.']));
  emptyLeafId.book.structure.nodes[1].id = '';
  assert.equal(profile(emptyLeafId).error.code, 'pdf-book-document-reference-mismatch');
});

test('rechaza métricas de cobertura documental que no cuadran con el texto', () => {
  const pdf = structuredClone(buildPdf(['Integrity metrics.']));
  pdf.document.integrity.coveredUnitsUtf16 = pdf.document.text.length - 1;
  const result = profile(pdf);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-pdf-document-model');
});

test('rechaza un árbol canónico documental con raíz inexistente', () => {
  const pdf = structuredClone(buildPdf(['Canonical tree.']));
  pdf.document.structure.rootId = 'missing-root';
  const result = profile(pdf);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-canonical-pdf-document-model');
});

test('rechaza un libro PDF con hijos adicionales o métricas de contenedores falsas', () => {
  const extraChild = structuredClone(buildPdf(['Book root.']));
  extraChild.book.structure.nodes[0].childIds.push('unregistered-child');
  assert.equal(profile(extraChild).error.code, 'invalid-pdf-canonical-book-root');

  const wrongMetrics = structuredClone(buildPdf(['Book metrics.']));
  wrongMetrics.book.integrity.containerCount = 1;
  assert.equal(profile(wrongMetrics).error.code, 'pdf-book-document-reference-mismatch');
});

test('rechaza una referencia documental de otra revisión', () => {
  const pdf = structuredClone(buildPdf(['Revision']));
  const ref = pdf.book.structure.nodes.find(node => node.kind === 'document').documentRef;
  ref.revision++;
  assert.equal(profile(pdf).error.code, 'pdf-book-document-reference-mismatch');
});

test('rechaza un snapshot de texto asociado a otro proyecto', () => {
  const pdf = structuredClone(buildPdf(['Project']));
  pdf.document.identity.projectId = 'other-project';
  assert.equal(profile(pdf).error.code, 'pdf-canonical-identity-mismatch');
});

test('rechaza referencias con orden de páginas inconsistente', () => {
  const pdf = structuredClone(buildPdf(['First', 'Second']));
  pdf.textReferences.reverse();
  assert.equal(profile(pdf).error.code, 'canonical-pdf-spatial-reference-mismatch');
});

test('rechaza un presupuesto inválido o superior al máximo', () => {
  const pdf = buildPdf(['Limits']);
  assert.equal(profile(pdf, null).error.code, 'invalid-pdf-script-profile-limits');
  assert.equal(profile(pdf, { maxPages: -1 }).error.code, 'invalid-pdf-script-profile-limits');
  assert.equal(profile(pdf, { maxPages: MAX_CANONICAL_PDF_SCRIPT_PROFILE_PAGES + 1 }).error.code, 'invalid-pdf-script-profile-limits');
  assert.equal(profile(pdf, { maxReferences: MAX_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES + 1 }).error.code, 'invalid-pdf-script-profile-limits');
  assert.equal(profile(pdf, { maxTotalTextUnits: MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS + 1 }).error.code, 'invalid-pdf-script-profile-limits');
});

test('publica los presupuestos predeterminados de forma estable', () => {
  assert.equal(DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES, 5_000);
  assert.equal(DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES, 50_000);
  assert.equal(DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS, 64 * 1024 * 1024);
});

test('la salida es determinista, inmutable y conserva la geometría por referencia', () => {
  const pdf = buildPdf(['English', 'مرحبا']);
  const first = profile(pdf);
  const second = profile(pdf);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.pages), true);
  assert.equal(Object.isFrozen(first.pages[0]), true);
  assert.equal(Object.isFrozen(first.spatialReferences), true);
  assert.equal(Object.isFrozen(first.spatialReferences[0].coordinate), true);
  assert.equal(Object.isFrozen(first.spatialReferences[0].profile), true);
});
