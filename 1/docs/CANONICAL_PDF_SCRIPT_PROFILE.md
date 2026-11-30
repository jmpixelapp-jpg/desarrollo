# Perfil Unicode de páginas y referencias espaciales PDF

**Capacidad:** LNG-010  
**Módulo:** src/canonical-pdf-script-profile.ts  
**API pública:** profileCanonicalPdfPagesAndSpatialText  
**Estado:** primera versión parcial; 31 pruebas definidas, ejecución integrada pendiente.

## 1. Propósito

Perfilar la escritura y las señales direccionales en dos escalas distintas de una importación PDF digital:
1. **Página completa:** usa el texto exacto asociado al rango UTF-16 de cada página en el snapshot canónico.
2. **Referencia espacial:** usa cada extracto que el adaptador PDF vinculó con página, línea, objeto de contenido y rectángulo de coordenadas PDF.

No vuelve a abrir ni interpreta PDF, no cambia el orden de lectura y no inventa geometría. La operación consume CanonicalPdfImportResult y retiene los datos que el lector ya proporcionó.

## 2. Validación y procedencia

Antes del perfilado comprueba:
- versión del import result, formato, identidad del libro y del documento;
- relación única entre el nodo hoja del libro y el snapshot canónico PDF;
- proyecto, revisión, raíz, esquema, formato textual y longitudes de la referencia documental;
- raíz/orden mínimo del libro de un solo documento;
- UTF-16 válido en el texto canónico;
- secuencia de páginas numeradas desde 1;
- extracto literal de cada página contra document.text.slice(startUtf16,endUtf16);
- continuidad de páginas y separadores intermedios de dos unidades UTF-16, conforme al contrato del adaptador;
- referencias espaciales ordenadas, no solapadas, dentro del rango de su página y con extracto literal;
- geometría numérica finita, línea válida y sistema de coordenadas pdf-page-user-space.

La promoción controlada de un documento textual complete a una referencia de libro partial solo se acepta cuando el import result exterior del adaptador también declara partial, manteniendo las garantías de identidad y longitud.

## 3. Dos capas que no se suman dos veces

El resumen de escrituras se calcula **solo sobre el texto completo de cada página**. Las referencias espaciales producen perfiles adicionales por extracto/rectángulo, pero no se suman a los conteos de página: hacerlo contaría el mismo texto dos veces.

Cada página conserva:
- número y dimensiones;
- rotación y estimación de columnas;
- rango UTF-16 absoluto y longitud textual;
- perfil de escrituras/dirección;
- referencias suministradas, perfiladas y omitidas.

Cada referencia espacial conserva:
- índice estable dentro de textReferences[];
- página y rango UTF-16 absoluto;
- excerpt literal;
- clase de origen y número de objeto PDF;
- x, y, ancho, alto, tamaño de fuente, línea y sistema de coordenadas;
- perfil Unicode independiente de ese fragmento.

Los saltos de dos unidades entre páginas permanecen fuera del texto de cada página y se contabilizan como unassignedInterPageUnitsUtf16.

## 4. Presupuestos

Todos los textos analizados comparten el mismo presupuesto de unidades UTF-16: primero se procesa el texto de página; después, los extractos espaciales. La segunda capa consume presupuesto aunque sus caracteres estén contenidos en la primera, porque supone trabajo computacional adicional.

| Límite | Predeterminado | Máximo |
|---|---:|---:|
| Páginas examinadas | 5.000 | 20.000 (límite PDF) |
| Referencias espaciales examinadas | 50.000 | 1.000.000 |
| Texto total procesado entre páginas y referencias | 64 Mi unidades UTF-16 | 100 Mi unidades UTF-16 |
| Texto por página/referencia | 256 Ki unidades UTF-16 | límite heredado de LNG-007 |
| Detalles de omisión guardados por capa | — | 10.000 |

Los bloques que superan el límite individual o el presupuesto compartido se omiten íntegros. Las páginas omitidas propagan la omisión a sus referencias con razón parent-page-not-profiled.

## 5. Cobertura y estados

Los estados se separan para evitar conclusiones engañosas:
- pageCoverageComplete: todas las páginas se perfilaron;
- sourceExtractionComplete: la importación, documento, libro y extracción no contienen estado parcial, glifos no mapeados ni streams sin recuperar;
- writingSystem.coverageComplete: páginas y fuente tienen cobertura completa;
- spatialReferenceCoverageComplete: todas las referencias suministradas fueron perfiladas;
- spatialEvidenceAvailable: el lector entregó al menos una referencia espacial;
- spatialEvidenceCoverageComplete: hay evidencia espacial y se procesaron todas las referencias con fuente completa.

El resultado global es partial si la extracción ya era parcial, alguna página/referencia espacial se omitió, el lector no proporcionó referencias espaciales, o no se pudieron perfilar todos los bloques y referencias auxiliares. `coverage.auxiliaryContentCoverageComplete` solo es verdadero cuando todos los bloques y sus referencias fueron perfilados. La etiqueta de idioma permanece und.

## 6. Contenido auxiliar y layout

