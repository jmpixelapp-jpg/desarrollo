# DATA-30 — experimento controlado de semillas neuronales (2026-12-18)

## Alcance

- Repositorio: `jmpixelapp-jpg/desarrollo`.
- Rama: `codex/data30-long-doc-balanced-retrieval-20261218`.
- Ámbito modificado: entrenador, pruebas del entrenador y workflow de entrenamiento dentro del proyecto `2/` (el workflow permanece en `.github/workflows/`).
- Objetivo: comprobar si una inicialización y orden de actualización alternativos cambian el resultado del motor manteniendo fijos corpus, tokenizer, arquitectura, hiperparámetros y test.

## Cambios de código

- Commit `5645da432b09439c86c209dc2366d2c28e9d6fac`: añade `resolveData30TrainingSeed`, con validación de entero seguro en el rango PRNG permitido.
- La semilla histórica por defecto se conserva: `30121501`. Por ello, las ejecuciones sin variable de entorno siguen siendo reproducibles con el baseline anterior.
- La semilla raíz controla MLP (`seed`), Transformer (`seed + 1`) y generación smoke (`seed + 2`).
- Los IDs de checkpoints de época ahora incluyen la semilla. Así no se reanuda accidentalmente un checkpoint de otra inicialización. Se conservan los alias de checkpoint históricos que consume el workflow.
- El informe registra `trainingSeed`, `mlpSeed` y `transformerSeed`.
- Commit `f4ae53bd155a41ac73ff66f6abc18f12d7c7b436`: añade prueba de validación del parámetro.
- Commit `9fb31923cd59be74d85e30511ae3b14420e4aecc`: configura el experimento de CI con `DATA30_TRAINING_SEED=20261218`.
- Commit `a94b1a663a10159cd45573c02153b650ec6b6d8f`: adapta las aserciones para comprobar la semilla registrada y el aislamiento de checkpoints por semilla.
- Commit `acc50835465e69e8cec336ca4684c28e47d2f11c`: hace que la prueba del valor por defecto no dependa de la variable de entorno configurada por CI.

## Hipótesis experimental

El baseline repetía pesos idénticos entre runs porque usaba semillas fijas. Una semilla distinta cambia la inicialización y el orden de presentación de muestras por época. La hipótesis es que puede encontrarse una trayectoria de optimización con mejor generalización; no se presupone que el cambio mejore el resultado.

## Ejecuciones observadas

- [Run 50378894287 — run 117](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50378894287): completado con éxito, pero ejecutó el commit anterior a la incorporación de semillas configurables. Se descargaron sus artefactos y se compararon con run 115.
- Run 117 produjo los mismos hashes SHA-256 que run 115 en los cinco artefactos de modelo/tokenizer/checkpoints: `data30-subword-mlp.json`, `data30-subword-mlp-epochs.json`, `data30-subword-transformer.json`, `data30-subword-transformer-epochs.json` y `data30-tokenizer.json`. El `report.json` difiere por metadatos de ejecución. Esto confirma reproducibilidad determinista del baseline, no una mejora del modelo.
- En run 117, el Transformer obtuvo test BPC `3.4536688819`, perplexity `194.7304654` y next-token accuracy `0.0412531`; el MLP obtuvo test BPC `3.5638190062`, perplexity `230.3840015` y next-token accuracy `0.0371213`. Se evaluaron 30 idiomas y 97 etiquetas de variante en ambos modelos. La cobertura de evaluación no equivale a calidad uniforme ni a competencia demostrada.
- [Run 50379630687 — run 118](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379630687): completado con éxito. Usa la semilla histórica `30121501`, 8 épocas y la configuración efectiva `maxSamples=12000`, `perDocumentLimit=48`, `perLocaleSampleLimit=200`, `perLanguageSampleLimit=512`, `embeddingSize=32`, `hiddenSize=64`, `contextLength=16`. Evaluó 30 idiomas y 97 variantes; incluyó 4.096 documentos IndicCorpV2 CC0 de bn/hi/ta/ur solo en train. El test permanece en 582 documentos originales y los modelos evaluaron 4.216 muestras de test. Las métricas globales coinciden con run 115, confirmando que el nuevo parámetro de semilla conserva el baseline cuando se usa la semilla histórica. Los hashes serializados difieren porque la metadata/checkpoint incorpora la semilla; no interpretar diferencia de hash como mejora.
- [Run 50379659145 — run 119](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379659145): continúa en ejecución; está configurado con `DATA30_TRAINING_SEED=20261218`. Los logs finales y métricas todavía no están disponibles.
- [Run 50381674669 — run 130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50381674669): en cola sobre el workflow con valores efectivos explícitos y concurrencia push/PR unificada. No sustituye al experimento de semilla alternativa; es una repetición de control de la configuración declarada.
- Hallazgo de configuración: el workflow declaraba valores inferiores a los pisos que impone el entrenador con `Math.max`. Por eso los valores efectivos no eran los literales 8000/32/64/300/16/32/8, sino los pisos indicados arriba. Se corrigió en el commit `e30576fcac7387dfff7e6bc7f0d2db3ee6a76311`: el workflow ahora declara directamente los valores efectivos, sin cambiar el tamaño real del experimento. Además, el commit `609d9e6d2c3c4f5b113a5bd7aefccd61867bd081` unifica el grupo de concurrencia con `github.head_ref || github.ref`, de modo que push y pull_request de la misma rama compartan un único turno de entrenamiento; `cancel-in-progress` sigue en `false` para no interrumpir un entrenamiento en curso.
- Las verificaciones PR más antiguas fueron canceladas al actualizarse la rama; no se usan como evidencia de entrenamiento.

Aún no hay métricas finales de los runs 118/119, por lo que no se declara mejora por la nueva semilla. El baseline de run 115 permanece como referencia y no se sustituye.

## Ampliación de adquisición para la siguiente tanda

