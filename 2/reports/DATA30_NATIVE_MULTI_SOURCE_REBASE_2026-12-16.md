# DATA-30 — rebase de entrenamiento neuronal nativo multi-fuente

**Fecha:** 2026-12-16  
**Ámbito:** cambios exclusivamente dentro de `2/`  
**Rama:** `data30/native-training-rebased-main-20261216`  
**PR:** [#907](https://github.com/jmpixelapp-jpg/desarrollo/pull/907)  
**Head registrado al abrir el PR:** `36524aab1f6043c59b93ab726829a3138308a6ec`  
**Base:** `main` en `246cd01148c7ffecf0d11181a17943dd51df8d12`

## Implementación trasladada a una rama basada en main actual

Se incorporó, sin modificar las ramas colaborativas #875 o #904:

- `scripts/wikisource-native-training-intake.mjs`: revalida manifiesto, página y revisión fijadas, licencia de la transcripción, evidencia de derechos, calidad del texto, Unicode NFC, SHA-256, duplicados y split train-only.
- `scripts/tatoeba-prepared-feed-discovery.mjs`: descubre únicamente el feed privado Tatoeba del día UTC solicitado, verifica que sea un archivo regular dentro del directorio privado y no sigue enlaces simbólicos.
- `scripts/train-data30-native-wikisource-subword.mjs`: incorpora Tatoeba y Wikisource al optimizador propio BPE MLP y Transformer junto al corpus propio; conserva IndicCorpV2 como fuente CC0 adicional cuando está disponible; exige consumo positivo por fuente y optimizador; guarda checkpoints privados; evalúa exclusivamente el test propio y emite métricas por 30 idiomas y 97 variantes.
- `scripts/train-wikisource-native-multisource.mjs`: orquesta la adquisición fijada, el descubrimiento del feed Tatoeba fresco y la ejecución del entrenador standalone; no llama al entrenador de caracteres de COMPRENSIÓN-30.
- Se añadió `npm run train:wikisource-native`.
- Se añadieron cinco suites de prueba offline para intake, descubrimiento, admisión y consumo de fuente por ambos optimizadores.
- Se corrigió la ruta privada de salida de Wikisource para que no dependa del directorio actual de ejecución.

## Validación observada en el PR

Workflow [Area 2-3 narrative integration #49846418130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846418130), en el head `36524aab`:
- Instalación de dependencias: success.
- Type-check/build independiente de Área 2: success.
- Auditoría de unión de corpus externos: success.
- En la última consulta, compilación y suites restantes de Área 3/Área 2 seguían en ejecución o pendientes.

Workflow [Cross-area contract integration #49846417958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846417958), mismo head: dependencias instaladas; compilación de Área 1 estaba en ejecución y las etapas siguientes pendientes.

El workflow [DATA-30 fresh Tatoeba CC0 neural training #49846315081](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846315081) corresponde a un commit anterior de esta rama (`ce8d66ef`), previo a que se añadiera el entrenador nativo y sus pruebas. No se usa como evidencia de ejecución del nuevo entrenador.

## Criterios de aceptación que siguen obligatorios

1. Completar CI del PR #907, en particular la suite de Área 2 que descubre los nuevos archivos `.test.mjs`.
2. Ejecutar `npm run train:wikisource-native` en un runner autorizado con las fuentes públicas fijadas y los feeds privados recién preparados.
3. Verificar en `report.json` muestras positivas de `tatoeba-cc0` y `wikimedia-wikisource` para MLP y Transformer, y de IndicCorpV2 cuando su descarga y pin sean válidos.
4. Comparar bits/byte y perplexity contra la línea base usando exactamente el mismo fingerprint del test propio.
5. Confirmar checkpoints recuperables y que no se publiquen textos fuente ni artefactos privados.

## Límites

Los tests offline usan fixtures deterministas: demuestran el cableado, la admisión y el consumo del feed por los optimizadores; no equivalen a adquisición pública real. No se afirma que el nuevo entrenador haya sido ejecutado sobre snapshots públicos ni que exista una mejora de calidad. Comprensión, generalización humana y aptitud de producción siguen sin demostrarse.


## Corrección adicional antes de ejecutar sobre datos públicos

En la revisión del contrato de admisión se detectó que la nueva ruta no excluía explícitamente un texto externo idéntico a un documento del corpus propio. Se corrigió antes de ejecutar el entrenador nativo:

- Ahora se calcula SHA-256 sobre el texto NFC de **todas** las particiones propias, no solo train.
- Se excluye cualquier registro externo que coincida con cualquier texto propio (incluidos validation y test).
- También se deduplican coincidencias exactas entre fuentes externas antes de formar el feed del optimizador.
- El informe distingue documentos preparados/admitidos de documentos realmente usados y publica solo el agregado `duplicateTrainingDocumentsExcludedBySource`.
- La prueba de integración inserta deliberadamente una sentencia Tatoeba idéntica a un documento propio y exige 191 documentos externos usados de 192 admitidos, con una exclusión registrada. Esto es una fixture offline, no una descarga real.

Commit de la corrección: `b63d45bf5d887c8807c165055b3ab870cd722817`.  
Commit de la prueba anti-solapamiento: `b11c3915ca0adfe915013e61609088c6ec259963`.  
Commit de documentación: `8443f3650eb34a267daff691cc97da45983ed445`.

## Estado de validación posterior

- En el head `b11c3915`, el workflow [Area 2-3 narrative integration #49846922806](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846922806) completó instalación y build/type-check independiente de Área 2 correctamente; continuaba con build de Área 3 antes de llegar a la suite de Área 2.
- En el head final `8443f365`, [Area 2-3 narrative integration #49846968086](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846968086) y [Cross-area contract integration #49846968130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846968130) quedaron en cola al tomar esta lectura.
- El PR #907 permanece abierto y sin fusionar. No se han modificado las ramas de #875/#904 ni se ha forzado ningún merge.


## Corrección de regresión detectada por CI (16-12-2026)

El workflow [Area 2-3 narrative integration #49846922806](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49846922806) ejecutó la suite de Área 2 y detectó una aserción estática desactualizada en `train-data30-native-wikisource-subword.test.mjs`: seguía esperando la antigua suma de arrays `externalTrain + tatoebaTrain + wikisourceTrain`, aunque el entrenador ya consolidaba las fuentes en `externalCandidates` y aplicaba deduplicación global en `admittedExternalTrain`. El fallo era de la prueba de estructura, no un fallo observado del optimizador ni una medición de entrenamiento.

Se actualizó la aserción para comprobar el nuevo contrato real: unión de las tres fuentes y admisión de al menos un documento externo después de deduplicar. Commit: `a7961c8405776be65228c40ebf007e3e7337bba4`. El nuevo CI de este commit debe completar para confirmar la corrección; no se declara todavía aprobado.

En el head anterior, la misma suite terminó con **3.078 pruebas, 3.078 correctas y 1 fallida** (la aserción desactualizada descrita arriba). Build/type-check de Área 2, auditoría de corpus externo, build de Área 3, suite de Área 3 (19/19) e integración Área 2→3 finalizaron correctamente. La corrección queda pendiente de validación CI posterior.


## Segunda corrección de la prueba estática y nuevo CI (16-12-2026)

La ejecución posterior sobre el commit `a7961c8405776be65228c40ebf007e3e7337bba4` mostró que la aserción nueva había quedado con escapes excesivos en la expresión regular. Se corrigió la expresión para comprobar literalmente la unión `externalCandidates` y la condición `admittedExternalTrain.length > 0`, sin cambiar el código del optimizador ni el filtro antisolapamiento.

Commit correctivo: `eb4c445d65622e59ee1c4672ff825fb71e50416d`. El nuevo workflow de integración de Área 2-3 para ese head está pendiente; hasta que finalice no se declara que la suite haya pasado. La ejecución previa fallida no valida este último commit.
