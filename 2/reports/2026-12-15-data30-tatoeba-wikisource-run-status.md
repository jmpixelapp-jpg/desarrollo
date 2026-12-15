# DATA-30 — seguimiento de adquisición y entrenamiento CC0 (2026-12-15)

**Ámbito:** exclusivamente `2/`  
**Ejecución observada:** [GitHub Actions #49500730335](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500730335)  
**Commit ejecutado:** `9b13211458d44e32ff8d2f15c9977a3dcc2e7839`  
**Tipo de registro:** fotografía operativa durante una ejecución; no es un resultado final.

## Estado verificado al consultar la ejecución

| Etapa | Estado |
|---|---|
| Instalación de dependencias de Área 2 y Área 3 | completada |
| Política de fuentes y pruebas de importación Tatoeba | completada |
| Descarga de exportación oficial Tatoeba CC0 y preparación de texto train-only | completada |
| Descarga de páginas Wikisource fijadas y sin claves API | en ejecución |
| Conversión de páginas revisadas al contrato estricto de entrenamiento | pendiente |
| Entrenamiento autoregresivo con Tatoeba, Wikisource e IndicCorpV2 | pendiente |
| Verificación del consumo efectivo por fuente y métricas held-out | pendiente |
| Publicación de métricas agregadas y limpieza de artefactos privados | pendiente |

## Interpretación y límites

- La descarga/preparación Tatoeba terminó correctamente en esta ejecución. Esto acredita la etapa de adquisición/preparación, no que sus documentos hayan sido consumidos por el optimizador.
- Wikisource todavía no había terminado al tomar esta fotografía.
- No se atribuyen ejemplos, épocas, mejoras de pérdida ni métricas de evaluación al entrenamiento porque esos pasos aún no habían comenzado.
- La aceptación requiere recibos que distingan muestras adquiridas, preparadas y realmente consumidas, con fuente, licencia, idioma/tag, partición y hashes; además, la evaluación debe usar particiones reservadas comparables.
- Los textos y checkpoints privados deben permanecer fuera de Git y eliminarse del runner al finalizar; sólo se publican agregados y evidencia de integridad.

## Próxima condición de cierre

Esperar el resultado del job y comprobar, en este orden: adquisición completa; contrato y procedencia de cada fuente; conteos reales del feed por idioma/tag/fuente; entrenamiento autoregresivo; evaluación held-out antes/después; limpieza de staging. Si una fuente falla, el informe debe conservar el motivo y no contabilizarla como consumida.


## Seguimiento adicional — verificación CI y bloqueo de integración

Consulta posterior de GitHub Actions:

- [Area 2-3 narrative integration #49501578154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49501578154): **success**. Construcción de Folder 2, auditoría de unión de corpus externo, preparación/auditoría de intake y suite de pruebas de Folder 2 completadas.
- [Area 2-3 narrative integration #49501681670](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49501681670): **success**.
- [DATA-30 fresh Tatoeba CC0 neural training #49500730335](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500730335), rama colaborativa `data30/cjk-wikisource-expansion-20261215`: seguía en ejecución; Tatoeba descargado/preparado y adquisición Wikisource en curso en la última observación. No se atribuye entrenamiento ni consumo al optimizador.
- [DATA-30 autoregressive neural LM smoke #49500911900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500911900), misma rama colaborativa: pendiente; no se declara como entrenamiento completado.
- El workflow principal `COMPRENSIÓN-30 Wikisource rights gate and neural training` fue omitido (`skipped`) en los pushes observados. Su definición contiene un guard `if: ${{ false }}`; por ello, la ruta principal no ejecuta adquisición/entrenamiento externo. Esta configuración está fuera de `2/` y no se modificó para respetar el alcance solicitado.
- La validación del entrenamiento DATA-77 del motor narrativo produjo un fallo posterior a la etapa de entrenamiento en el control de procedencia/telemetría; pertenece al workflow del motor de otra área y no se presenta como una prueba DATA-30 superada.

## Resultado de esta tanda

**Correcto:** CI de integración de Folder 2 y suite de pruebas asociada pasan en las ejecuciones citadas.

**Pendiente real:** demostrar que Tatoeba + Wikisource (y otras fuentes elegibles) llegan al optimizador BPE/Transformer, que sus contadores por fuente/idioma/variante concilian y que hay mejora en el mismo test reservado. El código del entrenador ya admite Tatoeba mediante `COMPRENSION30_TATOEBA_PREPARED` + recibo y Wikisource mediante `COMPRENSION30_EXTERNAL_PACKAGE`; la ejecución de esa combinación no está acreditada todavía.

**Restricción de colaboración:** las ejecuciones de adquisición/entrenamiento señaladas pertenecen a la rama colaborativa `data30/cjk-wikisource-expansion-20261215`. No se reescribió ni se canceló esa rama o sus ejecuciones.


## Seguimiento operativo — 2026-12-15 09:00 UTC

Nueva consulta de ejecuciones, posterior a la fotografía anterior:

- [Area 2-3 narrative integration #49502092441](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49502092441), en `main` sobre el commit `e91b1bd6d9359f8e4635c4c4f00dfbbecd63ad8f`: **success**. El job completó la suite de Folder 3 y las pruebas reales de integración Folder 2 → Folder 3.
- [Cross-area contract integration #49502092421](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49502092421), mismo commit de `main`: **success**. Completó la suite de Folder 3 y las pruebas reales de contrato entre áreas.
- [DATA-30 autoregressive neural LM smoke #49500911900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500911900), rama colaborativa `data30/cjk-wikisource-expansion-20261215`: **in_progress** en la consulta. El job `train-and-evaluate-data77-only` seguía ejecutándose; los pasos de entrenamiento de candidatos autoregresivos y evaluación reservada aún no tenían conclusión. No se informa número de muestras ni mejora de métricas hasta que el job publique su recibo.
- [Area 2-3 narrative integration #49500911998](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500911998), misma rama colaborativa: **success** para compilación e integración; esto no equivale a éxito del entrenamiento autoregresivo.
- [COMPRENSIÓN-30 neural multitask training — DATA-77 baseline #49500911778](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49500911778): **success** en su propio workflow y rama colaborativa. Se registra como evidencia de otra área, no como prueba de adquisición/entrenamiento externo DATA-30.
- El workflow de derechos/entrenamiento Wikisource volvió a quedar **skipped** en una ejecución reciente (#49502451504). La causa previamente identificada permanece fuera de `2/`; no se tocó.

### Lectura de estado

La integración y las pruebas automatizadas de Folder 2 están estables en `main` en las dos ejecuciones más recientes consultadas. El cuello de botella que aún impide cerrar DATA-30 no es la integración: es terminar la ejecución de entrenamiento, validar los recibos privados y acreditar muestras realmente consumidas por fuente, idioma y variante, junto con comparación held-out. La rama colaborativa permanece intacta.


## Nueva tanda DATA-30 — regresiones de adquisición Tatoeba CC0

- Commit en `main`: `4306ec233148a2bcb08ddcbb8bd3ea09adc6f280`.
- Archivo añadido: `2/tests/tatoeba-cc0-ingestion-regression.test.mjs`.
- La nueva batería cubre: preservación de Unicode y comillas en TSV; mapeo ISO-639-3 de mandarín, bengalí y tamil al catálogo exacto; no invención de variantes regionales; deduplicación por idioma sin colapsar textos iguales de idiomas distintos; reconstrucción de snapshot con SHA-256/bytes fijados; y rechazo fail-closed de IDs/filas inválidas.
- La prueba usa el catálogo oficial local 30/97 y los importadores reales, no fixtures de cobertura agregada antiguos.
- GitHub Actions disparó [Area 2-3 narrative integration #49503632708](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49503632708) y [Cross-area contract integration #49503632742](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49503632742) sobre este commit. En la primera consulta, la integración 2→3 estaba ejecutándose y la validación de contratos estaba en cola; todavía no se declara la batería aprobada.

### Impacto y límites

Se amplía la protección automatizada del camino de adquisición y preparación de Tatoeba, en particular los idiomas con menos volumen como zh, bn y ta. Esto mejora detección de regresiones, pero no aumenta por sí solo el corpus descargado ni certifica entrenamiento neuronal. El siguiente cierre requiere observar la ejecución CI y luego verificar recibos reales de adquisición/consumo y métricas held-out.


## Seguimiento operativo — 2026-12-15 09:07 UTC

### Cambio de código en el entrenador

- Commit `031d1b3e9ab91d4d57a15bedb934494b1611ee9b`: el entrenador ahora exige que Tatoeba CC0 y Wikisource, cuando han sido admitidos, aporten muestras también al optimizador **BPE Transformer**. Si ambas fuentes están habilitadas, exige además un mínimo de 5.000 muestras del Transformer. La ausencia de consumo provoca un error explícito; no se contabiliza una fuente solo por haber sido descargada o preparada.
- El recibo de cobertura por fuente/locale ya concilia las muestras del optimizador con cada locale seleccionado; el nuevo guard complementa ese control en el Transformer y evita depender únicamente de la comprobación del modelo de caracteres y del BPE-MLP.

### CI y adquisición observados

- [Area 2-3 narrative integration #49503691188](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49503691188), commit `fdd53139`: **success**. La suite de Folder 2 había completado correctamente y también pasaron la suite de Folder 3 y las pruebas de integración Folder 2 → Folder 3.
- [Cross-area contract integration #49503691136](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49503691136), commit `fdd53139`: seguía en ejecución durante esta observación; Folder 2 había completado su suite.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557), commit `031d1b3`: verificación de política/importación y descarga/preparación del export oficial Tatoeba CC0 **completadas**; adquisición de páginas Wikisource fijadas todavía **en ejecución**. El paso que invoca el entrenador con Tatoeba + Wikisource + IndicCorpV2 aún no había comenzado.
- [DATA-30 autoregressive neural LM smoke #49504080535](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080535), commit `031d1b3`: entrenamiento de candidatos sobre DATA-77 únicamente **en ejecución**; no acredita consumo de fuentes externas.
- [Area 2-3 narrative integration #49504080590](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080590), commit `031d1b3`: suite de Folder 2 **en ejecución**. La validación del nuevo guard aún no se declara superada en CI.
- [Cross-area contract integration #49504080572](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080572), commit `031d1b3`: **en ejecución/cola**.

### Criterio de reporte

Tatoeba está adquirido y preparado en la ejecución indicada, pero no se cuenta como consumido por ningún optimizador hasta que el paso de entrenamiento y sus recibos terminen. Wikisource sigue pendiente de adquisición en esa ejecución. No se publican aquí textos fuente, IDs de registros, checkpoints privados ni métricas no verificadas.


## Resultados medidos del smoke autoregresivo — 2026-12-15 09:14 UTC

La ejecución [DATA-30 autoregressive neural LM smoke training #49504080535](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080535), commit `031d1b3e`, terminó con **success**. El informe efímero fue leído y validado por el paso CI; los artefactos privados se eliminaron al finalizar.

- Estado: `trained-and-evaluated-experimental-autoregressive-model`; versión `0.3.0`.
- Entrenamiento: 15.129 documentos; calibración: 191 documentos.
- Fuentes externas train-only efectivamente habilitadas en esa ejecución: `ai4bharat-indiccorp-v2-5k`. No atribuir a Tatoeba ni Wikisource.
- Selección entre dos candidatos usando calibración: `expanded-external-feed-v0.5` obtuvo macro cross-entropy 3,498336 frente a 3,704624 del candidato alternativo.
- Held-out: 5.000 muestras; cross-entropy 3,468721; perplexity 32,095669; exactitud del siguiente carácter 0,1982; unknown targets 40; bits/byte 3,008481.
- Evaluación macro: 30 idiomas y 97 variantes; macro next-character accuracy 0,207292 por idioma y 0,206508 por variante.
- Generación: 30/30 verificaciones produjeron texto/caracteres nuevos.
- Límites expresos del propio informe: `humanGold=false`, `productionEligible=false`, `rawTextPublished=false`. Es evidencia de entrenamiento experimental y evaluación automática, no prueba de comprensión semántica ni de aptitud para producción.

## CI de integración — commit `f3c4241`

- [Cross-area contract integration #49504868619](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504868619): **success**. Compilación, suites de Folder 1/2/3 y pruebas de integración entre áreas completadas.
- [Area 2-3 narrative integration #49504869160](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504869160): la suite de Folder 2 terminó correctamente; la suite de Folder 3 seguía en ejecución en la última observación.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557): Tatoeba CC0 descargado y preparado; Wikisource seguía en adquisición. No hay aún resultado final de consumo conjunto.
- La ejecución smoke más reciente en main, [#49504868915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504868915), estaba ejecutando entrenamiento DATA-77-only y no debe confundirse con el resultado final anterior.


## Auditoría de equilibrio del manifiesto Wikisource — 2026-12-15 09:16 UTC

Se inspeccionó el manifiesto fijado `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works`: contiene 47 páginas en 30 idiomas base, pero la distribución no es equilibrada.

- Bengalí (`bn`): 11 páginas.
- Checo, hebreo, japonés, tamil, tailandés, ucraniano y chino: 2 páginas cada uno.
- Los otros 21 idiomas: 1 página cada uno.

La presencia de los 30 idiomas en el manifiesto no equivale a cobertura suficiente. La siguiente expansión debe priorizar primero esos 21 idiomas con una sola página, después las variantes de escritura/región que el catálogo DATA-30 realmente admita, y sólo entonces ampliar idiomas que ya tienen más páginas. Cada incorporación necesita pin de página/revisión, evidencia de dominio público de la obra y licencia exacta de la transcripción; no se aumentará el conteo aceptando páginas no verificadas.

## Seguimiento de ejecución y CI — 09:16 UTC

- [Cross-area contract integration #49504868619](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504868619): **success**.
- [Area 2-3 narrative integration #49504869160](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504869160): **success**.
- [Area 2-3 narrative integration #49505636385](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636385) y [Cross-area contract integration #49505636986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636986), commit `692cd12`: ambas seguían ejecutando sus suites finales, sin fallos observados; no se declaran terminadas todavía.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557): Tatoeba sigue adquirido/preparado; el job continúa en el paso de adquisición Wikisource. Los pasos de conversión, entrenamiento conjunto y evaluación aún no comenzaron. No existe recibo que demuestre consumo de Tatoeba + Wikisource por el optimizador.
- [DATA-30 autoregressive neural LM smoke #49504868915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504868915): continúa ejecutando el smoke DATA-77-only; no atribuir ese entrenamiento a DATA-30 externo.


### Actualización de cierre CI — posterior a 09:16 UTC

- [Area 2-3 narrative integration #49505636385](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636385), commit `692cd12`: **success**; terminó con 17 pasos correctos, incluida la suite de Folder 3 y las integraciones reales.
- [Cross-area contract integration #49505636986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636986), mismo commit: seguía ejecutándose en la última consulta, en la suite de Folder 2; sin fallos observados.
- La adquisición de Wikisource (#49504080557) y el smoke autoregresivo DATA-77-only (#49504868915) también seguían activos. No se declara resultado final de ninguno.


### Seguimiento operativo — 2026-12-15 09:19 UTC

- [Cross-area contract integration #49505636986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636986), commit `692cd12`: **success**. El job `Build areas 1-2-3 and verify shared contracts` terminó correctamente. Esto confirma la integración contractual y las pruebas ejecutadas por ese workflow; no acredita por sí solo adquisición ni aprendizaje narrativo.
- [Area 2-3 narrative integration #49505636385](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49505636385): **success**, ya observado en la actualización anterior.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557): sigue **in_progress** en el único job `Acquire fresh CC0 text and consume it in neural training`. La consulta de artefactos de esta ejecución devuelve cero artefactos publicados. No hay todavía recibo de consumo del optimizador ni métricas held-out atribuibles a la combinación Tatoeba + Wikisource.
- [DATA-30 autoregressive neural LM smoke #49504868915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504868915): sigue **in_progress**. Su ejecución no se usa como prueba de consumo Tatoeba/Wikisource; no mezclarla con la anterior.

**Decisión operativa:** no modificar ni cancelar el job de adquisición/entrenamiento mientras sigue activo, para evitar invalidar su descarga. El siguiente cierre requiere revisar su resultado, recibos privados/artefactos y contadores reales por fuente, idioma y variante; si falla, corregir la causa dentro de `2/` y volver a ejecutar.


### Cambio de fase confirmado — 2026-12-15 09:20 UTC

Nueva consulta del job de [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557):

- El paso `Train autoregressive models with Tatoeba, Wikisource and IndicCorpV2 in the actual feed` aparece **in_progress**. Por tanto, la ejecución ya avanzó más allá de la adquisición de Wikisource y entró en el entrenamiento autoregresivo con las tres fuentes configuradas.
- El paso `Verify actual source consumption and held-out metrics` sigue **pending**; no se puede afirmar todavía cuántas muestras de cada fuente alcanzaron el optimizador ni que exista una mejora held-out.
- La publicación de checkpoints/informe agregado y la limpieza de textos/artefactos privados también siguen pendientes.
- El job no ha terminado; mantener la ejecución intacta hasta obtener su resultado y validar el recibo final.


### Endurecimiento del recibo del optimizador — 2026-12-15 09:22 UTC

- Commit `6af5c0e97ec86420979e4939981fcabec9c4e354`: `summarizeTrainingSampleSourceCoverage` ahora valida que cada clave fuente/locale del recibo pertenezca al lote seleccionado incluso cuando su contador es cero. Antes, una clave ajena con valor cero se descartaba antes de validar procedencia; no alteraba las métricas, pero permitía que metadatos de recibo no seleccionados pasaran inadvertidos.
- Commit `b9dadae706279b047b5a8342222b74e08285d726`: regresión añadida para asegurar el rechazo de una clave de idioma/fuente no seleccionada con cero muestras.
- GitHub Actions para `main` sobre `b9dadae`: [Cross-area contract integration #49506795854](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49506795854) y [Area 2-3 narrative integration #49506795655](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49506795655) estaban **pending** al registrar esta nota. No se declaran pruebas superadas hasta su conclusión.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557) sigue en **in_progress** en el paso de entrenamiento autoregresivo conjunto. Adquisición y conversión Wikisource terminaron correctamente; validación de consumo y métricas held-out siguen pendientes. No hay artefactos publicados en la consulta actual.



### Corrección de CI y revalidación — 2026-12-15 09:30 UTC

- El run [Cross-area contract integration #49506861442](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49506861442) terminó con fallo en la suite de Folder 2. La inspección de logs aisló un único error de carga: `SyntaxError: Invalid regular expression flags` en `2/tests/training-source-coverage.test.mjs`. Las suites de Folder 1 (3.085 pruebas), Folder 3 (3.085 pruebas) y la integración real (34 pruebas) terminaron con cero fallos; la suite de Folder 2 tuvo ese archivo de prueba fallido.
- El run [Area 2-3 narrative integration #49506861417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49506861417) confirmó la misma causa aislada: fallo de parseo del archivo de pruebas de recibos; build de Folder 2, auditoría de corpus y suites de Folder 3/integración terminaron correctamente.
- Commit `eeb3f46f54060b2011690a0544b9c51435532a28`: corregido el escape de la barra en la expresión regular del test que verifica que una clave fuente/locale no seleccionada con contador cero sea rechazada.
- La nueva ejecución [Cross-area contract integration #49508195064](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49508195064) fue creada sobre ese commit y estaba **in_progress** al registrar esta actualización. El resultado del test corregido todavía está pendiente.
- El entrenamiento [DATA-30 #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557) continúa en el paso autoregresivo conjunto. La verificación de consumo efectivo, métricas held-out, publicación de checkpoints y limpieza siguen pendientes; no hay artefactos publicados. No se atribuyen aún muestras ni mejoras al optimizador.


## Cierre de validación de integración — 2026-12-15

- [Cross-area contract integration #49508195064](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49508195064), commit `eeb3f46f54060b2011690a0544b9c51435532a28`: **success**. Completó compilación independiente de las tres carpetas, auditoría de paquetes lingüísticos propios, verificación de muestras originales en 30 idiomas, ingestión de recursos locales, suites unitarias de las tres carpetas y pruebas reales de integración entre áreas.
- [Area 2-3 narrative integration #49508194986](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49508194986): **success**. Pasaron build de Folder 2, auditoría de corpus externo en 30 idiomas, preparación y auditoría de la cola de ingesta privada, control de calidad/duplicados, suite de Folder 2, suite de Folder 3 e integración real Folder 2 → Folder 3. Los pasos opcionales de adquisición comunitaria y auditoría de solapamiento permanecieron omitidos; no se cuentan como adquisición ejecutada.
- La prueba de regresión del recibo de muestras, incluida la clave fuente/locale no seleccionada con contador cero, queda cubierta por la suite de Folder 2 que pasó en ambos flujos posteriores a la corrección.
- [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557): **sigue in_progress**. Tatoeba CC0 fue descargado/preparado; las páginas Wikisource fijadas fueron adquiridas y convertidas al contrato estricto. El paso de entrenamiento autoregresivo conjunto con Tatoeba, Wikisource e IndicCorpV2 sigue ejecutándose. Verificación de consumo por fuente/locale, métricas held-out, publicación de checkpoints/informe y limpieza siguen pendientes. La consulta de artefactos todavía devuelve cero.
  
### Conclusión verificable

La corrección del test quedó validada y la integración automatizada de DATA-30/Folder 2 está estable en estas ejecuciones. No se declara finalizado el entrenamiento externo ni se atribuyen muestras, mejoras o cobertura efectiva al optimizador hasta que termine el job y pase su reconciliación de recibos y evaluación held-out.


## Resultado final de entrenamiento externo DATA-30 — 2026-12-15

La ejecución [DATA-30 fresh Tatoeba CC0 neural training #49504080557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49504080557), sobre el commit `031d1b3e9ab91d4d57a15bedb934494b1611ee9b`, terminó con **success** en los 12 pasos, incluida la adquisición, entrenamiento, verificación de consumo, publicación de checkpoints/informe agregado y limpieza de textos y artefactos temporales privados.

El artefacto agregado publicado es `data30-tatoeba-cc0-neural-2026-12-12` (3.574.238 bytes; SHA-256 `b0ef8a427a26829ec7dec2abd4dcd5557f23baa2e54460e4749165814c40e527`). Se inspeccionó su informe JSON; no se publican textos fuente.

### Consumo real acreditado

- Documentos de entrenamiento contabilizados en el informe: **102.146**, con **14.065.954 puntos de código Unicode**, cubriendo los **30 idiomas base y las 97 etiquetas de variante** del catálogo.
- Muestras que llegaron al optimizador del modelo de caracteres: **94.175**. El recibo concilia por fuente y por combinación idioma/variante.
- Tatoeba CC0: **86.970 documentos preparados** en 20 idiomas, licencia CC0-1.0; **931 muestras** efectivamente consumidas por el modelo de caracteres.
- Wikimedia Wikisource: **47 documentos preparados** en 30 idiomas; **1.675 muestras** consumidas.
- AI4Bharat IndicCorpV2: **13.607 documentos preparados** en bengalí, hindi, tamil y urdu; **214 muestras** consumidas.
- El modelo BPE-MLP y el BPE Transformer también completaron sus tres épocas; el informe registra fingerprints de ambos checkpoints.
- El corpus MOT no se incorporó: quedó `skipped-optional-source-gate`, con clase agregada `release-api-unavailable`. No se cuenta como fuente entrenada.

**Distinción importante:** 102.146 es el inventario de documentos de entrenamiento agregado, no el número de muestras del optimizador. La mayor parte de los documentos Tatoeba preparados no aparece como muestra consumida en el recibo final. La adquisición fue amplia, pero la dosis efectiva externa al modelo de caracteres fue reducida: 2.820 muestras externas frente a 91.355 de corpus original del proyecto. El siguiente ciclo debe elevar la cuota efectiva y no limitarse a descargar más material.

### Evaluación reservada del candidato seleccionado

- Held-out: **5.000 muestras**, cross-entropy **3,502037**, perplexity **33,182976**, exactitud del siguiente carácter **0,1944**, 51 objetivos desconocidos, **3,037376 bits/byte**.
- Macro por idioma: 30 grupos; cross-entropy media **3,383398**, perplexity media **67,394373**, exactitud media **0,206510**.
- Se evaluaron 30 idiomas y 97 variantes; la selección de candidato se hizo con calibración, no con el held-out.
- Los resultados muestran debilidad clara en escritura CJK: exactitud del siguiente carácter en held-out: japonés **0,046875**, tailandés **0,03125**, chino **0,085938**; coreano **0,203125**. Esto prioriza expansión y dosis CJK, además de cobertura de fuentes ausentes.
- Generación y evaluación permanecen experimentales. El propio informe marca `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`. No se declara comprensión semántica ni aptitud de producción.

### Próximas correcciones DATA-30

1. Aumentar el presupuesto de muestras externas realmente entregadas al optimizador, con límites equilibrados por idioma/variante y sin desplazar el corpus original.
2. Investigar por qué Tatoeba aporta 931 muestras pese a 86.970 documentos preparados y elevar la cobertura de los diez idiomas base que no aparecen en su conjunto preparado.
3. Corregir la disponibilidad de Wikisource/MOT de forma segura y reproducible; no desactivar el control de licencia ni exigir secretos privados.
4. Priorizar japonés, tailandés y chino mediante más material con licencia verificada y pruebas de segmentación/tokenización específicas.
5. Comparar cada nuevo candidato con esta evaluación reservada fija y publicar sólo métricas agregadas; no declarar mejora si no supera el baseline bajo el mismo protocolo.

Este resultado acredita entrenamiento experimental real con consumo de tres fuentes externas y artefactos generados, pero **DATA-30 no está terminado**: la dosis externa efectiva, el equilibrio por idioma/variante y el rendimiento en CJK siguen siendo limitaciones medibles.


## Ajuste de dosis Tatoeba para el modelo de caracteres — 2026-12-15

- El recibo de la ejecución #49504080557 mostró que Tatoeba tenía 86.970 documentos train-only preparados, pero el modelo de caracteres sólo consumió 931 muestras. La inspección del código aisló un límite explícito `sampleLimit: 8` por documento Tatoeba en el adaptador del entrenador.
- Commit `c9c64adcd328f5dac546b8e0e0bc1b30b15a6ef9`: se elevó ese límite a **32** muestras por documento para que el modelo de caracteres pueda aprovechar más material ya adquirido, manteniendo los topes globales/por idioma/locale y el muestreo con procedencia.
- Este cambio no altera el corpus ni las particiones de evaluación, y no demuestra por sí solo una mejora. Queda pendiente ejecutar CI y un nuevo entrenamiento para medir la dosis realmente consumida, el tiempo/coste y la comparación held-out. No se considera validado hasta que esos controles terminen.


## Ajuste del presupuesto Tatoeba — prueba de regresión

- El entrenador asigna `sampleLimit: 32` a cada documento Tatoeba CC0 para el modelo de caracteres (antes: 8).
- Se actualizó `2/tests/neural-character-language-model.test.mjs` para exigir exactamente 32 muestras por documento Tatoeba en un texto suficientemente largo, conservando la comprobación de EOS y de la atribución de fuente.
- Este cambio prueba la política de muestreo local; **no** demuestra por sí solo que el corpus externo haya sido adquirido ni consumido en una ejecución de entrenamiento. La comparación de consumo y evaluación held-out queda pendiente del CI/entrenamiento posterior.


## Validación posterior del presupuesto Tatoeba — CI 2026-12-15

- La ejecución [Area 2-3 narrative integration #49509968632](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49509968632), sobre el commit `67637f18f9ee65a5e9cac3deeba460c62618567e`, terminó en **success**.
- El job ejecutó typecheck y build independientes de Folder 2, auditoría de cobertura externa, typecheck/build de Folder 3, suite completa de Folder 2 (**3.085 pruebas, 0 fallos**), suite de Folder 3 y pruebas de integración **19/19, 0 fallos**. La prueba de regresión Tatoeba quedó incluida en la suite de Folder 2.
- La auditoría de unión de corpus confirma presencia agregada en **30/30 idiomas base**, pero informa `variantCoverage97Proven: false` y `narrativeTrainingCoverageProven: false`. Esto no debe confundirse con entrenamiento narrativo completo ni con cobertura de las 97 variantes.
- Tatoeba aporta documentos en 20 idiomas base: 5 clasificados con volumen de entrenamiento provisional, 15 con volumen bajo y 10 ausentes. Por tanto, el trabajo de cobertura multifuente sigue abierto.
- La integración exitosa valida el cambio y los contratos; **no es una nueva ejecución de entrenamiento** y no mide todavía el incremento de muestras Tatoeba realmente consumidas por el optimizador. No se atribuye mejora de perplexity ni de calidad sin ese recibo.
- El workflow específico `DATA-30 autoregressive neural LM smoke training` no se disparó en esta tanda: el cambio de documentación no satisface sus filtros de rutas y no existe acción de despacho manual disponible en la conexión actual. Se requiere un push futuro que toque una ruta declarada por ese workflow para obtener esa medición.

## Validación de integración posterior — 2026-12-15

- [Area 2-3 narrative integration #49510481456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49510481456): **success**. El job `Verify Folder 2 producers and Folder 3 consumers` terminó correctamente.
- [Cross-area contract integration #49510481373](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49510481373): permanecía **pending** en la consulta; no se atribuye resultado.
- La ejecución exitosa valida los contratos y las pruebas de integración de esta ruta, pero no ejecuta ni sustituye el entrenamiento autoregresivo externo.
- El ajuste Tatoeba `sampleLimit: 32` ya está presente en el entrenador y su regresión está cubierta por tests. Sigue pendiente medir en un nuevo recibo cuántas muestras adicionales llegan realmente al modelo de caracteres y si mejora el held-out fijo.
- La inspección del entrenador confirma límites separados para los optimizadores BPE-MLP y BPE Transformer (`maxSamples: 48.000`, límites por documento/locale/idioma) y guardas que exigen contribución de Tatoeba/Wikisource cuando ambas fuentes se admiten. No se cambia el presupuesto sin un experimento emparejado: elevar cuotas a ciegas podría reducir el equilibrio o empeorar la métrica reservada.

### Próximo experimento necesario

Disparar una ejecución del workflow de entrenamiento mediante un cambio funcional dentro de `2/` que coincida con sus filtros de rutas; registrar los recibos separados de caracteres, BPE-MLP y Transformer; comparar consumo por fuente/idioma/variante y held-out con el baseline del 2026-12-15. Si el workflow no se dispara, documentar el filtro concreto y no presentar la validación de integración como entrenamiento.

## Seguimiento de contratos e integración — 2026-12-15 (segunda tanda)

- [Area 2-3 narrative integration #49511232791](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49511232791): **success**. El job `Verify Folder 2 producers and Folder 3 consumers` terminó correctamente.
- [Cross-area contract integration #49511232780](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49511232780): **pending** en la última consulta; todavía sin jobs asignados. No se considera aprobado.
- La inspección del entrenador confirma que `sampleLimit: 32` se asigna a cada documento Tatoeba al preparar su entrada de entrenamiento. La selección real del modelo de caracteres sigue limitada por el presupuesto global del candidato y por los topes de idioma/locale; por tanto, 32 es un máximo de oportunidades por documento, no una garantía de 32 actualizaciones por documento.
- Los candidatos BPE-MLP y Transformer usan un flujo y presupuesto distintos (48.000 muestras cada uno) y no heredan automáticamente el `sampleLimit` de Tatoeba del modelo de caracteres. Sus recibos de consumo por fuente/idioma/locale siguen siendo la evidencia requerida.
- No se incrementan cuotas ni se cambia el muestreador sin un nuevo entrenamiento emparejado y métricas held-out. El candidato ponderado 1:9 ya existe como ablación, pero no se afirma que haya sido ejecutado en esta tanda.


## Mejora de trazabilidad del optimizador BPE-MLP — 2026-12-15

- Commit: `c0f386dbf37a1eb4357d0bb65dc99f74229e513c`.
- Archivo modificado: `2/scripts/train-neural-character-language-model.mjs`.
- El recibo del BPE-MLP ahora incluye `requiredExternalSourceSamples`, con el recuento real por fuente externa admitida (Tatoeba CC0 y/o Wikisource).
- Se añade un guard explícito por arquitectura: si una fuente fue admitida en el feed, debe aportar al menos una muestra al optimizador BPE-MLP. La conciliación previa por fuente/locale continúa verificando que todos los locales seleccionados contribuyan y que los totales coincidan.
- El umbral conjunto de 5.000 muestras se mantiene cuando Tatoeba y Wikisource están habilitados; no se rebajó ni se alteró el presupuesto de entrenamiento.
- Estado de validación al registrar este cambio: la consulta inmediata de ejecuciones asociadas al commit no devolvió una ejecución CI; por tanto, el cambio queda **pendiente de validación automatizada**. No se atribuye entrenamiento ni mejora de métricas a este commit.
- Próximo paso: confirmar ejecución de las pruebas del entrenador y, después, ejecutar el flujo con corpus externos privados para comprobar los recibos efectivos de BPE-MLP, Transformer y modelo de caracteres en las mismas condiciones held-out.


## CI disparada por el guard BPE-MLP — observación inicial

La modificación de entrenador del commit `c0f386dbf37a1eb4357d0bb65dc99f74229e513c` sí generó ejecuciones al actualizarse la consulta de GitHub:

- [DATA-30 autoregressive neural LM smoke training #49512233645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49512233645): **pending**; todavía sin jobs visibles en la consulta.
- [DATA-30 fresh Tatoeba CC0 neural training #49512233789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49512233789): **pending**; todavía sin jobs visibles.
- [Area 2-3 narrative integration #49512233674](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49512233674): **in_progress**. Type-check/build de Folder 2 y auditoría de unión de corpus externo completados; el build de Folder 3 estaba en ejecución y los pasos posteriores aún pendientes.
- [Cross-area contract integration #49512233594](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49512233594): **cancelled**. No se cuenta como validación.
- [COMPRENSIÓN-30 Wikisource rights gate and neural training #49512233571](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49512233571): **pending**; no se atribuye ejecución de adquisición ni entrenamiento.

Esta observación confirma que los flujos se programaron, no que hayan terminado. El guard BPE-MLP permanece pendiente de validación por la ejecución smoke y por el entrenamiento externo.

## Reanudación y estado actual — 2026-12-15 10:15 UTC

Ejecución en main: [DATA-30 fresh Tatoeba CC0 neural training #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300), commit ejecutado `b43080f7776cf8fcc4e463c0d57ec4c1cabf3b80`.

Consulta directa de GitHub Actions:

| Etapa | Estado observado |
|---|---|
| Instalación de dependencias | success |
| Política de fuentes y pruebas de importación Tatoeba | success |
| Descarga oficial Tatoeba CC0 y preparación train-only | success |
| Adquisición de páginas Wikisource fijadas | in_progress |
| Conversión al contrato neuronal estricto | pending |
| Entrenamiento con Tatoeba + Wikisource + IndicCorpV2 | pending |
| Conciliación de consumo y evaluación held-out | pending |
| Publicación de checkpoints/informe agregado | pending |
| Limpieza de texto y artefactos privados | pending |

El job tiene asignado el runner `152443830572`; por ello, esta ejecución ya no está en cola. No obstante, no se puede contabilizar el contenido Tatoeba como consumido por el optimizador hasta que concluyan las etapas de entrenamiento y verificación. La adquisición Wikisource sigue activa; no se ha declarado fallo ni éxito.

Como evidencia experimental independiente, [smoke autoregresivo #49513176095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513176095) terminó en success: 15.129 documentos de entrenamiento, 5.000 muestras held-out y generación verificada en 30 idiomas. Ese smoke usó DATA-77 más IndicCorpV2 train-only, no el feed completo Tatoeba/Wikisource; su elegibilidad de producción es false.

**Acción de esta tanda:** mantener intacto el job externo mientras descarga Wikisource; revisar el recibo de cada optimizador cuando se publique; no aumentar cuotas ni mezclar resultados de smoke y entrenamiento multifuente. El manifiesto actual de Wikisource sigue desequilibrado y requiere priorizar idiomas con una sola página, tal como documenta `2026-12-15-data30-wikisource-language-balance.md`.
## Validación ampliada y aislamiento de fallo ajeno a DATA-30 — 2026-12-15

- [Area 2-3 narrative integration #49517054434](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49517054434) terminó **failure** en el conjunto global, pero los pasos propios de DATA-30 finalizaron correctamente: compilación/type-check de `2/`, auditoría de unión de corpus externo (30 idiomas), preparación y auditoría de intake privado, auditoría de calidad del corpus original, **suite completa de `2/` en success**, auditoría del corpus QA original (30 idiomas / 97 variantes) y prueba real de integración `2/`→`3/` en success.
- El único paso fallido de esa ejecución fue la suite de `3/`; no se atribuye a DATA-30.
- [Area 3 Literary Analysis Quality #49517054357](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49517054357) falló con 6 tests (3.097 totales, 3.091 aprobados). Los seis fallos convergen en la validación de metadatos de tasa media de compuerta recurrente: `La tasa media de compuerta recurrente del checkpoint es incompatible.` El fallo corresponde a Área 3 y queda fuera del alcance autorizado de esta tarea; no se modificó `3/`.
- [Cross-area contract integration #49517054356](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49517054356) superó type-check/build de `2/`, auditoría de paquetes originales, verificación de muestras en 30 idiomas e ingestión de recursos originales en Área 2; el run se interrumpió posteriormente por la suite de Área 3, mientras la integración real seguía pendiente.
- La ejecución [DATA-30 fresh Tatoeba CC0 neural training #49513719300](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49513719300) seguía activa en adquisición Wikisource, con entrenamiento conjunto y evaluación aún pendientes en la última consulta.

Conclusión de calidad: las validaciones específicas de DATA-30 en esta tanda pasaron. El estado global de integración no es verde por un fallo de Área 3. No se debe ocultar ni adjudicar ese fallo a `2/`; la suite de DATA-30 es success, pero el entrenamiento Tatoeba/Wikisource sigue sin recibo final.

## Observación de la rama DATA-30 — 2026-12-15 16:16 UTC

Ejecución específica: [DATA-30 fresh Tatoeba CC0 neural training #49585170161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49585170161), ejecutada desde el commit `3a9a239ac3c853c06a2cd4b3b360e2aa14e0880b).

| Etapa | Estado verificado |
|---|---|
| Instalación y pruebas de política/importación Tatoeba | success |
| Descarga de exportación oficial Tatoeba CC0 y preparación train-only | success |
| Adquisición de páginas Wikisource fijadas, sin claves API | in_progress |
| Conversión de Wikisource al contrato estricto | pending |
| Entrenamiento con Tatoeba + Wikisource + IndicCorpV2 | pending |
| Conciliación de consumo por fuente y evaluación held-out | pending |
| Publicación de checkpoints/informe y limpieza | pending |

La adquisición/preparación de Tatoeba ya terminó en este job. **No se contabiliza como consumida por el optimizador** hasta que finalicen el entrenamiento y los recibos de cada arquitectura. Tampoco se contabiliza Wikisource como adquirido mientras su paso siga en ejecución. No se atribuyen muestras ni mejoras held-out a esta combinación todavía.

La suite de Folder 2 y las integraciones ejecutadas en el commit posterior `453d6985e6ba84280b07290793add975c14f3c35` terminaron en success; eso valida código/pruebas de esa revisión, pero no sustituye el entrenamiento multifuente pendiente.

