import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFormatCapabilityMatrix,
  getFormatCapability,
  FORMAT_CAPABILITY_MATRIX_VERSION,
  ING_001_FORMAT_MATRIX_TASK_ID
} from '../dist/index.js';

const ids = [
  'txt', 'markdown', 'epub', 'pdf-digital', 'pdf-scanned',
  'docx', 'raster-image', 'html', 'rtf', 'odt'
];

test('publica una matriz versionada con ID estable de backlog', () => {
  assert.equal(FORMAT_CAPABILITY_MATRIX_VERSION, '1.0.0');
  assert.equal(ING_001_FORMAT_MATRIX_TASK_ID, 'ING-001A');
});

test('incluye exactamente los formatos de texto, libros, escaneos e imágenes evaluados', () => {
  const matrix = getFormatCapabilityMatrix();
  assert.deepEqual(matrix.map((entry) => entry.id), ids);
  assert.equal(new Set(matrix.map((entry) => entry.id)).size, matrix.length);
});

test('la matriz conserva un orden determinista entre llamadas', () => {
  const first = getFormatCapabilityMatrix();
  const second = getFormatCapabilityMatrix();
  assert.strictEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
});

test('la matriz y todas sus ramas públicas son profundamente inmutables', () => {
  const matrix = getFormatCapabilityMatrix();
  assert.ok(Object.isFrozen(matrix));
  for (const entry of matrix) {
    assert.ok(Object.isFrozen(entry));
    for (const value of Object.values(entry)) {
      if (Array.isArray(value)) assert.ok(Object.isFrozen(value));
      else if (value !== null && typeof value === 'object') {
        assert.ok(Object.isFrozen(value));
        for (const child of Object.values(value)) {
          if (Array.isArray(child)) assert.ok(Object.isFrozen(child));
          else if (child !== null && typeof child === 'object') assert.ok(Object.isFrozen(child));
        }
      }
    }
  }
});

test('la búsqueda por ID devuelve la misma entrada de la matriz', () => {
  const matrix = getFormatCapabilityMatrix();
  for (const entry of matrix) {
    assert.strictEqual(getFormatCapability(entry.id), entry);
  }
});

test('la búsqueda rechaza entradas no string y no hace fallback por extensión o MIME', () => {
  for (const value of [undefined, null, 0, [], {}, '.txt', 'text/plain', 'application/pdf', 'PDF', 'TXT']) {
    assert.equal(getFormatCapability(value), null);
  }
});

test('TXT identifica el lector binario local y las codificaciones realmente soportadas', () => {
  const item = getFormatCapability('txt');
  assert.equal(item.readerOwnership, 'area-1-binary-reader');
  assert.equal(item.maturity, 'validated-local-reader');
  assert.deepEqual(item.decoding.supported, [
    'UTF-8', 'UTF-16LE', 'UTF-16BE', 'UTF-32LE', 'UTF-32BE', 'Windows-1252 explícito'
  ]);
  assert.ok(item.modules.includes('src/text-document-reader.ts'));
  assert.ok(item.modules.includes('src/byte-utf16-offset-map.ts'));
});

test('TXT no confunde la detección de encoding con una firma de formato', () => {
  const item = getFormatCapability('txt');
  assert.equal(item.detection.signatureState, 'extension-only');
  assert.deepEqual(item.detection.signatureHints, []);
  assert.ok(item.detection.caveat.toLowerCase().includes("no existe una firma binaria fiable"));
});

test('Markdown documenta su segmentación conservadora y sus brechas de front matter', () => {
  const item = getFormatCapability('markdown');
  assert.equal(item.readerOwnership, 'area-1-binary-reader');
  assert.ok(item.structure.preserved.includes('Encabezados ATX/Setext'));
  assert.ok(item.structure.preserved.includes('Fences de código'));
  assert.ok(item.structure.notProduced.some((value) => /Front matter/u.test(value)));
  assert.ok(item.notYetValidated.some((value) => /CommonMark/u.test(value)));
});

