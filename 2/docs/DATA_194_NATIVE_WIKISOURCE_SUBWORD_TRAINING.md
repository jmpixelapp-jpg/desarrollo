# DATA-194 — entrenamiento Wikisource con el optimizador neuronal nativo de DATA-30

**Estado:** ejecución nativa multifuente completada en el run `49953463261`; MLP BPE y Transformer BPE entrenados y evaluados, consumo Tatoeba/IndicCorpV2/Wikisource verificado y artefacto publicado. La selección sigue siendo experimental y no apta para producción; faltan mejorar calidad, profundidad por lengua/variante y resolver el bloqueo aislado de MOT.  
**Ámbito:** exclusivamente `2/`.  
**Fecha:** 2026-12-16.

## Problema corregido

El punto de entrada histórico `train-wikisource-native-multisource.mjs` admitía y preparaba registros Wikisource en Área 2, pero delegaba el entrenamiento en `train-neural-character-language-model.mjs`. Ese entrenador importa módulos compilados desde `3/dist`, por lo que no demostraba independencia del motor DATA-30.

## Nueva ruta

1. `run-wikisource-pinned-public-seed.mjs` obtiene solo páginas/revisiones fijadas en el manifiesto y genera corpus privado preparado.
2. `wikisource-native-training-intake.mjs` vuelve a validar edición, página, revisión, licencia de transcripción, evidencia de derechos, NFC, SHA-256, idioma/tag y duplicados.
3. El intake conserva en cada documento `sourceId`, `sourceVersion`, `sourceLicense`, `sourceRecordId` (edición/página/revisión) y `sourceSha256`.
4. `train-data30-native-wikisource-subword.mjs` mezcla esos documentos train-only con el feed CC0 fijado de IndicCorpV2 cuando esté disponible, Tatoeba CC0 preparado opcionalmente y el corpus propio de DATA-30. Tatoeba se vuelve a validar desde su JSONL privado: release/fecha, política de fuente, CC0, URL e ID de sentencia, hash SHA-256, texto, locale base y ausencia de audio/metadatos de hablantes. Si IndicCorpV2 falla, puede continuar con Wikisource o Tatoeba ya admitidos; no puede continuar si no queda ninguna fuente externa autorizada. Entrena el MLP BPE y el Transformer BPE implementados en Área 2, sin importar `3/dist`.
5. La ejecución exige que ambos optimizadores registren muestras de cada fuente externa que haya sido admitida (`ai4bharat-indiccorp-v2-5k`, `tatoeba-cc0`, `wikimedia-wikisource`) en `training.samplesBySource`; la mera preparación no satisface el gate.
6. La evaluación se mantiene exclusivamente en el split held-out del corpus propio. Ningún ejemplo externo entra en evaluación.
7. Los checkpoints e informes permanecen en un directorio privado fuera del repositorio. El informe marca explícitamente que no demuestra comprensión ni habilita producción.

## Ejecución

Desde `2/`:

```bash
npm run train:wikisource-native
```

Opcionales:
- `DATA30_WIKISOURCE_MANIFEST`: manifiesto exacto a adquirir.
- `DATA30_WIKISOURCE_PRIVATE_ROOT`: directorio privado para informes/checkpoints.
- `DATA30_TATOEBA_PREPARED`: ruta opcional al JSONL privado de Tatoeba ya descargado y preparado, por ejemplo `2/.private-training-corpus/tatoeba-cc0/2026-12-16/prepared-training.jsonl`. No se debe seleccionar un snapshot por aproximación ni moverlo a Git.

El corpus preparado permanece en `2/.private-training-corpus` según el contrato de adquisición existente; no debe versionarse ni publicarse. Para generar una nueva exportación oficial CC0, ejecutar `npm run download:tatoeba-cc0-training -- --dataset-version YYYY-MM-DD` desde `2/` y pasar después la ruta exacta mediante `DATA30_TATOEBA_PREPARED`. Tatoeba se etiqueta solo con tags base inferidos desde su código de idioma; no acredita variantes regionales.

## Alcance de CI y evidencia

El workflow existente llamado `DATA-30 autoregressive neural LM smoke training` no ejecuta este nuevo entrypoint: sus rutas y pasos entrenan el candidato de caracteres legacy con datos DATA-77 y dependencias de Área 3. Por tanto, su estado no se usa como evidencia de ejecución de Wikisource ni de consumo por los optimizadores BPE nativos. Las suites de integración que compilan y prueban Área 2 sí validan el código y sus regresiones, pero la aceptación de este flujo requiere además ejecutar `npm run train:wikisource-native` con el corpus privado preparado y conservar su recibo.

## Regresión de política de calidad (16-12-2026)

La suite de intake también comprueba que la configuración de estados de calidad falle de forma cerrada cuando contiene valores vacíos, duplicados o estados excluidos que no pertenecen a la lista permitida. Esto evita que una modificación accidental de la política convierta etiquetas desconocidas en admisiones silenciosas. La prueba está incluida en el descubrimiento automático de `2/scripts/run-project-tests.mjs`, que recoge los archivos `*.test.mjs` no retirados.

Commit de esta regresión: `54dcebde2ceec60712f87ba849982052dbaa5839`. La ejecución de CI correspondiente está en curso; el resultado de compilación de Área 2 no sustituye la suite completa ni una ejecución real del entrenador.

## Criterios de aceptación

- [ ] Suite de pruebas de intake y del límite del optimizador nativo.
- [ ] CI de Área 2 y pruebas de integración correctos.
- [ ] Ejecución real completada con fuentes y licencias registradas.
- [ ] Muestras Wikisource > 0 en recibos MLP y Transformer.
- [ ] Hashes, versiones, IDs de revisión y licencias trazables.
- [ ] Evaluación held-out sin datos externos.
- [ ] Checkpoints privados recuperables.
- [ ] Sin importaciones de Área 3 en la ruta de entrenamiento.

**Limitación conocida:** la revisión de derechos del manifiesto es asistida por IA y no constituye certificación legal ni revisión humana independiente. Los datos externos no se cuentan como escritos propios ni como cobertura gold de 30 idiomas/97 variantes.


## Cobertura real del manifiesto fijado (auditoría 16-12-2026)