- Commit `ed0aae15070a2f3dcf1bee59a68db436d1049459`: el workflow incorpora la descarga del export oficial **Tatoeba CC0-only** en cada ejecución, usando la fecha UTC real de adquisición como versión. No se usa el export general CC-BY.
- Commit `6dec961e6dadd3bc318f2969337f5e06c0de7b68`: la etapa de entrenamiento recibe exactamente la misma raíz privada temporal que la etapa de adquisición, evitando que el entrenador busque los JSONL preparados en otra ubicación.
- La actualización del workflow disparó [run 50382217333 — run 136 (push)](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382217333), que permanece en cola detrás del entrenamiento activo. La validación duplicada [run 50382250792 — run 138 (pull request)](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382250792) terminó cancelada al serializar los eventos de la misma rama; no es un fallo del entrenador ni evidencia de resultados. Los runs de commits intermedios también se cancelaron al actualizar la rama.
- La importación conserva solo texto CC0 con idioma identificable, normalización y procedencia por sentencia. El archivo crudo y el JSONL preparado quedan en el workspace temporal privado del runner; no se suben como artefactos. El entrenador vuelve a validar recibo, SHA-256, versión y metadatos en el límite del optimizador.
- Tatoeba entra exclusivamente al conjunto de entrenamiento; no modifica el corpus original del proyecto ni las particiones de validación/test. Los tags regionales no se infieren: los registros externos se asignan solo al idioma base.
- El timeout del job se amplía a 90 minutos para permitir la adquisición y el entrenamiento en la misma ejecución. Si la fuente no está disponible, la licencia, el host, el tamaño o la integridad no pasan las comprobaciones, la ejecución falla de forma cerrada; no se relaja la política.
- Este cambio es una ampliación del experimento, no evidencia todavía de mejora. La siguiente ejecución debe informar documentos CC0 realmente admitidos por idioma, idiomas sin aportación, muestras externas seleccionadas por el entrenador, y métricas de validación/test frente al baseline. No se afirmará cobertura ni mejora a partir de la mera descarga.

## Resultado del experimento de semilla alternativa — run 119

Run [50379659145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50379659145) terminó correctamente con semilla 20261218. Es un control de inicialización: todavía no incluye Tatoeba (su informe confirma que solo se utilizó IndicCorpV2, 4.096 documentos train-only en bn/hi/ta/ur). Se entrenaron ambos modelos durante 8 épocas y se evaluaron 30 idiomas y 97 variantes.

Comparación contra run 115, con las mismas particiones, 12.000 muestras de optimizador y 4.216 ventanas de test:

| Modelo | Validación BPC run 115 → 119 | Test BPC run 115 → 119 | Test accuracy run 115 → 119 |
|---|---:|---:|---:|
| MLP | 3,498317 → 3,466186 (mejora 0,92%) | 3,563819 → 3,535554 (mejora 0,79%) | 3,7121% → 4,4158% |
| Transformer | 3,428955 → 3,376186 (mejora 1,54%) | 3,453669 → 3,452851 (mejora 0,024%) | 4,1253% → 4,5210% |

Interpretación:
- La inicialización alternativa mejora las métricas agregadas de validación de ambos modelos; el Transformer obtiene la mayor reducción de BPC de validación.
- En el test independiente, la mejora del Transformer en BPC es mínima (0,000818 bits/byte), mientras su exactitud de siguiente token sube aproximadamente 0,40 puntos porcentuales. El MLP muestra una mejora mayor, pero no sustituye al Transformer como arquitectura de referencia.
- La diferencia entre seeds no demuestra por sí sola una mejora generalizable ni comprensión narrativa. Se conserva el checkpoint de referencia: el informe marca `replaced: false` en ambos modelos.
- No usar test para escoger checkpoints. La validación señala run119 como candidato de seed para un experimento controlado; antes de promoverlo se requiere repetición/confirmación con datos ampliados y análisis por idioma/variante.

Artifact de run119: `data30-neural-run-119` (11.324.804 bytes; SHA-256 del ZIP `fefdf8ab38a8d136c56ab413261bd4cf4b58ebe3b786c3958915a13f25fa8b51`). Sus métricas no deben confundirse con las del futuro run que incorpora Tatoeba.

## Primera adquisición Tatoeba y corrección del integrador

Run [50382217333](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382217333) ejecutó la adquisición real de Tatoeba el 2026-12-18:
- Descarga oficial CC0: 41.878.100 bytes; SHA-256 `f0638ae2554c98fd1d9ffcd0c0036f1da2c3d38514b25c6d3cf1208b149fa5dc`.
- 86.970 frases/documentos admitidos y 475.363 rechazados por filtros. Los admitidos cubren 20 idiomas base del catálogo; no hay tags regionales explícitos. La fuente no representa 97 variantes ni los 30 idiomas.
- Distribución más significativa: inglés 41.515, ruso 23.143, francés 14.202 y bengalí 7.151; hindi 57. El resto tiene volúmenes mucho menores. No se debe confundir este inventario con documentos ya consumidos por el optimizador.
- El importador respetó CC0, excluyó audio, identificadores de hablantes y datos demográficos, y mantuvo los datos fuera del repositorio.

La adquisición terminó correctamente, pero el entrenamiento falló antes del optimizador: el cargador había convertido los registros Tatoeba al esquema normalizado antes de pasarlos al validador compartido, mientras este exige recibir el esquema de origen unido al recibo de integridad. El fallo fue `external training feed contains an unapproved source family`; por tanto, **cero documentos Tatoeba fueron consumidos por el optimizador en ese run**.

Corrección aplicada:
- Commit `40ac2a0ab80fea704c5cbcad097f84de6384cf20`: el cargador conserva el esquema Tatoeba preparado y su recibo hasta la puerta compartida de validación; esa puerta hace la comprobación de licencia/procedencia/hash y la normalización una sola vez.
- Commit `dd703f6a0b8af19185662d3cae5c07a4471fd250`: se añade una prueba que recorre la ruta real de admisión Tatoeba a través del feed externo común, verificando licencia CC0 y split train.

