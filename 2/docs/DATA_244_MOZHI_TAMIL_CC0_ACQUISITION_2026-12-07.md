# DATA-244 — Tamil CC0: Mozhi / AI4Bharat IndicCorpV2

Fecha: 2026-12-07  
Rama: `work/data30-eltec-rom-acquisition-20261207`

## Decisión de licencia

Se identificó un camino tamil más seguro que Project Madurai para entrenamiento: seleccionar únicamente registros individuales del origen `hf:ai4bharat/IndicCorpV2` cuya columna `license` sea exactamente `CC-0`.

El dataset agregado `mozhi-ai/tamil-corpus` declara CC BY-SA 4.0 a nivel de repositorio y contiene tres grupos de derechos distintos. Su tarjeta informa 8.155 documentos procedentes de IndicCorpV2 con licencia CC-0, 488 documentos de Wikipedia CC BY-SA 4.0 y 39 textos clásicos de dominio público. El adaptador **rechaza** Wikipedia, Project Madurai y cualquier fila que no tenga simultáneamente el origen IndicCorpV2 y la etiqueta CC-0. No se aplica la licencia CC BY-SA global a los registros CC0 filtrados.

La tarjeta oficial de AI4Bharat IndicCorpV2 declara que los datasets creados para el trabajo se liberan bajo CC0. La decisión se registra por fila, no por la licencia global del wrapper:
- Mozhi: https://huggingface.co/datasets/mozhi-ai/tamil-corpus
- AI4Bharat IndicCorpV2: https://huggingface.co/datasets/ai4bharat/IndicCorpV2
- README/licencia de AI4Bharat: https://github.com/AI4Bharat/IndicBERT

## Snapshot y formato

- Repositorio: `mozhi-ai/tamil-corpus`
- Revisión: `a800e57` (snapshot de 2026-05-30)
- Archivos diarios Parquet: `data/YYYY-MM-DD.parquet`, 2026-03-29 a 2026-05-30
- Lector: `hyparquet` ya presente como dependencia de desarrollo en Folder 2
- Se procesan solo columnas de texto/procedencia/licencia necesarias y solo filas CC0 de IndicCorpV2.

El adaptador calcula SHA-256 por shard y documento, conserva fecha/archivo, origen, URL, licencia, ID, split y revisión fijada. Los shards temporales se eliminan después de procesarse. El manifiesto público no incluye texto bruto.

## Construcción de ejemplos

El texto Tamil se separa por párrafos y, si no existen, por oraciones o segmentos acotados. La partición determinista es por documento (80/10/10), nunca por fragmento del mismo documento. Se crean continuaciones débiles para `generation`, con límites de 2.000 train y 500 dev/test. El estado se registra como `machine-derived`, no gold.

## Integración

El constructor de nueve objetivos admite un argumento opcional final `<mozhi-tamil-cc0-dir-or-dash>` y añade estas filas a `generation`. El workflow del PR combina este corpus Tamil con ELTeC-rom (rumano) y MOT v1.11 (ocho idiomas: griego, persa, indonesio, coreano, tailandés, turco, urdu y vietnamita).

Los 20 idiomas ya presentes en el snapshot Tatoeba CC0 más estos diez candidatos permitirían alcanzar los 30 idiomas base para generación si los manifiestos confirman ejemplos en cada uno. No demuestra aún las 97 variantes regionales ni el conjunto de nueve tareas completo.

## Pruebas y límites

- Pruebas offline para origen/licencia exactos, rechazo de CC BY-SA y dominio público mezclados, validación de escritura Tamil, split determinista, hash y procedencia.
- Prueba de integración del constructor multitarea.
- La ejecución real debe verificar el número de shards disponibles, registros CC0, documentos admitidos y ejemplos por split.
- Si la revisión fijada no resuelve o un shard no pasa la validación, queda registrado y el flujo falla; no se reemplaza silenciosamente por otra versión.

## Estado

- [x] Adaptador CC0-only implementado.
- [x] Licencia global y derechos por registro separados.
- [x] Integración opcional en el constructor de nueve tareas.
- [x] Pruebas offline e integración escritas.
- [x] Workflow de adquisición y piloto multilingüe actualizado.
- [ ] Ejecutar adquisición real de shards Parquet y verificar filas CC0.
- [ ] Confirmar que train/dev/test Tamil tienen ejemplos.
- [ ] Confirmar métricas held-out del piloto rumano + MOT + Tamil.
- [ ] Ejecutar el entrenamiento conjunto de nueve tareas y verificar cobertura 30/30 y 97/97.

## Corrección tras la primera ejecución real (2026-12-07)

La primera ejecución del workflow detectó que los shards Parquet publicados no exponen la columna `id` en el esquema físico, aunque la tarjeta del dataset la enumera. La proyección de columnas fallaba antes de leer cualquier fila (`parquet column not found: id`). Se corrigió el lector para no exigir `id`; el adaptador ya genera un identificador documental determinista mediante SHA-256 del texto cuando falta el campo. No se relaja el filtro de origen ni de licencia. Se añadió una prueba específica para filas sin `id`.

La evidencia pública del Data Studio confirma las columnas `text`, `source`, `url`, `license` y `date_collected`, sin mostrar `id` en el esquema físico consultado: https://huggingface.co/datasets/mozhi-ai/tamil-corpus/viewer/default/train. La tarjeta del dataset describe el campo `id`, por lo que la lectura tolerante al campo ausente conserva compatibilidad con ambos esquemas.