El snapshot `2026-12-15-multilingual-wikisource-50-pages-39-works` contiene 50 páginas fijadas y 39 obras agrupadas en los 30 idiomas base. Esto **no** significa 30 idiomas equilibrados ni cobertura de 97 variantes:

- 20 de los 30 idiomas tienen menos de dos páginas fijadas.
- 22 de los 30 idiomas tienen menos de dos obras distintas.
- Bengalí concentra 12 páginas y 3 obras; es el máximo del snapshot.
- El manifiesto solo contiene tags base; la cobertura regional de 97 variantes no está medida ni acreditada.
- 49 registros no declaran `sourceTextQualityStatus`; uno está marcado `unproofread-transcription`. La ausencia del campo no se interpreta como texto revisado o probado.
- El intake y el recibo del entrenamiento conservan `textQualityStatusByAdmittedDocument`; los documentos sin clasificación aparecen como `not-recorded`, sin transformarlos en material verificado.
- Los registros marcados explícitamente como `unproofread-transcription` se excluyen por defecto del optimizador y quedan contados en `excludedByTextQualityStatus`. La exclusión puede cambiarse de forma explícita mediante `excludedTextQualityStatuses`; la falta de etiqueta no se interpreta como prueba de revisión.
- La admisión falla de forma cerrada ante cualquier nuevo estado de calidad no incluido en `allowedTextQualityStatuses`. El recibo registra tanto la lista permitida como la lista excluida, y una ampliación requiere clasificación explícita y pruebas.
- El informe de balance marca `trainingAuthorization: false` y `optimizerConsumption: not-measured`. La autorización efectiva y el consumo solo se demuestran en la ejecución y su recibo.

Se añade una prueba sobre el manifiesto real para fijar estos conteos y evitar que futuras actualizaciones presenten cobertura base como cobertura regional o entrenamiento consumido. La prueba no sustituye la validación textual ni una revisión humana de derechos.



## Integración Tatoeba CC0 en el optimizador nativo (16-12-2026)

- El entrenador admite ahora `DATA30_TATOEBA_PREPARED` y vuelve a validar el JSONL preparado con la política de Área 2 antes de construir el feed.
- Se rechazan versiones mezcladas, filas no CC0, URLs/IDs que no corresponden a la sentencia oficial, hashes alterados, tags regionales inferidos, registros con audio o metadatos de hablantes y duplicados/rechazos en la segunda validación.
- Los registros admitidos se convierten en documentos `train-only` con `sourceId: tatoeba-cc0`, versión, licencia, ID de registro y SHA-256. Se aceptan los formatos de fecha y timestamp que admite el importador oficial, con fecha real validada. El MLP y el Transformer deben demostrar consumo independiente de Tatoeba cuando la fuente se habilita.
- El informe registra conteos por idioma y tag base y declara cero variantes regionales explícitas. La evaluación sigue usando exclusivamente el split de prueba propio.
- Pruebas nuevas: `tests/tatoeba-native-subword-training-intake.test.mjs`; cubren admisión CC0, conciliación de idiomas base y rechazo de drift de procedencia/licencia/hash/variante.
- Esta conexión de código y sus pruebas no demuestran que el archivo privado exista ni que el optimizador ya haya consumido Tatoeba. El cierre exige ejecutar el entrypoint con un snapshot real y revisar ambos contadores `samplesBySource.tatoeba-cc0` en el recibo privado.


## Estado de CI verificado para el head `c65250978c18a5e93eabacb2b47010b5869e667c` (16-12-2026)

- `Cross-area contract integration` run `49814518808`: **success**. Incluyó build independiente de Área 2, suite de Área 2 y pruebas reales de integración entre áreas.
- `Area 2-3 narrative integration` run `49814518731`: **success**. Incluyó build/suite de Área 2 y validación de productores/consumidores.
- `COMPRENSIÓN-30 neural multitask training — DATA-77 baseline` run `49814519152`: **success**, pero corresponde al baseline DATA-77, no al trainer BPE nativo de DATA-30.
- `DATA-30 autoregressive neural LM smoke training` run `49814518990`: seguía **in_progress** al consultar; su job declara explícitamente entrenamiento DATA-77-only. No se usa como evidencia de consumo del BPE nativo.
- Las auditorías LitBank y StorySparkQA terminaron `skipped`; no se cuentan como validaciones de esas fuentes.

La CI confirma que las pruebas de Área 2 y las integraciones de la rama pasan en este head. **No confirma todavía una ejecución real del entrypoint BPE con Tatoeba/Wikisource ni la persistencia de checkpoints**. El cierre de esa brecha sigue dependiendo de un feed privado preparado y de los recibos MLP/Transformer.


## Ejecución de integración nativa en CI (16-12-2026)

Se añadió `tests/native-data30-tatoeba-bpe-training.integration.test.mjs`, que invoca la función real `runData30NativeWikisourceTraining` con un feed Tatoeba CC0 determinista de 192 sentencias (48 por idioma: inglés, mandarín, bengalí y tamil). La prueba desactiva explícitamente la red para IndicCorpV2, escribe los artefactos en un directorio temporal privado y elimina ese directorio al terminar. Verifica que MLP y Transformer consuman muestras `tatoeba-cc0`, que el recibo se persista, y que la evaluación held-out siga usando exclusivamente el split propio de 30 idiomas/97 tags.

Para permitir esta prueba hermética, el entrypoint exportado acepta ahora una dependencia opcional `indicCorpFetchImpl`; el ejecutable normal mantiene `fetch` por defecto y no cambia su política de adquisición. Esta prueba valida el cableado real del optimizador con fixture, **no sustituye** una ejecución con exportación Tatoeba real ni demuestra cobertura de 97 variantes por la fuente externa.


## Consumo por idioma/variante y fuente

El recibo `optimizerConsumption.mlp.samplesByLocaleAndSource` y su equivalente Transformer exponen el número de muestras realmente seleccionadas por el optimizador para cada clave `idioma/variante|fuente`. Esto permite distinguir que una fuente haya sido consumida en conjunto de que haya aportado muestras a un idioma concreto. La prueba hermética de Tatoeba exige que ambos optimizadores consuman muestras de cada uno de los cuatro idiomas del fixture (inglés, mandarín, bengalí y tamil). Estos contadores son muestras de entrenamiento, no documentos ni pruebas de cobertura de variantes regionales.


