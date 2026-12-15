# DATA-186 — entrenamiento DATA-30 con checkpoints reanudables por época

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Commits de implementación:** `ac3dde79c8a414bfad3a08b09c45300c84fc6e63`, `40c1613187504113cc9f231fc1ac72363d7c9497`

## Cambio práctico

Se reforzó `scripts/train-data30-neural-motor.mjs` para que el entrenamiento experimental del corpus propio no dependa de una única ejecución corta:

- Los modelos subword MLP y Transformer pasan de una época predeterminada a tres; se puede ajustar con `DATA30_TRAINING_EPOCHS` (el entrenador valida el límite admitido).
- El presupuesto predeterminado de cada modelo aumenta a 2.400 muestras, con topes por documento, locale e idioma para evitar que los idiomas con más variantes dominen la selección.
- Ambos entrenadores guardan un checkpoint privado atómico al finalizar cada época.
- Al reiniciar, cargan el último checkpoint solo si coincide su fingerprint de corpus, tokenizador, arquitectura y configuración; un checkpoint incompatible falla de forma explícita en vez de mezclar ejecuciones.
- Los checkpoints de época usan IDs separados de los artefactos finales del modelo para evitar que una serialización final invalide la reanudación.

## Datos, privacidad y alcance

La fuente continúa siendo exclusivamente el corpus original del proyecto ya integrado en `2/data/original-written-corpus-30/`: 1.940 documentos, clasificados como originales asistidos por IA, no humanos y no gold. No se añaden corpus externos, audio, secretos ni dependencias de API. Los pesos, checkpoints y reportes permanecen fuera del repositorio en un directorio privado; no se publican textos de entrenamiento.

La partición determinista train/validation/test continúa separada por documento y estratificada para los 30 idiomas y 97 tags exactos. Las evaluaciones held-out por idioma y variante permanecen en el informe. La generación smoke test sigue siendo una comprobación técnica de inferencia, no una prueba de calidad literaria ni comprensión.

## Ejecución reproducible

```bash
npm --prefix 2 run train:data30-neural-motor
```

Para solicitar otro número de épocas dentro del rango validado por el entrenador:

```bash
DATA30_TRAINING_EPOCHS=4 npm --prefix 2 run train:data30-neural-motor
```

La ruta predeterminada de artefactos ahora es el directorio privado persistente `~/.data30-neural-artifacts` (en Windows, bajo el perfil del usuario). Así los checkpoints sobreviven entre ejecuciones sin configurar secretos ni variables. Se puede cambiar con `DATA30_NEURAL_ARTIFACT_DIR` a otro directorio privado fuera del repositorio. No ubicar pesos, textos ni checkpoints en Git. El directorio temporal solo se usa cuando se solicita explícitamente una salida temporal mediante la API del entrenador.

## Estado de validación

Este commit acredita el cambio de código y la configuración de reanudación, no una ejecución de entrenamiento. Hasta observar una ejecución completa, no se informan épocas completadas, mejora de pérdida, mejora de perplexity ni superioridad frente a un baseline. La suite y la ejecución real deben confirmarse en CI/entorno Node compatible.

## Bloqueos que permanecen

- El corpus propio asistido por IA no satisface autoría humana ni gold.
- Las métricas de siguiente token y la generación de muestra no demuestran comprensión narrativa.
- La cobertura de evaluación 30/97 no implica competencia lingüística validada.
- G-DATA-30 y G-EXTRACT-30 siguen en sus estados previos; este cambio no altera gates ni admisión a producto/runtime.
- La adquisición externa conserva revisión de licencia, procedencia, privacidad y manifiesto por fuente/release; esta entrega no activa pipelines históricos bloqueados.


## Corrección DATA-187 — persistencia por defecto

La primera versión solo podía reanudar automáticamente si se configuraba una ruta de artefactos persistente; el directorio temporal predeterminado se perdía al terminar el proceso. DATA-187 cambia el valor predeterminado a `~/.data30-neural-artifacts`, mantiene permisos privados y la prohibición de guardar artefactos en el repositorio. Esto convierte la reanudación por época en comportamiento recuperable entre invocaciones normales. No se afirma que el entrenamiento haya sido ejecutado en este commit.


## DATA-190 — prueba de persistencia entre invocaciones

**Commit:** `7527c9ff8db811b3eccadb7e13760bb56d7258b2`

