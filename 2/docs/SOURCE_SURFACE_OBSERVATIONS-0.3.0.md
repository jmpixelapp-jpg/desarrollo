# DATA-01/02/03/08 — Observador integrado de superficie 0.3.0

**ID:** `2-SURFACE-30-OBS-003`  
**Área:** 2 — Inteligencia narrativa y base de conocimiento  
**Prioridad:** P0 — adquisición antes de interpretación  
**Código:** `src/source-surface-observations.ts`  
**API:** `observeNarrativeSourceSurface(snapshot, options?)`  
**Pruebas:** `tests/source-surface-observations.test.mjs`  
**Paquete:** 0.12.34

## 1. Objetivo

Unificar cinco capas de señales literales sobre el mismo snapshot, sin modificar el texto fuente, con identidad de proyecto/documento/revisión y spans UTF-16 absolutos:

1. Puntos de código, escritura/categoría y dirección aproximada.
2. Grafemas mediante el segmentador propio parcial.
3. Estructura de líneas, párrafos y segmentos candidatos por puntuación.
4. Unidades ortográficas y candidatos léxicos/silábicos, manteniendo segmentos sin resolver.
5. Delimitadores y spans tipográficos de cita, incluidos anidamiento, aperturas incompletas y cierres huérfanos.

La operación consume el texto canónico ya estructurado por Área 1. No vuelve a leer binarios ni reconstruye maquetación/OCR.

## 2. Campos de salida

El resultado incluye `observations`, `scriptRuns`, `graphemeSegmentation`, `sourceStructure`, `textUnits` y `quoteBoundaries`. La capa nueva `quoteBoundaries` reutiliza el productor independiente DATA-08 y conserva:
- spans completos y contenido literal entre delimitadores;
- estilo de comillas, IDs de pareja y profundidad de anidamiento;
- aperturas incompletas y cierres huérfanos;
- advertencias, presupuesto, estado y rango no procesado.

Cada span se puede comprobar contra `snapshot.text.slice(start, end)`. No se normaliza ni corrige el original.

## 3. Presupuestos y parcialidad conjunta

El presupuesto `maxCodePoints` del observador se aplica también al productor de citas; el límite de texto es 2.000.000 unidades UTF-16 y el productor de citas mantiene un máximo interno por defecto de 100.000 marcas. Si la capa de citas alcanza sus límites, su estado será `partial`.

El resultado agregado queda `partial` si cualquiera de las cinco capas lo está. `unprocessedRange` comienza en el menor offset pendiente comunicado por las capas, no declara procesadas las zonas omitidas y conserva la indicación de la subcapa responsable mediante el resultado específico.

## 4. Alcance y límites por capa

### 4.1 Superficie, grafemas y escritura

La clasificación de escritura usa rangos internos parciales. No detecta automáticamente idioma ni variante; consume el código declarado. Las tablas no representan toda la base Unicode ni implementan completamente los algoritmos bidireccionales o de segmentación de grafemas.

### 4.2 Estructura y unidades textuales

Los límites por puntuación son candidatos, no oraciones sintácticas. Las unidades delimitadas por espacios no siempre son palabras lingüísticas; vietnamita produce sílabas ortográficas candidatas, coreano unidades eojeol y el léxico CJK/Thai es una semilla pequeña provisional. No hay lematización/POS/morfología/sintaxis en esta operación.

### 4.3 Citas y discurso visible

`quoteBoundaries` encuentra signos tipográficos del subconjunto documentado en `SOURCE_QUOTE_BOUNDARIES-0.1.0.md`. No decide si el contenido es diálogo, pensamiento, título o cita editorial. No atribuye hablantes, destinatarios ni turnos y no interpreta verbos de habla. El repertorio de delimitadores no cubre todas las convenciones editoriales/variantes.

## 5. Pruebas y evidencia

La suite incluye muestras sintéticas de los 30 códigos base, reconstrucción literal, Unicode, parcialidad, casos adversarios y dos pruebas nuevas de integración de las citas: anidamiento conservado en el agregado y propagación de parcialidad.

Las pruebas son fixtures del contrato; no constituyen corpus literarios auténticos/gold, no miden precisión/recall y no demuestran cobertura real de las 30 lenguas o sus variantes.

## 6. Estado de las puertas

G-DATA-30 continúa 0/30 paquetes propios completos acreditados. G-EXTRACT-30 continúa 0/30 idiomas con adquisición integral real validada. DATA-08 es un prototipo técnico parcial. La Fase 2 de interpretación permanece BLOQUEADA hasta que ambas puertas se demuestren individualmente 30/30, con corpus autorizados, gold revisado, métricas y CI reproducible.


## 7. Límite del contrato canónico y del DAG (DATA-INT-30)

El contrato compartido actual de Área 2 declara `EngineLanguage = "es" | "pt" | "en" | "und"`. El tipo local `NarrativeLanguageCode` permite las 30 claves objetivo para invocar directamente este observador, pero no ensancha `DocumentSnapshot` ni el contrato compartido. Tampoco existe por ahora descriptor de `source-surface-observations` en `NARRATIVE_MODULE_REGISTRY` ni handler incorporado.

Por tanto, esta ficha documenta la API directa 30-códigos y la integración de DATA-08 dentro de ella, pero no afirma ejecución canónica/DAG 30/30. La integración requiere la migración coordinada documentada en `PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md`; luego se incorporarán registry, handler y artefacto versionado. No cambiar el contrato copiado en las áreas 1 y 3 unilateralmente.


## DATA-EVAL-30 — evaluador de adquisición con gold

La API `evaluateSourceAcquisitionGold` verifica un corpus propio/encargado con partición test, procedencia, derechos declarados y revisión/adjudicación; compara spans de superficie y entrega TP/FP/FN y precisión/recobrado/F1 por idioma, variante y familia. No incorpora datos al runtime, no interpreta el texto y no devuelve el manuscrito. Las pruebas son sintéticas. Sin corpus reales gold incorporados, su estado es HERRAMIENTA DISPONIBLE / SIN EVALUACIÓN LINGÜÍSTICA. Ficha: `SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`.


**Enmienda DATA-EVAL-30:** cada snapshot declara `languageTag` y debe coincidir con la variante gold. Los mínimos de corpus son independientes por variante BCP 47. Suite final: 12 grupos sintéticos; no existen mediciones reales hasta incorporar corpus autorizados.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.