## Prueba de consumo simultáneo multifuente (16-12-2026)

Se amplió la integración hermética del entrenador para invocar el mismo runner BPE nativo con dos feeds externos preparados a la vez: Tatoeba CC0 (192 filas deterministas en inglés, mandarín, bengalí y tamil) y un registro Wikisource de fixture con pin, revisión, licencia de transcripción, derechos, NFC y SHA-256 verificados por el intake. IndicCorpV2 se desactiva de forma explícita en esta prueba para comprobar la ruta de continuidad con dos fuentes alternativas.

La prueba exige, por separado en MLP y Transformer:
- consumo no nulo de tatoeba-cc0 y wikimedia-wikisource;
- muestras de Tatoeba en los cuatro idiomas del fixture;
- muestras Wikisource en cs/cs;
- evaluación held-out exclusivamente con documentos propios y cobertura estructural de 30 idiomas/97 tags;
- recibo persistido y ausencia de afirmaciones de comprensión o preparación para producción.

Esta prueba es determinista y no descarga textos externos; el registro Wikisource es un fixture de integración, no una nueva adquisición. **No reemplaza** la ejecución con el manifiesto público pinneado ni demuestra consumo de un snapshot real de Tatoeba/Wikisource. La evidencia de entrenamiento real debe proceder de un recibo privado de la ejecución oficial.


## Revalidación de CI en head 3a121ee (16-12-2026)

La PR #904 fue revalidada después de incorporar la prueba hermética de consumo simultáneo Tatoeba + Wikisource:

- [Area 2-3 narrative integration, run 49829266891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49829266891): **success**. Build independiente de Área 2, auditoría de unión externa para 30 idiomas, preparación/auditoría de intake, auditoría de calidad del corpus propio, suite completa de Área 2, QA de 30 idiomas/97 tags, suite de Área 3 e integración real Área 2→3.
- [Cross-area contract integration, run 49829266829](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49829266829): **success**. Builds independientes de Áreas 1/2/3, auditoría de paquetes propios de 30 idiomas, suites unitarias de las tres áreas y pruebas reales de contratos entre áreas.
- [DATA-30 autoregressive neural LM smoke training, run 49829267033](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49829267033): **in_progress** al momento de esta actualización. Aunque el nombre menciona DATA-30, este workflow no se considera evidencia de ejecución del entrypoint BPE nativo descrito aquí.

Los dos primeros workflows concluyeron con todos sus pasos obligatorios en éxito. La prueba de dos fuentes es un fixture de integración y solo valida que los optimizadores consumen ambas fuentes cuando se les entregan; no es una adquisición pública. La aceptación de DATA-194 sigue bloqueada hasta ejecutar `npm run train:wikisource-native` con el manifiesto público y un corpus externo real, comprobar los contadores `samplesBySource` de MLP y Transformer, y conservar el informe/checkpoints privados fuera del repositorio.

## Reanudación segura por checkpoint de época (16-12-2026)

El entrenador nativo guarda ahora checkpoints privados al finalizar cada época para MLP y Transformer. Antes de iniciar cada optimizador carga su checkpoint compatible; el motor comprueba el fingerprint del conjunto de entrenamiento, la configuración y el tokenizador antes de reanudar. Los checkpoints se escriben de forma atómica y con SHA-256 mediante `neural-training-checkpoint-store.mjs`. Si una ejecución se interrumpe, repetir el mismo comando con los mismos datos y parámetros continúa desde la siguiente época, en vez de descartar las épocas ya completadas. Si cambian los datos/configuración, la validación del fingerprint impide reutilizar un estado incompatible.

El runner acepta ahora un callback de observación que se ejecuta después de persistir el estado privado; expone solo tipo de optimizador, época siguiente y fingerprint, nunca pesos ni texto del corpus. La prueba `native-data30-tatoeba-bpe-training.integration.test.mjs` simula una interrupción después de la primera época del Transformer, confirma que el MLP ya había terminado sus dos épocas, relanza el mismo entrenamiento y exige que el MLP reanude en la época 2 (sin repetir) y el Transformer en la época 1. También comprueba que ambos terminan con dos épocas y fingerprints válidos.

La entrada de producción `train:wikisource-native` descubre automáticamente un feed Tatoeba preparado únicamente cuando su carpeta corresponde a la fecha UTC actual, bajo el almacén privado de Área 2. Un snapshot de otro día no se trata silenciosamente como adquisición fresca; puede pasarse una ruta explícita mediante `DATA30_TATOEBA_PREPARED`. La prueba `native-wikisource-tatoeba-discovery.test.mjs` cubre feed ausente, rechazo de snapshot antiguo y descubrimiento del feed del día.

Wikisource dejó de ser un bloqueo obligatorio: si el manifiesto, la descarga pública o la admisión de sus textos no están disponibles, la entrada registra la advertencia y continúa con Tatoeba CC0 y/o IndicCorpV2 cuando estén admitidos. Si no queda ninguna fuente externa válida, el entrenador falla explícitamente; no simula entrenamiento. La carpeta de artefactos/checkpoints ya no usa el PID del proceso: queda estable por versiones de Wikisource/Tatoeba, permitiendo recuperar una ejecución reiniciada. Se puede cambiar explícitamente con `DATA30_NATIVE_ARTIFACT_DIRECTORY`.

Estas pruebas herméticas verifican recuperación y cableado con fixtures CC0; no equivalen a una adquisición pública ni a un entrenamiento completo con Wikisource real. La ejecución real todavía debe conservar un recibo privado con consumo de fuente de MLP y Transformer.

Cambios de recuperación e integración: commits `fdd0124`, `e2af95f`, `c917e50`, `5a32597`, `0bf99fa`, `f69a6a3`, `a82a531`, `37a783b`, `f86be53`, `c066063`, `bcd45a5` y `6d8c053`.

## Seguimiento operativo verificado — 17-12-2026

Consulta directa de GitHub Actions sobre los runs activos de la tanda:

