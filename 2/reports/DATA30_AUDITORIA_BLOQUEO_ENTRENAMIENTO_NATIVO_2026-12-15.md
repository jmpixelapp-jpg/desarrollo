# DATA-30 — auditoría del bloqueo de entrenamiento externo y separación del motor propio

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente `2/`  
**Base auditada:** `main` en `7177ee4ab9fa378e341016c82d105368e7677d75`  
**Rama de esta auditoría:** `data30/audit-native-training-boundary-20261215`

## Resultado verificable de la ejecución más reciente inspeccionada

Workflow [DATA-30 fresh Tatoeba CC0 neural training #49623602045](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49623602045), commit ejecutado `6f0ee21de18017c1d3b0257787180081bba41d0b`, rama colaborativa `data30/repair-neural-subword-ci-20261215`:

| Paso | Resultado |
|---|---|
| Verificación de política y pruebas Tatoeba | success |
| Descarga oficial CC0 y preparación train-only Tatoeba | success |
| Adquisición de páginas Wikisource fijadas | success |
| Conversión de páginas al contrato de entrenamiento | failure |
| Entrenamiento autoregresivo | skipped |
| Verificación de consumo y evaluación held-out | skipped |
| Limpieza de staging privado | success |

**Conclusión:** esta ejecución no produjo entrenamiento multifuente ni muestras consumidas por el optimizador. La adquisición correcta no se contabiliza como entrenamiento.

## Causa arquitectónica confirmada en el código de Área 2

El paso fallido ejecuta `2/scripts/build-wikisource-neural-training-package.mjs`. El archivo declara explícitamente que el puente de transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitado y que sus funciones lanzan un error. Por tanto, la ejecución intenta atravesar un adaptador que, por política, rechaza la operación.

No se debe reactivar ese puente ni hacer depender el motor de DATA-30 de COMPRENSIÓN-30 para resolver el bloqueo. El camino correcto es una ruta de ingesta y entrenamiento propiedad de Área 2, con contrato y validación propios, sin importar módulos de `3/`.

El workflow que invoca el adaptador reside en `.github/workflows/area2-external-corpus-intake.yml`, fuera de `2/`; no se modificó porque el alcance de esta intervención es exclusivamente la carpeta `2/`. Tampoco se modificó la rama colaborativa de la ejecución fallida.

## Evidencia previa que sí acredita entrenamiento

La ejecución [DATA-30 multifuente #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300) terminó correctamente y su recibo registra:

- 102.146 documentos en el feed agregado, que no equivalen a muestras consumidas.
- 12.162 muestras Tatoeba consumidas.
- 376 ejemplos neuronales derivados de Wikisource.
- Evaluación retenida en 30 idiomas y 97 tags.
- 3,0053625491 bits por byte y perplejidad 31,9804883511.

El informe advierte que la cifra de bits/byte no es una comparación causal controlada y que la cobertura de evaluación 30/97 no implica cobertura de entrenamiento equivalente.

El baseline independiente del motor propio de DATA-30 está documentado por separado: 1.940 escritos originales asistidos por IA; 1.164 documentos train, 194 validation y 582 test; Transformer subword experimental con 1.200 muestras y una época; 6,4225 bits por byte y perplejidad 623,2556. Sus checkpoints temporales se eliminaron al terminar la prueba. No es una demostración de comprensión ni una mejora frente al entrenamiento multifuente.

## Estado de CI de integración observado

En ejecuciones recientes de PR, los jobs de integración de Área 2 y contrato transversal finalizaron correctamente:

- [Cross-area contract integration #49625579969](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579969): success.
- [Area 2-3 narrative integration #49625579951](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579951): success.
- [COMPRENSIÓN-30 neural multitask training #49625579963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49625579963): success en su propio pipeline; no es evidencia de entrenamiento DATA-30.

Estas ejecuciones verifican build, suites y contratos; no sustituyen el recibo de entrenamiento externo.

## Trabajo posterior a esta auditoría

1. **Implementado en PR #875:** intake Wikisource nativo de Área 2, sin paquete ni puente de Área 3. Comprueba pins de página/revisión, idioma/tag, URL, licencias, revisión asistida por IA, SHA-256 y train-only.
2. **Implementado en PR #875:** el trainer admite `DATA30_WIKISOURCE_PREPARED`, excluye duplicados y solapamientos con calibration/held-out y publica contabilidad agregada por idioma/tag.
3. **Implementado en PR #875:** orquestador `npm --prefix 2 run train:wikisource-native`, que intenta Tatoeba CC0 y Wikisource independientemente y continúa con una fuente si la otra falla. Reutiliza snapshots privados existentes.
4. **Pruebas agregadas:** admisión, hash, pins, derechos/licencias y deduplicación. CI detectó también un fixture preexistente del tokenizador con `maxVocabulary: 100` incompatible con el mínimo actual de 300; se corrigió el fixture en esta rama.
5. **Pendiente de CI:** volver a ejecutar la suite completa sobre el último commit y corregir cualquier fallo restante.
6. **Pendiente de ejecución real:** ejecutar el orquestador con red pública, confirmar `trainingSamplesBySource.wikimedia-wikisource > 0` y `trainingSamplesBySource.tatoeba-cc0 > 0` cuando ambas fuentes estén disponibles, y comparar el mismo holdout 30/97.
7. **Pendiente de orquestación CI:** el workflow existente está fuera de `2/` y no se modificó por la restricción de alcance. El comando nativo está disponible en `2/package.json`; integrar su invocación en CI requiere una intervención separada fuera de la carpeta autorizada.

## Decisión

DATA-30 sigue abierto. El código de adquisición Tatoeba/Wikisource y el entrenamiento multifuente previo aportan evidencia real, pero la ejecución #49623602045 no entrenó. El próximo avance aceptable es un entrenamiento nativo de Área 2 con recibo de consumo y comparación reproducible, no otro conteo de páginas descargadas.


## Actualización: entrenamiento neuronal independiente reproducido en CI (2026-12-15)

La ejecución [Cross-area contract integration #49630321191](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49630321191), en el HEAD de PR #875 `2a93a99660708361735b09b25dadaf62d8feee2f`, terminó correctamente. Su job completó build independiente de `2/`, auditoría de los paquetes propios, verificación de escritos originales de los 30 idiomas, ingesta local y suite de Área 2. La suite de Área 2 registró **3.075 pruebas aprobadas y 0 fallidas**; otro bloque del mismo job registró 34/34 aprobadas.

La prueba de integración del motor independiente ejecutó realmente `runData30NeuralTraining` sobre el corpus propio y entrenó baseline y candidato de mayor capacidad, ambos sin fuentes externas ni puente de Área 3:

| Métrica | Baseline | Candidato |
|---|---:|---:|
| Muestras consumidas por Transformer | 1.920 | 3.840 |
| Épocas | 3 | 4 |
| Bits por byte en el mismo holdout | 5,4131056 | 4,8531179 |
| Idiomas que mejoran | — | 27 de 30 |
| Idiomas que retroceden | — | 3 de 30 |
| Variantes que mejoran | — | 83 de 97 |
| Variantes que retroceden | — | 14 de 97 |

La diferencia del candidato fue **−0,55998773 bits por byte** respecto al baseline, con fingerprint de holdout idéntico. La ejecución registró 1.940 documentos fuente, repartidos en 1.164 train, 194 validation y 582 test. El Transformer baseline obtuvo perplejidad 226,6887. La generación smoke cubrió los 30 idiomas.

**Diagnóstico obligatorio:** los retrocesos por idioma fueron tailandés (+0,275266 bits/byte), urdu (+0,066900) y japonés (+0,021338). Entre las variantes con mayor retroceso figuran `th`, `zh-CN`, `zh-Hant-TW`, `zh-Hans` y `zh-Hant-HK`. No se debe aumentar capacidad de forma uniforme sin atender estos grupos. El próximo experimento debe mantener el fingerprint de holdout, ajustar el muestreo/regularización para idiomas y variantes con regresión y publicar la comparación pareada completa.

Los artefactos privados de esta prueba se generaron en directorios temporales de CI y el test los elimina al terminar; este resultado demuestra entrenamiento y evaluación reproducibles, pero no deja un checkpoint persistente listo para producción. Tampoco demuestra comprensión semántica general ni suficiencia de datos para cada variedad regional.

**CI de esta rama:** [Cross-area contract integration #49630321191](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49630321191) = success. El workflow separado llamado DATA-30 autoregressive neural LM smoke training #49630321195 usa DATA-77 y no se cuenta como evidencia de este motor.


## Actualización — integración directa Tatoeba CC0 al trainer BPE nativo (2026-12-16)

Se identificó que el trainer nativo de la PR #904 combinaba IndicCorpV2 y Wikisource, pero no leía el JSONL Tatoeba CC0 preparado por el importador oficial. La existencia de un recibo de descarga Tatoeba anterior no demostraba consumo por este optimizador BPE.

Cambios implementados en la rama `data30/native-wikisource-subword-integration-20261216`:

- `train-data30-native-wikisource-subword.mjs` admite ahora `DATA30_TATOEBA_PREPARED`.
- Antes del entrenamiento vuelve a validar la versión de exportación y la política CC0 de Área 2, IDs numéricos, URL oficial de cada sentencia, fecha/timestamp de modificación, licencia, hash SHA-256, texto, código de idioma ISO-639-3, tag base, ausencia de audio/metadatos de hablantes y deduplicación.
- No infiere variantes regionales desde Tatoeba: conserva solo tags base y lo informa explícitamente.
- Los documentos se etiquetan `train-only`; ambos optimizadores deben registrar consumo de `tatoeba-cc0` cuando la fuente está habilitada. El test held-out sigue siendo únicamente el corpus propio.
- Si IndicCorpV2 no está disponible, el flujo puede continuar con Tatoeba y/o Wikisource ya admitidos; falla si no queda ninguna fuente externa autorizada.
- Pruebas añadidas: `2/tests/tatoeba-native-subword-training-intake.test.mjs` y ampliación de `train-data30-native-wikisource-subword.test.mjs`.

**Límite actual:** implementación y regresiones añadidas, pero no se ha ejecutado aún este trainer con un JSONL Tatoeba privado fresco. El smoke workflow denominado DATA-30 autoregressive neural LM sigue ejecutando el candidato DATA-77 legacy, no este entrypoint BPE. La aceptación exige una ejecución explícita de `npm run train:wikisource-native` con `DATA30_TATOEBA_PREPARED` y/o el feed Wikisource, y un recibo que muestre `optimizerConsumption.mlp.samplesBySource.tatoeba-cc0 > 0` y `optimizerConsumption.transformer.samplesBySource.tatoeba-cc0 > 0` cuando Tatoeba esté habilitado.

No se cuenta esta conexión como adquisición ni entrenamiento completados, y no se atribuye mejora de métricas ni comprensión semántica.


## Actualización de evidencia CI del head Tatoeba/BPE (16-12-2026)

Consulta de GitHub Actions para el head `c65250978c18a5e93eabacb2b47010b5869e667c` de la PR #904:

- Run `49814518808`, Cross-area contract integration: **success**; su job completó build independiente y suite de Área 2, además de los contratos de integración.
- Run `49814518731`, Area 2-3 narrative integration: **success**; su job completó la suite de Área 2 y validaciones de productores/consumidores.
- Run `49814519152`, COMPRENSIÓN-30 neural multitask training — DATA-77 baseline: **success**; no es el trainer BPE nativo de DATA-30.
- Run `49814518990`, DATA-30 autoregressive neural LM smoke training: seguía **in_progress** en la última consulta y ejecuta DATA-77-only. No demuestra consumo de Tatoeba/Wikisource por el optimizador BPE.
- Las auditorías LitBank y StorySparkQA aparecen como `skipped`; no se cuentan como auditorías completadas.

El compare `main...data30/native-wikisource-subword-integration-20261216` informa 17 archivos modificados y **cero archivos fuera de `2/`** (88 commits ahead, 72 behind). La PR #904 continúa abierta, no fusionada y mergeable. La ejecución real del BPE con feed externo privado sigue pendiente; no se declaran métricas nuevas, cobertura regional adicional ni comprensión semántica.


## Prueba hermética del optimizador nativo (16-12-2026)

Se incorporó una prueba de integración que ejecuta el entrypoint real BPE de Área 2 con un fixture Tatoeba CC0 determinista de 192 sentencias, distribuido entre cuatro idiomas. La descarga IndicCorpV2 se sustituye por un fetch que falla deliberadamente, para garantizar que el test no depende de red ni de credenciales. La prueba exige consumo Tatoeba > 0 en MLP y Transformer, persistencia del recibo, y holdout propio con 30 idiomas/97 tags; limpia los artefactos privados temporales.

Esto cierra la brecha de **prueba funcional del cableado del optimizador** en CI, no la brecha de adquisición/entrenamiento con el snapshot real Tatoeba. El recibo de CI con fixture no se presentará como métrica de corpus real ni como evidencia de generalización semántica.