La prueba de integración del entrenador ejecuta ahora dos invocaciones consecutivas contra el mismo directorio privado. La segunda debe recuperar los checkpoints de MLP y Transformer, informar `resumedFromEpoch` igual a `completedEpochs`, conservar exactamente el historial de pérdida y mantener el mismo recuento de documentos. Esto verifica el cableado real entre el entrenador, el almacén atómico y el formato de checkpoint, no solo las funciones aisladas del modelo.

La suite de Folder 2 pasó en el workflow `49589491707` para el commit `f5d0c53c81cc37ea79d803ab05826d4922d82a87` (15-12-2026). El test adicional confirma que los dos archivos de checkpoint por época permanecen en el directorio privado, además de verificar la reanudación entre invocaciones.


## DATA-191 — evidencia CI y artefactos de época persistentes

**Implementación de prueba:** `0044faa6a0d9612fe3093dbadee62a7531c34ba3`  
**Validación anterior completada:** workflow [49589491707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49589491707), conclusión `success`, commit validado `f5d0c53c81cc37ea79d803ab05826d4922d82a87`.

La prueba de integración exige ahora la presencia de ambos archivos `data30-subword-*-epochs.json` junto con tokenizer, modelos finales e informe. La comprobación anterior ya verificaba que la segunda invocación recupera las épocas completas y conserva idénticos los historiales de pérdida. El nuevo assert de persistencia se ejecuta en el siguiente workflow del commit de prueba; no se considera aprobado hasta que esa ejecución finalice.


## DATA-192 — corrección de regresión de CI en fixture BPE

**Fecha:** 15 de diciembre de 2026  
**Rama:** `data30/repair-neural-subword-ci-20261215`  
**Base inspeccionada:** `7177ee4ab9fa378e341016c82d105368e7677d75`

La suite de Área 2 detectó que el test `DATA-30 only requires source-family admission when family balancing is enabled` construía un tokenizador con `maxVocabulary: 100`, mientras que el contrato actual de `trainMultilingualSubwordTokenizer` exige un mínimo de 300. El fallo ocurría antes de alcanzar las aserciones de admisión de familias de fuentes; no indicaba un defecto en el balanceador.

Se actualizó únicamente ese fixture a `maxVocabulary: 300`, manteniendo el caso sin clasificar, la prueba de entrenamiento sin balanceo y la expectativa de rechazo cuando el balanceo por familias sí está activado.

**Evidencia previa:** en el workflow Área 2→3 `49614033274`, 3.074 pruebas pasaron y falló una prueba por el parámetro obsoleto. La corrección requiere nueva CI sobre esta rama; hasta que termine, el arreglo queda **pendiente de validación**.

**Alcance:** no cambia corpus, pesos, entrenamiento, licencias, gates ni admisión a producto. No se declara mejora neuronal por corregir una fixture.


## DATA-193 — verificación de continuación generativa efectiva

**Fecha:** 15 de diciembre de 2026  
**Rama de trabajo:** `data30/repair-neural-subword-ci-20261215`

Se endurece el smoke test del Transformer: preservar el prompt ya no basta para registrar una generación satisfactoria. Cada uno de los 30 idiomas debe producir al menos un punto de código nuevo después del prompt. El informe conserva únicamente conteos agregados por idioma; no publica texto generado.

La prueba automatizada verifica los 30 registros y exige `generatedSuffixCodepoints > 0` en todos. Esto distingue una inferencia que realmente continúa el texto de una respuesta que simplemente devuelve el prefijo. No acredita fluidez, comprensión ni calidad nativa; esas siguen requiriendo métricas y evaluación específicas.

La CI de la rama determinará si el modelo experimental actual supera este gate. Si algún idioma no genera continuación, debe tratarse como un fallo real de generación, no rebajarse la comprobación.


## DATA-194 — mínimo de continuación configurable en inferencia

**Fecha:** 15 de diciembre de 2026  
**Rama:** `data30/repair-neural-subword-ci-20261215`

La inferencia del Transformer admite ahora `minTokens`, con validación de rangos para `minTokens`, `maxTokens` y temperatura. La selección de EOS se suprime hasta alcanzar el mínimo solicitado; después puede terminar normalmente. El smoke test DATA-30 solicita cuatro tokens nuevos (dentro de un máximo de ocho) para cada uno de los 30 idiomas, en lugar de aceptar una terminación inmediata después del primer token.

La prueba unitaria verifica una continuación con mínimo cuatro y rechaza una configuración donde el mínimo excede el máximo. Esto mejora el control de longitud de generación; no certifica calidad lingüística, coherencia ni comprensión.

La suite y el entrenamiento integral deben ejecutarse en CI para validar la modificación. No se afirma una mejora de métricas de test por este cambio.


