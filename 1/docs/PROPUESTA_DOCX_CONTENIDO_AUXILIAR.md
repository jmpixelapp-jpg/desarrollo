# Propuesta técnica: extracción verificable del contenido auxiliar DOCX

**Área:** 1 — Ingesta y comprensión estructural. **Estado:** consumidor del sidecar VALIDADO en CI #46497860157; productor del lector pendiente de su propietario. **Auditoría:** 2026-11-30.

## Hallazgo comprobado

El adaptador canónico consume `readNarrativeDocxFile` y no vuelve a abrir el ZIP/OOXML. La inspección de `base de datos/Motor-Literario/typescript/src/narrative-docx-ingestion.ts` y sus pruebas muestra que el lector procesa principalmente `word/document.xml`: párrafos, texto, tablas/celdas, estilos y saltos de página. Comprueba relaciones/partes de notas al pie, notas finales, encabezados, pies y comentarios, pero solo devuelve cinco booleanos `omittedFootnotes`, `omittedEndnotes`, `omittedHeaders`, `omittedFooters` y `omittedComments`. No entrega el texto auxiliar, sus IDs, las anclas al cuerpo ni referencias de origen por historia.

Esto significa que el adaptador no tiene los datos necesarios para reconstruir esos contenidos. Duplicar ZIP/XML aquí produciría dos lectores propietarios y está expresamente fuera del alcance de esta carpeta.

## Objetivo para el propietario del lector

Ampliar la salida anfitriona para devolver cada historia auxiliar por separado, con orden, identidad, texto literal, estructura mínima, procedencia y anclas. El cuerpo principal y sus offsets deben permanecer intactos; los offsets de cada parte auxiliar deben ser locales a su propio XML y nunca confundirse con los del cuerpo.

### Datos por historia

- Tipo: `footnote`, `endnote`, `header`, `footer` o `comment`.
- ID original, ruta interna del paquete, relación y orden.
- Bloques tipados, texto literal, rangos UTF-16 del XML de origen y versión del lector.
- Anclas explícitas al párrafo/rango del cuerpo o a la sección que las referencia.
- Estado: `extracted`, `not-present`, `omitted`, `unresolved` o `rejected`, con advertencias y contadores.

### Requisitos por categoría

**Notas al pie/finales:** resolver la relación real, no asumir rutas fijas; conservar IDs/orden; enlazar las marcas del cuerpo con el ID correcto; distinguir destinos ausentes, notas huérfanas e IDs duplicados. Las entradas especiales de separación/continuación se preservan como metadatos de formato, no como notas del autor.

**Encabezados/pies:** conservar relaciones y referencias de sección; distinguir tipo `default`, `first` y `even`; representar reutilización por herencia sin duplicar historias; no insertarlos en el cuerpo ni asumir página física fija.

**Comentarios:** conservar ID y metadatos disponibles; resolver por separado marcadores de inicio, fin y referencia; reportar anclas incompletas, huérfanas, duplicadas o invertidas; no tratar el comentario como parte del manuscrito.

## Límites y seguridad

Bytes comprimidos y descomprimidos por parte/globales; cantidad de partes, historias, bloques, IDs y anclas; unidades UTF-16 por historia/total; tamaño y profundidad XML; tiempo y cancelación; rutas internas normalizadas; rechazo de relaciones externas, escapes de directorio, partes malformadas y duplicadas. Nunca truncar en silencio, ejecutar contenido activo ni realizar solicitudes de red. Una salida incompleta debe ser `partial` con motivo explícito.

## Pruebas de aceptación

1. Cada una de las cinco clases, y todas combinadas.
2. Varias notas/anclas en diferentes posiciones, con orden e IDs conservados.
3. IDs especiales, repetidos, ausentes y referencias huérfanas.
4. Encabezados/pies por sección y tipo; herencia/reutilización sin duplicación.
5. Comentarios con rangos válidos y marcadores ausentes, repetidos o desordenados.
6. Relaciones externas, partes ausentes, rutas traversal, partes duplicadas, XML inválido y truncamiento.
7. Límites individuales/agregados, cancelación y liberación de recursos.
8. Serialización, offsets locales, evidencia literal y aislamiento proyecto/documento.
9. Regresión de texto, orden y offsets del cuerpo sin cambios.
10. Estado parcial cuando una historia conocida se omite o una referencia no se resuelve.

## Trabajo realizado en Área 1

El adaptador conserva compatibilidad con el esquema 1.1.0 y acepta, cuando el lector pueda producirlo, el sidecar opcional `source.auxiliaryStories` versión 1.0.0. El resultado 1.2.0 incluye `auxiliaryContent` separado del cuerpo, `auxiliaryCoverage` por categoría, identidad/revisión de origen y límites agregados. El validador comprueba cinco categorías, historias, bloques, texto literal, IDs, órdenes, rutas ZIP, offsets UTF-16, anclas al cuerpo/sección, herencia de encabezados/pies, comentarios entre párrafos, y coherencia con los booleanos heredados.

No se reabre ni se vuelve a analizar OOXML. La propuesta de contrato consumidor está en `CANONICAL_DOCX_AUXILIARY.md`.

**Dependencia pendiente:** el propietario de `narrative-docx-ingestion.ts` debe emitir el sidecar desde las relaciones y partes reales del paquete DOCX, incluidos los estados parcial/omitido y sus anclas. La implementación de Área 1 no acredita que el lector real ya extraiga esas historias. No se ha modificado ningún archivo fuera de `1/`.


## Contrato consumidor implementado en Área 1 — ING-027

Área 1 preparó \`source.auxiliaryStories\` versión 1.0.0 y el resultado canónico DOCX 1.2.0. Se define un objeto por cada categoría con estado explícito, contador de omisiones e historias ordenadas. Los bloques conservan texto/estilos y offsets de su propia parte OOXML; las anclas son \`body-reference\` para notas, \`body-range\` para comentarios y \`section-reference\` para encabezados/pies.

El resultado conserva \`sourceDocumentId\`, \`bodyDocumentId\` y revisión. Los sidecars nunca se mezclan con el texto principal ni cambian sus offsets. La ausencia de la propiedad significa no informado, y \`not-reported\` no se transforma en ausencia.

**Todavía no implementado aquí:** la lectura de relaciones/partes OOXML y emisión del sidecar desde \`narrative-docx-ingestion.ts\`. Esa ruta es del lector propietario, no de Área 1; el adaptador consume y valida únicamente la salida serializable. Ver \`CANONICAL_DOCX_AUXILIARY.md\` para el contrato completo y las pruebas de aceptación.


## Validación del consumidor de Área 1

La implementación consumidora descrita en \`CANONICAL_DOCX_AUXILIARY.md\` pasó CI integrada [#46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), commit \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`, SUCCESS: type-check/build 1/2/3; Área 1 611/611; Área 2 546/546; Área 3 989/989; integración 21/21. La suite de adaptador DOCX es 42/42 y el puente 18/18.

Esto valida la aceptación de un sidecar ya serializado. La producción real desde \`narrative-docx-ingestion.ts\` no se ha implementado en esta carpeta ni se certifica por esa CI.
