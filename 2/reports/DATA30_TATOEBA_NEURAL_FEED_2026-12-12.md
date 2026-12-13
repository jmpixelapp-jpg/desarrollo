# DATA-30 — integración fresca de Tatoeba CC0 al entrenamiento neuronal

**Fecha:** 2026-12-12  
**Ámbito:** exclusivamente carpeta `2/` y su workflow de entrenamiento asociado.  
**Estado:** implementación enviada; validación integral en GitHub Actions en curso.

## Cambio de capacidad

La política de Tatoeba permitía importar una exportación CC0 reciente para perfiles auxiliares, pero bloqueaba expresamente su uso en el entrenador autoregresivo. El entrenador, además, exigía una versión histórica fija (`2026-12-08`), un recuento inmutable de 86.954 filas y un SHA-256 antiguo. Esa combinación impedía entrenar con una descarga nueva y reproducible.

Se ha cambiado la ruta para permitir **únicamente una exportación CC0 recién descargada**, identificada por una versión de recuperación desde `2026-12-08`, y su uso **train-only** en el entrenador neuronal. No se reabre el corpus general CC-BY de Tatoeba ni se admiten audio, identificadores de hablante o metadatos demográficos.

## Cambios implementados

- `scripts/external-training-source-policy.mjs`: admite `text-import` y `training` solo con una versión de adquisición explícita y reciente. Si se solicita una versión histórica ya registrada, se mantiene la reconstrucción estricta por bytes y SHA-256.
- `data/external-training-sources/registry.json`: actualiza el alcance autorizado a importación fresca y entrenamiento neuronal train-only.
- `scripts/train-neural-character-language-model.mjs`: elimina la dependencia de un hash/recuento fijo de diciembre 8; exige recibo CC0 reciente, SHA-256 válido, privacidad, recuento conciliado y coincidencia de versión en cada registro. Comprueba además la integridad individual de cada texto y su mapeo exacto al idioma base, sin inferir variantes regionales.
- `tests/external-training-source-policy.test.mjs`: prueba la admisión de entrenamiento solo con versión fresca y conserva el bloqueo de PleIAs.
- `.github/workflows/area2-external-corpus-intake.yml`: ahora descarga el archivo CC0 actual, ejecuta los tests, construye el contrato de Área 3 y lanza el entrenador autoregresivo con Tatoeba e IndicCorpV2. La validación exige muestras Tatoeba realmente consumidas por el optimizador y muestras IndicCorpV2 de bengalí, hindi, tamil y urdu. Solo se publican checkpoints y métricas agregadas; el texto fuente privado se elimina al terminar.

## Criterios de aceptación

La ejecución no se considera exitosa por haber descargado o preparado registros. Debe demostrar:

1. `tatoebaTrainingDocuments > 0`.
2. `trainingSamplesBySource["tatoeba-cc0"] > 0` en el modelo autoregresivo.
3. Contribución efectiva de IndicCorpV2 en `bn`, `hi`, `ta` y `ur`.
4. Evaluación independiente completa en 30 idiomas y 97 variantes, con bits por byte y perplexity finitos.
5. Ningún texto bruto externo publicado y ninguna afirmación de preparación para producción o de gold humano.

## Límite de las afirmaciones

Esta implementación **no demuestra todavía** que la pérdida o los bits por byte hayan mejorado. Esa conclusión depende del resultado de entrenamiento y de la comparación con la línea base. Tampoco aumenta el inventario de escritos originales DATA-30: Tatoeba permanece separado como corpus externo de entrenamiento.

## Ejecución

