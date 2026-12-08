# DATA-188 — contrato verificable de alimentación del motor neuronal narrativo

**Fecha:** 8 de diciembre de 2026  
**Área:** DATA-30 / carpeta `2/`  
**Estado:** implementación en rama de trabajo; CI focalizada SUCCESS; PR #552 abierto para revisión.

## Objetivo

Cerrar una brecha concreta entre los materiales preparados por DATA-30 y el contrato `NarrativeNeuralExample` que consume el motor secuencial de COMPRENSIÓN-30. El exportador no entrena ni inventa anotaciones: valida los ejemplos ya anotados, conserva sus metadatos y genera un JSONL privado compatible con el contrato de entrada.

## Archivos

- `scripts/export-neural-training-feed.mjs`: parser del catálogo oficial 30/97, validador de envolturas y evidencias, controles de procedencia/licencias, aislamiento de particiones por obra y exportación atómica.
- `tests/export-neural-training-feed.test.mjs`: regresiones de integridad, evidencia, tags, fuga por obra, datos sintéticos, tareas e IDs duplicados.
- `package.json`: comando `export:neural-training-feed`.

## Contrato de entrada

Cada línea de entrada es un objeto `data30-neural-feed-example/v1` con:

- `example`: los campos de `NarrativeNeuralExample` (id, task, text, label, language, variant, provenance y continuidad opcional).
- `annotation`: tarea y etiqueta idénticas al ejemplo, método, estado, revisor declarado, fecha, confianza y entre una y ocho evidencias.
- Cada evidencia usa offsets UTF-16 y el fragmento debe coincidir exactamente con `text.slice(start, end)`.
- Para corpus externos, `rightsManifest` y `variantReview` conservan los derechos por capa, licencia de anotación, atribución, privacidad, revisión de variante y evidencia de continuidad.

## Controles

1. Catálogo leído directamente de `3/src/multilingual-corpus-target-variants.ts`; exige exactamente 30 idiomas y 97 tags y no infiere variantes.
2. Ocho tareas permitidas del motor; rechaza etiquetas no coincidentes o inventadas por el exportador.
3. Origen separado: `external-corpus`, `project-original` o `synthetic-test`.
4. Anotaciones IA se exportan como `weak`, con `reviewerReference=assistant-ai`; nunca se promocionan a humanas ni a gold.
5. Datos sintéticos de prueba solo pueden estar en `test`, nunca en train o calibration.
6. Corpus externos requieren permiso explícito para descarga, almacenamiento, procesamiento, entrenamiento, evaluación y uso comercial; revisión de cada capa, atribución y ShareAlike cuando aplique.
7. Un mismo `sourceId + workId` no puede aparecer en más de una partición. Se rechazan IDs y ejemplos duplicados.
8. El informe solo publica conteos agregados y hashes. El JSONL de salida debe permanecer en `2/.private-training-corpus/`.

## Ejecución

```bash
npm --prefix 2 run export:neural-training-feed -- --input 2/.private-training-corpus/annotated-neural-candidates.jsonl
node --test 2/tests/export-neural-training-feed.test.mjs
```

La ejecución requiere un JSONL de entrada que ya incluya etiquetas y evidencias válidas. No convierte frases de MASSIVE, Tatoeba o Common Voice en etiquetas narrativas; las etiquetas de intención/slots no equivalen a character, memory, event, dialogue, reference, temporal, causal o coherence.

## Validación CI y entrega\n\n- Workflow [48042769651](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48042769651): SUCCESS.\n- Pruebas focalizadas: 8/8 correctas.\n- Catálogo cargado desde la fuente de Área 3: 30 idiomas y 97 tags exactos.\n- PR #552: https://github.com/jmpixelapp-jpg/desarrollo/pull/552 (abierto; no integrado en main).\n\n## Fuentes conectadas después del contrato\n\nEl contrato ya se ejercitó con dos adaptadores: LitBank (298 ejemplos fuente-anotados) y Wikisource (626 señales débiles positivas en español, checo y ucraniano). Los manifiestos y resultados agregados están documentados en [DATA-189](DATA_189_MULTILINGUAL_NEURAL_FEED_AND_DIAGNOSTIC_2026-12-08.md). La integración de ambos paquetes con el motor está siendo evaluada por el workflow de entrenamiento.\n\n## Límites y siguientes pasos

- El exportador no demuestra calidad semántica ni competencia lingüística.
- No declara que el motor haya sido entrenado; solo entrega un paquete si hay supervisión válida.
- Los originales asistidos por IA siguen siendo sintéticos/originales del proyecto, no escritos humanos.
- Próximo paso: CI, probar con un paquete autorizado real cuando existan anotaciones compatibles, y entregar el manifiesto al equipo consumidor sin modificar archivos de las carpetas `1/` o `3/`.
