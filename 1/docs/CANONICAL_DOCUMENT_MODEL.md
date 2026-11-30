# Modelo canónico estructural de documento

**Módulo:** `src/canonical-document-model.ts`  
**API pública:** `buildCanonicalTextDocumentModel(input)`  
**Esquema:** `1.0.0` · **Contrato común:** `1.0.0`  
**Estado:** primera versión implementada para snapshots TXT/Markdown; falta validación del paquete completo e integración cruzada.

## Propósito

Unificar el resultado del lector binario y el segmentador estructural en un objeto serializable por documento. El modelo mantiene una referencia única al texto original y una estructura de nodos que permite navegar por bloques sin perder offsets, revisión ni procedencia.

No reemplaza al lector ni al segmentador: valida sus salidas y las compone. No importa código de las otras carpetas.

## Contenido del modelo

- **Identidad:** `projectId`, `documentId` y `revision`.
- **Fuente:** nombre, TXT/Markdown, codificación, BOM, bytes, longitud UTF-16, número de líneas y mapa byte↔UTF-16.
- **Texto:** cadena exacta del snapshot. No se normaliza, corrige ni recompone.
- **Estructura:** raíz `document`, bloques y separadores en preorden. Los bloques de lista contienen nodos `list-item`.
- **Rangos:** `sourceRange` con offsets UTF-16 inclusivo/exclusivo y extracto literal; `lineRange` con líneas 1-based inclusivas.
- **Orden:** orden determinista de nodos y `readingOrder` para unidades terminales.
- **Integridad:** reconstrucción exacta, unidades cubiertas/no cubiertas y conteo por tipo.
- **Incidencias y procedencia:** problemas del segmentador, elementos omitidos, lector/segmentador y versión.

Los atributos conservan nivel/estilo de encabezado, tipo/marcador de lista, indentación y metadatos de fences de código. No se agregan atributos no respaldados por la segmentación.

## Identidad, estabilidad y aislamiento

Los IDs de raíz, bloques, separadores e ítems son deterministas para la misma identidad, revisión, tipo y rango. Los componentes opacos `projectId` y `documentId` se codifican con prefijos de longitud, evitando ambigüedades por separadores contenidos en sus valores. Los IDs de dos proyectos distintos quedan aislados.

Cambiar la revisión genera otro espacio de IDs. No se pretende que los IDs identifiquen el mismo bloque a través de revisiones editadas; eso requeriría una política de alineación/reconciliación aparte, sin heurísticas silenciosas.

## Validaciones

La entrada se rechaza cuando:

- El snapshot o su mapa byte↔UTF-16 tiene formato, codificación, BOM, longitudes o checkpoints incoherentes.
- La segmentación no corresponde exactamente al proyecto, documento, revisión, formato y longitud del snapshot.
- Un extracto no coincide con `text.slice(start, end)`, un rango sale del texto o parte un par sustituto.
- Los números de línea no corresponden al offset real, contando LF, CRLF y CR.
- Los rangos top-level se solapan o las métricas declaradas no coinciden con los rangos medidos.
- Un heading/lista/fence contiene atributos incompatibles con su clase de bloque; un heading carece de nivel.
- Los ítems no están contiguos, salen de su lista o no cubren el bloque.
- Existen IDs duplicados, incidencias inválidas o se exceden los presupuestos.

Un resultado `partial` conserva incidencias, omisiones o brechas reales; nunca eleva una segmentación parcial a completa. Los resultados y colecciones anidadas se congelan para impedir mutaciones posteriores.

## Límites de la versión 1

Esta versión representa **un documento TXT/Markdown**, no un libro entero compuesto por varios archivos. No crea capítulos, partes, volúmenes, escenas, páginas ni columnas. Un encabezado Markdown se conserva como `heading`; no se decide que semánticamente sea un capítulo. TXT/Markdown no contienen paginación editorial fiable que este módulo pueda inventar.

Todavía faltan adaptadores con procedencia propia para EPUB/PDF/DOCX, OCR y páginas/coordenadas. La futura composición libro/volumen/parte/capítulo deberá vincular solo entidades editoriales explícitas o detectadas como candidatas con evidencia, no elevar patrones tipográficos a hechos definitivos.

## Presupuestos

- Texto y bytes fuente: hasta 64 MiB, alineado con el lector TXT/Markdown.
- Nodos canónicos: máximo 1.000.000, incluidos raíz e ítems.
- Incidencias: máximo 10.000; las omitidas se informan.
- Líneas fuente: máximo 1.000.000.
- Los rangos se expresan en unidades UTF-16; el mapa enlaza límites válidos a bytes absolutos.

## Pruebas

La suite propia incluye 22 casos positivos, negativos y de límites: determinismo, aislamiento de proyecto, preservación literal, orden de lectura, listas hijas, encabezados sin inferencia semántica, revisión incorrecta, extractos falsos, rangos solapados, mapas malformados, estados parciales, pares sustitutos, inmutabilidad, huecos de cobertura, lista incompleta, BOM/codificación, surrogate aislado, incidencias inválidas, línea fuera de rango, IDs por proyecto y metadatos incompatibles.

Validación local del harness parcial: TypeScript 5.8.3 y Node 22.16.0; typecheck, build y 44 pruebas combinadas (22 modelo + 22 streaming) pasaron. Esto **no** representa el checkout completo ni las 108 pruebas remotas. La suite exacta de la carpeta y TypeScript declarado `^5.9.3` siguen pendientes.