- Run `49948660272`, **DATA-30 fresh Tatoeba CC0 neural training**: el job verificó la política y las pruebas de importación; descargó y preparó el export oficial Tatoeba CC0. La adquisición Wikisource de revisiones fijadas estaba en ejecución. Los pasos de conversión, entrenamiento MLP/Transformer, comprobación de consumo, publicación de recibos y limpieza todavía no habían comenzado al consultar.
- Run `49950090795`, **DATA-30 autoregressive neural LM smoke training**: el job estaba entrenando candidatos con DATA-77-only. No es evidencia del entrenamiento BPE nativo ni de consumo de Tatoeba/Wikisource.
- Run `49950228406`, **Area 2-3 narrative integration**: build independiente de Área 2 y Área 3, auditoría de unión externa para 30 idiomas, preparación/auditoría del intake y auditoría de calidad del corpus propio completados; la suite de Área 2 seguía en ejecución. Las suites posteriores y la integración real aún no habían empezado.
- El run `49950228407` no tenía jobs visibles al consultar; no se considera validación.

**Decisión operativa:** no iniciar otra ejecución redundante ni modificar el manifiesto mientras la adquisición fijada está activa. La adquisición usa una secuencia deliberada por página, valida primero metadatos y revisión exacta y solo después descarga HTML; conserva pausas y reintentos con `Retry-After` para evitar sobrecargar Wikisource. No se reduce esa protección solo para aparentar velocidad.

**Criterio de aceptación pendiente:** el run de adquisición debe completar y el paso de entrenamiento debe producir recibos MLP y Transformer con `samplesBySource.tatoeba-cc0 > 0` y `samplesBySource.wikimedia-wikisource > 0`, más consumo por idioma. Hasta entonces, Tatoeba es descargado/preparado y Wikisource está en adquisición; ninguno se cuenta como entrenamiento efectivo. Los checkpoints y textos siguen siendo privados. La mejora de bits por byte debe medirse contra el mismo fingerprint held-out, no contra una partición distinta.

## Auditoría de ejecución CI y separación de motores (17-12-2026)

La ejecución GitHub Actions `49950124451` (`area2-external-corpus-intake.yml`, commit `d48f0f2da42c36139f825fc726b2090876d25f65`) se observó en estado `in_progress`. La descarga/preparación Tatoeba CC0 terminó correctamente; la adquisición de Wikisource permanecía activa y los pasos posteriores de entrenamiento, evaluación y publicación todavía estaban pendientes en la última consulta. No se debe contabilizar esta ejecución como consumo completado.

Además, la inspección del workflow confirma que su paso de entrenamiento invoca `2/scripts/train-neural-character-language-model.mjs`, instala y compila Área 3, y no llama a `npm run train:wikisource-native` ni a `2/scripts/train-data30-native-wikisource-subword.mjs`. Por tanto, aunque esa ejecución llegue a completar su propio contrato de entrenamiento, no constituye evidencia de entrenamiento del motor nativo BPE de DATA-30 ni de independencia respecto a Área 3.

La ejecución `49950090795` terminó correctamente, pero es un smoke test DATA-77 del modelo autoregresivo de caracteres, no una ejecución del entrenador BPE nativo. Su informe experimental registró 15.129 documentos de entrenamiento, 191 de calibración, 5.000 muestras held-out, bits por byte 3,0085, perplejidad 32,0957 y exactitud de siguiente carácter 0,1982; la producción quedó explícitamente deshabilitada. Estos valores no deben mezclarse con métricas del entrenador nativo.

**Bloqueo de aceptación vigente:** falta una ejecución reproducible del entrypoint `npm run train:wikisource-native` (o una automatización equivalente) que produzca el informe `report.json`, recibos MLP y Transformer con consumo externo real, checkpoints privados y evaluación held-out propia sobre los 30 idiomas/97 variantes. La preparación de corpus, el smoke test de caracteres y la integración de áreas no sustituyen ese recibo.

## Modo estricto de admisión Wikisource (17-12-2026)

Se añadió un modo de ejecución que impide que un run etiquetado como entrenamiento Wikisource continúe silenciosamente con otras fuentes si Wikisource no produjo documentos autorizados:

- Comando tolerante (conserva el fallback multi-fuente): `npm run train:wikisource-native`.
- Comando estricto: `npm run train:wikisource-native:strict`.
- El modo estricto exige al menos un documento Wikisource admitido para la partición `train` antes de iniciar los optimizadores MLP/Transformer. Si el manifiesto, la adquisición o la admisión fallan, termina con error y no presenta el fallback como entrenamiento Wikisource.
- La prueba de regresión comprueba el guard y ambos comandos. La ejecución CI de esa prueba debe pasar antes de considerar validado el cambio.

Este guard no demuestra por sí mismo que Wikisource se haya consumido; esa evidencia sigue siendo el informe del entrenador con `samplesBySource.wikimedia-wikisource > 0` para ambos optimizadores, junto con los recibos de cobertura y evaluación held-out.


## Corrección de normalización de revisión de derechos (17-12-2026)

La ejecución pública `49950124451` completó la adquisición fijada de Wikisource, pero falló antes del entrenamiento al convertir el corpus: el intake comparaba byte a byte la revisión de derechos ya normalizada por el preparador con la revisión original del manifiesto. Ambas representaban la misma evidencia, pero la forma normalizada añade campos explícitos de aseguramiento y normaliza espacios/valores.

Se corrigió `wikisource-native-training-intake.mjs` para normalizar la revisión esperada con el mismo validador de derechos usado por el preparador y comparar entonces la estructura completa. La prueba `wikisource-native-training-intake.test.mjs` ahora construye el registro de fixture con esa misma representación normalizada y mantiene las pruebas de rechazo de alteraciones.

Commits: `9145321f8a3744a88f9a84da0a5d953c2a983cd3` (corrección) y `9359aef7f8aa6d69233102972109909d70f68983` (regresión). La ejecución `49950124451` fallida corresponde al código anterior y no se cuenta como entrenamiento. La corrección queda pendiente de CI y de repetir la adquisición/validación con el nuevo head; solo después se podrá comprobar consumo MLP/Transformer y métricas held-out.

