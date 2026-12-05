> **Corrección del propietario — 2026-12-05:** la política test-only del corte del 3 de diciembre queda sustituida por `OWNER-CC0-PD-TRAINING-2026-12-05`. Desde esta fecha sí está autorizado el entrenamiento estadístico con las 30 fuentes exactas CC0/dominio público de `authorized-literature-sources-v1.json`, sin persistir ni mostrar texto bruto y conservando solo perfiles derivados hasheados y metadatos. Los registros históricos Tatoeba/CC BY continúan excluidos. Véase [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [EXTERNAL_CORPUS_TRAINING_POLICY_2026-12-05.md](docs/EXTERNAL_CORPUS_TRAINING_POLICY_2026-12-05.md).

# Informe histórico — adquisiciones externas y perfiles temporales

> **Aviso vigente del propietario:** este archivo contiene resultados de pruebas y campañas de adquisición/entrenamiento realizadas bajo instrucciones anteriores. Desde la aclaración actual, los materiales de terceros (textos, corpus, diccionarios, traducciones, transcripciones, modelos/pesos, recursos derivados y perfiles) solo pueden consultarse lícitamente como referencia para desarrollar nuestro propio trabajo independiente. No repetir adquisiciones, importaciones, entrenamiento/fine-tuning ni integración de materiales externos. Los resultados y hashes históricos no son autorización actual ni corpus disponible para el producto. Regla vigente: [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md); instrucciones: [AGENTS.md](../AGENTS.md).


Este informe separa cuatro estados que no deben sumarse entre sí: disponibilidad temporal, adquisición auditada, entrenamiento estadístico temporal y recursos lingüísticos propios/persistentes.

## 1. Tatoeba: muestra temporal y lote amplio

### Muestra inicial
- Workflow: `47001114883`.
- 30/30 idiomas con una muestra cada uno: 30 registros.
- Licencias declaradas en el resultado: 20 registros CC0 1.0 y 10 CC BY 2.0 FR.
- Auditoría: `pass`, cero incidencias; cero errores de adquisición.
- Retención: runner temporal, sin persistencia en el repositorio.

### Lote amplio verificado
- Workflow: `47020370054`.
- Objetivo: hasta 2.000 registros por idioma, páginas de hasta 500.
- Resultado: **58.574 registros**, con datos en 30/30 idiomas y cero errores de adquisición.
- 29 idiomas alcanzaron 2.000 registros; tamil aportó 574. No se debe llamar a este lote «60.000 registros».
- Se omitieron cuatro registros que activaron la regla de posible información de contacto.
- Auditoría del corpus: `pass`, cero incidencias.
- Manifiesto: 30 archivos, 58.574 registros, estado `ready`.
- Lector streaming: consumió 58.574 registros; SHA-256 del manifiesto y del lector coincidieron: `954352edc73811c0b98aa7e93059e0a00dd5e2e9fe8565e9cb5a6b1d877e9d12`.
- Licencias observadas: 49.617 registros CC BY 2.0 FR y 8.957 CC0 1.0.
- Retención: runner temporal. No se almacenaron datos en Git, no se subió un artefacto y no se consiguió persistencia local.
- **Entrenamiento ejecutado: no.** Este lote demuestra adquisición/auditoría/lectura, no que exista un perfil entrenado de los 30 idiomas.

## 2. Entrenamiento estadístico focalizado

- Workflow: `47051331615`.
- Idiomas solicitados: tamil (`ta`) y urdu (`ur`).
- Registros auditados, leídos y usados en el perfil: 3.414 en total (574 tamil y 2.840 urdu).
- Resultado: `prepared-and-trained-requested-languages`.
- Auditoría: `pass-with-coverage-gaps`, cero incidencias; el manifiesto declara brechas de cobertura.
- Perfil: SHA-256 `f56c90dd45877a708ae7458f8682f900f628f376f2c63a83b40016108f325c0d`.
- El entrenador declara `neuralModelTrained: false`: es un perfil estadístico de n-gramas Unicode, no un modelo neuronal.
- Retención: runner temporal; no se subió artefacto ni se conservó persistencia local.

Este resultado acredita el entrenamiento focalizado de dos idiomas dentro de las condiciones registradas. **No acredita entrenamiento 30/30.**

## 3. Mozilla Common Voice: descubrimiento de catálogo

- Workflow: `47051714428`.
- El catálogo reportó 410 elementos y se leyeron 410 elementos de API.
- Se identificaron 27 paquetes con etiqueta base exacta y 4 candidatos regionales.
- No se descargaron archivos de audio ni paquetes.
- La búsqueda de catálogo quedó sin correspondencia base para noruego (`no`), sueco (`sv`) y chino (`zh`).
- La disponibilidad de catálogo no equivale a datos incorporados ni a corpus lingüístico general: el filtro de búsqueda era ASR, licencia CC0-1.0, release Scripted Speech 27.0 y organización Mozilla Common Voice.

## 4. Ejecución ampliada de 4.000 registros — completada

- Workflow: [47147924209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47147924209), concluido con éxito.
- Resultado: `prepared-and-trained`, 30/30 idiomas con registros y perfil estadístico entrenado.
- Registros adquiridos, auditados, leídos y usados en entrenamiento: **115.414**.
- Distribución: 28 idiomas con 4.000 cada uno; urdu 2.840; tamil 574. Mínimo 574, mediana 4.000 y media 3.847,13.
- Auditoría: `pass`, cero incidencias; cero errores de adquisición.
- Manifiesto: 30 archivos; 115.414 registros; estado `ready`.
- Lector streaming: 115.414 registros, 128.278.779 bytes verificados; SHA-256 del manifiesto y del lector coincidentes: `848d5b25f7e8a112a2e887646fa03a94f12a6c73d25f728899f0d78ec8afbe9f`.
- Auditoría de calidad: `analyzed`, evaluó los 115.414 registros contra el mismo hash del manifiesto. El informe declara `rawTextStored: false` y `rawTextPrinted: false`.
- Perfil entrenado: `hashed-unicode-character-ngram-frequency-profile`; 30 idiomas; 115.414 registros.
- SHA-256 del perfil: `37355f981d22afbbee517f7f97bd95ef5bf03398d4d0854f1e4567cc8cdb9c17`; se recalculó independientemente y coincidió exactamente.
- `rawSentencesStored: false`, `ngramStringsStored: false`, `neuralModelTrained: false`.
- Privacidad/retención: la adquisición y el archivo del perfil existieron solo en `RUNNER_TEMP`. No se guardaron los datos ni el perfil en Git, no se subió artefacto y no se conservó persistencia local. El repositorio conserva solo métricas, procedencia y hashes.

Este es un avance real de entrenamiento estadístico 30/30. **No es un modelo neuronal**, ni un modelo semántico o de traducción. Tampoco convierte automáticamente los 30 idiomas en lingüísticamente validados: los tamaños son desiguales (especialmente ta/ur), la fuente es Tatoeba y sigue pendiente evaluación gold por género, variante y familia lingüística.

El informe de ejecución está referenciado también en `1/data/external-corpus/language-source-signals-2026-12-03.json` como `evidence.tatoeba.expandedScaleEndToEnd`.

## 5. Validación de código e integración

En el snapshot de código `5465c7f35edca362ddadbb8e075eba2a51113b81`:
- Área 1: [workflow 47151027372](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47151027372) aprobado; type-check, build, suite completa y auditorías aprobadas. La suite registró 1.956 pruebas, 0 fallos.
- Integración cruzada de Áreas 1–3: [workflow 47151027603](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47151027603) aprobado; builds independientes y suites de Área 1, Área 2, Área 3 e integración con 5.423 pruebas, 0 fallos.
- La ejecución de adquisición/entrenamiento [47147924209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47147924209) terminó con éxito y pasó sus verificaciones de cobertura, manifiesto, lector, auditoría de calidad, hash reproducido y privacidad.

Desde ese snapshot se añadió un evaluador interno holdout para los perfiles n-gramas y un scorer multilenguaje optimizado; por ello, los resultados nuevos de código se documentan abajo y no se atribuyen al snapshot anterior.

## 6. Evaluación interna holdout y optimización — corte 2026-12-03

El commit [16ab022c47caad45900da5c5308f11854a0c04f6](https://github.com/jmpixelapp-jpg/desarrollo/commit/16ab022c47caad45900da5c5308f11854a0c04f6) incorporó un holdout opcional del 20% para la ejecución ampliada. La selección es determinista por SHA-256 del texto exacto: copias idénticas quedan en la misma partición incluso si tienen etiquetas distintas. El perfil se entrena con el complemento y una segunda lectura verificada mide top-1, top-3 y macro top-1 global y por idioma. Los textos se procesan en memoria; los informes solo contienen agregados.

El resultado marca `independentGoldValidation: false` y `languageAssignmentCount: 0`: el holdout proviene del mismo manifiesto `train-only`, no de un corpus gold externo o adjudicado, y no asigna automáticamente idiomas al runtime. Si un idioma queda sin registros puntuables, el workflow falla la puerta de cobertura.

El commit [203d4aec384d120b5d5570f384f27d19cf62788f](https://github.com/jmpixelapp-jpg/desarrollo/commit/203d4aec384d120b5d5570f384f27d19cf62788f) optimizó el scoring al reutilizar hashes de n-gramas entre perfiles que producen exactamente la misma normalización Unicode. El resultado de CI con el runtime regional ampliado:
- Área 1: [47156026447](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156026447), **1.959/1.959 pruebas**, 0 fallos; type-check, build y benchmark aprobados.
- Integración cruzada: [47156026416](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156026416), **5.427/5.427 pruebas**, 0 fallos (Área 1: 1.959; Área 2: 1.142; Área 3: 2.303; integración: 23).
- El test regional ejecuta 388 muestras originales (194 de palabra y 194 de oración), cuatro por tag, y comprueba ambas granularidades para cada entrada, sin elevarlas a gold.

La repetición en vivo optimizada es [47154726326](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47154726326). Su etapa de preparación/entrenamiento ampliado sigue en ejecución. Aún no hay métricas top-1/top-3 verificadas que publicar; solo se informarán cuando finalice la adquisición, auditoría, lectura, entrenamiento y segunda pasada de evaluación de los 30 idiomas.

## 7. Contadores de corpus y reglas de interpretación

| Indicador | Estado acreditado |
|---|---|
| Muestra Tatoeba temporal | 30/30 idiomas, 30 registros |
| Lote Tatoeba temporal auditado/lector verificado | 30/30 idiomas, 58.574 registros |
| Perfil n-gramas entrenado en lote ampliado | 30/30 idiomas, 115.414 registros; temporal y no neuronal |
| Persistencia del perfil entrenado | 0: perfil y datos solo existieron en runner temporal |
| Perfil n-gramas entrenado focalizado anterior | 2/30 idiomas (ta, ur), 3.414 registros |
| Common Voice: catálogo base exacto | 27 candidatos; archivos no descargados |
| Common Voice: candidatos regionales | 4; no equivalen a paquete validado |
| G-DATA-30: paquetes propios completos aceptados | 0/30 en el corte de la matriz |
| G-EXTRACT-30: corpus gold y extracción integral adjudicada | 0/30 en el corte de la matriz |
| Aceptación lingüística integral | 0/30 en el corte de la matriz |

Los indicadores de las distintas filas no se suman. La retención temporal no constituye una biblioteca persistente del proyecto. Los perfiles estadísticos no sustituyen léxico, morfología, sintaxis, segmentación revisada, traducción o evaluación de comprensión. Para datos CC BY se debe conservar la atribución y demás condiciones aplicables en todo uso posterior; cada recurso nuevo debe pasar la auditoría de licencia, privacidad e integridad antes de incorporarse a cualquier paquete del proyecto.

## Evidencias fuente

- `1/data/external-corpus/language-source-signals-2026-12-03.json`: métricas resumidas y referencias de las ejecuciones anteriores.
- `.github/workflows/area-1-runtime-and-corpus.yml`: pasos automatizados y condiciones de aceptación de las ejecuciones privadas.
- `1/LIVE_CORPUS_4000_EXECUTION_PROTOCOL.md`: protocolo de ejecución ampliada.


---

## Addendum — activación del corpus real exclusivamente para pruebas (2026-12-03)

Se estableció una vía nueva e independiente, runtime-30-external-test-record/1.0.0, para material real de Tatoeba bajo CC0 1.0. No reutiliza el formato histórico model-training-only. Cada oración debe superar la licencia exacta del API, revisión básica de contacto, coincidencia de idioma e integridad; después se procesa con la API pública processLanguageDocument.

La ejecución nueva exige cobertura 30/30 para declararse completa, conserva los textos únicamente en una carpeta privada temporal y reporta conteos, estados del runtime y hashes. No crea modelos, perfiles, embeddings ni artefactos con contenido. No se sube corpus a GitHub Actions.

Los resultados históricos mixtos (115.414 registros, incluidos 49.617 CC BY 2.0 FR) y las fuentes UD CC BY-SA 4.0 quedan fuera de esta autorización. No se reinterpretan como corpus CC0 de pruebas.

La política normativa es [EXTERNAL_TEST_CORPUS_POLICY.md](docs/EXTERNAL_TEST_CORPUS_POLICY.md); el ejecutor es scripts/acquire-cc0-test-corpus.mjs; la validación unitaria está en tests/cc0-test-corpus.test.mjs; el lanzador de Windows ADQUIRIR_30_IDIOMAS.bat ahora invoca solo esta ruta.

### Retirada de rutas de importación externas para entrenamiento — 2026-12-03

Se ampliaron los bloqueos para impedir que una ejecución manual accidental contradiga la autorización de pruebas:

- La adquisición Tatoeba histórica con lista mixta de licencias no puede ejecutarse como CLI.
- La preparación externa para entrenamiento y el entrenamiento de perfiles estadísticos no pueden iniciarse desde sus CLI.
- El importador de transcripciones Common Voice, el importador por lotes y el extractor de archivos quedan en modo informativo (--help); el resto de argumentos devuelve código 2 sin importar ni escribir datos.
- El lanzador PowerShell antiguo y el reintento UD están retirados.
- Se desactivaron los workflows de Área 2 de entrenamiento con CC0 y la validación del lanzador Windows de entrenamiento; las rutas live antiguas de adquisición mixta, CC BY-SA o preparación/entrenamiento quedaron con condición if: false.
- El preflight heredado que solo verifica manifiestos y hashes permanece disponible en modo lectura; no descarga, consume ni prepara corpus.

Los imports y funciones de los módulos continúan disponibles para sus suites de pruebas con fixtures sintéticos. Esto no equivale a autorización para importar corpus real. El nuevo flujo CC0 de RUNTIME-30 tampoco persiste el texto descargado: solo registra procedencia, SHA-256 y métricas.

**Estado de verificación:** la primera ejecución de CI detectó dos expectativas obsoletas en pruebas que aún esperaban la CLI Tatoeba --dry-run y el disparador live UD. Se actualizaron para verificar el bloqueo de la ruta antigua. La siguiente ejecución completa determinará si la suite queda verde; hasta que termine, no se declara validación final ni adquisición 30/30.


La siguiente ejecución de CI queda solicitada con el marcador [live-cc0-test-corpus-30]. Debe compilar y ejecutar las suites completas de Área 1 antes de adquirir hasta 30 oraciones CC0 originales por idioma. Solo los resultados agregados del informe decidirán si hay cobertura real; las brechas de idioma no se rellenarán con otra licencia ni datos sintéticos.

### Reejecución de validación técnica — 2026-12-04

La ejecución GitHub Actions [47260730992](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260730992) terminó en **success**. Los pasos de instalación, comprobación de tipos, compilación, suite completa de pruebas y benchmarks pasaron. La adquisición live se omitió deliberadamente en esa ejecución: solo validó el código y las regresiones.

El siguiente commit solicita la ejecución live mediante [live-cc0-test-corpus-30]. El resultado de la adquisición se registrará por separado con el número real de oraciones por idioma, estados de runtime, errores de consulta y hashes. No se declarará cobertura 30/30 hasta que el workflow la reporte expresamente.


---

## Corrección permanente del permiso y reactivación de entrenamiento — 2026-12-04

El permiso global del propietario fue registrado de forma permanente en la raíz del repositorio como [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md), con instrucciones obligatorias para los agentes en [AGENTS.md](../AGENTS.md). El ID de decisión es `OWNER-AUTH-EXT-CORPUS-2026-12-02`. Se autoriza adquirir, preparar, auditar, entrenar y evaluar con corpus externos reales para los 30 idiomas cuando la licencia del recurso lo permita. El permiso cubre **datos lingüísticos, no código fuente, software, bibliotecas, runtimes, pesos ni servicios de terceros**. CC0 y dominio público verificable están permitidos; CC BY también, manteniendo atribución; CC BY-SA requiere revisión de ShareAlike; NC, ND y desconocidas quedan excluidas por defecto.

La regla anterior de “solo pruebas” se aclara: aplicaba únicamente al adaptador `acquire-cc0-test-corpus.mjs`, no al proyecto entero. No debe volver a usarse como razón para impedir entrenamiento externo autorizado.

### Resultado live CC0 de pruebas

- Workflow: [47260868213](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260868213).
- Resultado: `coverage-gap-or-runtime-failure`, no es una adquisición completa 30/30.
- 436 registros CC0 exactos en 20/30 idiomas; 10 idiomas sin registros elegibles en esa consulta: ko, ur, tr, fa, id, vi, el, ro, th y ta.
- 433 resultados de runtime complete, 3 partial, 0 rejected y 0 fallos de reconstrucción.
- No se hizo entrenamiento: este era el adaptador de pruebas en memoria.

La insuficiencia CC0 de esos 10 idiomas no demuestra que no existan datos externos compatibles; significa que esta fuente/consulta CC0 no los cubrió. El permiso general permite buscar y utilizar otras fuentes compatibles y Tatoeba CC BY 2.0 FR con atribución.

### Ruta controlada de entrenamiento activada

Se restauraron las CLI verificadas de Tatoeba, preparación privada y entrenamiento estadístico. Se añadió `1/ENTRENAR_30_IDIOMAS.bat` y el workflow `.github/workflows/area-1-authorized-corpus-training.yml`. La ruta utiliza el catálogo exacto de Tatoeba, acepta CC0 1.0 y CC BY 2.0 FR con atribución, ejecuta auditoría y lector verificado antes de entrenar, y mantiene datos/perfiles fuera de Git y sin publicarlos como artefactos.

**Estado del entrenamiento:** ruta preparada; la adquisición y entrenamiento real de la nueva campaña aún deben confirmarse mediante el resultado del workflow. No marcar ningún idioma como entrenado hasta leer los registros por idioma y el hash del perfil resultante.


Inicio de la primera campaña autorizada por el propietario: se solicita ejecutar [live-authorized-linguistic-training-30] con Tatoeba CC0 + CC BY 2.0 FR, conservando atribución, auditoría y resultados privados. Cuota inicial: hasta 1.000 registros por idioma; el workflow debe validar el proyecto antes de descargar o entrenar.

### Verificación de la autorización permanente — 2026-12-04

La ejecución GitHub Actions [47261738515](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261738515) terminó en **success** después de incluir la nueva regresión de permiso. Pasaron type-check, build, toda la suite de pruebas y benchmarks. La prueba verifica el ID OWNER-AUTH-EXT-CORPUS-2026-12-02, los usos de entrenamiento autorizados, las restricciones de licencias, que Tatoeba conserva atribución CC BY y que el adaptador de pruebas CC0 no revoca el permiso global.

La campaña de adquisición y entrenamiento Tatoeba CC0 + CC BY se inició con el workflow [47261480137](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261480137). En el momento de esta actualización sigue ejecutándose el paso de adquisición/auditoría/entrenamiento; por eso aún no se cuentan perfiles ni cobertura entrenada. El job no publica corpus ni modelos como artefactos.

### Resultado de la primera campaña de entrenamiento Tatoeba — 2026-12-04

El workflow [47261480137](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261480137) terminó en **success**. La secuencia ejecutó `npm test` (type-check, build, suite y benchmarks), adquisición Tatoeba, auditoría de calidad y entrenamiento del perfil estadístico Unicode de n-gramas. La ejecución no publicó corpus ni perfiles como artefactos; quedaron solo en RUNNER_TEMP, por lo que los archivos privados se eliminaron con el runner.

**Cifras verificadas en el log:**
- 30/30 idiomas pasaron por la etapa de adquisición; 0 errores de adquisición y 0 registros descartados por el filtro en el resumen por idioma.
- 29.574 registros aceptados en total: 1.000 en 29 idiomas y 574 en Tamil (`ta`).
- Se observaron 29 eventos de progreso de entrenamiento, cada uno al alcanzar múltiplos globales de 1.000 registros. El callback solo emite eventos en esos múltiplos; por eso los 574 registros finales de Tamil no generan un evento propio.
- **Corrección de evidencia:** esos 29 eventos no prueban que se hayan entrenado solo 29 idiomas. El entrenador incorpora cada registro recibido en `recordsByLanguage` y no aplica un umbral mínimo de 1.000; por tanto, los 574 registros de Tamil son elegibles para un perfil. La ejecución anterior no imprimió el mapa final `recordsByLanguage` ni `languagesTrained`; se retira la afirmación no sustentada de 29/30 y queda pendiente una lectura explícita del resultado de entrenamiento.
- El flujo utilizó CC0 1.0 y CC BY 2.0 FR; los registros CC BY conservan autor/colaborador, URL de oración, URL de licencia y texto de atribución.
- Tipo de recurso: perfil estadístico hash-only de n-gramas de caracteres. No es un LLM ni demuestra comprensión semántica, gramática completa o segmentación gold.

La brecha de Tamil se puede cubrir con el paquete Common Voice 27.0 Tamil CC0-1.0 del catálogo oficial, una vez descargado desde Mozilla Data Collective, importado y auditado. El catálogo 27.0 contiene 27 locales CC0 verificados, incluidos los diez idiomas sin muestra elegible en la primera consulta Tatoeba CC0 (`ko, ur, tr, fa, id, vi, el, ro, th, ta`). La disponibilidad en catálogo no se cuenta como corpus adquirido: cada paquete debe tener recibo de importación y pasar auditoría/manifest/lector antes de entrar al entrenamiento.

### Importador por lotes Common Voice y validación — 2026-12-04

Se añadió `scripts/import-common-voice-archives.mjs`, que procesa una carpeta privada de archivos `<locale>.tar.gz` o `.tgz` para los paquetes CC0-1.0 verificados de Common Voice Scripted Speech 27.0. El adaptador consulta el permiso permanente, valida la licencia y los IDs contra el catálogo, extrae solo `train.tsv`, elimina IDs de hablante/rutas/audio/demografía, guarda registros de entrenamiento privados y emite un informe agregado con paquetes importados/faltantes/fallidos. Soporta importación parcial sin ocultar las brechas.

El lanzador Windows `ENTRENAR_30_IDIOMAS.bat` ahora conserva la carpeta privada `%USERPROFILE%\MotorLiterario-Corpus`; puede importar opcionalmente los diez paquetes de los idiomas con menos muestras Tatoeba mediante `MOTOR_LITERARIO_COMMON_VOICE_ARCHIVE_DIR` y luego ejecutar un manifiesto/lector/auditoría/entrenamiento combinado de Tatoeba + Common Voice usando el mismo `output-root`.

**Verificación técnica:** el run [47262629903](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47262629903) terminó en success para la matriz de pruebas de Common Voice anterior. El run [47262805340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47262805340) completó success en la suite completa de Área 1, benchmarks, auditoría de paquetes propios, muestras y preflight; sus builds Node 26 de Ubuntu y Windows también terminaron success. La matriz Node 26 de macOS quedó en cola al momento de esta actualización. El run [47262963293](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47262963293) está validando ahora el importador por lotes y su nueva prueba dedicada.

**Datos Common Voice reales:** todavía no se han descargado/importado paquetes reales en esta campaña. El catálogo dispone de 27 locales CC0 verificados, pero eso no suma registros a la cobertura; el contador se actualizará solo cuando cada archivo descargado genere recibo de importación y pase la auditoría/manifest/lector.

### Cierre de validación del importador de archivos Common Voice — 2026-12-04

La CI dedicada [47262963293](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47262963293) terminó en **success**. Pasaron build, regresiones de importación/procedencia/privacidad, la prueba nueva del importador por lotes de archivos y los chequeos de CLI. La prueba confirma el permiso global de entrenamiento, la licencia CC0-1.0 del paquete exacto, el registro de idiomas y que el informe no contiene texto crudo, audio, IDs de hablante, rutas de clip ni demografía.

La ejecución amplia [47262805340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47262805340) completó con success el job de type-check/build, benchmarks, suite completa, auditoría de los 30 paquetes propios, validación de muestras y preflight. Las matrices Ubuntu y Windows de Node 26 finalizaron success; el runner macOS seguía en cola al redactar esta nota. El anterior fallo de la prueba de idiomas duplicados fue una expectativa de texto incorrecta y quedó corregido; la suite posterior pasó.

**Acción de datos pendiente:** descargar los paquetes CC0-1.0 deseados desde Mozilla Data Collective, guardarlos fuera del repositorio como `ko.tar.gz`, `ur.tar.gz`, etc. y ejecutar el nuevo importador por lotes o el lanzador Windows. No contar los paquetes del catálogo como registros adquiridos hasta tener su recibo y auditoría.


### Auditoría final de conteos por idioma — campaña live solicitada 2026-12-04

Se solicita una nueva ejecución de [RUNTIME-30 — authorized external corpus linguistic training](../.github/workflows/area-1-authorized-corpus-training.yml) en `main`, con el marcador de commit `[live-authorized-linguistic-training-30]`. Esta ejecución debe dejar en el log una línea JSON `authorized-external-corpus-training-result` con los campos finales `training.languagesTrained`, `training.recordsByLanguage`, `training.recordsBySource`, `coverage.full30LanguageCoverage`, auditoría y SHA-256 del perfil. Así se verifica de forma directa la presencia de Tamil y los 30 códigos; no se usa el número de eventos de progreso como sustituto de la cobertura final.

Se incorporó al flujo Common Voice el modo `--reuse-existing`. Solo reutiliza un archivo privado si coincide con el recibo previo guardado, el dataset ID, tamaño y SHA-256. Si el archivo no tiene recibo o fue alterado, no se reutiliza; si falta, se requiere MDC_API_KEY para una nueva descarga. El lanzador Windows puede reutilizarlo sin volver a descargarlo.

**Estado externo:** Tatoeba ya cuenta con una campaña real de 29.574 registros; Common Voice tiene descargador y pruebas CI aprobadas, pero todavía no se ha obtenido una clave MDC del propietario ni descargado un paquete real en esta ejecución.