El siguiente run debe demostrar tanto la aprobación de tests como el recuento de documentos Tatoeba que llega al entrenamiento. Hasta que complete esa ejecución, esta fuente cuenta como adquisición preparada, no como entrenamiento efectivo.

## Criterio de aceptación

Comparar contra el run 115 usando la misma huella del test `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`. Revisar BPC, perplexity, precisión de siguiente token y resultados por los 30 idiomas y 97 variantes. Aceptar el checkpoint alternativo solo si mejora validation y no causa regresiones graves en test o grupos débiles. La prueba smoke de generación no es una evaluación narrativa.

## Próximo paso

Esperar run 119, inspeccionar sus informes y artefactos, comparar métricas globales y por idioma/variante contra run 115/118 y conservar el mejor checkpoint. Verificar los nuevos checks tras alinear los valores efectivos del workflow y unificar la concurrencia de push/PR. Si la nueva semilla no mejora, no sustituir el baseline; probar otra hipótesis técnica en una tanda independiente.

## Auditoría operativa adicional — concurrencia y trazabilidad del optimizador

Revisión del workflow y del entrenador en la rama de trabajo:

- El grupo anterior `data30-neural-training-${{ github.head_ref || github.ref }}` no normalizaba la referencia entre eventos: `push` usaba `refs/heads/<rama>` y `pull_request` solo `<rama>`. Los runs [50382654802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382654802) (push) y [50382704040](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382704040) (pull_request) confirmaron la duplicación. **Corregido en commit `49dea0320f8d6b89d0d608780cccfc739e0305d9`**: el grupo usa `github.head_ref || github.ref_name`, compartiendo el nombre de rama entre ambos eventos. La modificación afecta las ejecuciones futuras; no cancela ni altera los dos entrenamientos ya iniciados.
- El filtro de rutas del workflow incluye `2/scripts/prepare-external-training-corpus.mjs`, donde reside la preparación Tatoeba, pero no incluye explícitamente `2/tests/train-data30-neural-motor.test.mjs`. Por ello, un cambio aislado de esa prueba no dispara el entrenamiento; la validación de pruebas debe quedar cubierta por el workflow general de tests, no depender del entrenamiento.
- Corrección tras inspeccionar `makeSamples` y ambos entrenadores: la telemetría **ya registra** `model.training.samplesBySource`, `samplesByLanguageAndSource` y, cuando se activa el balance por familia, `samplesBySourceFamily` y `samplesByLocaleAndSourceFamily`. Estos contadores se calculan sobre las muestras seleccionadas y consumidas por el optimizador, no sobre el total de documentos admitidos. El informe `report.json` conserva esos campos para MLP y Transformer. La carencia era que el resumen visible de GitHub Actions no los exponía; el workflow ya fue actualizado para publicarlos en el resumen de cada ejecución.
- La validación automática del workflow exige 30 idiomas y 97 variantes en evaluación y una prueba de generación por idioma. Esto acredita cobertura de ejecución, no comprensión narrativa ni calidad uniforme. La producción sigue marcada como no elegible.
- A la última consulta de esta auditoría, ambos runs continuaban en el paso del entrenador; no había informe final ni artefactos. No se atribuyen resultados de entrenamiento hasta disponer de esos informes.

Acciones de cierre: (1) esperar el resultado de los dos runs ya iniciados; (2) verificar que el siguiente evento comparte el grupo de concurrencia corregido; (3) comprobar en ambos artefactos los contadores de muestras seleccionadas por fuente/idioma para MLP y Transformer y su exposición en el resumen; (4) comparar resultados por idioma/variante contra el baseline y documentar regresiones, no solo promedios.


## Validación estricta de la telemetría del optimizador

Commit `c2f84ff1d08154cfcf5dbd2e1ac2abbc12fb5680`:

- El paso de resumen ahora comprueba por separado MLP y Transformer que la suma de `samplesBySource` y `samplesByLanguageAndSource` coincide exactamente con `training.samples`.
- Si se admitieron documentos Tatoeba CC0, exige que cada arquitectura haya seleccionado al menos una muestra Tatoeba para su optimizador. Esto impide presentar la adquisición como entrenamiento efectivo cuando el muestreo la dejó fuera.
- La comprobación no cambia corpus, particiones, hiperparámetros, selección de muestras ni checkpoints; solo hace fallar el workflow si la trazabilidad no concuerda.
- El resumen sigue publicando contadores y métricas, nunca texto del corpus.

La ejecución debe completar esta validación antes de que sus métricas se consideren evidencia aceptada. Los dos entrenamientos iniciados antes de la corrección de concurrencia permanecen en ejecución; los nuevos eventos se mantienen en cola o cancelados por las actualizaciones sucesivas de la rama. No se atribuye todavía ningún resultado al experimento Tatoeba.


## Prueba adicional de integridad entre familias externas

Commit `7cfb3653f99bedcb1523872ae247e57477c3dd31`:

- Añade una prueba de integración del límite común de admisión con registros IndicCorpV2 y Tatoeba CC0 en el mismo feed.
- Comprueba que una misma cadena, normalizada y con el mismo idioma base, no pueda duplicarse entre dos fuentes externas.
- Comprueba también el caso positivo: dos textos distintos del mismo idioma y de fuentes CC0 distintas pueden convivir en el feed train-only.
- La prueba no cambia los datos de entrenamiento ni altera el test; protege la deduplicación que se ejecuta antes del tokenizador y del optimizador.


## Entrenamiento Tatoeba integrado — run 142

Run [50382654802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382654802) terminó con conclusión **success** el 2026-12-18. Artifact `data30-neural-run-142` (11.580.320 bytes; SHA-256 del ZIP `1a28b42c10952725c5bca288d0ae718938bfdb41173f786fef0c2170bce00601`). La huella de test permanece `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`, con 582 documentos y 4.216 ventanas evaluadas.