## Ejecución BPE multifuente en runner integrado — run 49953463261 (17-12-2026)

Se descargó y revisó el artefacto publicado por [run 49953463261](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49953463261), ejecutado sobre el commit `bcafbcc58e266f96f458d150c196c5338ebd1d1e`. El job terminó en `success`; adquisición Tatoeba CC0, adquisición Wikisource fijada, conversión, entrenamiento, verificación y publicación finalizaron correctamente. **Clasificación precisa:** este job invocó `2/scripts/train-neural-character-language-model.mjs`; ese proceso ejecuta optimizadores BPE MLP y Transformer reales, pero también importa `../../3/dist/index.js` y utilidades de Área 3. Por eso sus pesos, consumo de muestras y métricas BPE son evidencia válida del entrenamiento BPE dentro de la ruta integrada, pero **no** prueban que el entrypoint standalone `npm run train:wikisource-native` se haya ejecutado independientemente de Área 3.

**Artefacto:** `data30-tatoeba-cc0-neural-2026-12-16`, 3.888.940 bytes, SHA-256 `257e3679e7ca4a6702fb321cf6e77f00c84000ed94089d1a66ea44358540ca3a`. Contiene tokenizer BPE, pesos MLP, pesos Transformer, candidato BPE seleccionado y el informe agregado. No contiene textos fuente privados.

### Ingesta y cobertura

- Feed agregado: 102.148 documentos y 14.094.657 puntos de código Unicode; presencia de las 30 lenguas base y los 97 tags exactos del catálogo.
- Tatoeba CC0: 86.970 documentos preparados, 20 lenguas, versión `2026-12-16`.
- IndicCorpV2 CC0: 13.607 documentos preparados en bn, hi, ta y ur.
- Wikisource: 50 preparados, 49 admitidos en train-only, distribuidos en las 30 lenguas base; solo tags base, no variantes regionales. Un registro `unproofread-transcription` fue excluido. Los 49 registros admitidos conservan estado de calidad `not-recorded`; no se deben presentar como transcripciones revisadas.
- Tokenizer: 3.125 documentos y 97 pares idioma/tag; no faltaron tags objetivo en el inventario del tokenizer.

### Consumo real de los optimizadores BPE

MLP y Transformer seleccionaron el mismo presupuesto de 48.000 muestras, con 1.600 por cada lengua base, 5.671 documentos de entrenamiento y tres épocas completadas. En **cada optimizador** el recibo registra:

| Fuente | Muestras consumidas |
|---|---:|
| Tatoeba CC0 | 10.362 |
| Wikisource | 2.634 |
| IndicCorpV2 | 2.043 |
| Total fuentes externas | 15.039 |
| Corpus original del proyecto | 32.961 |
| Total | 48.000 |

La pérdida de entrenamiento por época fue MLP: 6,6368 → 5,9384 → 5,3977; Transformer: 6,6742 → 6,3773 → 6,3520. Los checkpoints por época se activaron y ambos recibos incluyen fingerprints distintos.

### Evaluación held-out BPE

El informe contiene evaluación sobre 4.562 muestras held-out propias, sin ejemplos externos; los 97 grupos de variante tienen 64 muestras cada uno. Resultados globales:

| Métrica | BPE-MLP | BPE Transformer |
|---|---:|---:|
| Cross-entropy | 5,1151 | 6,2991 |
| Perplejidad | 166,51 | 544,07 |
| Exactitud de siguiente token | 6,23% | 4,23% |
| Bits por byte | 3,6106 | 4,4464 |
| Épocas | 3 | 3 |

La selección de candidato usa calibración, no el test held-out. El BPE-MLP fue seleccionado como candidato experimental. El Transformer fue rechazado por su criterio de robustez: regresión en las 97 variantes frente al MLP durante calibración y peor pérdida en el peor decil (9,1936 frente a 7,8611). El MLP tampoco es apto para producción: la exactitud de siguiente token y la perplejidad muestran que la capacidad generativa sigue siendo muy limitada. Los checks de generación solo verifican que el decodificador emita tokens, no calidad lingüística ni comprensión.

### Fuente opcional MOT: bloqueo aislado

El diagnóstico del mismo run indica que MOT v1.11 fue omitido por el gate opcional: `unsafe-archive-or-layout`, etapa `article-validation`, asset `tha_voathai.tgz`. No se admitieron ni consumieron muestras MOT. El flujo continuó con las otras tres fuentes externas autorizadas. No se relaja la validación de archivos ni de artículos para forzar la admisión; hace falta aislar el layout real de ese asset y añadir una prueba de regresión antes de reintentar.

### Alcance y decisión

Esta ejecución demuestra consumo real de Tatoeba, IndicCorpV2 y Wikisource por ambos optimizadores BPE en la ruta integrada y la existencia de checkpoints/artefactos. No demuestra todavía la ejecución independiente del entrenador standalone de Área 2. Tampoco demuestra comprensión semántica, traducción, razonamiento, calidad de generación útil ni dominio homogéneo de 30 lenguas/97 variantes. La presencia agregada de 30/30 y 97/97 no equivale a que cada fuente externa cubra todo el catálogo. `humanGold=false`, `comprehensionProven=false` y `productionEligible=false` se mantienen.

**Pendientes técnicos prioritarios:** ampliar fuentes externas con cobertura efectiva para las lenguas que no reciben Tatoeba/IndicCorp; aumentar diversidad y profundidad de Wikisource sin degradar los gates de derechos/calidad; corregir y probar el parser/layout MOT; y mejorar arquitectura, contexto y entrenamiento iterativo usando evaluación held-out como criterio de avance, no solo pérdida de entrenamiento.

El artefacto caduca el 16-01-2027. Debe descargarse y preservarse si se necesita retención a largo plazo; no se incorporan pesos ni corpus privado al repositorio.


## Desglose held-out simétrico para ambos candidatos (17-12-2026)

El recibo de evaluación nativo ahora conserva métricas held-out por cada idioma base y cada tag exacto para **MLP BPE y Transformer BPE**, además de sus métricas agregadas. Antes, el informe detallaba los 30 idiomas y 97 variantes únicamente para el Transformer, aunque el MLP fuera el candidato experimental seleccionado; esa asimetría impedía comparar ambos modelos locale por locale.