Workflow: [DATA-30 fresh Tatoeba CC0 neural training](https://github.com/jmpixelapp-jpg/desarrollo/actions/workflows/area2-external-corpus-intake.yml)

La primera ejecución de la nueva ruta debe terminar y satisfacer todos los criterios anteriores antes de contabilizar estos textos como incorporados al aprendizaje neuronal.

## Verificación posterior — 2026-12-13

Se consultó el estado real de GitHub Actions después de la implementación:

- El workflow de entrenamiento externo correspondiente al commit `26ebc60075af815c194b366d00073b792d03ffce`, ejecución [48998046210](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48998046210), figura como `completed / failure`.
- La API de esa ejecución no devuelve jobs ni pasos (`total_count=0`). Por ello no hay evidencia suficiente para atribuir el fallo a una etapa concreta ni para afirmar que se descargó, preparó o entrenó Tatoeba.
- Se intentó reintentar únicamente los jobs fallidos; GitHub rechazó el reintento con HTTP 403 indicando que esa ejecución no se puede reintentar.
- En el commit posterior `b45eab9fdf7a1b0dd8c471d30de51e70708ebcb8`, la ejecución [48998707167](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48998707167) de integración Área 2–3 terminó correctamente. Sus pasos incluyen build independiente de Área 2, auditoría de unión de corpus externo, suite de Área 2 y pruebas de integración; no incluyen el entrenamiento fresco Tatoeba.

**Estado verificable:** la integración de código y las pruebas generales están validadas; el consumo de Tatoeba CC0 e IndicCorpV2 por el optimizador sigue **pendiente de evidencia de ejecución**. No se contabilizan documentos ni muestras de esas fuentes como aprendizaje completado y no se declara mejora de pérdida, bits por byte o perplejidad.

**Siguiente acción técnica:** conseguir una ejecución completa del workflow `area2-external-corpus-intake.yml` y conservar su artefacto agregado. La aceptación requiere comprobar los contadores de muestras por fuente, las cuatro lenguas IndicCorpV2 y las métricas held-out 30/97 antes de comparar con la línea base. El texto privado debe seguir fuera de Git y eliminarse al terminar.


## Ejecución de recuperación — 2026-12-13

La ampliación de la política de fecha se probó en GitHub Actions. La primera ejecución detectó una aserción de prueba obsoleta (30/31 pruebas aprobadas); se actualizó la expectativa para el nuevo mensaje de validación y se generó una segunda ejecución.

Ejecución de entrenamiento: [49076028062](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076028062), commit `36268b00f6ee33ec40c000041bcbaeee5d93cbd9`.

Evidencia consultada durante la ejecución:
- Instalación de dependencias: correcta.
- Suite de política e importación Tatoeba: correcta.
- Descarga del export oficial CC0 y preparación train-only: correcta.
- Entrenamiento autoregresivo con Tatoeba e IndicCorpV2: en ejecución al momento de esta actualización.
- Verificación de consumo por fuente, evaluación held-out y publicación de checkpoints: pendientes.

**No se contabilizan todavía muestras entrenadas ni mejora de métricas.** El éxito de descarga/preparación no sustituye la evidencia de consumo del optimizador. Actualizar este informe cuando la ejecución termine, con contadores por fuente, cobertura IndicCorpV2, evaluación independiente y artefactos agregados.


## Corrección de fecha en el límite del entrenador — 2026-12-13

La inspección del entrenador detectó una segunda validación independiente que seguía aceptando únicamente fechas de diciembre de 2026, aunque la política de adquisición ya admitía fechas calendario posteriores. Esa discrepancia habría bloqueado un recibo Tatoeba válido en una futura ejecución aunque la descarga y la política lo aceptaran.

Corrección aplicada exclusivamente en `2/`:
- `scripts/external-training-source-policy.mjs`: expone `isTatoebaFreshRetrievalDate`, validación compartida de fecha ISO real desde `2026-12-08`.
- `scripts/train-neural-character-language-model.mjs`: valida el recibo con esa misma función, eliminando el patrón rígido limitado a diciembre de 2026.
- `tests/external-training-source-policy.test.mjs`: prueba fechas futuras válidas, fechas previas, fechas imposibles y formato inválido en el límite compartido.

Commits: `bcca8f6a1e89afca22bee89fb3cd60c5e2a3b188`, `7bab131078de46aa6383f6a97c91493795aa7fb8`, `0380d731670284ec99c0fe4c5f88ac2fafdb6bc7`.

La ejecución nueva del workflow de entrenamiento asociada al commit final es [49076643747](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076643747); quedó en cola al consultar su estado. La ejecución anterior [49076028062](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076028062) seguía entrenando y aún no había publicado métricas ni artefactos. Por tanto, esta corrección mejora la consistencia de la política, pero todavía no demuestra consumo de Tatoeba/IndicCorpV2 ni mejora de métricas.


## Regresión de suite global y corrección — 2026-12-13

La ejecución de integración `49076625506` detectó una expectativa antigua en `tests/own-development-policy.test.mjs`: el test todavía esperaba el mensaje previo de Tatoeba, aunque la política ya informa la validación ISO compartida. La lógica de admisión no falló; falló la expectativa textual del test.

Corrección aplicada en `2/tests/own-development-policy.test.mjs`: se actualizó la expresión esperada a `valid ISO retrieval date`. Commit: `7298697b64a97aab3334766597a2816aeb5f9fdc`.

Esta regresión fue identificada en la suite global de Folder 2; el resto de los casos observados alrededor del fallo continuaban pasando. La corrección aún debe confirmarse mediante una nueva ejecución completa. La suite global no se considera aprobada hasta que CI termine sin fallos.

## Defecto real en validador de fecha ISO y corrección — 2026-12-13

La revisión del helper compartido `isTatoebaFreshRetrievalDate` encontró que su expresión regular contenía una barra invertida duplicada antes de `d`. En JavaScript eso buscaba literalmente `\\d` en lugar de dígitos, por lo que rechazaba fechas válidas y hacía fallar los casos nuevos que debían cubrir fechas futuras y fechas inválidas.

Corrección aplicada en `2/scripts/external-training-source-policy.mjs`: la expresión ahora está anclada al inicio y al final y usa la clase de dígitos correcta (`/^\\d{4}-\\d{2}-\\d{2}$/u`). Los tests existentes en `2/tests/external-training-source-policy.test.mjs` ya cubren fecha futura válida, fecha anterior al corte, fecha imposible y formato no rellenado. Commits: `579db5199460e09331b05d4ab694a1d3acb27850` y `6d6ca1bc196df6c1b1f8e43e71f75e820c285723`.

La corrección está enviada, pero su validez funcional queda pendiente de la ejecución CI posterior; no se declara todavía aprobado el entrenamiento ni consumidas muestras Tatoeba/IndicCorpV2.


## Regresión de política detectada en CI y corrección final — 2026-12-13

La suite global de Folder 2 en la ejecución de integración [49076911274](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076911274), commit `6d6ca1bc196df6c1b1f8e43e71f75e820c285723`, terminó con 1 fallo de 1.505 pruebas. El caso `DATA-30 permits only the source-specific Common Voice and Wikisource intake paths` todavía esperaba el mensaje anterior de la política Tatoeba, aunque el validador ya emitía `valid ISO retrieval date on or after 2026-12-08`. Las otras 1.504 pruebas de esa ejecución pasaron.

Corrección aplicada exclusivamente en `2/tests/own-development-policy.test.mjs`: se alineó la expectativa de `assert.rejects` con el mensaje actual de la política. Commit: `786cf94f9fc28de55db9ea9082d629681fb17444`.

**Validación pendiente:** el commit nuevo debe ejecutar de nuevo la suite global. La compilación de Folder 2 y la auditoría de presencia de los 30 idiomas pasaron en la ejecución anterior, pero no sustituyen esa suite completa.

**Entrenamiento:** en paralelo, la ejecución [49076911220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076911220) completó la descarga CC0 de Tatoeba y la preparación train-only; el paso de entrenamiento autoregresivo con Tatoeba e IndicCorpV2 seguía en ejecución al consultar. No había artefactos publicados y seguían pendientes la verificación de muestras consumidas por fuente, las métricas held-out y los checkpoints. Por tanto, no se contabilizan todavía muestras como aprendizaje demostrado ni mejora de métricas.


## Validación de recuperación de la suite Folder 2 — 2026-12-13

La ejecución [49077284587](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49077284587), sobre el commit `786cf94f9fc28de55db9ea9082d629681fb17444`, terminó correctamente. Evidencia de los pasos del job:

- Type-check/build independiente de Folder 2: `success`.
- Auditoría de unión de corpus externos para 30 idiomas base: `success`.
- Preparación del workspace privado de intake 30 idiomas / 97 tags / 194 espacios: `success`.
- Auditoría de disponibilidad, integridad y estado pendiente del intake: `success`.
- Auditoría de calidad del corpus original y casi-duplicados por idioma: `success`.
- Auditoría de solapamiento de corpus externos: `success`.
- Suite Folder 2: **1.505 pruebas aprobadas, 0 fallos, 0 omitidas**.
- Auditoría del corpus QA asistido por IA 30/97: `success`.
- Suite Folder 3 e integración real 2→3: `success` (evidencia complementaria; no modifica el alcance de DATA-30).

Los pasos DATA-101 CJK, DATA-110 y la cola DATA-149 quedaron `skipped`; no se contabilizan como adquisición realizada.

**Entrenamiento externo:** la ejecución [49076911220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076911220) seguía con el paso de entrenamiento autoregresivo en curso. La política, tests de importación, descarga Tatoeba CC0 y preparación train-only estaban en `success`; la verificación de consumo por fuente, métricas held-out y publicación de checkpoints aún no habían comenzado. La API no mostraba artefactos. Por tanto, la suite aprobada valida el código de Folder 2, pero no sustituye evidencia de aprendizaje neuronal con esos corpus.


## Segunda validación independiente de Folder 2 e integración 2→3 — 2026-12-13

La ejecución [49077596990](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49077596990), sobre el commit `4c6219de6c338e9000f9c42e0441a5d9ca9fa7a2`, terminó sus comprobaciones de Folder 2 y de integración con éxito:

- Build/type-check independiente de Folder 2: `success`.
- Auditoría de unión de corpus externos (30 idiomas base): `success`.
- Suite Folder 2: **1.505 pruebas aprobadas, 0 fallos, 0 omitidas** (31,9 s).
- Auditoría del corpus original y casi-duplicados: `success`.
- Auditoría de solapamiento de corpus externos: `success`.
- Auditoría del corpus QA asistido por IA 30/97: `success`.
- Suite Folder 3: **3.064 pruebas aprobadas, 0 fallos, 0 omitidas**.
- Integración real Folder 2 → Folder 3: **19 pruebas aprobadas, 0 fallos, 0 omitidas**.

Los pasos DATA-101 y DATA-110 volvieron a quedar `skipped`; no se suman como datos adquiridos. El workspace de intake 30 idiomas / 97 tags / 194 slots se preparó y auditó, pero la cola privada no se publica ni se considera una adquisición completada.

La ejecución externa [49076911220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076911220) continuaba activa al consultar: descarga y preparación de Tatoeba correctas; entrenamiento autoregresivo en curso; comprobación de muestras por fuente, métricas held-out y checkpoints pendientes; sin artefactos publicados. El trabajo de entrenamiento no se considera terminado.

**Hallazgo de separación de alcance:** la ejecución autónoma [49077626916](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49077626916) falló en dos pruebas de `3/tests/narrative-neural-memory-retrieval.test.mjs` (2.351 y 2.352), con 3.101/3.103 pruebas aprobadas. Los errores pertenecen al código y las pruebas de Folder 3; no se modificó Folder 3 ni se mezcló ese fallo con el estado de DATA-30. La integración 2→3 indicada arriba sí pasó en su propia ejecución.

**Siguiente prioridad DATA-30:** esperar el recibo privado final de entrenamiento externo, verificar muestras reales de Tatoeba e IndicCorpV2 en el optimizador y revisar las métricas held-out. Después, usar la auditoría de brechas para priorizar idiomas y variantes con soporte insuficiente; no admitir fuentes nuevas sin licencia, procedencia y división train/evaluación verificables.


## Resultado de entrenamiento externo real — run 49076911220 (2026-12-13)

El run [49076911220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49076911220) terminó con `success`. Completó entrenamiento, comprobación de consumo de fuentes, evaluación held-out, publicación del artefacto y limpieza del staging privado. Artefacto publicado: `data30-tatoeba-cc0-neural-2026-12-12` (3.899.551 bytes; ID 16660986119).

### Consumo comprobado por el optimizador

- Documentos admitidos al conjunto de entrenamiento: **102.099** (86.970 Tatoeba CC0, 13.607 IndicCorpV2 y 457 originales del proyecto).
- Muestras del modelo autoregresivo de caracteres realmente consumidas: **94.175**.
- Tatoeba: 86.970 documentos en 20 idiomas; **976 muestras** del optimizador de caracteres.
- IndicCorpV2: 13.607 documentos en bn/hi/ta/ur; **226 muestras** del optimizador de caracteres.
- El modelo BPE-MLP consumió 48.000 muestras, entre ellas 11.346 Tatoeba y 2.400 IndicCorpV2; cubrió 30 idiomas y 97 variantes.
- El Transformer BPE consumió la misma distribución y presupuesto de 48.000 muestras; también evaluó 30 idiomas y 97 variantes.

### Evaluación independiente

Modelo autoregresivo de caracteres, test retenido de 5.000 muestras:
- Cross-entropy: 3,4952.
- Perplexity: 32,9554.
- Next-character accuracy: 19,68%.
- Bits por byte UTF-8: 3,0314.
- Macro de evaluación: 30 grupos lingüísticos y 97 grupos de variante.
- Generación: 30/30 idiomas con salida no vacía.

El modelo BPE-MLP registró 3,5149 bits/byte en su test de 3.840 muestras. El Transformer BPE registró 3,2279 bits/byte, pero **no superó el gate de robustez por variante**: 10 regresiones sobre 97 y una regresión máxima de 0,2637, por encima del límite 0,25. Por ello se conservó BPE-MLP como candidato seleccionado. Ninguno de estos checkpoints es producción elegible ni tiene evaluación gold humana.

### Hallazgo de la ablación IndicCorpV2

La ablación retiró 13.607 documentos IndicCorpV2, conservando los mismos hiperparámetros, las mismas 94.175 muestras de entrenamiento y el mismo test retenido de 5.000 muestras. En el modelo de caracteres:
- La inclusión de IndicCorpV2 empeoró el bits/byte global en 0,0141 y la cross-entropy global en 0,0162.
- En el macro de bn/hi/ta/ur, la cross-entropy empeoró 0,0510.
- Solo ta mejoró; bn, hi y ur empeoraron.
- Entre 97 variantes, 40 mejoraron y 57 empeoraron.

Esto demuestra consumo real, **no una mejora uniforme**. La prioridad es ajustar la asignación/calidad del material IndicCorp por idioma y ejecutar una ablación equivalente en BPE antes de afirmar que la fuente mejora el motor.

### Diagnóstico de la mezcla de fuentes

El candidato autoregresivo seleccionado usó el muestreador histórico por locale y source ID. En cada locale, las numerosas fuentes originales del proyecto compiten una a una con Tatoeba; por eso Tatoeba aportó solo 976 de las 94.175 muestras aunque tuviera 86.970 documentos. El candidato family-balanced v1.1 elevó el equilibrio entre familias, pero quedó fuera del gate: 18/97 variantes regresaron y la regresión máxima fue 0,2665 (límite 0,25). No se relajó el gate. Próxima experimentación: estabilizar el entrenamiento family-balanced con un calendario de aprendizaje alternativo, conservando el mismo split y el mismo test.

## Optimización del coste de preparación BPE — commit 31080d76

Se añadió `encodeNeuralSubwordTrainingDocuments` y el entrenador comparte el resultado validado entre BPE-MLP y Transformer. Antes, ambos modelos volvían a tokenizar los mismos documentos train y recalcular sus longitudes UTF-8. La caché se valida contra los documentos originales y no cambia el muestreo, las semillas, la inicialización, el orden del optimizador ni la evaluación.

La primera prueba añadida usó un tamaño de vocabulario por debajo del mínimo admitido (256; el contrato exige al menos 300); se corrigió el fixture a 400 y se usaron identificadores de fuente permitidos. En la ejecución [49078396356](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078396356), la prueba nueva pasó y toda la validación volvió a quedar verde:
- Folder 2: **1.506/1.506** pruebas, 0 fallos, 0 omitidas.
- Folder 3: **3.064/3.064** pruebas, 0 fallos, 0 omitidas.
- Integración real 2→3: **19/19** pruebas, 0 fallos, 0 omitidas.
- Build/type-check de Folder 2 y Folder 3, unión externa 30 idiomas, auditorías de calidad/solapamiento e inventario privado de intake: `success`.

La ejecución [49078078208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078078208) repite la adquisición y el entrenamiento con la caché BPE; al actualizar este informe, la etapa de entrenamiento seguía en curso. La ejecución de smoke [49078078224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078078224) también seguía entrenando. No se atribuye todavía una reducción de tiempo ni se sustituyen los resultados del run anterior por estimaciones.

DATA-101, DATA-110 y DATA-149 quedaron `skipped` en la auditoría de adquisición de esta tanda: no se contabilizan como nuevas adquisiciones. El workspace privado 30 idiomas / 97 variantes / 194 slots fue preparado y auditado, pero permanece como cola pendiente, no como corpus incorporado.


## Ablación de tasa de aprendizaje family-balanced v1.2 — commit 928fe795

Se añadió el candidato experimental `family-balanced-external-feed-lr-0.02-v1.2`. Conserva exactamente la arquitectura, el presupuesto máximo de muestras, los documentos, el muestreo v6 por familia, los límites por idioma/variante y la semilla de `family-balanced-external-feed-v1.1`; cambia únicamente la tasa de aprendizaje de 0,035 a 0,02. Ambos candidatos deben producir una distribución de entrenamiento idéntica, verificada con `hasSameNeuralTrainingSampleDistribution`; el pipeline falla si la comparación no es pareada.

La selección sigue usando únicamente calibración. La evaluación held-out no participa en selección. El gate de robustez por variante se mantiene sin relajación y ningún candidato se marca como elegible para producción.

Ejecuciones iniciadas por el commit:
- Entrenamiento Tatoeba CC0: [49078797134](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797134) — pendiente de iniciar en el último chequeo.
- Smoke DATA-77: [49078797152](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797152) — pendiente de iniciar en el último chequeo.
- Contratos de integración: [49078797128](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797128) — en cola.
- Integración narrativa: [49078797169](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797169) — inicializando.
- La ejecución previa [49078078208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078078208) seguía entrenando el candidato anterior; no se interrumpió ni se le atribuyen resultados de v1.2.

Este experimento prueba una hipótesis de optimización; no presupone que la tasa inferior vaya a mejorar. Se documentarán métricas por idioma y variante cuando termine el run.


## Smoke de DATA-77 con IndicCorpV2 — run 49078078224

El run [49078078224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078078224) terminó en `success`, incluidas ambas arquitecturas autoregresivas, calibración, evaluación held-out, generación en 30 idiomas y limpieza del staging privado. Es un smoke de DATA-77 + IndicCorpV2, **no contiene Tatoeba**.

- 15.129 documentos de entrenamiento; 6.295.748 puntos de código Unicode.
- 81.441 muestras de optimizador, con 30 idiomas base y 97 tags exactos.
- 4.096 muestras del modelo de caracteres proceden de IndicCorpV2; 77.345 de corpus originales del proyecto.
- Test retenido: 5.000 muestras; cross-entropy 3,4687; perplexity 32,0957; next-character accuracy 19,82%; bits/byte 3,0085.
- Generación comprobada: 30/30 idiomas.
- `humanGold=false` y `productionEligible=false`.

### Ablación controlada IndicCorpV2 en el smoke

Con los mismos hiperparámetros seleccionados y el mismo test:
- Con IndicCorpV2: cross-entropy 3,4687 y 3,0085 bits/byte.
- Sin IndicCorpV2: cross-entropy 3,4819 y 3,0199 bits/byte.
- Diferencia global a favor de incluir IndicCorpV2: 0,0132 de cross-entropy y 0,0114 bits/byte.
- Macro de bn/hi/ta/ur: mejora 0,0229 de cross-entropy; solo Hindi mejoró individualmente, mientras Bengali, Tamil y Urdu retrocedieron.
- De 97 variantes, 58 mejoraron y 39 retrocedieron.

La contribución global es positiva en esta ablación, pero no uniforme por idioma/variante. Esto no justifica afirmar mejora general en Bengali, Tamil o Urdu. La siguiente iteración debe aumentar la calidad y diversidad por idioma, no simplemente subir la cuota global de IndicCorpV2.

### Hallazgo de capacidad y robustez

En esta ejecución el candidato family-balanced de capacidad ampliada v0.9 quedó dentro del gate de robustez: 4 regresiones de 97 variantes (4,12%) y regresión máxima 0,0421, muy por debajo del límite 0,25. El candidato family-balanced v1.1 de capacidad menor no pasó: 13/97 regresiones y máximo 0,2587. La ablación de capacidad conserva exactamente la misma distribución de muestras que v1.1; esto apunta a que la mayor capacidad ayuda a estabilizar la distribución equilibrada. La selección sigue limitada por calibración y el test se usa solo para medir.

## Cobertura de fuentes nuevas: estado verificado

- El manifiesto de Wikisource `2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works` contiene 35 páginas fijadas y evidencia de revisión por obra para los 30 idiomas base. La ejecución [49078797162](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797162) estaba descargando y verificando esos trabajos al último chequeo; hasta completar los checks no se cuenta como texto adquirido ni entrenado.
- El catálogo público Common Voice v27.0 registra 33 locales y cubre los 30 idiomas base, pero los 33 paquetes figuran `downloaded=false` e `imported=false`. El catálogo no es recibo de adquisición.
- El run combinado [49078078222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078078222) falló antes de continuar con la adquisición Tatoeba porque el snapshot histórico esperado no coincide con el export oficial actual (diferencia de 49 bytes y SHA-256 distinto). El run DATA-30 independiente usa descarga fresca CC0 y no se ve afectado por esa comprobación histórica; no se modificó ningún workflow fuera de `2/`.

## Nueva ablación de tasa de aprendizaje

La ejecución [49078797134](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49078797134) incluye el nuevo candidato v1.2 con tasa 0,02, pareado contra v1.1 a 0,035. En el último chequeo seguía en cola detrás de entrenamientos activos. No se atribuye todavía ningún resultado a v1.2.