**La integración sí llegó al optimizador**: MLP y Transformer registran exactamente 12.000 muestras, repartidas de forma idéntica por fuente:
- Tatoeba CC0: 3.176 muestras.
- AI4Bharat IndicCorpV2 CC0: 600.
- Corpus original del proyecto: 3.075.
- Suplemento DATA105 original: 2.612.
- Suplemento DATA95 original: 2.537.

El export Tatoeba aportó 86.970 documentos admitidos en 20 idiomas base; IndicCorpV2 aportó 4.096 en bn/hi/ta/ur. El total externo admitido fue 91.066 documentos. Las muestras se balancearon a 400 por cada uno de los 30 idiomas para ambas arquitecturas; por eso el volumen bruto de Tatoeba no se traduce en 86.970 ejemplos de optimizador. Los tags de variante proceden del corpus del proyecto y no de una inferencia regional sobre Tatoeba.

**Métricas agregadas del run 142** (test independiente):
| Modelo | Validación BPC | Test BPC | Test perplexity | Test next-token accuracy |
|---|---:|---:|---:|---:|
| MLP | 3,481347 | 3,542591 | 232,51 | 3,9339% |
| Transformer | 3,408927 | 3,443561 | 199,66 | 3,5551% |

Frente al run 119, que usó la misma huella de test y semilla de entrenamiento pero no Tatoeba, el Transformer baja de 3,452851 a 3,443561 BPC (cambio relativo aproximado -0,27%); el MLP pasa de 3,535554 a 3,542591 (ligero empeoramiento aproximado +0,20%). No es una comparación causal aislada: run 142 incorpora una fuente nueva y más datos, por lo que hay varias diferencias de entrenamiento. No se promueve checkpoint por esta comparación.

Los grupos con mayor BPC del Transformer siguen siendo checo (5,187), turco (5,087), polaco (4,924), sueco (4,788), portugués (4,450), vietnamita (4,433), rumano (4,406) e indonesio (4,385). En variantes, destacan cs-CZ (5,598), tr-TR (5,150), pl-PL (5,097), sv-FI (5,051), vi-VN (4,805) y zh-CN (4,719). Esto confirma que la media global oculta brechas graves; los próximos experimentos deben aumentar datos útiles y capacidad por idioma sin permitir que inglés/ruso/francés dominen el muestreo.

Ambos modelos completaron 8 épocas. La pérdida de entrenamiento descendió en cada época, pero eso no demuestra generalización. La exactitud de siguiente token y BPC no son comprensión narrativa; la generación smoke de 30 idiomas solo verifica que la ruta de inferencia emite texto, no su corrección lingüística.

**Decisión**: conservar el checkpoint de referencia y no declarar el modelo listo para producción. Run 142 acredita por primera vez la incorporación efectiva de Tatoeba CC0 al optimizador, pero el aporte está limitado por el presupuesto de 400 muestras por idioma y la baja disponibilidad de textos externos para 10 idiomas objetivo. Próxima tanda: ampliar el presupuesto equilibrado de muestras por idioma, y luego evaluar por idioma/variante con la misma huella de test; no usar test para seleccionar hiperparámetros.


## Siguiente experimento: duplicar el presupuesto equilibrado por idioma

Commit `16fffa81b1116ac84fd0b68f109f097ca159159e` modifica únicamente los límites de muestreo del workflow de entrenamiento:
- muestras máximas: 12.000 → 24.000;
- presupuesto global por idioma: de 400 a 800 muestras potenciales (24.000 / 30);
- límite por idioma: 512 → 1.024;
- límite por locale: 200 → 400;
- límite por locale externo: 256 → 512.

Se mantienen las 8 épocas, semillas, tokenizer, arquitectura, dimensiones, longitud de contexto, particiones y política de balance entre familias de fuentes. Así el experimento aísla principalmente el aumento del presupuesto de ejemplos, sin cambiar a la vez la arquitectura. La expectativa es que ambos modelos puedan consumir hasta 800 muestras por idioma si los documentos y los buckets de origen ofrecen suficiente material; el informe debe confirmar el número efectivo y cualquier idioma limitado por corpus. No se da por hecho que el presupuesto completo se alcance.

Criterio: verificar que MLP y Transformer seleccionen más de 12.000 muestras, que las sumas por fuente e idioma concuerden, que se mantenga el equilibrio entre los 30 idiomas, y comparar BPC de validación y test con la misma huella de evaluación. Se conserva el checkpoint anterior hasta demostrar mejora sin regresiones importantes por idioma/variante. La ampliación no resuelve por sí sola la falta de fuentes externas para algunos idiomas ni prueba comprensión narrativa.


## Nueva vía de entrenamiento nativo multifuente — Wikisource + Tatoeba + IndicCorpV2

Se incorpora el workflow `.github/workflows/data30-native-multisource-training.yml` para ejecutar el entrenador nativo de Folder 2 `train-wikisource-native-multisource.mjs`. No usa el entrenador enlazado con Area 3 ni transfiere texto al runtime.

Configuración declarada:
- Wikisource: 50 páginas fijadas por ID/revisión y manifiesto con 30 idiomas base; la revisión de derechos está declarada como asistida por IA, no humana ni certificación legal.
- Tatoeba: export oficial CC0 fresco, texto únicamente, train-only.
- IndicCorpV2: subconjunto CC0 pinneado, train-only.
- Modo full-budget: 48.000 muestras máximas, 3 épocas, límite de 64 posiciones por documento, 1.600 por locale e idioma, tokenizer de vocabulario 4.096 y 256 merges.
- Los suplementos originales del proyecto también entran al entrenamiento; la evaluación usa exclusivamente el test propio, sin ejemplos externos.
- El workflow exige que cada una de las tres fuentes aparezca en los contadores reales de muestras del optimizador de MLP y Transformer, que los contadores reconcilien, que ambos consuman datos en los 30 idiomas y que la evaluación held-out cubra 30 idiomas y 97 variantes.
- Los checkpoints y el informe agregado se publican como artefacto; el texto fuente preparado permanece en el workspace privado temporal y se elimina al terminar. El reporte conserva `humanGold=false`, `comprehensionProven=false` y `productionEligible=false`.