- `heldOutEvaluation.mlpByLanguage`: 30 grupos del split propio reservado.
- `heldOutEvaluation.mlpByVariant`: 97 grupos del split propio reservado.
- `heldOutEvaluation.transformerByLanguage`: 30 grupos, mismo split y límites de muestreo.
- `heldOutEvaluation.transformerByVariant`: 97 grupos, mismo split y límites de muestreo.
- La ejecución falla de forma cerrada si cualquiera de los cuatro mapas no cubre exactamente 30/97 grupos.
- No se mezclan documentos externos en evaluación y no se altera el fingerprint del conjunto held-out.
- La salida de consola informa por separado los grupos evaluados de cada arquitectura.

Esta modificación mejora la observabilidad comparativa; **no cambia pesos, hiperparámetros, entrenamiento ni la calidad real del modelo**, y no convierte los candidatos experimentales en modelos aptos para producción o comprensión demostrada.
## Comparación automática MLP/Transformer por idioma y variante (17-12-2026)

El recibo nativo incorpora `heldOutEvaluation.candidateComparison`, calculado sobre los mismos grupos held-out del corpus propio:

- `byLanguage`: compara MLP y Transformer en cada uno de los 30 idiomas.
- `byVariant`: compara ambos candidatos en cada uno de los 97 tags regionales.
- Por grupo registra muestras idénticas, cross-entropy de cada modelo, diferencia MLP menos Transformer y ganador por menor cross-entropy.
- El resumen cuenta victorias, derrotas y empates, y calcula la diferencia media de cross-entropy.
- La comparación falla si faltan grupos, los conjuntos de claves difieren, las muestras no coinciden o las métricas no son finitas.

El ganador se define solo por cross-entropy held-out de ese grupo; no representa comprensión lingüística, calidad de generación ni aptitud de producción. La selección de checkpoint continúa separada y basada en calibración, sin usar el held-out para ajustar el modelo.

## Perfil reproducible del entrenamiento BPE nativo (17-12-2026)

Se incorporó configuración segura por variables de entorno al entrypoint `npm run train:wikisource-native`. Los valores por defecto se mantienen deliberadamente conservadores; un perfil mayor debe ejecutarse y compararse antes de convertirse en estándar.

| Variable | Valor predeterminado | Rango admitido |
|---|---:|---:|
| `DATA30_NATIVE_EMBEDDING_SIZE` | 8 | 4–32 |
| `DATA30_NATIVE_HIDDEN_SIZE` | 16 | 8–64 |
| `DATA30_NATIVE_CONTEXT_LENGTH` | 4 | 2–8 |
| `DATA30_NATIVE_EPOCHS` | 2 | 1–100 |
| `DATA30_NATIVE_MAX_SAMPLES` | 2.400 | 100–250.000 |
| `DATA30_NATIVE_PER_DOCUMENT_LIMIT` | 20 | 1–100.000 |
| `DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT` | 48 | 1–100.000 |
| `DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT` | 120 | 1–100.000 |
| `DATA30_NATIVE_MLP_LEARNING_RATE` | 0,025 | 0,000001–0,1 |
| `DATA30_NATIVE_TRANSFORMER_LEARNING_RATE` | 0,015 | 0,000001–0,1 |
| `DATA30_NATIVE_EXPERIMENT_ID` | `default` | 1–48 caracteres seguros |

Ejemplo de un experimento de mayor presupuesto, no de una configuración declarada ganadora:

```bash
DATA30_NATIVE_MAX_SAMPLES=48000 \
DATA30_NATIVE_EPOCHS=3 \
DATA30_NATIVE_CONTEXT_LENGTH=4 \
DATA30_NATIVE_PER_DOCUMENT_LIMIT=64 \
DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT=1600 \
DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT=1600 \
DATA30_NATIVE_EXPERIMENT_ID=balanced-48k-reproduction \
npm run train:wikisource-native
```

Para una ablación de contexto, repetir con un ID distinto, por ejemplo `balanced-48k-context8`, manteniendo los demás valores idénticos. No comparar resultados si cambian simultáneamente datos, fingerprint held-out, tokenizador, presupuesto o semilla.

El entrenador valida los límites antes de usar los parámetros, persiste el perfil efectivo y su SHA-256 en `report.json`, y el wrapper añade los primeros 12 caracteres de esa huella al directorio privado de artefactos/checkpoints. Así, repetir el mismo perfil puede reanudar sus checkpoints y una configuración distinta no reutiliza accidentalmente el mismo almacén. Una ruta manual `DATA30_NATIVE_ARTIFACT_DIRECTORY` sigue siendo responsabilidad del operador: debe ser exclusiva para ese perfil.

La configuración nueva no modifica los valores por defecto ni la calidad del modelo por sí sola. La aceptación del perfil de 48.000 muestras o de contexto 8 requiere ejecución real, recibos de consumo MLP/Transformer y comparación contra el mismo holdout de 30 idiomas/97 variantes. Ningún resultado se etiqueta como comprensión o producción por el mero hecho de completar el entrenamiento.


## Auditoría de dependencia del run BPE y estado del entrypoint standalone (17-12-2026)

Se volvió a inspeccionar el workflow y el código fuente del run 49953463261 para separar evidencia de entrenamiento de evidencia de independencia arquitectónica:

- El workflow .github/workflows/area2-external-corpus-intake.yml ejecuta node 2/scripts/train-neural-character-language-model.mjs.
- Ese archivo contiene llamadas reales a trainNeuralSubwordLanguageModel y trainNeuralSubwordTransformer, con maxSamples de 48.000, configuredBpeEpochs, límites por locale/idioma de 1.600 y evaluación BPE por 30 idiomas/97 tags.
- El mismo proceso importa módulos compilados desde 3/dist y almacenamiento narrativo de 3/scripts. En consecuencia, no es una prueba de ejecución independiente del motor nativo standalone de Área 2.
- El entrypoint separado npm run train:wikisource-native llama a train-data30-native-wikisource-subword.mjs y esa ruta no importa 3/dist. En la consulta de este corte no se encontró un run de GitHub Actions que ejecutara directamente ese entrypoint con fuentes públicas reales.