Anotaciones y campos AcroForm se perfilan como una tercera capa independiente. La salida incluye un registro por bloque en `auxiliaryContent[]` y, cuando el lector suministra geometría/origen, uno por extracto en `auxiliaryReferences[]`. Cada perfil usa offsets UTF-16 locales a su bloque; no se convierte a un rango del cuerpo. Se conserva `pageNumber: 0` para campos AcroForm sin widget/página, sin inventar ubicación visual. Los conteos de escrituras del cuerpo siguen agregándose exclusivamente desde las páginas; las métricas auxiliares se informan por separado.

La rotación y la estimación de columnas se conservan. Si una página está rotada o tiene más de una columna estimada, se añade una advertencia de que el resultado no resuelve la lectura visual/espacial de columnas. El orden de texto utilizado es el ya entregado por el lector PDF.

## 7. Alcance lingüístico

El perfil identifica los scripts cubiertos por LNG-007 y dirección heurística. No detecta idioma ni variante; no distingue árabe/urdu/persa, chino/japonés cuando solo hay Han, o variantes regionales. El método direccional no implementa Unicode Bidirectional Algorithm completo. No hay tokenización, segmentación de oraciones ni clasificación semántica por cuadro.

**No cubre OCR.** Un PDF escaneado sin capa digital de texto necesita el pipeline OCR local, rasterización, modelos por escritura, confianza calibrada y evidencia por región. Que el import result PDF acepte perfiles no demuestra OCR funcional.

## 8. Pruebas definidas

tests/canonical-pdf-script-profile.test.mjs contiene 36 escenarios:
- páginas múltiples y orden absoluto;
- RTL, escrituras mixtas, japonés y Unicode astral/combining marks;
- líneas espaciales con geometría conservada;
- páginas vacías y ausencia de referencias;
- presupuestos de páginas, referencias y texto compartido;
- página individual sobredimensionada;
- importaciones parciales, rotación, columnas y contenido auxiliar;
- perfilado separado de anotaciones/AcroForm, página 0, offsets locales y presupuestos independientes/compartidos;
- extractos/rangos/páginas/referencias/identidades corruptos;
- límites, determinismo e inmutabilidad.

**Ejecución validada:** CI integrada [#46467134816](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46467134816) para el commit `954498d7deb04f7757ca97cf41132cae11c5cf8c`: typecheck/build 1/2/3 aprobados; Área 1 538/538; Área 2 495/495; Área 3 887/887; integración cruzada 20/20. Los 36 escenarios de este perfil están incluidos en la suite de Área 1. No se afirma que esta aprobación valide OCR, detección de idioma ni cobertura de los 30 idiomas.

## 9. Pendientes

- Ejecutar typecheck/build y la suite completa del área 1 en un solo SHA.
- Añadir perfiles OCR por token/línea/bloque con geometría y confianza calibrada cuando exista motor local real.
- Extender el patrón a páginas/recursos EPUB y saltos de página DOCX, sin convertir marcadores editoriales en páginas impresas no verificadas.
- Crear fixtures por idioma, variante, formato, layout, escritura mixta y calidad de extracción.
- Mantener LANG-02 (detección de idioma/variante/mezcla) como pendiente hasta disponer de detector independiente y calibración.


### Integridad del libro PDF

La operación restringe la forma recibida a la salida canónica de un único PDF: raíz book al inicio, exactamente un hijo document, orden de lectura único y métricas de documentos/contenedores coherentes con documentRef. Se añadieron regresiones de hijo no registrado y métricas de contenedor manipuladas. LNG-010 suma 36 escenarios; los 36 quedaron incluidos en la suite de Área 1 aprobada por CI #46467134816.


### Estado explícito de interpretación del layout

La salida incorpora `coverage.layoutInterpretationComplete`. Vale falso si alguna página tiene `rotation % 360 !== 0` o `columnEstimate > 1`. En tal caso el resultado global permanece `partial`, aunque todas las páginas y referencias se hayan perfilado y la extracción textual sea completa. `sourceExtractionComplete` y `writingSystem.coverageComplete` siguen describiendo la cobertura del texto; no se confunden con la interpretación visual del layout. La regresión de rotación/columnas verifica ambas señales.

También expone `coverage.auxiliaryContentCoverageComplete`: es verdadero solo si no hay anotaciones ni campos AcroForm pendientes. Si el adaptador preserva contenido auxiliar que esta versión no perfila, la bandera es falsa y el estado global queda `partial`, aunque páginas y referencias espaciales del cuerpo estén completas.


### Validación profunda del modelo documental y sidecars auxiliares

Antes de perfilar páginas se llama al validador del modelo canónico documental con presupuesto de cero bloques; así se verifican raíz, árbol, extractos, orden de lectura, cobertura `covered/uncovered` y UTF-16 sin volver a perfilar el contenido. La operación también rechaza referencias auxiliares con geometría, objeto, página u offsets locales inválidos y respeta el máximo de texto auxiliar declarado por el adaptador.

La suite actual contiene **36 escenarios validados**. CI #46467134816 aprobó typecheck/build de las tres áreas, Área 1 538/538, Área 2 495/495, Área 3 887/887 e integración cruzada 20/20. Los casos nuevos cubren sidecars de anotaciones/AcroForm, página 0, offsets locales y omisiones por límites.