Commits:
- `dfbfcfd642460f07d5e2999c9befc697d1876e64`: workflow inicial.
- `c1c16f28e72ec1c4bbde9d1af3a17d7ab25646cb`: corrección de la lista de pruebas para usar el test de perfil nativo existente.
- `2459a1964a78d0efa940723874a67081b723b29e`: mover las rutas `runner.temp` a los entornos de los pasos de ejecución y validación.

Las dos primeras ejecuciones del workflow terminaron inmediatamente sin crear jobs; no se consideran pruebas de adquisición ni entrenamiento. Tras la corrección, la ejecución [50386398268](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50386398268) quedó en cola al 2026-12-18. No se afirma todavía que Wikisource haya sido adquirido ni que esta arquitectura haya entrenado: eso requiere el artefacto final y los contadores de consumo.


## Corrección de comparación pareada y auditoría de tests

La ejecución de integración [50384326200](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50384326200), sobre el commit anterior `f553b058`, completó 3.078 tests de Folder 2 con 2 fallos:
1. La prueba de deduplicación IndicCorpV2/Tatoeba tenía un límite de documentos inválido para el preparador. La fixture fue corregida en commits posteriores `bc2c6f6d`, `e41c78e4` y `25ab6f11`; el estado de ese run no demuestra un fallo de la fixture corregida.
2. La comparación pareada rechazó el informe real del entrenador principal porque su estado `...plus-project-original-supplements` no estaba en la lista de estados admitidos por `compare-data30-neural-runs.mjs`. El comparador ya admitía el corpus original simple y el externo train-only, pero no los suplementos originales del propio proyecto.

Corrección:
- Commit `a9b39671e6f74ef23134e2a5e68662c41574ade7`: el comparador admite los estados con suplementos originales, y aplica la validación estricta de fuentes externas también cuando coexisten suplementos propios y datos externos.
- Commit `c29eaf06a59c4dbfdabbb0dc78680819179423d9`: añade pruebas para ambos estados, verificando que los suplementos propios no se confundan con fuentes externas y que el consumo externo siga reconciliándose.

No se marca el test suite como verde hasta que una ejecución sobre estos commits termine satisfactoriamente. Las ejecuciones PR antiguas siguen correspondiendo a commits anteriores y no validan estas correcciones.


## Repetición reproducible del entrenamiento con Tatoeba — run 144

Run [50382704040](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50382704040) terminó con éxito y publicó el artefacto `data30-neural-run-144` (11.580.320 bytes; SHA-256 `1a745fbff3847f8e42457630803636a12fe26f6f5e1f279eaa76128c9d5de674`). Su configuración efectiva coincide con run 142: semilla 20261218, 8 épocas, 12.000 muestras, mismo tokenizer y misma huella del test.

Comparé directamente ambos `report.json`:
- MLP y Transformer tienen idénticos contadores de muestras por fuente, pérdidas por época, métricas de validación y test, métricas de los 30 idiomas y métricas de las 97 variantes.
- Los tokenizers serializados son idénticos y la huella del test independiente coincide.
- Ambos modelos consumen 3.176 muestras Tatoeba y 600 IndicCorpV2 en el optimizador.

Esto confirma reproducibilidad exacta del experimento Tatoeba bajo la misma configuración y entradas. Los ZIP tienen hashes distintos porque los informes/checkpoints contienen metadatos de ejecución; los pesos, tokenizer y métricas comparadas coinciden. La repetición no demuestra mejora adicional ni comprensión narrativa.


### Recuperación real de checkpoints del entrenamiento nativo

Commit `812db4f5fcf4523e5a1efb8fdf2b712a52d259bf`:
- Antes de entrenar, el workflow intenta restaurar el artefacto de checkpoints de un intento anterior del mismo `run_id`; si es el primer intento y no existe artefacto, continúa desde cero.
- El entrenador ya guarda un checkpoint atómico por época para MLP y Transformer en el directorio privado de artefactos.
- El paso final sube esos checkpoints incluso si el entrenamiento falla después de guardar una época; `overwrite: true` permite reemplazar el artefacto al volver a ejecutar el mismo workflow.
- La restauración usa el mismo nombre de artefacto y el mismo identificador de ejecución; no descarga ni mezcla checkpoints de otros experimentos. Si la huella de datos/configuración cambia, el propio entrenador debe rechazar la reanudación incompatible.
- Se mantiene la retención de 14 días y el corpus fuente sigue fuera del artefacto.

Esto permite recuperar épocas completadas al volver a ejecutar un mismo workflow fallido; no equivale a una persistencia automática entre ejecuciones nuevas con distinto `run_id`.


La restauración de checkpoints también normaliza permisos POSIX antes de abrir el almacén: directorio `0700`, archivos JSON `0600`. Esto es necesario porque el empaquetado de artefactos puede normalizar los permisos; sin este paso, el almacén privado rechazaría los checkpoints restaurados. Commit `d36bd665b1134aecd9d311c1dba46b8bfd1b91b1`.

## Corrección de la prueba de deduplicación entre fuentes — 18/12/2026

La ejecución de integración [50386850170](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50386850170) completó las 3.078 pruebas de Folder 2 con un único fallo en la prueba de unión IndicCorpV2 + Tatoeba. La aserción esperaba dos documentos en el conjunto combinado, aunque el fixture IndicCorpV2 prepara 32 documentos únicos y Tatoeba aporta un documento distinto: el resultado correcto es 33. El rechazo del registro Tatoeba duplicado sí se produjo como se esperaba. Se corrige la aserción para verificar el total derivado `indic.documents.length + 1` y el desglose exacto por fuente, evitando un número fijo que ocultaría cambios futuros en el fixture. No se modifica el filtro de deduplicación ni el corpus de entrenamiento.
## Control automatizado de integridad textual Wikisource — 18/12/2026