test('EPUB declara un consumidor y deja la apertura del ZIP al lector anfitrión', () => {
  const item = getFormatCapability('epub');
  assert.equal(item.readerOwnership, 'host-reader-adapter');
  assert.equal(item.maturity, 'validated-adapter-consumer');
  assert.equal(item.detection.signatureState, 'host-reader-owned');
  assert.ok(item.detection.signatureHints.some((value) => value.includes('no identifica EPUB')));
  assert.match(item.detection.caveat, /no inspecciona bytes, ZIP/u);
  assert.match(item.decoding.caveats.join(' '), /no vuelve a abrir ni descomprimir/u);
});

test('EPUB separa el orden del spine de la navegación opcional y recursos omitidos', () => {
  const item = getFormatCapability('epub');
  assert.ok(item.structure.preserved.includes('Orden del spine'));
  assert.ok(item.structure.preserved.some((value) => /Navegación/u.test(value)));
  assert.ok(item.structure.notProduced.some((value) => value.includes("imágenes/CSS/fuentes")));
  assert.ok(item.errorAndPartialSignals.includes('omittedNonlinearSpineItems'));
});

test('PDF digital mantiene páginas, referencias espaciales y outline como candidato', () => {
  const item = getFormatCapability('pdf-digital');
  assert.equal(item.readerOwnership, 'host-reader-adapter');
  assert.ok(item.structure.preserved.includes('Referencias con coordenadas y fuente'));
  assert.ok(item.structure.preserved.includes('Outline como candidato'));
  assert.ok(item.structure.notProduced.includes('Capítulos confirmados desde outline'));
  assert.ok(item.errorAndPartialSignals.includes('encrypted PDF rejected'));
});

test('PDF digital no afirma que su adaptador realice parsing de bytes', () => {
  const item = getFormatCapability('pdf-digital');
  assert.match(item.detection.caveat, /no reconoce ni analiza bytes PDF/u);
  assert.equal(item.decoding.detectionOwner, 'host-reader');
  assert.ok(item.modules.includes('src/canonical-pdf-adapter.ts'));
  assert.ok(!item.modules.includes('src/pdf-parser.ts'));
});

test('PDF escaneado se declara parcial y no se presenta como OCR end-to-end', () => {
  const item = getFormatCapability('pdf-scanned');
  assert.equal(item.maturity, 'partial-sidecar-pipeline');
  assert.equal(item.readerOwnership, 'host-reader-plus-ocr-sidecar');
  assert.equal(item.detection.mimeTypes.length, 1);
  assert.deepEqual(item.detection.mimeTypes, ['application/pdf']);
  assert.ok(item.notYetValidated.some((value) => value.includes("Motor/modelos OCR")));
  assert.ok(item.structure.notProduced.includes('Texto reconocido desde píxeles'));
});

test('el planificador PDF requiere un backend renderer inyectado y no aporta uno', () => {
  const item = getFormatCapability('pdf-scanned');
  assert.match(item.decoding.caveats.join(' '), /no proporciona un renderer PDF concreto/u);
  assert.ok(item.modules.includes('src/local-pdf-rasterizer.ts'));
  assert.ok(!item.modules.some((path) => /ocr-engine|ocr-model/u.test(path)));
});

test('DOCX declara adaptación de salida OOXML y no parser ZIP/OOXML en Área 1', () => {
  const item = getFormatCapability('docx');
  assert.equal(item.readerOwnership, 'host-reader-adapter');
  assert.match(item.detection.caveat, /no abre ZIP ni interpreta OOXML/u);
  assert.ok(item.structure.preserved.includes('Orden de párrafos'));
  assert.ok(item.structure.preserved.some((value) => /Footnotes/u.test(value)));
});

