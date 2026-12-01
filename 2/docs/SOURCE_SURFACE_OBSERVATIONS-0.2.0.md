# HISTÓRICO — DATA-01/02/03 Observador integrado de superficie 0.2.0

Esta ficha describe la versión anterior. La versión vigente es `SOURCE_SURFACE_OBSERVATIONS-0.3.0.md`, que integra también DATA-08 mediante `quoteBoundaries`.

# DATA-01/02/03 — Observador integrado de superficie 0.2.0

**ID:** \`2-SURFACE-30-OBS-002\`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición antes de interpretación  
**Código:** \`src/source-surface-observations.ts\`  
**API:** \`observeNarrativeSourceSurface(snapshot, options?)\`  
**Pruebas:** \`tests/source-surface-observations.test.mjs\`

## 1. Objetivo

Unificar la recuperación de señales literales de superficie en cuatro capas, sin modificar el texto fuente, con identidad del documento/revisión y offsets UTF-16:

1. Puntos de código, script/categoría y dirección aproximada.
2. Grafemas mediante el segmentador propio parcial.
3. Estructura de líneas, párrafos y candidatos delimitados por puntuación.
4. Unidades ortográficas, sílabas candidatas, unidades eojeol y coincidencias léxicas provisionales; conserva los tramos desconocidos.

Esta operación consume el texto ya estructurado por Área 1. No vuelve a leer binarios ni reconstruye maquetación/OCR.

## 2. Capas integradas

### 2.1 Puntos de código / escritura

El módulo recorre puntos de código, conserva fragmentos literales y offsets UTF-16, clasifica rangos de escritura/categoría y dirección aproximada. No detecta idioma ni variante; usa el código declarado. Sus tablas no son la base Unicode completa ni implementan UAX #9 completo.

### 2.2 Grafemas

\`graphemeSegmentation\` contiene los clusters de \`segmentNarrativeGraphemes\` 0.1.0. Sus reglas y tablas internas son parciales; no declara conformidad UAX #29 completa. Véase \`GRAPHEME_SEGMENTATION-0.1.0.md\`.

### 2.3 Estructura de fuente

\`sourceStructure\` incluye líneas, separadores, párrafos, líneas vacías y candidatos por puntuación. Estos límites no son oraciones sintácticas confirmadas. Véase \`SOURCE_STRUCTURE_OBSERVATIONS-0.1.0.md\`.

### 2.4 Unidades textuales

\`textUnits\` incluye los candidatos de \`observeNarrativeTextUnits\` 0.1.0:

- grupos ortográficos delimitados por espacios/puntuación;
- sílabas ortográficas candidatas para vietnamita;
- unidades eojeol candidatas para coreano;
- coincidencias de un léxico interno pequeño/provisional para chino, japonés y tailandés;
- secuencias sin coincidencia preservadas como \`unresolved-script-run\`.

No es lematizador, etiquetador POS, analizador morfológico ni sintáctico. Las coincidencias provisionales son candidatos, no palabras confirmadas. Véase \`SOURCE_TEXT_UNITS-0.1.0.md\`.

## 3. Estado y parcialidad conjunta

El agregado incluye \`projectId\`, \`documentId\`, \`revision\`, idioma declarado, estado, observaciones, script runs, resultados de grafemas, estructura y unidades, contadores, advertencias, omisiones y rango UTF-16 pendiente.

Si cualquiera de las cuatro capas queda parcial, el resultado global también. El inicio de \`unprocessedRange\` es el menor offset no procesado comunicado por las capas. La salida no convierte una región no procesada en ausencia de señales.

El presupuesto de observaciones se comparte como límite superior para grafemas, estructura y unidades; cada módulo mantiene además sus límites propios de texto y puntos de código.

## 4. Qué significa y qué no significa admitir los 30 códigos

El observador valida el identificador base declarado contra el catálogo de los 30 idiomas y ejecuta sus rutinas genéricas/provisionales. Esto no demuestra:
- detección automática de idioma, locale o variante;
- segmentación de palabra real ni su exactitud;
- cobertura Unicode completa;
- soporte lingüístico revisado para variantes;
- corpus auténtico/gold, métricas ni evaluación humana;
- G-EXTRACT-30 ni G-DATA-30.

Los ejemplos de tests son fixtures sintéticas. No se contabilizan como corpus de entrenamiento o evaluación ni como adquisición integral.

## 5. Integridad, privacidad y límites

La operación no modifica el texto fuente; cada span debe cumplir \`surface = text.slice(start, end)\`. El resultado no emite contenido de otro documento ni añade texto inferido. Se validan objetos planos, propiedades de datos (sin ejecutar getters), IDs, revisión, idioma y presupuestos. Se informan UTF-16 mal formado, parcialidad y omisiones.

## 6. Puertas 30/30

G-DATA-30 continúa 0/30 paquetes completos acreditados según el registro maestro de Área 1. G-EXTRACT-30 continúa 0/30 adquisición integral validada. La Fase 2 de interpretación permanece BLOQUEADA hasta que ambas puertas estén demostradas para cada idioma/variante con recursos y corpus reales, gold revisado, métricas y CI reproducible.