Se añadió `data30-wikisource-text-screen-v1` en el intake nativo. Cada documento que supera los filtros de derechos, pin de página/revisión, licencia, hash y política declarada de calidad pasa además por un screening determinista antes de entrar al conjunto train-only:

- mínimo de 60 letras Unicode;
- rechazo de caracteres de reemplazo Unicode (U+FFFD);
- rechazo de caracteres de control no permitidos;
- para idiomas con escritura distintiva, comprobación de que al menos el 30% de las letras pertenece a la escritura esperada: chino Han, japonés Han/kana, coreano Hangul, cirílico para ruso/ucraniano, árabe para árabe/urdu/persa, devanagari para hindi, bengalí, griego, hebreo, tailandés y tamil.

El recibo informa documentos examinados, admitidos y rechazados por idioma, y motivos de rechazo. El workflow expone ese recibo en su resumen. La prueba cubre texto latino válido, texto latino etiquetado como árabe y presencia de U+FFFD.

**Límite explícito:** esto es un filtro automatizado de integridad y compatibilidad de escritura; no demuestra que una transcripción esté corregida, que el idioma sea correcto entre lenguas que comparten escritura, ni que exista revisión humana. Se conserva la etiqueta de calidad original `not-recorded` y el recibo usa `automated-screened-unproofread`; no se convierte en “proofread” ni en certificación lingüística. Los estados marcados explícitamente como `unproofread-transcription` siguen excluidos por defecto.

Cambios:
- `0a546954941326ebb53e81c1afd78de2ae971f56`: screening y recibo por idioma.
- `c177c5a88de6a149025b9ec84b1fa72b4375c705`: pruebas del screening.
- `3e8cd28974448e63dd2aa084147f31d895eb71e0`: publicación del recibo en el informe nativo.
## Corrección del límite externo por variante en el perfil nativo — 18/12/2026

La ejecución nativa [50386398268](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50386398268) completó la adquisición de Wikisource y la preparación del export oficial Tatoeba CC0, pero no llegó a iniciar los optimizadores. Falló al validar `perExternalLocaleSampleLimit`: el modelo heredaba `perLocaleSampleLimit=1600`, mientras que el contrato del motor limita esa cuota externa a 1.000. No hubo entrenamiento multifuente ni checkpoint generado en esa ejecución.

Corrección:
- Se añadió `DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT` al perfil nativo, con valor predeterminado 256 y validación de 1 a 1.000. El valor forma parte de la huella reproducible del perfil.
- El workflow de 48.000 muestras fija explícitamente la cuota externa en 512 por locale, separada del límite general de 1.600.
- Se amplió la prueba de integración del perfil para verificar que la cuota externa se resuelve y queda incluida en el fingerprint.
- El workflow nativo ahora también se activa cuando cambia su prueba de intake Wikisource.

Commits de la corrección: `6bce5fe599dea6ff348768c6023b2cf24e0be177`, `195e20821b3db050a7fdfd9fec6315f1a4d0723c`, `8da2609e8eee91761685d61c45dae86fa5e83465`.

El entrenamiento posterior debe demostrar en el recibo que MLP y Transformer consumieron muestras de cada fuente. La adquisición por sí sola no cuenta como entrenamiento.
## Entrenamiento ampliado 24.000 muestras — run 162 — 18/12/2026

El workflow principal terminó correctamente: [run 50386065608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50386065608), artefacto `data30-neural-run-162` (11.573.067 bytes). Se descargó e inspeccionó `report.json`. Configuración: 8 épocas, 24.000 muestras por arquitectura, 800 por idioma para cada arquitectura, 400 por locale de proyecto, cuota externa 512 por locale, vocabulario BPE 3.621, 512 merges, embedding 32, hidden 64, contexto 16, clipping Transformer 12,5; semillas MLP 20261218 y Transformer 20261219.

**Comparación controlada con run 144:** misma huella de partición de test `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`, mismos 582 documentos de test, 30 idiomas, 97 etiquetas exactas de variante y 4.216 ventanas de evaluación. Se comparan métricas sobre el mismo conjunto retenido:

| Arquitectura | BPC run 144 | BPC run 162 | Cambio BPC | Exactitud run 144 | Exactitud run 162 |
|---|---:|---:|---:|---:|---:|
| MLP | 3,542591 | 3,457254 | -2,41% | 3,9339% | 4,6791% |
| Transformer | 3,443561 | 3,238126 | -5,97% | 3,5551% | 6,1511% |

Perplejidad Transformer bajó de 199,6564 a 145,5639. BPC de validación: MLP 3,446908; Transformer 3,223425. Ambos completaron 8/8 épocas. La pérdida por época descendió en las dos arquitecturas.

**Consumo real del optimizador (idéntico para MLP y Transformer):** 24.000 muestras cada uno; `tatoeba-cc0`: 5.976; `ai4bharat-indiccorp-v2-5k`: 1.200; corpus original DATA-30: 8.928; suplemento DATA-105: 3.973; suplemento DATA-95: 3.923. Total de las dos fuentes externas: 7.176 (29,9%); fuentes originales del proyecto: 16.824 (70,1%). El informe concilia muestras por idioma y por fuente en los 30 idiomas.

**Cobertura y límites:** particiones train/validation/test conservan 30 idiomas y 97 etiquetas de variante; test continúa siendo 582 documentos y 4.216 ventanas. Los datos externos siguen siendo auxiliares train-only, licencia CC0-1.0, no se publican textos crudos, `humanGold=false` y `productionEligible=false`. Esta evaluación mide predicción de siguiente token en ventanas UTF-8; no prueba comprensión narrativa, razonamiento, traducción ni dominio de 97 dialectos.