Los resultados de 48.000 muestras y las métricas de la sección anterior permanecen como evidencia del modelo BPE entrenado en el runner integrado. No se deben reutilizar como baseline de una comparación standalone hasta disponer de un informe report.json emitido por el entrypoint nativo. La nueva configuración reproducible documentada debajo habilita ese experimento sin alterar los valores predeterminados; no equivale a haberlo ejecutado.


## Fuente adicional MOT v1.11 en BPE nativo (17-12-2026)

Se añadió una ruta de entrenamiento opt-in para MOT v1.11 (CC BY 4.0), disponible mediante:

```bash
npm --prefix 2 run train:wikisource-native:mot
```

El entrenador vuelve a validar los nueve assets y sus SHA-256, la release v1.11, licencia, atribución, URL HTTPS, metadata de autoría, ID de registro, texto NFC y hash. La admisión compara hashes NFC con el corpus propio train, suplementos, IndicCorpV2, Tatoeba, Wikisource y el holdout propio. Los duplicados de train se excluyen; el solapamiento con held-out se excluye y cuenta. Se exige un mínimo de 32 textos únicos por cada uno de los nueve idiomas MOT después de estos filtros. MOT solo representa tags base; no demuestra variantes regionales.

La recuperación de esta fuente es acotada: solo timeouts, errores transitorios de conexión y HTTP 408/425/429/5xx permiten continuar sin MOT cuando el resto del feed autorizado ya existe. Errores 4xx no transitorios, de hash, release, licencia, atribución, archivo, idioma, URL, texto o volumen son fatales. Una infracción de integridad/derechos no se disfraza como simple advertencia.

Cuando MOT es admitido, el wrapper separa el directorio privado por perfil y añade el sufijo `mot-v111`; el entrenador utiliza IDs distintos para los checkpoints MLP y Transformer y el tokenizer, evitando reanudar o sobrescribir el candidato sin MOT. El informe conserva adquisición, admisión, cuarentena, solapamientos y consumo real por optimizador y por idioma.

La prueba de integración MOT usa un fixture sintético hermético con el mismo validador y ambos optimizadores; prueba el cableado y la separación del held-out, pero no equivale a una descarga pública. MOT no se contabiliza como aprendido hasta ejecutar el comando contra los nueve assets oficiales y obtener los recibos de consumo MLP/Transformer. No se afirma comprensión ni calidad de producción.


El comando específico `train:wikisource-native:mot` resuelve, antes de calcular la huella del perfil y de iniciar adquisiciones, un presupuesto predeterminado de 48.000 muestras, 3 épocas, 64 muestras máximas por documento y límites de 1.600 por locale/idioma. Los valores de entorno definidos explícitamente tienen prioridad. El perfil base `train:wikisource-native` mantiene sus valores conservadores. El fingerprint y directorio de checkpoints corresponden siempre a los valores efectivos, no al nombre del comando.


## DATA-197 — cuarentena de UTF-16 mal formado antes del entrenamiento BPE (17-12-2026)

La tanda BPE multifuente incorpora una validación de Unicode escalar antes de ajustar el tokenizador y antes de entregar documentos a MLP/Transformer. Un registro con surrogate UTF-16 aislado no puede representarse fielmente mediante UTF-8; el filtro lo aparta únicamente del feed BPE, conserva el corpus original intacto y publica solo conteos agregados por idioma, variante y fuente. No publica texto ni IDs.