## DATA-195 — comprobación del mínimo real de tokens generados

**Fecha:** 15 de diciembre de 2026  
**Rama:** `data30/repair-neural-subword-ci-20261215`

Se refuerza el smoke test de inferencia: además de solicitar `minTokens: 4`, ahora vuelve a tokenizar el sufijo generado y registra `generatedSuffixTokenCount`. Cada uno de los 30 idiomas debe demostrar al menos cuatro tokens BPE después del prompt. El informe sigue sin publicar el texto generado.

Esta comprobación evita confundir una salida no vacía con el cumplimiento del mínimo configurado. La re-tokenización mide el texto efectivamente devuelto, no la cantidad interna de pasos que el bucle intentó ejecutar. La prueba integral debe confirmar que los 30 idiomas superan el umbral.

No es una evaluación de fluidez ni comprensión. No se modifica el corpus, el conjunto de prueba ni los pesos de entrenamiento.


## DATA-196 — demostrar cobertura real en las muestras del optimizador

**Fecha:** 15 de diciembre de 2026  
**Rama:** `data30/repair-neural-subword-ci-20261215`

El informe de entrenamiento registra ahora, para MLP y Transformer, cuántas muestras seleccionadas por el optimizador proceden de cada idioma base y de cada tag exacto. El entrenamiento integral falla si las muestras efectivamente seleccionadas no incluyen los 30 idiomas y las 97 variantes.

Esto cierra una brecha entre «el tokenizador vio un idioma/tag» y «el optimizador recibió muestras de ese idioma/tag». La cobertura se calcula sobre la selección final después de límites por documento, locale, idioma y presupuesto global, no sobre el inventario previo.

Las pruebas de integración verifican las 30 claves lingüísticas, las 97 claves regionales y recuentos positivos. Esta puerta no certifica calidad ni suficiencia estadística: una muestra positiva puede seguir siendo pequeña. Los recuentos permiten detectar y priorizar los cuellos de botella reales.

La validación queda pendiente de CI para el nuevo commit; no se declara el entrenamiento aprobado hasta que pase.


## DATA-197 — trazabilidad de la fuente de cada muestra efectiva

**Fecha:** 15 de diciembre de 2026

MLP y Transformer informan ahora la distribución de las muestras realmente seleccionadas por familia de procedencia (corpus original del proyecto, corpus externo autorizado o fuente no clasificada), tanto globalmente como por idioma base. La suma de las familias debe coincidir con el total de muestras efectivamente usadas; la distribución por idioma permite detectar si una fuente solo alimenta idiomas concretos.

Las fuentes no reconocidas se informan como `unclassified`, nunca se elevan automáticamente a corpus original ni a corpus externo autorizado. Cuando se activa el balanceo por familias, se conserva la admisión explícita ya exigida por el clasificador de procedencia.

Este reporte mejora la trazabilidad del entrenamiento, pero no cambia por sí mismo el conjunto de documentos de DATA-30 ni incorpora datos externos al entrenador narrativo. La fuente externa debe superar primero sus validaciones de derechos, locale, integridad y partición.


## DATA-198 — Common Voice CC0 privado como fuente opcional de entrenamiento

**Fecha:** 15 de diciembre de 2026

El entrenador DATA-30 puede consumir un `prepared-training.jsonl` privado de Common Voice v27.0 mediante `DATA30_EXTERNAL_COMMON_VOICE_FEED`. No necesita una API key adicional en el entrenador: utiliza el archivo preparado localmente por el importador ya existente. La adquisición remota que depende de Mozilla Data Collective mantiene sus propios requisitos; no se declara que el importador remoto funcione sin credenciales.

Antes de entrenar, el límite de entrada vuelve a validar la política CC0, release, tipo sentence-only, exclusión de audio y metadatos de hablantes, SHA-256, locale exacto 30/97 y procedencia HTTPS. El archivo debe ser regular, privado, no enlazado simbólicamente, menor de 512 MiB y estar fuera del repositorio o dentro de `2/.private-training-corpus`.

Los textos externos se añaden exclusivamente al conjunto train; nunca se recalculan ni modifican validation/test. Se eliminan solapamientos exactos por locale contra el corpus original y duplicados de identidad. Cuando hay texto externo, MLP y Transformer activan el balanceo por familia de procedencia. El informe distingue el corpus original del volumen externo aceptado y solo declara Common Voice en `externalSourcesUsed` cuando se incorporaron registros únicos.