test('DOCX no interpreta not-reported como ausencia de historias auxiliares', () => {
  const item = getFormatCapability('docx');
  assert.ok(item.decoding.caveats.some((value) => /not-reported no significa/u.test(value)));
  assert.ok(item.notYetValidated.some((value) => /source\.auxiliaryStories/u.test(value)));
});

test('imagen raster independiente no se confunde con PNG usado por el rasterizador PDF', () => {
  const item = getFormatCapability('raster-image');
  assert.equal(item.maturity, 'not-implemented');
  assert.equal(item.readerOwnership, 'none');
  assert.ok(item.detection.signatureHints.some((value) => value.startsWith('PNG')));
  assert.match(item.detection.caveat, /no lee imágenes sueltas/u);
  assert.ok(item.notYetValidated.some((value) => value.includes("PNG/JPEG/TIFF")));
});

test('HTML, RTF y ODT permanecen explícitamente sin implementar', () => {
  for (const id of ['html', 'rtf', 'odt']) {
    const item = getFormatCapability(id);
    assert.equal(item.maturity, 'not-implemented');
    assert.equal(item.readerOwnership, 'none');
    assert.deepEqual(item.modules, []);
    assert.deepEqual(item.tests, []);
    assert.deepEqual(item.fidelityChecks, []);
  }
});

test('el MIME es una referencia y no una señal suficiente de autenticidad', () => {
  for (const item of getFormatCapabilityMatrix()) {
    assert.ok(item.detection.caveat.length > 20);
    assert.ok(item.detection.extensions.every((extension) => extension.startsWith('.')));
    assert.ok(item.detection.mimeTypes.every((mime) => mime.includes('/')));
  }
});

test('los límites numéricos corresponden a módulos propietarios de Área 1', () => {
  const byId = new Map(getFormatCapabilityMatrix().map((item) => [item.id, item]));
  assert.equal(byId.get('txt').limits.find((limit) => limit.name === 'sourceBytes').value, 64 * 1024 * 1024);
  assert.equal(byId.get('epub').limits.find((limit) => limit.name === 'spineDocuments').value, 2_000);
  assert.equal(byId.get('pdf-digital').limits.find((limit) => limit.name === 'pages').value, 20_000);
  assert.equal(byId.get('docx').limits.find((limit) => limit.name === 'paragraphs').value, 250_000);
  for (const item of getFormatCapabilityMatrix()) {
    for (const limit of item.limits) {
      assert.ok(limit.ownerModule.startsWith('src/'));
      assert.ok(limit.value === null || (Number.isSafeInteger(limit.value) && limit.value > 0));
    }
  }
});

test('los formatos sin implementación no inventan límites ni suites de pruebas', () => {
  for (const id of ['raster-image', 'html', 'rtf', 'odt']) {
    const item = getFormatCapability(id);
    assert.deepEqual(item.limits, []);
    assert.deepEqual(item.tests, []);
  }
});

test('todas las rutas de evidencia apuntan a módulos, documentos y pruebas del paquete', () => {
  for (const item of getFormatCapabilityMatrix()) {
    assert.ok(item.modules.every((path) => path.startsWith('src/')));
    assert.ok(item.docs.every((path) => path.startsWith('docs/')));
    assert.ok(item.tests.every((path) => path.startsWith('tests/')));
  }
});