**Debilidades que siguen abiertas en run 162:** en Transformer los BPC más altos siguen en checo (4,886), turco (4,819), polaco (4,552), sueco (4,376), indonesio (4,351), rumano (4,299), portugués (4,294) e italiano (4,193). Variantes más débiles incluyen `tr-TR` (5,110), `cs` (4,910), `cs-CZ` (4,863), `zh-CN` (4,752), `zh-Hans-CN` (4,730), `sv-FI` (4,701), `pl-PL` (4,641) e `id-ID` (4,634). La exactitud sigue siendo baja en algunas celdas; se debe priorizar adquisición y evaluación dirigida, no declarar cobertura competente solo porque hay etiquetas.

Artefacto: `data30-neural-run-162`; SHA-256 del ZIP se conserva en el entorno de análisis de esta ejecución. No se promueve automáticamente ningún checkpoint: run 162 es mejor en BPC y exactitud global sobre el test fijo, pero deben revisarse métricas por idioma/variante y los resultados del entrenamiento nativo Wikisource antes de decidir retención.
**Análisis de cambio por idioma/variante, run 162 frente a run 144 (BPC):** Transformer mejoró en 29/30 idiomas y 82/97 variantes; la única regresión agregada por idioma fue italiana (+0,4%). MLP mejoró en 23/30 idiomas y 60/97 variantes, pero empeoró en inglés (+11,5%), polaco (+5,2%), neerlandés (+3,8%), vietnamita (+3,0%), indonesio (+2,0%), portugués (+1,9%) y ucraniano (+1,3%). Por variante, el Transformer aún empeoró especialmente `nl` (+6,9%), `zh-Hans-CN` (+4,2%), `zh` (+3,7%), `cs` (+2,7%) e `id-ID` (+2,8%). Este desglose impide ocultar regresiones detrás del promedio global.

SHA-256 del ZIP de run 162 descargado: `53f398812f9489642de22b5e22855630d55157ed28f79264a5ec2b2c7de02506`.
**Brecha de cobertura de fuentes externas descubierta en run 162:** aunque el corpus propio y el test cubren 30 idiomas, los documentos externos disponibles cubren solo 22 idiomas base: `ar`, `bn`, `cs`, `da`, `de`, `en`, `es`, `fr`, `he`, `hi`, `it`, `ja`, `nl`, `no`, `pl`, `pt`, `ru`, `sv`, `ta`, `uk`, `ur`, `zh`. No hay documentos externos en `el`, `fa`, `id`, `ko`, `ro`, `th`, `tr`, `vi`; por tanto esos ocho idiomas reciben 0 muestras externas del optimizador en run 162. El aporte externo tampoco certifica ninguna de las 97 variantes regionales: Tatoeba/IndicCorp se mantienen etiquetados por idioma base, sin inventar locale. La próxima expansión debe priorizar fuentes autorizadas para esos ocho idiomas y variantes con evidencia regional real; no basta con que el muestreador complete 800 muestras usando el corpus propio.
Se endureció la prueba de configuración de la cuota externa: ahora verifica el default 256, que la variable de entorno `DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT=512` se lea efectivamente (sin ocultarla con un override de entrenamiento) y que se rechacen 1001 y valores fraccionarios. Commit `357ca0dee820ec5ed0e27c8c0f665a4e8bbf8cdb`.
El manifiesto Wikisource fijado contiene 50 páginas candidatas distribuidas en los 30 idiomas base; incluye al menos una página para cada uno de los ocho idiomas sin consumo externo en run 162 (`el`, `fa`, `id`, `ko`, `ro`, `th`, `tr`, `vi`). Esas páginas son candidatas con licencia de transcripción CC BY-SA 4.0 y revisión de derechos asistida por IA; no se cuentan como datos incorporados hasta que el intake las admita y el recibo del optimizador confirme muestras de esa fuente. En los idiomas con fuente externa pero poca contribución, run 162 consumió solo 16 muestras externas en `zh`, 49 en `ar`, 72 en `ja`, 79 en `cs` y 160 en `no`; son prioridades adicionales de adquisición.
## Incorporación de MOT v1.11 como cuarta fuente train-only — 18/12/2026

Se habilitó el intake de `multilingual-open-text-mot` v1.11 en el workflow nativo de 48.000 muestras, además de Wikisource, Tatoeba CC0 e IndicCorpV2. El registro de fuentes autoriza MOT de forma condicional: solo se admite después de comprobar en la ejecución los nueve hashes SHA-256 inmutables, estructura TAR segura, tipo de contenido `article`, código ISO-639-3 exacto, URL HTTPS, UTF-8, atribución y ausencia de duplicados/solapamientos con train y held-out. Se conserva licencia CC BY 4.0 y atribución completa de la colección; los textos permanecen privados y train-only.

El workflow limita la preparación determinista a un máximo de 128 documentos por idioma base en los nueve idiomas del release (`bn`, `el`, `fa`, `ko`, `pt`, `th`, `ur`, `vi`, `zh`). El entrenador exige al menos 32 documentos admitidos por idioma y consumo real de muestras MOT por MLP y Transformer en cada uno de esos nueve idiomas. El resumen CI también verifica `samplesByLanguageAndSource` para los nueve pares. No se infieren variantes regionales. Esto debe aumentar la adquisición externa en siete de los ocho idiomas que tenían cero muestras externas en run 162 (`el`, `fa`, `ko`, `th`, `vi`, y además `pt`/`zh` que ya tenían fuente débil); no resuelve por sí solo indonesio, rumano ni turco. `bn` y `ur` ya tenían IndicCorp.

El workflow ejecuta ahora las pruebas del auditor MOT y requiere las cuatro fuentes. Si MOT no supera sus controles o no llega al optimizador, el job falla en lugar de presentar adquisición parcial como éxito. El límite de 128 es un máximo de preparación, no una afirmación de que esos documentos hayan sido descargados/admitidos/entrenados: solo el recibo final y los contadores del optimizador lo demostrarán.