No se fusiona Common Voice con DATA-30 original, no se publica texto y no se afirma cobertura global: el feed puede cubrir solo algunos idiomas/tags. Esta vía no elimina la necesidad de obtener fuentes adicionales para las lenguas de menor cobertura.


## DATA-199 — IndicCorpV2 CC0 para cuatro idiomas de menor volumen

**Fecha:** 15 de diciembre de 2026

Se añade una segunda fuente externa opcional al entrenador DATA-30: IndicCorpV2-5K para bengalí (`bn`), hindi (`hi`), tamil (`ta`) y urdu (`ur`). Se activa con `DATA30_EXTERNAL_INDICCORP_V2=1`. La preparación descarga archivos desde un commit Git inmutable y verifica SHA-1 Git blob, tamaño y SHA-256; no necesita API key. El límite de entrenamiento vuelve a exigir la política CC0, commit, archivo, hash, línea de origen, idioma exacto y partición `train`.

Los registros se mantienen en memoria, se agregan solo a train, se deduplican contra todos los documentos originales y contra otras fuentes externas activadas. No se infieren variantes regionales. El informe identifica por separado los registros aceptados de IndicCorpV2 y Common Voice, y el optimizador balancea las familias cuando hay datos externos.

La activación es explícita: no se descargan datos remotos en ejecuciones que no soliciten esta fuente. La fuente cubre cuatro idiomas base, no 30/97, y no sustituye la adquisición de material autorizado para los otros idiomas.


## DATA-200 — Recibo explícito de uso externo sin confundir corpus propio

**Fecha:** 15 de diciembre de 2026

El informe del entrenador ahora separa tres hechos que no deben confundirse: el inventario del corpus original (1.940 escritos), los textos de terceros realmente consumidos por los optimizadores y la inmutabilidad de validation/test. El bloque `trainingInput` expone `thirdPartyTextUsedForTraining`, `projectOriginalCorpusMutated` y `evaluationSplitsMutated`, además de los recuentos separados de IndicCorpV2 y Common Voice.

La prueba de entrenamiento con IndicCorpV2 exige que `thirdPartyTextUsedForTraining=true`, mientras el corpus original y los conjuntos de evaluación permanecen intactos. `sourceData.thirdPartyContentUsed=false` sigue describiendo únicamente el corpus original del proyecto; no debe interpretarse como ausencia de datos externos en el entrenamiento. El estado experimental tampoco implica elegibilidad de producción.


## DATA-201 — Trazabilidad exacta de la fuente consumida por cada optimizador

**Fecha:** 15 de diciembre de 2026

La telemetría del selector de muestras ahora informa los conteos reales por `sourceId` y por combinación de idioma base + `sourceId`, además de las familias de procedencia ya existentes. La suma por fuente debe coincidir con el total de muestras seleccionadas. Esto permite distinguir Common Voice de IndicCorpV2 dentro de la familia externa licenciada y detectar si una fuente está alimentando solo algunos idiomas.

Los campos nuevos se generan para MLP y Transformer y no incluyen texto, IDs de registros individuales ni metadatos personales. Los tests unitarios comprueban conteos exactos de dos fuentes y la prueba de integración DATA-30 exige consistencia de sumas por fuente y por idioma.


### Ejecución local de las fuentes auxiliares (sin secretos)

Desde `2/`, PowerShell:

```powershell
$env:DATA30_EXTERNAL_INDICCORP_V2 = "1"
npm run train:data30-neural-motor
```

Linux/macOS:

```sh
DATA30_EXTERNAL_INDICCORP_V2=1 npm run train:data30-neural-motor
```

Para incluir además Common Voice, preparar previamente un JSONL privado que cumpla la política del registro y configurar `DATA30_EXTERNAL_COMMON_VOICE_FEED` con su ruta local. En PowerShell:

```powershell
$env:DATA30_EXTERNAL_COMMON_VOICE_FEED = "C:\ruta-privada\prepared-training.jsonl"
npm run train:data30-neural-motor
```

No guardar el feed en Git, no subirlo como artefacto y no incluir texto crudo en incidencias. Sin las variables, ambas fuentes permanecen desactivadas y el entrenador conserva su ejecución de corpus original. La preparación remota de Common Voice puede seguir requiriendo acceso propio al Data Collective; la ejecución local del entrenador no solicita credenciales adicionales.


La prueba de integración ampliada comprueba además que cada optimizador selecciona efectivamente muestras IndicCorpV2 en cada uno de los cuatro idiomas de la fuente (bn, hi, ta, ur), no solo que los registros hayan pasado el adaptador de entrada.


## DATA-202 — reanudación con el mismo conjunto externo de entrenamiento

