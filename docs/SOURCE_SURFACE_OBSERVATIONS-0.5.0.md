# DATA-02/03/08/09/33 — Observador conjunto de superficie 0.5.0

**Código:** `src/source-surface-observations.ts`  
**API:** `observeNarrativeSourceSurface(snapshot, options?)`.

## Capas conectadas

Sobre una misma instantánea, el observador devuelve siete capas: (1) puntos de código, escritura/categoría y dirección aproximada; (2) grafemas; (3) líneas, párrafos y candidatos de oración; (4) unidades ortográficas, candidatos silábicos/léxicos y tramos no resueltos; (5) citas; (6) secuencias numéricas; (7) signos de puntuación con roles tipográficos candidatos y offsets UTF-16.

La propiedad `punctuation` contiene el resultado de `observeNarrativePunctuation`. No sustituye la categoría de puntuación del escáner de puntos de código: añade spans y roles tipográficos.

## Presupuesto integrado

La opción `maxPunctuationMarks` limita las marcas devueltas. Al agotarse, la capa informa su rango no procesado y el agregado pasa a `partial`, usando el menor offset pendiente entre todas las capas. El texto original se conserva literalmente.

## Qué demuestra y qué no

Las fixtures recorren los 30 códigos declarados y prueban spans literales; una regresión distingue U+037E griego de U+003B ASCII. No es un corpus gold ni revisión nativa. Las tablas de script, grafemas, léxico, cita, número y puntuación continúan siendo subconjuntos internos; no equivalen a cobertura Unicode o lingüística completa.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano 0; interpretación BLOQUEADA. El nuevo resultado está conectado al observador combinado, pero aún no acredita ejecución completa en DAG, variantes regionales ni calidad empírica.