test('no anuncia recursos externos ni servicios remotos como requisitos de la matriz', () => {
  const serialized = JSON.stringify(getFormatCapabilityMatrix());
  assert.doesNotMatch(serialized, /https?:\/\//u);
  assert.doesNotMatch(serialized, /cloud OCR|remote OCR|API externa/u);
});

test('cada formato implementado identifica al menos un módulo y una ruta de prueba', () => {
  for (const item of getFormatCapabilityMatrix().filter((entry) => entry.maturity !== 'not-implemented')) {
    assert.ok(item.modules.length > 0, item.id);
    assert.ok(item.tests.length > 0, item.id);
    assert.ok(item.fidelityChecks.length > 0, item.id);
  }
});


test('cada entrada declara un conjunto de extensiones único y normalizado', () => {
  for (const item of getFormatCapabilityMatrix()) {
    assert.equal(new Set(item.detection.extensions).size, item.detection.extensions.length);
    assert.ok(item.detection.extensions.every((extension) => extension === extension.toLowerCase()));
  }
});

test('cada entrada declara MIME de referencia único y sin espacios', () => {
  for (const item of getFormatCapabilityMatrix()) {
    assert.equal(new Set(item.detection.mimeTypes).size, item.detection.mimeTypes.length);
    assert.ok(item.detection.mimeTypes.every((mime) => mime === mime.trim() && !mime.includes(' ')));
  }
});

test('los hints de firma no se convierten en claims de detección implementada', () => {
  const matrix = getFormatCapabilityMatrix();
  for (const item of matrix) {
    if (item.detection.signatureState === 'not-implemented') {
      assert.equal(item.maturity, 'not-implemented');
    }
    if (item.detection.signatureState === 'extension-only') {
      assert.equal(item.readerOwnership, 'area-1-binary-reader');
    }
    if (item.detection.signatureState === 'host-reader-owned') {
      assert.notEqual(item.readerOwnership, 'area-1-binary-reader');
    }
  }
});

test('los límites numéricos apuntan a módulos incluidos en la misma ficha', () => {
  for (const item of getFormatCapabilityMatrix()) {
    for (const limit of item.limits) {
      assert.ok(item.modules.includes(limit.ownerModule), item.id + ':' + limit.ownerModule);
    }
  }
});

test('el PDF escaneado no se anuncia como importador de PNG/JPEG/TIFF independientes', () => {
  const scanned = getFormatCapability('pdf-scanned');
  assert.deepEqual(scanned.detection.extensions, ['.pdf']);
  assert.deepEqual(scanned.detection.mimeTypes, ['application/pdf']);
  assert.equal(getFormatCapability('raster-image').maturity, 'not-implemented');
});

test('los adaptadores anfitriones identifican una ruta explícita de entrada', () => {
  for (const id of ['epub', 'pdf-digital', 'docx']) {
    const item = getFormatCapability(id);
    assert.equal(item.readerOwnership, 'host-reader-adapter');
    assert.ok(item.structure.inputShape.length > 20);
    assert.ok(item.modules.length > 0);
  }
});

test('los resultados OCR preservan la separación entre texto digital y transcript', () => {
  const item = getFormatCapability('pdf-scanned');
  assert.ok(item.structure.preserved.some((value) => value.includes("Identidad/revisión")));
  assert.ok(item.structure.notProduced.some((value) => value.toLowerCase().includes("idioma detectado automáticamente")));
  assert.ok(item.fidelityChecks.some((value) => /separado del texto digital/u.test(value)));
});

test('las advertencias y omisiones de EPUB y DOCX no se interpretan como ausencia', () => {
  const epub = getFormatCapability('epub');
  const docx = getFormatCapability('docx');
  assert.ok(epub.errorAndPartialSignals.some((value) => /omittedNonlinear/u.test(value)));
  assert.ok(docx.decoding.caveats.some((value) => /not-reported no significa/u.test(value)));
});

test('la matriz identifica metadatos propios del formato en los adaptadores canónicos', () => {
  assert.ok(getFormatCapability('epub').metadataPreserved.includes('identifier'));
  assert.ok(getFormatCapability('pdf-digital').metadataPreserved.includes('rotation'));
  assert.ok(getFormatCapability('docx').metadataPreserved.some((value) => /styleId/u.test(value)));
});

test('el estado de madurez solo usa valores explícitamente definidos', () => {
  const allowed = new Set([
    'validated-local-reader', 'validated-adapter-consumer',
    'partial-sidecar-pipeline', 'not-implemented'
  ]);
  for (const item of getFormatCapabilityMatrix()) assert.ok(allowed.has(item.maturity));
});