**Commit:** `53cd7996c00f582de2851723d251d0ca331e298d`

La suite de Área 2 encontró una incompatibilidad real en la prueba de reanudación del entrenador: la primera invocación entrenaba con IndicCorpV2 CC0 habilitado, pero la segunda invocación sobre el mismo directorio privado omitía el feed. El fingerprint de checkpoint incluye la procedencia y el contenido de los documentos de entrenamiento, por lo que rechazar esa reanudación era el comportamiento correcto; no debía relajarse la validación del checkpoint.

Se corrigió la prueba para repetir la misma configuración de IndicCorpV2 y el mismo preparador determinista en la segunda invocación. Así se verifica que una reanudación legítima conserva el fingerprint exacto del corpus, el tokenizer, los modelos y la configuración, mientras que cambiar las fuentes de entrenamiento continúa siendo una incompatibilidad explícita.

**Validación:** el cambio requiere una nueva ejecución de CI sobre este commit. No se considera aprobado hasta que la suite completa de Área 2 y las integraciones terminen correctamente.


## DATA-204 — comparación pareada de ejecuciones con fuentes externas autorizadas

**Fecha:** 15 de diciembre de 2026

La suite completa encontró que el entrenador generaba correctamente un informe cuando IndicCorpV2 estaba habilitado, pero el comparador de experimentos solo aceptaba el estado de ejecución sin fuentes externas. Esto bloqueaba la comparación pareada aunque ambos informes compartieran exactamente el mismo fingerprint de test, idioma/variante y documentos retenidos.

Se amplió la validación de entrada para aceptar los dos estados explícitos del entrenador: corpus original solamente y corpus original más fuentes externas autorizadas exclusivamente para train. El comparador sigue exigiendo el mismo fingerprint y número de documentos de evaluación, arquitectura idéntica, métricas válidas y cobertura de 30 idiomas/97 variantes. No mezcla datos externos en validation/test ni permite comparar particiones distintas.

Se añadió una prueba específica para el caso externo y se conserva la prueba de rechazo cuando cambia el conjunto retenido. La comparación informa diferencias de bits-per-byte; no prueba comprensión, fluidez ni calidad nativa.

**Validación:** pendiente de CI sobre el nuevo HEAD.


## DATA-205 — Tatoeba CC0 como fuente auxiliar del entrenador neuronal

**Fecha:** 15 de diciembre de 2026

Se conectó el JSONL privado preparado por el importador oficial Tatoeba CC0 al entrenador neuronal principal DATA-30. Antes de incorporarlo, el límite de entrenamiento vuelve a comprobar la aprobación vigente de la fuente, fecha de recuperación, CC0, tipo sentence, identidad numérica, URL oficial de la oración, hash SHA-256, ausencia de audio/metadatos de hablantes y versión única del lote.

La ingesta comprueba que el tag declarado pertenece al catálogo exacto de DATA-30, descarta duplicados por ID y por texto/idioma contra el corpus original y las otras fuentes auxiliares, y asigna todos los registros aceptados exclusivamente a `train`. El informe distingue el número de documentos Tatoeba y su versión; no publica textos. El feed debe permanecer en un directorio privado con permisos restrictivos, no en Git ni en artefactos públicos.

**Uso local (sin API key):** primero ejecutar la preparación oficial:

```powershell
npm run download:tatoeba-cc0-training -- --dataset-version=2026-12-15
$env:DATA30_EXTERNAL_TATOEBA_CC0_FEED = "C:\ruta-privada\tatoeba-cc0\2026-12-15\prepared-training.jsonl"
npm run train:data30-neural-motor
```

En Linux/macOS:

```sh
npm run download:tatoeba-cc0-training -- --dataset-version=2026-12-15
DATA30_EXTERNAL_TATOEBA_CC0_FEED="$HOME/.private-training-corpus/tatoeba-cc0/2026-12-15/prepared-training.jsonl" npm run train:data30-neural-motor
```

La ruta de salida real del preparador depende de `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT`; configurar la variable con la ruta exacta producida por el preparador. Tatoeba contiene oraciones, no textos narrativos largos: su inclusión amplía la exposición a frases y no se contabiliza como nuevos documentos narrativos originales del proyecto.

**Validación:** se añadió una prueba de ingesta privada, deduplicación contra texto propio, procedencia CC0 y aislamiento train-only. El cambio queda sujeto a CI; no se declara validado ni se afirma que la fuente cubra 30 idiomas o 97 variantes hasta medir el recibo real de un feed adquirido.
