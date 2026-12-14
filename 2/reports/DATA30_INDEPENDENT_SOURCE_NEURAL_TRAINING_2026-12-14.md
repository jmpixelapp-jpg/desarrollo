# DATA-30 — entrenamiento neuronal con adquisición independiente por fuente

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Comando:** `npm run train:independent-neural-sources`

## Objetivo

Evitar que la indisponibilidad de una fuente pública detenga la adquisición y el entrenamiento con otras fuentes ya admitidas. Tatoeba CC0 y Wikisource se adquieren en paralelo. IndicCorpV2 se solicita como fuente adicional dentro del entrenador, con modo opcional explícito. Cada fuente conserva su propia decisión de admisión.

## Ejecución

Desde la raíz del repositorio:

```bash
npm run train:independent-neural-sources -- --dataset-version 2026-12-14
```

La fecha debe ser una fecha UTC real y reciente para Tatoeba. El comando instala dependencias faltantes de las carpetas 2/ y 3/ y compila los contratos de 3/ cuando no existe el build.

Fuentes opcionales:

- `--skip-tatoeba`: no descarga el export CC0 de Tatoeba.
- `--skip-wikisource`: no ejecuta la adquisición de las revisiones Wikisource.
- `--skip-indiccorp-v2`: no solicita el subconjunto CC0 de IndicCorpV2.

Por defecto intenta las tres.

## Flujo de adquisición y entrenamiento

1. Tatoeba descarga el export oficial, prepara solo filas elegibles y escribe su recibo privado. El coordinador exige fecha reciente, identificador de dataset, licencia CC0-1.0, SHA-256, número de documentos y separación train-only.
2. Wikisource consulta el manifiesto revisado, verifica página, revisión y licencia, usa checkpoints privados SHA-256 para las páginas HTML, prepara el corpus y crea el paquete neuronal train-only con licencia y procedencia.
3. Ambas adquisiciones se ejecutan en paralelo. Si una falla, se registra únicamente su clase/código de error y se omite esa fuente; la otra continúa.
4. IndicCorpV2 se solicita por separado. Su modo opcional captura un fallo de descarga, integridad o admisión y lo registra sin introducir datos no verificados ni detener las demás fuentes. En modo normal, fuera de este coordinador, IndicCorpV2 sigue siendo estricto y obligatorio cuando se solicita.
5. El entrenador principal consume las fuentes preparadas que superaron sus controles junto con los escritos originales y suplementos DATA-30. Compara candidatos sobre calibration y reserva el test para evaluación final.
6. El coordinador valida que cada fuente preparada que se declara admitida haya aportado muestras reales al optimizador. No basta con tener un archivo o un contador de adquisición.

## Criterios que no se relajan

- Tatoeba: CC0-1.0, release/fecha reciente, SHA-256 del export, hashes por registro y solo train.
- Wikisource: pageId/revisionId exactos, licencia de transcripción exacta, evidencia de derechos por obra y separación de texto fuente frente al informe.
- IndicCorpV2: commit, árbol, hashes de archivo/registro, CC0-1.0, separación train-only y muestras reales en bn/hi/ta/ur.
- Se excluyen duplicados y solapamientos exactos con calibration/test antes del entrenamiento.
- Calibration y held-out deben cubrir 30 idiomas y 97 variantes. La generación debe comprobarse en los 30 idiomas.
- La selección de candidato usa calibration; el test no selecciona hiperparámetros.
- El informe mantiene `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`.

## Evidencia y almacenamiento

El coordinador genera un recibo agregado:

`2/.private-training-corpus/independent-neural/<run-id>/data30-independent-neural-training-report.json`

Los checkpoints del modelo quedan en:

`2/.private-training-corpus/independent-neural/<run-id>/model-artifacts/`

Los textos Tatoeba/Wikisource, paquetes neuronales y checkpoints Wikisource permanecen en staging privado bajo `.private-training-corpus/`, excluido de Git. No se publican textos fuente ni IDs documentales.

El recibo distingue:
- `sourceAcquisition.*.status`: adquirido/preparado, omitido por fallo de esa fuente o no solicitado.
- `neuralTraining.trainingSamplesBySource`: muestras realmente consumidas por el modelo.
- `neuralTraining.heldOutSamples`, `heldOutPerplexity` y `heldOutBitsPerByte`: evaluación final, no inferencia de comprensión gold.

Si una fuente queda omitida, no se le asignan documentos ni muestras de entrenamiento. Si todas las fuentes externas fallan, se ejecuta de todos modos el baseline con datos originales del proyecto; el recibo deja visibles las omisiones.

## Pruebas

`tests/run-independent-neural-training.test.mjs` cubre:
- validación de fecha, CC0, hash, licencia y privacidad;
- conciliación de páginas/idiomas de Wikisource;
- evaluación held-out de 30 idiomas y 97 variantes;
- continuidad del entrenamiento cuando falla Tatoeba;
- continuidad del entrenamiento cuando falla Wikisource;
- fallback al baseline original cuando fallan las dos adquisiciones externas.

La ejecución real aún requiere el comando anterior en un entorno con salida HTTPS a los orígenes oficiales. Las pruebas con dependencias inyectadas validan la orquestación, no sustituyen un recibo de entrenamiento real.