- Implementación: `scripts/multilingual-subword-tokenizer.mjs` (`isWellFormedUnicodeText`, `filterWellFormedUnicodeDocuments`).
- Integración: `scripts/train-neural-character-language-model.mjs` aplica el filtro tanto al muestreo del tokenizador como al feed de optimización BPE.
- Seguridad de cobertura: después del filtro siguen vigentes las comprobaciones de presencia de los 30 idiomas y 97 variantes; si falta un tag, la ejecución falla y no certifica cobertura.
- Regresión: `tests/multilingual-subword-tokenizer.test.mjs` cubre surrogate alto/ bajo aislado, pares suplementarios válidos y contabilidad agregada.
- Propuesta: [PR #938](https://github.com/jmpixelapp-jpg/desarrollo/pull/938).

**Validación pendiente:** el workflow DATA-30 #50099629469 fue iniciado sobre el commit intermedio `2b583700` mientras se terminaba de ajustar el fixture unitario; no es la validación del HEAD final de la PR. Se requiere CI verde sobre el HEAD final y un nuevo recibo de entrenamiento BPE multifuente que confirme consumo real, muestras por fuente/idioma y evaluación held-out. Esta corrección es una defensa de integridad plausible frente al fallo de reconstrucción UTF-8 observado; todavía no se atribuye causalidad definitiva al registro fallido ni se declara resuelto el entrenamiento.


## DATA-199 — cuarentena Unicode aplicada a todos los optimizadores (17-12-2026)

La comprobación de secuencias UTF-16 mal formadas ahora alimenta una única lista de entrenamiento válida (`neuralTrainingDocuments`) usada por el modelo autoregresivo de caracteres, el BPE-MLP y el BPE-Transformer. Antes de este ajuste, el filtro protegía el tokenizador y el feed BPE, pero el candidato autoregresivo principal todavía recibía `trainingDocuments` sin filtrar. Se corrigió esa inconsistencia también en las comprobaciones de disponibilidad por fuente, la cobertura de familias, la generación de prefijos de prueba y la ablación de IndicCorpV2.

El informe distingue ahora `sourceDocumentsBeforeUnicodeQuarantine` (registros examinados) de `trainingDocuments` (registros válidos que alimentan el motor). Los originales permanecen intactos. Se conservan las puertas de cobertura 30/97: si la cuarentena deja sin datos un idioma o una variante, la ejecución debe fallar en lugar de declarar cobertura ficticia.

**Validación pendiente:** la CI debe compilar, ejecutar la suite unitaria y completar un entrenamiento con recibo real. No se afirma todavía que el modelo haya aprendido más ni que la nueva tanda haya producido un checkpoint nuevo.


## DATA-200 — integridad Unicode también en calibración y evaluación (17-12-2026)

Se amplió la cuarentena a los tres feeds de evaluación del entrenador: calibración (incluidos los suplementos originales), test reservado y test reservado de suplementos. Así, una cadena UTF-16 mal formada no puede convertirse silenciosamente en bytes de reemplazo y alterar la pérdida, bits por byte o métricas por idioma/variante. La limpieza se aplica solo a las listas en memoria; los corpus originales permanecen intactos. El informe registra por separado examinados, aceptados y excluidos para cada partición. La conciliación del inventario de suplementos usa el número examinado antes del filtro, evitando que la cuarentena falsee el balance documental. Las puertas de cobertura 30/97 siguen bloqueando ejecuciones que pierdan locales tras el filtrado.

**Validación pendiente:** esperar CI en la última revisión y comprobar un entrenamiento completo. No hay todavía resultados nuevos de aprendizaje ni checkpoint confirmado para esta modificación.


## DATA-201 — integridad Unicode en el entrenador BPE nativo (17-12-2026)

La revisión del flujo nativo WikiSource detectó una ruta distinta al entrenador autoregresivo: el ejecutable independiente train-data30-native-wikisource-subword.mjs recibía documentos propios, Tatoeba, Wikisource, IndicCorpV2 y MOT directamente para tokenización/MLP/Transformer, sin aplicar la cuarentena DATA-197/199. También calculaba evaluación held-out sobre la lista original sin filtrar. Se cerró esa brecha: el entrenador nativo ahora filtra el conjunto combinado de entrenamiento antes de calcular cobertura, seleccionar documentos del tokenizador y alimentar ambos optimizadores; filtra el held-out propio antes de calcular su identidad, cobertura y métricas. Los registros originales permanecen intactos.

El informe report.json incorpora neuralUnicodeIntegrity con examinados/aceptados/excluidos y conteos agregados por idioma, variante y fuente, además de evaluationUnicodeIntegrity.heldOut. Las puertas 30/97 siguen ejecutándose después de la cuarentena, de modo que una pérdida de cobertura detiene el entrenamiento en vez de certificar una cobertura incompleta. La prueba de integración comprueba que ambas rutas nativas invocan el filtro; las pruebas unitarias del filtro cubren surrogates aislados y pares válidos.

**Validación pendiente:** ejecutar la suite completa de Área 2 y un entrenamiento BPE nativo con recibo. Este cambio amplía la protección de integridad, pero no constituye evidencia de entrenamiento nuevo, checkpoint nuevo ni mejora de calidad.


## DATA-202 — regresión de aserción del importador nativo (17-12-2026)

La ejecución de integración del HEAD anterior completó la suite de Área 2 con 1.727 pruebas correctas y una fallida. La única falla fue una aserción estática que exigía la importación exacta anterior del tokenizador y no contemplaba la nueva función `filterWellFormedUnicodeDocuments`. El importador real ya incluía el filtro; el test estaba desactualizado. Se sustituyó la comparación literal por una aserción que exige que el mismo import incluya los tres símbolos necesarios, sin fijar su orden ni omitir la cuarentena Unicode.

**Validación pendiente:** la corrección debe pasar nuevamente la suite completa de Área 2 en CI sobre este commit. Este ajuste de prueba no demuestra por sí solo consumo de nuevas fuentes, entrenamiento finalizado ni mejora de calidad.


## DATA-203 — auditoría del recibo nativo y validación posterior de integridad (17-12-2026)

### Evidencia histórica de consumo real de fuentes externas

Se descargó y verificó el artefacto `data30-tatoeba-cc0-neural-2026-12-16` del workflow `49953463261`, commit `bcafbcc58e266f96f458d150c196c5338ebd1d1e`. El informe y los dos modelos BPE coinciden en los recibos de consumo:

- MLP BPE: 48.000 muestras de entrenamiento; 32.961 de corpus original del proyecto y 15.039 de fuentes externas con licencia compatible.
- Transformer BPE: los mismos 48.000 ejemplos y el mismo reparto por fuente.
- Desglose externo por muestra realmente consumida: IndicCorpV2 CC0 = 2.043; Tatoeba CC0 = 10.362; Wikisource = 2.634.
- El tokenizador se ajustó con 3.125 documentos; los modelos BPE registran 5.671 documentos y 1.600 muestras por idioma base (30 idiomas).
- Ambos modelos completaron tres épocas y publicaron huellas de checkpoint. La pérdida del MLP descendió de 6,6368 a 5,3977; la del Transformer, de 6,6742 a 6,3520.

Esta es evidencia de que esas fuentes llegaron a los optimizadores, no solo a la fase de descarga o preparación. El artefacto corresponde a un commit anterior a DATA-201 y no acredita que la nueva cuarentena Unicode ya estuviera activa en aquella ejecución.

### Selección y límites de calidad

El informe seleccionó el candidato MLP BPE para continuar la experimentación, pero `selectedForProduction=false`. El Transformer registró regresión en las 97 etiquetas de variante y quedó fuera de la selección robusta. La ejecución no demuestra comprensión humana ni calidad apta para producción. El informe de Wikisource también declara revisión de derechos asistida por IA, no certificación humana o jurídica.

### Validación actual de DATA-201/202

En el HEAD `fc65d85815671bd2722e2ebd910517371915516c` terminaron correctamente:
- Integración Área 2–3: suite de Área 2 (1.728 pruebas), suite de Área 3 (3.078) e integración entre ambas (19).
- Integración transversal: suite de Área 1 (2.445), comprobaciones contractuales, suite de Área 2 (1.728), suite de Área 3 (3.078) e integración transversal (34).
- Build independiente de Área 2 y Área 3, auditoría de unión de corpus y auditorías de calidad/intake también finalizaron correctamente.

**Pendiente de cierre:** ejecutar el entrenamiento BPE nativo multifuente sobre un HEAD que incluya DATA-201, verificar en el nuevo artefacto `neuralUnicodeIntegrity` y `evaluationUnicodeIntegrity`, y volver a conciliar las muestras consumidas por cada fuente. Los workflows DATA-30 smoke actuales usan DATA-77; no sustituyen esa validación multifuente.