Commit de activación: `c69af0b3ee368fdf88ddf33df80f1eb628900e13`. El workflow incorpora además el test de auditoría MOT en sus rutas de activación.
Prueba de regresión adicional: `2/tests/train-data30-native-wikisource-subword.test.mjs` ahora lee el workflow real y exige que MOT esté habilitado, que el límite sea 128 documentos por idioma, que la fuente sea obligatoria y que la CI verifique consumo por cada uno de los nueve idiomas en `samplesByLanguageAndSource`. El workflow también se activa si cambia este test. Commit `0449f7239b35bb3c49e4fed385b980fcc3ec5acd`.
Se endureció la puerta de aceptación para cerrar los ocho idiomas que tenían cero muestras externas en run 162: además de los nueve idiomas MOT, MLP y Transformer deben mostrar consumo real de Wikisource para `id`, `ro` y `tr`. El manifiesto contiene candidatos fijados para los tres; si alguno no pasa el intake o no llega al optimizador, la ejecución falla en vez de contabilizar cobertura propia como adquisición externa. La prueba estática del workflow protege ambas listas de idiomas.
Para evitar que la ejecución antigua de Wikisource/Tatoeba/IndicCorp (iniciada antes del cambio de cuota MOT) bloquee indefinidamente la nueva adquisición, la concurrencia del workflow multifuente se separó a `data30-native-multisource-v2-${github.ref_name}`. Se amplió el timeout del job a 180 minutos para dar margen a los nueve archivos MOT fijados, sus verificaciones SHA-256, listado/extracción y entrenamiento. Esto permite que la ejecución nueva avance independientemente; no cancela ni invalida el resultado de la ejecución antigua. Commit `9d2574d82648149fee11d7f803e4418ba8e48864`.
### Corrección detectada por la CI nativa

La primera ejecución con MOT (`50391231673`) no llegó a adquirir datos: 107/108 pruebas pasaron y falló una expectativa antigua del perfil por no incluir el campo `perExternalLocaleSampleLimit=256` que ya existe en la configuración. Se actualizó la expectativa para reflejar el contrato real; no se relajó ninguna validación de adquisición, licencia ni consumo. La prueba se vuelve a ejecutar en la siguiente CI.

## MOT v1.11 acquisition observability — 2026-12-18

- Added private-safe stage telemetry to the MOT v1.11 acquisition audit: each pinned asset emits start/completion/failure events for download, tar listing, extraction, article-directory discovery and article validation. Download progress is emitted at approximately 64 MiB intervals with only asset name and byte counters.
- Telemetry deliberately excludes article text, titles, source URLs and document IDs. A unit test captures stderr and verifies event framing and absence of source text in the emitted records.
- The prior native run 50388989182 failed after its 50-page Wikisource and Tatoeba acquisition because it used the earlier invalid external-locale quota; it is not a training result. The subsequent active native run 50391348126 had passed the native intake safeguards but its acquisition/training step had not yet published logs or artifacts at the last check. Its source consumption and model metrics therefore remain unverified.
- The new observability changes are in commits d87e5dbdf464138b0b4439d1394a1de8bc0ad30a, c04162743f1d21bdbc9371455fcd03b653a06b07 and 795f59dafb135106659dddfe98f0c7efac8065f. They must pass the repository Actions suite before being treated as validated.

## Corrección del comparador de perfiles nativos — 18/12/2026

Al revisar el perfil que usa el entrenamiento multifuente MOT se detectó que el comparador de ejecuciones no reconocía `perExternalLocaleSampleLimit`, aunque el entrenador ya lo incluye en la huella del perfil. Esto podía rechazar un informe nativo válido o impedir comparar de forma coherente dos ejecuciones que difirieran precisamente en el límite externo por variante/locale. Se añadió el campo al esquema validado con rango entero 1–1000 y una prueba que modifica 256→512, recalcula la huella y exige que el comparador detecte que los perfiles ya no son equivalentes. No se modifican datos, entrenamiento ni criterios de calidad; se corrige la validación de comparabilidad.

Commits: `7b8d7bd3a82fc218b68458901c95c72eda2e81d0` (comparador) y `eef3b640cc03fd61f9fa214593c93586c2545d09` (prueba).

La prueba de límites también cubre el rechazo de una cuota externa de 1001 documentos/locale: el comparador exige un entero dentro del contrato 1–1000, igual que el perfil nativo. Commit de prueba: `bc1077f64b19b8a0b8aa8495ad098fafd9bae76d`.

## Recuperación de las colas CI bloqueadas — 18/12/2026

Se detectaron ejecuciones antiguas que seguían figurando `in_progress` sin actualizar sus pasos ni publicar logs; sus grupos de concurrencia impedían que las ejecuciones actuales arrancaran. Para no depender de que esas ejecuciones antiguas terminen, se versionaron los grupos de concurrencia sin cancelar trabajos: el workflow nativo multifuente pasó de `data30-native-multisource-v2` a `data30-native-multisource-v3`, y el entrenamiento estándar pasó a `data30-neural-training-v2`. No se cambiaron los presupuestos, los datos, los límites de calidad ni los criterios de aceptación.

Nuevas ejecuciones activas en la revisión correspondiente: nativa multifuente `50394231695` (adquisición y entrenamiento en curso, job `155479922109`) y entrenamiento estándar `50394247812` (entrenamiento neuronal en curso, job `155479979576`). En la primera, las pruebas de intake/seguridad finalizaron correctamente antes de iniciar adquisición; en la segunda, el entrenador real ya está ejecutándose. Aún no hay métricas ni consumo multifuente verificados. Las ejecuciones previas bloqueadas no se cuentan como resultados. Commits de configuración: `b297635c98b07e8e1a6a237f31d74aa73b84ad00` y `30d554c3ae707a787d02d0e437a1356a540a82e9`.
