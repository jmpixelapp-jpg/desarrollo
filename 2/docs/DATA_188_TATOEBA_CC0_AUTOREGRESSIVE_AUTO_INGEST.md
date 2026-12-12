# DATA-188 — adquisición fresca Tatoeba CC0 en entrenamiento autoregresivo DATA-77

**Fecha del cambio:** 12 de diciembre de 2026  
**Área:** DATA-30 / ingestión externa y entrenamiento neuronal  
**Estado:** integración automática implementada en la rama de trabajo; la primera ejecución CI que la consuma y emita métricas Tatoeba está pendiente. No se afirma todavía volumen adquirido ni mejora del modelo.

## Problema detectado

El smoke autoregresivo DATA-77 del 12-12-2026 entrenó 94.175 muestras con escritos originales del proyecto, pero el informe registró `tatoebaTrainingDocuments=0` y `externalTrainingExamples=0`. El importador Tatoeba existía y la fuente figuraba aprobada, pero el workflow no proporcionaba las rutas privadas `COMPRENSION30_TATOEBA_PREPARED` y `COMPRENSION30_TATOEBA_REPORT`; por tanto, el código nunca llamó al importador.

## Cambio funcional

`scripts/train-neural-character-language-model.mjs` ahora activa la adquisición automática solo en un runner GitHub Actions, salvo que `COMPRENSION30_AUTO_ACQUIRE_TATOEBA=false` la desactive expresamente. No requiere API key, token privado ni secreto.

En la ejecución del runner:

1. Calcula la etiqueta del snapshot como fecha UTC actual, o utiliza `COMPRENSION30_TATOEBA_VERSION` explícita.
2. Configura `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT` bajo el directorio privado `COMPRENSION30_PRIVATE_ARTIFACT_DIR/tatoeba-private`, que está dentro de `RUNNER_TEMP` y fuera del repositorio.
3. Importa dinámicamente el comando del importador DATA-30 y ejecuta `download-tatoeba-cc0` contra el export oficial `https://downloads.tatoeba.org/exports/sentences_CC0.csv`, con `--skip-profile` para no duplicar el entrenamiento auxiliar n-grama.
4. Exige un recibo de snapshot fresco: ID/version del dataset, host final `downloads.tatoeba.org`, URL HTTPS oficial, fecha de versión admitida por la política, SHA-256 válido, bytes positivos, documentos positivos y conteo exclusivo `cc0-1.0`.
5. Comprueba que el número de registros preparados coincide con el recibo, revalida cada registro, licencia, mapping de idioma y SHA-256 del texto, y rechaza identificadores duplicados.
6. Añade las frases Tatoeba únicamente a `trainingDocuments` como `split: train`, con procedencia `sourceId: tatoeba-cc0`. Calibration y test siguen derivados de DATA-77 y suplementos propios, sin añadir ejemplos externos ni mover particiones.

Los textos, export, JSONL y recibo se mantienen bajo `RUNNER_TEMP`; el workflow existente elimina el directorio privado de artefactos al terminar el job.

## Evidencia que debe observarse en el próximo run

El run compara dos candidatos emparejados sobre el mismo conjunto de entrada: el muestreador exact-locale/source establecido y el muestreador source-family balanceado; el smoke conserva exactamente dos candidatos para no romper el verificador de CI.

El informe debe reflejar:
- `tatoebaTrainingDocuments > 0`;
- `tatoebaLanguageCount` derivado de los registros aceptados (no se presupone cobertura de 30 idiomas);
- `tatoebaDatasetVersion` igual a la etiqueta UTC del snapshot;
- `tatoebaLicense = CC0-1.0`;
- `tatoebaSourceSha256` y `tatoebaSourceBytes` presentes;
- `tatoebaDuplicateTrainingTextsRejected` y `tatoebaCalibrationOrTestOverlapRejected` con los descartes del filtro train-only;
- `externalSources` incluyendo `tatoeba-cc0`;
- cero texto fuente en el reporte y ningún dato de hablante/audio/demografía.

El humo DATA-77 debe seguir verificando calibración, test retenido y generación para los 30 idiomas/97 tags. La incorporación de Tatoeba no se debe describir como cobertura de 30/97: el importador registra el número de idiomas y tags realmente presentes y no infiere variantes regionales.

## Licencia, particiones y límites

El registro de fuentes DATA-30 permite Tatoeba únicamente como export oficial CC0, sin audio, nombres de usuario ni metadatos demográficos. Este paso no importa el export CC-BY general, no reutiliza el paquete histórico ni agrega Tatoeba al inventario de escritos originales, gold o corpus de producto.

Los ejemplos se admiten solo para entrenamiento. La evaluación de este cambio sigue utilizando los splits internos ya definidos; no certifica calidad nativa, razonamiento, comprensión narrativa ni calidad literaria. Un aumento de muestras o un cambio de entropía no se llamará mejora de generalización hasta que se compare sobre una partición retenida equivalente y se informe el delta medido.

## Prueba de ejecución

El siguiente run de `DATA-30 autoregressive neural LM smoke training` es la primera prueba real de esta integración. Si la descarga, política de fuente, recibo, hashes, volumen o filtro de solapamiento fallan, el workflow debe fallar de forma explícita; no debe continuar silenciosamente con corpus propio y declarar ingestión externa.
