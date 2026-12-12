# DATA-188 — adquisición fresca Tatoeba CC0 en entrenamiento autoregresivo DATA-77

**Fecha del cambio:** 12 de diciembre de 2026  
**Área:** DATA-30 / ingestión externa y entrenamiento neuronal  
**Estado:** integración automática implementada en la rama de trabajo; la primera ejecución CI que la consuma y emita métricas Tatoeba está pendiente. No se afirma todavía volumen adquirido ni mejora del modelo.

## Problema detectado

El smoke autoregresivo DATA-77 del 12-12-2026 entrenó 94.175 muestras con escritos originales del proyecto, pero el informe registró `tatoebaTrainingDocuments=0` y `externalTrainingExamples=0`. El importador Tatoeba existía y la fuente figuraba aprobada, pero el workflow no proporcionaba las rutas privadas `COMPRENSION30_TATOEBA_PREPARED` y `COMPRENSION30_TATOEBA_REPORT`; por tanto, el código nunca llamó al importador.

## Cambio funcional

`scripts/train-neural-character-language-model.mjs` ahora activa la adquisición automática solo en un runner GitHub Actions, salvo que `COMPRENSION30_AUTO_ACQUIRE_TATOEBA=false` la desactive expresamente. No requiere API key, token privado ni secreto.

En la ejecución del runner:

1. Calcula la etiqueta del snapshot en UTC o utiliza `COMPRENSION30_TATOEBA_VERSION` explícita.
2. Configura `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT` bajo `COMPRENSION30_PRIVATE_ARTIFACT_DIR/tatoeba-private`, dentro de `RUNNER_TEMP` y fuera del repositorio.
3. Lee primero el índice oficial `https://downloads.tatoeba.org/exports/`, extrae la entrada exacta de `sentences_CC0.csv` y exige que la fecha UTC del índice coincida con `--dataset-version`. El snapshot del 12-12-2026 publica `06:12 UTC` y `41.878.100` bytes.
4. Descarga únicamente `sentences_CC0.csv` por HTTPS y compara los bytes descargados con el tamaño del índice. Un snapshot anterior no puede ser etiquetado como actual por la fecha del runner.
5. Exige recibo de fuente, host final oficial, URL, timestamp UTC, SHA-256, tamaño, volumen positivo y licencia exclusiva `cc0-1.0`.
6. Revalida la cantidad de registros, licencia, mapping a idioma base, hashes de cada frase e IDs únicos.
7. Filtra coincidencias NFC por idioma base contra train, calibration y test del proyecto; elimina duplicados internos de Tatoeba sin colapsar frases idénticas que pertenezcan a idiomas diferentes. Informa los descartes.
8. Añade solo las frases admitidas a `trainingDocuments` como `split: train`, con `sourceId: tatoeba-cc0`. Calibration y test no reciben ejemplos externos ni se mueven.

Los textos, export, JSONL y recibo se mantienen bajo `RUNNER_TEMP`; el workflow existente elimina el directorio privado de artefactos al terminar el job.

## Evidencia que debe observarse en el próximo run

El run compara dos candidatos emparejados sobre el mismo conjunto de entrada: el muestreador exact-locale/source establecido y el muestreador source-family balanceado; el smoke conserva exactamente dos candidatos para no romper el verificador de CI.

El informe debe reflejar:
- `tatoebaTrainingDocuments > 0`;
- `tatoebaLanguageCount` derivado de los registros aceptados (no se presupone cobertura de 30 idiomas);
- `tatoebaDatasetVersion` igual a la etiqueta UTC del snapshot;
- `tatoebaLicense = CC0-1.0`;
- `tatoebaSourceSha256` y `tatoebaSourceBytes` presentes;
- `tatoebaSourceSnapshotDate=2026-12-12`, hora UTC del índice y `tatoebaIndexedSourceBytes=41878100` para el snapshot vigente consultado;
- `tatoebaDuplicateTrainingTextsRejected` y `tatoebaCalibrationOrTestOverlapRejected` con los descartes del filtro train-only;
- `externalSources` incluyendo `tatoeba-cc0`;
- cero texto fuente en el reporte y ningún dato de hablante/audio/demografía.

El humo DATA-77 debe seguir verificando calibración, test retenido y generación para los 30 idiomas/97 tags. La incorporación de Tatoeba no se debe describir como cobertura de 30/97: el importador registra el número de idiomas y tags realmente presentes y no infiere variantes regionales.

## Licencia, particiones y límites

El registro de fuentes DATA-30 permite Tatoeba únicamente como export oficial CC0, sin audio, nombres de usuario ni metadatos demográficos. El importador rechaza un snapshot cuya fecha no coincida con la entrada `sentences_CC0.csv` del índice y comprueba el tamaño anunciado antes de preparar frases. Este paso no importa el export CC-BY general, no reutiliza el paquete histórico ni agrega Tatoeba al inventario de escritos originales, gold o corpus de producto.

Los ejemplos se admiten solo para entrenamiento. La evaluación de este cambio sigue utilizando los splits internos ya definidos; no certifica calidad nativa, razonamiento, comprensión narrativa ni calidad literaria. Un aumento de muestras o un cambio de entropía no se llamará mejora de generalización hasta que se compare sobre una partición retenida equivalente y se informe el delta medido.

## Bloqueo del snapshot histórico anterior

El workflow legado `Area 2 external CC0 corpus intake` todavía solicita `datasetVersion=2026-12-08`. El registro antiguo fija el snapshot del 05-12-2026 (`41.873.598` bytes; SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`). El índice actual publica el snapshot del 12-12-2026. Al filtrar el export nuevo por el timestamp histórico, la reconstrucción produjo `41.873.449` bytes y SHA-256 `85a64e75fca7faf28a28d45d8846c029650d3b5d6950b27808626d3aa832e1ba`, por lo que no coincide con el pin. El importador falla de forma cerrada; no se cambia la etiqueta vieja ni se relajan hash/tamaño. Esa ejecución histórica no acredita ingestión nueva. El entrenador autoregresivo usa la ruta fresca del 12-12-2026, que exige coincidencia exacta de fecha y tamaño con el índice, no la reconstrucción histórica.

## Prueba de ejecución

El siguiente run de `DATA-30 autoregressive neural LM smoke training` es la primera prueba real de esta integración. Si la descarga, política de fuente, recibo, hashes, volumen o filtro de solapamiento fallan, el workflow debe fallar de forma explícita; no debe continuar silenciosamente con corpus propio y declarar ingestión externa.


## Pin oficial del snapshot consultado

El índice oficial de Tatoeba consultado el 12-12-2026 muestra `sentences_CC0.csv` con fecha `12-Dec-2026 06:12` y tamaño `41.878.100` bytes. El test unitario reproduce ese registro y verifica que un índice con fecha anterior, archivo CC0 ausente, fecha inválida o tamaño no seguro se rechace. El pin es de la versión consultada; la siguiente publicación semanal deberá volver a coincidir con la etiqueta UTC calculada en el runner.
