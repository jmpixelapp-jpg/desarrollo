## 2026-12-07 — evaluación neuronal explícita de cobertura por idioma

- En `1/src/runtime30-neural-engine.ts`, el informe de evaluación del motor neuronal ahora publica `missingLanguages` y `completeLanguageCoverage`. Esto impide interpretar un promedio calculado sobre dos o tres idiomas como si representara los 30.
- La cobertura completa se calcula contra el catálogo de idiomas del checkpoint; los idiomas sin ejemplos de evaluación quedan enumerados explícitamente. No se imputan resultados ni se inventan métricas.
- Se añadieron pruebas para los dos casos: holdout disjunto con los 30 idiomas y evaluación parcial en inglés/español que debe marcar los otros 28 como ausentes.
- Commits de implementación y pruebas: `999e48a388c0fb7d9a12af15404c0f6f299c6256` y `4c24354d625e76569e448b04bef3f93238a15be6`.
- La CI y la nueva ejecución de entrenamiento que se disparen por estos cambios deben terminar antes de atribuirles resultados de compilación o entrenamiento.

---

## 2026-12-07 — integración transversal aprobada; nueva tanda de corpus aún en cola

- La integración [#47760379021](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760379021), sobre `8f3f548ed8ae53cd394fdc48cf9e6fb4a537a080`, terminó **SUCCESS**. Se completaron build/typecheck de las tres áreas, auditoría de los 30 paquetes, verificación de muestras originales 30/30, ingestión local al Área 2, interpretación de borradores sintéticos 30/30, suites unitarias de Áreas 1/2/3, auditoría QA de 30 idiomas/97 variantes y pruebas reales de integración cruzada.
- La validación de regresiones y política [#47760378837](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760378837) terminó **SUCCESS**.
- La nueva ejecución de adquisición y entrenamiento autorizado [#47760082097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082097), para el commit `ad899909c6f725c447f882171e48af62351560ea`, sigue **pending y sin jobs asignados** en la última consulta. No se atribuye adquisición, entrenamiento ni métricas nuevas a esa ejecución.
- La tanda anterior [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) sí finalizó **SUCCESS** y mantiene su evidencia histórica: 141 fuentes autorizadas procesadas en 30 idiomas; 1.430.846 ejemplos neuronales; 1.692 documentos para las nueve capas lingüísticas; entrenamiento estadístico y evaluación holdout registrados. No confundir esa tanda anterior con la ejecución pendiente.
- El motor neuronal sigue siendo un predictor ortográfico de siguiente punto de código con contexto acotado, no un LLM ni un parser de comprensión general. Los perfiles especialistas son señales auto-supervisadas; falta validación lingüística independiente de referencia.
- No se ha demostrado persistencia/recuperación de checkpoints: el almacenamiento privado cifrado continúa sin credenciales configuradas. Los checkpoints de la tanda anterior fueron temporales y eliminados al terminar.
- La cobertura auditada de 30 idiomas base y 97 etiquetas/variantes no significa que las 97 variantes hayan sido entrenadas independientemente.
- Siguiente prioridad: desbloquear la ejecución de entrenamiento que está en cola; después medir por idioma y capa con conjuntos de evaluación separados, y habilitar recuperación cifrada de checkpoints. Se mantienen simultáneos los frentes estadístico, neuronal, lingüístico especializado e integración/evaluación; no se declara completitud por aprobar CI de integración.

---

## Actualización de CI — matriz completa de plataformas

- La ejecución [#47760082078](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082078) terminó **SUCCESS**, con los cuatro jobs en success: Windows, Ubuntu, macOS y QA de 30 idiomas.
- En el job de QA finalizaron correctamente build/typecheck, normalización Unicode, suite completa de Área 1 y benchmark, auditoría de los 30 paquetes lingüísticos propios y muestras originales.
- Importante: los pasos de adquisición Tatoeba/UD/Common Voice y preparación/entrenamiento externo de esa ejecución quedaron **SKIPPED**. Por ello esta CI valida código y QA, pero no representa una nueva adquisición ni entrenamiento con corpus.
- La validación sintética y de política [#47760082240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082240) también terminó **SUCCESS**.
- El workflow de entrenamiento de corpus [#47760082097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082097) continúa pendiente sin jobs; no se contabiliza nueva adquisición/entrenamiento.
- La integración transversal [#47760082129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082129) quedó **CANCELLED**, así que no se registra como integración completa aprobada.

---

## 2026-12-07 — endurecimiento del límite de orquestación y CI en curso

- Commit `7f76246844c68e92bcf1ef03968cdc56b3879948`: el orquestador de los motores estadístico, neuronal y lingüístico especializado vuelve a validar las solicitudes recibidas directamente, incluso si el llamador evita el constructor público. Comprueba locale canónico, capas permitidas, tamaño de texto/contexto y crea una copia congelada/deduplicada antes de entregar el manuscrito a los motores.
- Commit `ad899909c6f725c447f882171e48af62351560ea`: pruebas para solicitudes directas malformadas, locale no canónico, capa no permitida, contexto excesivo y mutación posterior del objeto original. La prueba verifica que ningún motor se ejecute cuando la solicitud directa es inválida.
- CI de regresiones y política [#47760082240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082240): **SUCCESS**. La ejecución de build, type-check, regresiones sintéticas y guardas de licencia/política finalizó correctamente.
- Matriz Node.js 26 [#47760082078](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082078): Windows, Ubuntu y macOS completaron sus pasos iniciales y build/Unicode; los tres jobs de plataforma están en ejecución o cerrando la suite completa/benchmark. No declarar todavía el workflow global como terminado.
- Entrenamiento/adquisición [#47760082097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082097) y la integración transversal [#47760082129](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760082129) siguen pendientes sin jobs iniciados; no atribuirles nuevos datos ni entrenamiento.
- Trabajo neuronal COMPRENSIÓN-30 en la rama `feature/comprension30-rnn-integration-calibration-final`: builds y pruebas de arquitectura/calibración/integración ya pasaron en dos ejecuciones; las suites completas siguen en curso ([#47760247575](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760247575), [#47760232440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760232440)). Esta rama no es `main` y no se cuenta como integración del producto hasta revisión y merge.
- Se mantiene el alcance de entrenamiento externo definido en `docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md`: únicamente recursos individualmente verificados CC0 1.0/dominio público, con procedencia y licencia en allowlist; no código ni pesos de modelos de terceros; texto bruto privado y temporal. La CI de regresiones sintéticas no adquiere ni entrena corpus.
- Frentes simultáneos: estadístico (robustez del perfil/consumo runtime), neuronal (arquitectura propia y entrenamiento sujeto a ejecución verificable), lingüístico (recursos exactos por locale y abstención explícita cuando faltan), integración/evaluación (contratos, contradicciones, fallos parciales y límites). La cobertura de 30 idiomas base no equivale a entrenamiento independiente de 97 variantes.

---

## 2026-12-07 — integración transversal completada y entrenamiento externo pendiente

- La ejecución [#47755427580](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755427580), sobre el commit `05ff373d772fd9316830aa372a227e3dec11c071`, terminó en **SUCCESS**.
- Build/typecheck de las áreas 1, 2 y 3: los tres completados correctamente. También finalizaron la auditoría de 30 paquetes lingüísticos propios, la verificación de muestras originales de 30 idiomas, la ingesta local hacia el área 2 y la interpretación de borradores sintéticos en 30 idiomas.
- Auditoría de QA: 30 idiomas / 97 variantes. Las suites unitarias de las tres áreas y las pruebas de integración cruzada finalizaron correctamente.
- Resumen de los cinco bloques de pruebas registrados en el job: 2.431 + 9 + 1.315 + 2.899 + 34 = 6.688 pruebas aprobadas; cero fallos en esos bloques. Esto valida el código y los fixtures ejecutados, no certifica por sí solo la competencia lingüística de cada variante.
- Se corrigió la expectativa obsoleta del esquema del informe del entrenador: la prueba ahora espera `runtime30-authorized-literature-training-report/1.9.0` y verifica que las etiquetas de locale no reconocidas permanezcan explícitas como `sourceLocaleUnmappedLabels`. Commit: `05ff373d772fd9316830aa372a227e3dec11c071`.
- El entrenamiento externo [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) continúa **in_progress** en la adquisición/entrenamiento privado. El paso no ha publicado métricas finales; la consulta de logs devolvió BlobNotFound, por lo que no se atribuyen nuevas obras adquiridas, ejemplos entrenados ni mejoras de pérdida.
- La ejecución posterior [#47755427558](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47755427558) permanece pendiente y todavía no ha iniciado jobs; no se cuenta como evidencia de entrenamiento.
- Mantener separados los estados: integración de software aprobada; adquisición y entrenamiento de esta tanda aún sin resultado verificable. No declarar las 97 variantes como entrenadas individualmente: el entrenador informa cobertura de perfiles base y las variantes requieren evidencia independiente.

## 2026-12-07 — ejecución simultánea RUNTIME-30 y ajuste de inferencia neuronal
- Nueva auditoría de locales: commits `7b7236165bb7983a93321cc392893be470472a98` y `6382d08baec595ab83de090eda0fe7d9c810b954` elevan el informe a 1.9.0 y añaden `sourceLocaleUnmappedLabels`. Las declaraciones que el catálogo no reconoce (por ejemplo, etiquetas descriptivas como `Danish`/`Dutch`) se conservan y se reportan explícitamente, en vez de ocultarse al agruparlas bajo el idioma base. Se añadieron pruebas de regresión.
- Validación de política/regresiones #47754388288: SUCCESS para el commit `52992bf1`; build/typecheck y pruebas pasaron y se verificó que ese workflow no invoca adquisición de corpus. La matriz Node 26 del run #47754388371 completó Ubuntu/macOS/Windows 3/3; el job principal aún ejecutaba la suite completa y benchmark en la última consulta. La nueva ejecución de entrenamiento #47754388367 quedó pendiente y fue desplazada por nuevos commits; por tanto los commits 1.9.0 aún requieren su propia CI.
- El entrenamiento #47754018866 continúa `in_progress` sobre el commit anterior `3c19f3cd`; no hay métricas finales verificables ni evidencia de que incluya los commits de normalización recientes. No se contabiliza como adquisición o entrenamiento terminado.
- Commit `b6080065a80ef5c3c517204281301f45055b1142` + `52992bf1d57efd9908cae0aac57d06ddaa958a9c`: el informe 1.8.0 ahora separa las etiquetas de locale declaradas por la fuente de las etiquetas BCP 47 que el catálogo reconoce. Etiquetas descriptivas como `Danish`/`Dutch` ya no se cuentan como si fueran variantes canónicas; se normalizan a `da`/`nl` solo cuando el catálogo las reconoce, y las etiquetas originales permanecen auditables. Se agregaron regresiones específicas.
- La ejecución anterior de adquisición/entrenamiento #47754018866 no proporcionó aún resultado final en la consulta; una ejecución posterior #47754375714 fue cancelada al llegar otro commit. La nueva ejecución para el código actual es [#47754388367](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754388367), inicialmente pending. No atribuir adquisición ni entrenamiento a estas ejecuciones hasta que concluyan y publiquen métricas.
- Commit `a974ebb36b8e9b460ab8b1b04774dc49dbebd645`: el workflow de entrenamiento v7 quedó sin jobs en estado pending; se cambió el grupo de concurrencia a v8 en commit `3c19f3cd89b81a1d8811cbf53f0cc58a9ee9b6b0` para liberar una ejecución nueva sin cancelar entrenamientos activos. Nuevo entrenamiento [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866) ya tiene job activo; al último control completó checkout, Node y dependencias y ejecutaba instalación de OCR para la fuente indonesia. **Adquisición y entrenamiento aún no completados**.
- Verificación de código tras el cambio de locales: [CI #47753854763](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753854763) **success**: type-check, compilación y suite completa de regresiones Área 1, además del control de no adquisición en ese workflow. Matriz Node.js 26: Ubuntu, Windows y macOS **3/3 success** en [#47753854754](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753854754); suite completa de Área 1 y benchmark seguía ejecutándose al último control.
- Integración transversal [#47753876811](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753876811): builds de Áreas 1/2/3 y comprobaciones de muestras base 30/30 completados; suites unitarias y pruebas de integración siguen en ejecución.
- Actualización de ejecución: [CI #47753854754](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753854754) terminó **success**; suite completa de Área 1, benchmark, auditoría de los 30 paquetes y muestras originales base completados; matriz Node.js 26 aprobada en Ubuntu/Windows/macOS (3/3). Las tareas de adquisición de otros corpus en ese workflow permanecen skipped por política; no son prueba de adquisición real.
- Integración transversal [#47753876811](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753876811): las suites unitarias de Áreas 1/2/3 y las pruebas reales de integración terminaron success, pero la conclusión global del workflow fue **cancelled**; no registrar el workflow completo como aprobado.
- Entrenamiento [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866): compilación y verificación de allowlist/trainer y creación del directorio privado completadas; el paso de adquisición de obras autorizadas y entrenamiento estadístico/neural/especializado sigue in_progress. Todavía no hay métricas finales de adquisición ni entrenamiento para esta ejecución.
- Commit `a974ebb36b8e9b460ab8b1b04774dc49dbebd645` / `a91d25cff79b07d4d60bada537d712df469239c3`: el reporte privado del entrenador ahora contabiliza etiquetas regionales exactas observadas en la allowlist (p. ej. `en-AU`, `en-US`, `zh-Hant`) sin atribuirles entrenamiento independiente. El estado de variantes queda explícito como `not-trained-separately`: actualmente todos los documentos se asignan a los 30 perfiles base. El esquema del reporte sube a 1.7.0 y las pruebas comprueban esa frontera para evitar declarar cobertura de las 97 variantes por simple presencia de locale.
- README actualizado en commit `b1dffe66ac61db9d87155daac67eceaaa440010b`: corregidas las referencias vigentes que confundían 30 idiomas con 30 fuentes, documentadas las 141 entradas del registro actual y acreditado el entrenamiento v0.4.0 con el workflow real. Se conserva la nota de que esta tanda no añadió ni modificó fuentes.

### Evidencia de entrenamiento real consultada
- Workflow de entrenamiento privado [#47634270675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270675): job único finalizado en `success`; los nueve pasos del job, incluida la limpieza, finalizaron en `success`.
- Se procesaron **30/30 idiomas**, **360 secuencias/documentos de entrenamiento**, **180.000 puntos Unicode muestreados** y **134.640 ejemplos neuronales**. El holdout neuronal separado registró **44.880 ejemplos**, pérdida final de entrenamiento **2,5475789649** y NLL de holdout **2,9098971826**. Una época; arquitectura `runtime30-position-aware-char-context-v4`, ventana de contexto de ocho puntos de código.
- Se generó un checkpoint neuronal temporal de **51.283 bytes**, SHA-256 `3ed9ebe92db859a7628ced1bb20be70262db5979b1cd4bc64dfe6a3332857e1a`. El informe declara `neuralModelTrained=true`, `rawTextPersisted=false`, `rawTextUploaded=false` e `independentGoldValidation=false`.
- El preentrenamiento especialista procesó **30 idiomas**, **360 documentos** y las nueve capas: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, modismos y ambigüedad. Checkpoint temporal: **11.045.314 bytes**, SHA-256 `9abc066b303c9c84061e48825cb8cb79f54b0dbf7e6425ca029370efdd1f9401`.
- El perfil estadístico registró **30 idiomas**, **360 registros**, **180.000 puntos Unicode** y **30/30 idiomas verificados por el runtime**. Perfil temporal: **6.945.024 bytes**, SHA-256 `3ff3d68321a6c712034ed80bfc48e41a4f84fac90092e4d1d53ad2d0752d119d`.
- El log confirma `runtimeEngineBundleLanguagesVerified=30` y `allThreeEnginesExecutedPerLanguage=true`. Esto acredita ejecución de los tres motores en la prueba de runtime, no aceptación lingüística ni comprensión profunda.
- El runner eliminó el directorio temporal al terminar. Esta ejecución no demuestra retención persistente del checkpoint privado; esa capacidad sigue pendiente de comprobar con almacenamiento cifrado configurado y una recuperación verificable.

### Cambios de código de esta tanda
- Commit `f9bd81fca173736bb18a0b2061e2038a091f5f4c`: el constructor de `Runtime30NeuralEngine` valida `topK` inmediatamente (entero entre 1 y 32), en lugar de aplazar el error hasta la primera inferencia.
- Commit `fd9845916f46c7fc6be60c46445784731877ddb7`: regresión que cubre valores 0, negativos, fraccionarios, superiores al máximo, NaN e infinito, además de los límites válidos 1 y 32.
- CI del commit de pruebas: [run #47753145831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145831) terminó con **success**. Build/type-check y suite completa de Área 1 + benchmark: success; auditoría de 30 paquetes y muestras originales: success; operaciones históricas de Tatoeba, UD y otros corpus no incluidos en la allowlist: **skipped**. Matriz Node.js 26: Ubuntu, Windows y macOS **3/3 success**.
- Regresión/política: [run #47753145889](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145889) terminó **success**: **2.431/2.431 pruebas PASS**, 0 fallos; guardas de autorización/política **9/9 PASS** y verificación explícita de que ese workflow no ejecutó adquisición ni entrenamiento de corpus.
- Integración transversal [run #47753145830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145830): build/type-check de Áreas 1, 2 y 3 y análisis de borradores sintéticos en 30 idiomas ya completados; las suites unitarias e integración transversal seguían en curso al último control.
- Nuevo entrenamiento dedicado [run #47753145890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145890): creado por el cambio de código y pendiente de iniciar job en el último control; no se atribuye un nuevo entrenamiento hasta que el workflow termine en success.

- Actualización posterior de CI: [run #47753436426](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753436426) **success**; build/type-check y controles de política/licencias pasaron, con pruebas sintéticas propias y arnés de frontera de corpus. No descargó ni entrenó textos externos.
- Integración transversal [run #47753145830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145830): finalizaron en success los builds de Áreas 1, 2 y 3, las tres suites unitarias, la auditoría del corpus QA IA de 30 idiomas/97 variantes y las pruebas reales de integración transversal. Sin embargo, el job fue marcado **cancelled** al terminar; por ello no se registra como workflow completo exitoso, aunque los pasos funcionales mencionados sí constan como success.
- El workflow de adquisición y entrenamiento [#47753145890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753145890) sigue en estado **pending** y todavía no tiene jobs; no se atribuye adquisición nueva ni entrenamiento nuevo a esta ejecución. El último entrenamiento completo con evidencia continúa siendo #47634270675.

### Control de fuentes y cobertura
- Se inspeccionó el registro canónico existente: **141 entradas**, distribuidas en **30 idiomas**, SHA-256 del blob `366176e384198fdfff40497987427ea3f8d90409`. Esta tanda no añadió, quitó ni modificó entradas de la allowlist.
- Se mantiene la obligación de verificar individualmente licencia CC0 1.0/dominio público, procedencia, idioma/variante, integridad y hashes. No se deben adquirir fuentes fuera del registro vigente ni ampliar el registro durante esta tanda.
- La ejecución de entrenamiento cubre 30 idiomas base; no demuestra entrenamiento independiente de las 97 variantes. Los recursos regionales, las capas lingüísticas productivas y la evaluación IA por tag exacto deben contabilizarse separadamente.
- El entrenamiento especialista sigue siendo autosupervisado y distribucional: sus hashes/observaciones no son anotaciones morfológicas, árboles sintácticos, sentidos, modismos ni notas culturales validadas. La evaluación IA debe medir las capas productivas en runtime y conservar abstenciones y contradicciones.
- Persisten como límites: el predictor neuronal actual es de siguiente punto de código, no un modelo generativo de lenguaje ni un parser semántico; el NLL de holdout no mide comprensión; una sola época no demuestra convergencia; el checkpoint generado en runner fue eliminado.

---

## 2026-12-06 — validación de etiquetas en preentrenamiento especialista

- Se corrigió un hueco real en el motor lingüístico: el preentrenamiento de corpus aceptaba cualquier etiqueta no vacía, aunque no perteneciera al catálogo o fuera una variante no aprobada. Ahora exige una etiqueta canónica exacta del catálogo RUNTIME-30 antes de incorporar documentos.
- Se añadieron regresiones para idioma desconocido, variante no aprobada y etiqueta con espacios externos.
- Commits: `0a76372d341fe9b33516b9807b06661ee30942ea` (validación) y `af7d034decd3120b8e7b010db99abfb63782339f`, `d88765788057cc5fdc1ae7e66ed910794c213476` (prueba y ajuste de caso).
- Validación pendiente: estos commits aún requieren CI/build y ejecución de la suite. No se declara PASS hasta obtener los resultados.
- El cambio no añade corpus ni altera pesos: evita contaminar los perfiles especializados con documentos asignados a idiomas o variantes no admitidos.

---

## 2026-12-06 — orden determinista del ledger de checkpoints privados

- Motor estadístico / trazabilidad: el bundle privado ya no ordena las versiones de fuente mediante `localeCompare`, que puede variar con ICU/locale del host. El ledger ahora usa comparación ordinal estable por `sourceVersionId`.
- Integración y reproducibilidad: se añadió una regresión que exige que el ledger serializado mantenga ese orden ordinal.
- Commits: `8195d4a716bb2631db1144fa373327c9f28c7cf0` (entrenador) y `0a78856a9c9fa29452146f99c5bff73f7d88bd8d` (prueba).
- La ejecución de entrenamiento #47649392826 fue cancelada por la actualización posterior de `main`; no se cuenta como entrenamiento de esta revisión. La CI focal #47649392779 está pendiente de jobs/resultados al momento de esta anotación.
- No se añadieron fuentes a la allowlist, no se almacenó texto bruto en el repositorio y no se publica ningún checkpoint. La prueba comprueba orden del ledger, no mejora de comprensión lingüística.

---

## 2026-12-06 — ampliación expresa de autorización de fuentes para RUNTIME-30

- Corrección confirmada por el propietario: las 30 fuentes originales no son un límite. Se autoriza incorporar y utilizar tantas fuentes adicionales como sean necesarias para el desarrollo y entrenamiento privado de los motores estadístico y neuronal propios.
- No hace falta solicitar una autorización adicional por cada nueva fuente. Sí es obligatorio verificar cada obra/recurso individualmente como CC0 1.0 o dominio público comprobable, registrar procedencia, idioma/variante, jurisdicción, evidencia de derechos, versión y hashes, y añadirla a la allowlist versionada antes de adquirirla.
- Se mantiene la exclusión de licencias no compatibles/no verificadas, código/modelos/pesos de terceros, texto bruto en el repositorio público o logs, y publicación de checkpoints privados.
- Documento de autorización actualizado en el commit `e9bd2ea1cf8009fe10f4ee147aca137b22b9fbb4`.
- Estado de implementación: la política documental ya refleja el permiso ampliado; los validadores y entrenadores todavía contienen supuestos de exactamente 30 fuentes (una por idioma) y deben generalizarse para múltiples fuentes por idioma antes de que el entrenamiento pueda consumir la ampliación. No se declara todavía que la adquisición ampliada esté implementada ni ejecutada.
- Inspección inicial de la colección CC0 fijada `tideswellgroup/multilingual-classics-markdown`: manifiesto de 144 obras; 103 entradas candidatas corresponden a los 30 idiomas objetivo tras excluir notas de derechos problemáticas, pero muchas son demasiado breves para el mínimo actual de muestra y requieren filtrado/validación individual. No se han añadido ni entrenado todavía esas 103 entradas.

---

## 2026-12-06 — Evaluación lingüística: calidad de evidencia por idioma/variante

- El informe IA ya no permite que fixtures sintéticos de contrato ni texto real sin anotación acrediten celdas lingüísticas aprobadas. Pueden seguir midiendo funcionamiento del pipeline, robustez y ejecución, pero no comprensión correcta.
- Solo pueden cubrir una celda de aceptación interna los casos con fuente `project-original`, `ai-original` o `authorized-external`, además de requerir resultado pass, implementación completa, ejecución runtime y CI aprobada. Las fuentes externas siguen sujetas a la allowlist exacta, licencia y procedencia verificadas.
- Se añadieron regresiones para los dos tipos que no deben contar y para casos externos autorizados con y sin CI aprobada.
- Commits: `68346ee164e8f3c602c347b6d1be5263cd715756` (ledger) y `1acfaeeb09b3cd15c976763e2dcc84985be97f28` (tests).
- No se encontraron workflows asociados a este commit al consultar GitHub; por tanto, el cambio está implementado pero su CI sigue pendiente. No se afirma que las pruebas hayan pasado.
- Permiso de corpus vigente en el repositorio: `OWNER-CC0-PD-TRAINING-2026-12-05`. Autoriza únicamente el entrenador estadístico dedicado y el entrenador neuronal propio privado con la lista exacta de 30 fuentes CC0/dominio público. No autoriza Tatoeba, Common Voice, UD, LitBank, StorySparkQA, modelos/pesos/código externos, publicación de texto bruto ni incorporación de corpus al producto.
- Esta tanda no realizó adquisición ni entrenamiento nuevo: la herramienta disponible no permite lanzar manualmente el workflow de entrenamiento; los workflows recientes consultados aún no exponían jobs. La evidencia histórica #47617808857 sigue siendo histórica y no valida esta revisión.
- Estado de los cuatro frentes: estadística y motor especialista continúan con sus perfiles/candidatos; el entrenamiento neuronal mantiene shuffle de épocas reproducible pendiente de CI; la integración ya valida respuestas de motor; la evaluación ahora impide inflar aceptación con fixtures. No se atribuye cobertura lingüística aprobada a 30 idiomas/97 variantes sin casos y CI verificables.

---

## 2026-12-06 — RUNTIME-30: validación estricta de evidencia entre motores

- Integración: `1/src/runtime30-multi-engine-orchestrator.ts` ahora valida el contrato completo de cada respuesta antes de reconciliarla: motor y versión no vacíos, colecciones con forma correcta, estado de evidencia permitido, capa solicitada, idioma exacto, identidad única, procedencia no vacía, significado de score, score finito y spans UTF-16 dentro del texto analizado. También valida que los diagnósticos sean cadenas.
- Las respuestas malformadas se rechazan como fallo aislado del motor; los resultados válidos de los otros motores se conservan. La validación no incorpora texto de excepción a logs ni altera la política conservadora de contradicciones/abstención.
- Se agregaron regresiones adversariales para NaN, spans negativos/fuera de rango, procedencia vacía, sourceKind desconocido, scoreMeaning vacío, versión vacía y diagnósticos mal tipados.
- Commits: `c31e392ede5430690878e76da3763fdee0a2ca1c` (orquestador) y `5cebde55346a2f9e60bbd19f68454ce19567857d` (pruebas).
- CI de la revisión: #47640223043 (Área 1), #47640222983 (regresiones/guardas) y #47640223044 (integración transversal) fueron creadas pero aún no tenían jobs visibles al consultar. No se declara build ni pruebas aprobadas para esta modificación hasta obtener su resultado.
- Entrenamiento: se mantiene la evidencia histórica #47617808857 de adquisición/entrenamiento real con las 30 fuentes exactas y verificación de perfiles en 30 idiomas. No se pudo iniciar desde esta sesión una nueva ejecución de ese workflow para validar el cambio neuronal `8c330b1`; su regresión sigue pendiente de CI. No se han descargado ni añadido nuevas fuentes ni se han publicado textos/checkpoints.
- Estado honesto: se implementaron mejoras en estadística, especialista, entrenamiento neuronal e integración, pero la presente tanda no acredita nueva comprensión lingüística profunda ni evaluación completa de 97 variantes. El entrenamiento de cada nueva revisión, la retención privada de checkpoints y la evaluación de variantes siguen pendientes de evidencia.

---

## 2026-12-06 — motor neuronal propio: SGD multilingüe con orden de secuencias reproducible

- Se modificó `1/src/runtime30-neural-engine.ts`: cada época ahora recorre las secuencias de entrenamiento en un orden Fisher–Yates pseudoaleatorio, derivado de la semilla de entrenamiento. Las secuencias contiguas se mantienen intactas; no se mezclan caracteres entre límites de documento ni se destruye el holdout.
- El generador del orden de épocas es independiente del generador que inicializa los pesos. Así, la permutación de ejemplos no altera accidentalmente la inicialización y una misma semilla reproduce el mismo checkpoint y trayectoria de entrenamiento.
- Se añadió una regresión para comprobar reproducibilidad con igual semilla, variación de trayectoria con semilla distinta y conservación del número de ejemplos.
- Commits: `8c330b1341b723477bfd6df13937d133484b5ac8` (entrenador) y `2ef1f93672941ec7d9b019993ead4f141721d831` (regresión).
- Estado de validación de esta modificación: todavía no hay una ejecución CI asociada a estos commits; por tanto, el cambio está implementado pero no se declara compilado/testeado en CI ni entrenado con las 30 fuentes en esta revisión.
- Evidencia histórica separada: workflow #47617808857 SUCCESS entrenó con las 30 fuentes reales autorizadas, generó perfiles y checkpoints privados, y verificó el consumo runtime en los 30 idiomas. Sus artefactos privados se eliminaron del runner; el workflow no publicó artefactos. Esa ejecución antecede a este cambio de orden por épocas y no lo valida.
- Los cuatro frentes siguen abiertos: estadística determinista y perfiles; red neuronal de siguiente grafema (no LLM ni parser); especialista de nueve capas con límites de cobertura explícitos; orquestación que preserva evidencia/contradicciones y abstenciones. Las 97 variantes están catalogadas/ruteadas, pero esto no equivale a evaluación humana ni validación lingüística profunda de cada variante.

---

## 2026-12-06 — cierre de CI para la revisión estadística determinista

- La revisión `0ed79fe3e2434992d5193d12c4f494a7e999d800` quedó validada por CI de Área 1 #47639609807: build/type-check, suite completa y benchmark SUCCESS; matriz Node.js 26 en Ubuntu, macOS y Windows SUCCESS (3/3).
- La suite de regresiones RUNTIME-30 y guardas de política #47639609822 terminó SUCCESS. Esto valida las nuevas pruebas de orden determinista del perfil estadístico y del preentrenamiento especialista, junto con las guardas exact-allowlist.
- La integración transversal #47639609805 terminó CANCELLED; no se declara aprobada. El workflow dedicado de entrenamiento de las 30 fuentes #47639463666 también terminó CANCELLED; por tanto, esta revisión acredita compilación y regresiones, no un nuevo entrenamiento neuronal o estadístico real.
- Entrenamiento real previamente acreditado: #47617808857, con adquisición y entrenamiento privado desde las 30 fuentes exactas y verificación de consumo del perfil por el runtime en 30/30 idiomas. No se atribuye ese checkpoint histórico al código posterior ni se afirma que haya retención persistente del checkpoint.
- La mejora determinista afecta la serialización y el desempate; no cambia la cantidad de datos, hiperparámetros, pesos, rendimiento lingüístico ni la cobertura de variantes.

---

## 2026-12-06 — RUNTIME-30: determinismo estadístico y evidencia de CI

- Motor estadístico: se sustituyó `localeCompare` en la serialización del perfil, el orden de idiomas/licencias, los desempates de ranking y los resúmenes por comparación ordinal explícita. El scorer de evidencia también usa el mismo orden estable para empates. Esto elimina variaciones de artefactos/rankings causadas por ICU o locale del host.
- Se añadió una regresión que invierte el orden de entrada y exige perfiles serializados idénticos; también verifica que los empates estadísticos se ordenen de forma ordinal estable.
- Commits: `0774084ec703848ba792ca739a35ef5ca10145a2` (entrenador estadístico), `aeec5f6e718949c734ef730f140ba585c5ec35b9` (scorer) y `0ed79fe3e2434992d5193d12c4f494a7e999d800` (pruebas).
- Validación de la revisión estadística: CI de Área 1 #47639609807 en ejecución; suite de regresiones/política #47639609822 en ejecución; integración transversal #47639609805 pendiente. Ubuntu ya completó build/type-check de la nueva revisión; Windows y macOS y la suite completa seguían ejecutándose. No se declara PASS antes del cierre.
- En la revisión anterior, #47639463715 completó Node.js 26 en Ubuntu, macOS y Windows (3/3), pero su suite completa fue cancelada por el siguiente push; #47639463663 (regresiones sintéticas y guardas de política), #47639463661 (hard-stop de lanzadores Windows) y #47639463693 (guardas Common Voice/reference-only) terminaron SUCCESS. Esos resultados no sustituyen la CI de la revisión estadística nueva.
- Esta mejora aumenta reproducibilidad del motor estadístico; no añade corpus, no modifica pesos ni datos de entrenamiento y no eleva por sí sola la cobertura lingüística/variant ni la comprensión semántica.

---

## 2026-12-06 — RUNTIME-30: determinismo del preentrenamiento especialista y sincronización de permisos

- Se eliminó la dependencia de `localeCompare` para ordenar las claves hash de características y los resúmenes por idioma del preentrenamiento especialista. El orden del checkpoint ahora usa comparación ordinal explícita y no depende de la configuración regional del host.
- Se añadió una regresión que entrena el mismo conjunto de documentos en orden directo e inverso y exige resultados idénticos, incluidos el orden de idiomas y las características retenidas.
- Se alinearon los mensajes de las guardas de corpus con la autorización neuronal privada vigente del 2026-12-06: continúan bloqueados los adaptadores genéricos y todas las fuentes fuera de la allowlist exacta; se reconoce expresamente el entrenamiento estadístico y neuronal propio autorizado con las mismas 30 obras verificadas. No se modificó ni amplió la allowlist.
- Commits en `main`: `9fca64452f45c3470adffadbf11498c257b5a5e8` (orden determinista), `e4c1dd1e20ffb61678f117afecaeafcd3099349a` (regresión), `90cba4b18731db9d7f999cc42f7036f6f9e17972` y `9315a06d948927de4cb2f644fe5b6985b482ee3d` (alineación de guardas).
- Evidencia parcial de CI para el commit `9315a06`: regresiones sintéticas y guardas de política #47639463663 SUCCESS; hard-stop de lanzadores Windows #47639463661 SUCCESS; guardas históricas Common Voice/reference-only #47639463693 SUCCESS. La suite completa de Área 1 #47639463715, entrenamiento privado de las 30 fuentes #47639463666 e integración transversal #47639463623 seguían pendientes al registrar esta nota. Una ejecución anterior de Área 1 #47639420646 fue cancelada al actualizar `main`; no se cuenta como aprobada.
- El entrenamiento privado previamente confirmado #47617808857 completó adquisición, entrenamiento y prueba de consumo del perfil en los 30 idiomas; el documento de autorización registra que la retención persistente del checkpoint y la repetición con fronteras de secuencia corregidas siguen pendientes. Esta evidencia histórica no se atribuye automáticamente al código de los commits nuevos.
- Alcance: esta tanda mejora reproducibilidad y coherencia de permisos; no añade capacidades lingüísticas nuevas, no valida comprensión profunda y no aumenta el conteo de variantes evaluadas.

---

## 2026-12-06 — reporte privado del entrenamiento por idioma

- El JSON privado de entrenamiento incorpora ahora `tokenizationStrategy` en cada entrada de `specialistCorpusPretraining.perLanguage`, junto con conteos de tokens, oraciones y observaciones por capa.
- La prueba de integración valida que esos campos existan en los 30 idiomas y no contiene texto bruto ni vocabulario literal.
- Commits: `1aa7b3b3d27712a5d86d77d80142b9a85ab69e50` (reporte), `92b9c1271d4a1590022941199644e57f726e3309` (test).
- La ejecución de entrenamiento de la revisión anterior fue cancelada al actualizar la rama. Se requiere que el workflow se ejecute sobre el commit que contiene la corrección de regex y este reporte para validar el entrenamiento con la implementación actual.

---

## 2026-12-06 — trazabilidad del tokenizado durante entrenamiento privado

- El entrenador `1/scripts/train-approved-literature-runtime30.mjs` devuelve ahora un resumen por cada uno de los 30 idiomas con estrategia de tokenización, cantidad de tokens y oraciones; no incluye textos ni tokens literales.
- Se añadieron aserciones de integración para comprobar que los 30 idiomas aparecen una sola vez, tienen conteos no vacíos y que vietnamita utiliza la segmentación ICU cuando el runtime la ofrece.
- Commits: `508b70920ce065116315654c23a926d8536461ce` (reporte), `9a189bda91181be8b695f5d238f023e0f2f935bd` (regresión de integración).
- El workflow de entrenamiento real debe ejecutarse sobre esta revisión corregida para producir métricas nuevas; cualquier ejecución anterior al arreglo Unicode queda invalidada para evaluar el preentrenamiento especializado.

---

## 2026-12-06 — corrección inmediata tras regresión de tokenización

- La primera ejecución completa detectó un defecto introducido en la nueva ruta ICU: las expresiones Unicode `\\p{L}/\\p{M}/\\p{N}` quedaron doblemente escapadas en el código fuente y no reconocían letras/números. Esto dejó los contadores de tokens en cero y bloqueó el preentrenamiento especializado, lo que a su vez hizo fallar las pruebas de integración del entrenador.
- Se corrigieron las expresiones regulares en `1/src/runtime30-specialist-corpus-training.ts` para usar propiedades Unicode válidas. Commit correctivo: `8fd73b5de8f7fb7ffef02ff0c93946944db4fee8`.
- Los tres fallos observados en CI pertenecen al commit anterior `0d67fccc`: el fallo directo de tokenización y dos fallos en cascada del entrenador/overwrite. No se ocultan ni se cuentan como aprobados.
- El siguiente build y la suite completa deben verificar el commit correctivo; hasta entonces, la extensión ICU permanece pendiente de validación. La CI sintética/política había pasado en una ejecución anterior, pero no sustituye la suite completa.

---

## 2026-12-06 — segmentación por palabra en preentrenamiento especializado

- Se mejoró `1/src/runtime30-specialist-corpus-training.ts`: chino, japonés, tailandés y vietnamita usan ahora `Intl.Segmenter` con granularidad `word` cuando está disponible; esto evita tratar las sílabas vietnamitas separadas por espacios como si siempre fueran palabras completas. Si el runtime no ofrece segmentador, chino/japonés/tailandés mantienen un fallback explícito por punto de código y vietnamita conserva grupos Unicode de letras/números. Si el runtime no ofrece segmentador, se mantiene un fallback explícito por punto de código.
- El resumen por idioma registra `tokenizationStrategy` para que la procedencia del tokenizado sea visible y auditable. El esquema de checkpoint de preentrenamiento especializado cambia a `runtime30-specialist-corpus-pretraining/1.2.0`.
- Se amplió `1/tests/runtime30-specialist-corpus-training.test.mjs` para verificar estrategia, conteo de tokens y segmentación de oraciones sin espacios, además de la ruta vietnamita.
- Esto mejora la extracción de candidatos distribucionales para morfología, sintaxis, relaciones y secuencias; no convierte la segmentación ICU en análisis morfológico revisado ni en comprensión semántica.
- Commits: `1a43885bef48635032f017b6269a782e85fa9eb6` (implementación inicial), `0d67fccc80a69f405b666e67f7527583fa144168` (pruebas), `90df57a148e001d8c9380299e88c926df26e9d21` (extensión vietnamita), `5277117c763566f218ab764c8e32a526d0d4d563` (regresión vietnamita).
- Verificación pendiente: los nuevos cambios dispararon CI; no se declara build/regresión aprobados hasta observar el resultado del workflow. El entrenamiento real previo continúa en su workflow propio y no debe atribuirse a esta nueva versión hasta que se ejecute con el commit actualizado.

---

## 2026-12-06 — regresiones de fuga en cobertura de vocabulario neuronal

- Se amplió `1/tests/runtime30-neural-engine.test.mjs` para cubrir tres condiciones de `evaluateRuntime30NeuralVocabularyCoverage`: holdout externo permitido, rechazo de una fuente presente en el checkpoint de entrenamiento y rechazo de IDs externos sin `requireDisjointSources: true`.
- Commit de pruebas: `1ac22d8ab7268b59eda41a0e216f9aaf5f5021fb`.
- La prueba está añadida en `main`; su resultado queda pendiente de CI. No se contabiliza como aprobada hasta observar el workflow.

---

## 2026-12-06 — corrección de autorización del holdout de cobertura neuronal

- Se corrigió `1/src/runtime30-neural-engine.ts`: `evaluateRuntime30NeuralVocabularyCoverage` ahora utiliza el mismo resolvedor de procedencia que la evaluación NLL/top-1 (`resolveEvaluationSourceIds`). Antes ignoraba las opciones de evaluación y comparaba los IDs externos contra los IDs del checkpoint de entrenamiento, por lo que rechazaba un holdout realmente disjunto aunque estuviera autorizado.
- La corrección mantiene obligatorios `authorizedEvaluationSourceIds` y `requireDisjointSources: true` cuando se solicita evaluación externa disjunta; un ID de entrenamiento no puede pasar esa puerta.
- La prueba existente `measures vocabulary coverage on disjoint approved holdout sources` cubre el caso positivo con `holdout-en`; las regresiones de evaluación neuronal también cubren el rechazo de fuga de fuentes.
- Commit de implementación: `8b68640370f6495cc775f48fbc8a04e7fd89ccb7`.
- Estado de verificación al registrar esta nota: cambio escrito en `main`; compilación y CI posteriores todavía pendientes. No se atribuye PASS hasta consultar el workflow resultante.
- Alcance: corrección del control de procedencia/evaluación del motor neuronal. No cambia pesos, corpus, métricas de entrenamiento ni cobertura lingüística declarada.

---

> **PRECEDENCIA VIGENTE — 2026-12-06:** esta bitácora acumulativa registra decisiones históricas de RUNTIME-30. Las notas fechadas «reference-only», fuentes bloqueadas o pipelines omitidos describen sus respectivos cortes. La autorización transversal de datos externos para las áreas 1/2/3 está en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md). La allowlist de 30 fuentes sigue aplicando específicamente a los pipelines de entrenamiento estadístico/neural de RUNTIME-30; no es una prohibición general para DATA-30 ni COMPRENSIÓN-30.

## 2026-12-06 — corrección de separación real entre entrenamiento y holdout neuronal

- Auditoría del evaluador neuronal detectó una contradicción: la función se describía como evaluación de holdout disjunto, pero solo aceptaba `sourceId` ya incluidos en el checkpoint de entrenamiento. La prueba anterior reutilizaba los mismos IDs, por lo que no demostraba independencia de fuentes.
- Corregido `1/src/runtime30-neural-engine.ts`: ambos evaluadores (`evaluateRuntime30NeuralModel` y `evaluateRuntime30NeuralVocabularyCoverage`) admiten ahora una allowlist separada `authorizedEvaluationSourceIds` y exigen `requireDisjointSources: true`. Rechazan IDs vacíos, fuentes que se solapan con el entrenamiento y documentos que no pertenecen a la allowlist de evaluación. El comportamiento antiguo estricto se mantiene cuando no se pasan opciones.
- Añadidas regresiones con IDs de holdout independientes para dos idiomas y prueba de cobertura de vocabulario; también se verifica el rechazo explícito de fuga de datos y de configuración incompleta.
- Commits: `7d177ea36016e3a0cb3e2e356aadd7ea7483683c` (código) y `3cbfb416b76390975f76d587e5f6e857710f2828` (pruebas).
- Importante: el script de entrenamiento debe pasar en adelante una allowlist de IDs de evaluación realmente separada del conjunto de entrenamiento. Hasta verificar ese cableado y los resultados por idioma, no se declara holdout independiente ni evaluación neuronal validada.
 
---

## 2026-12-06 — scoring estadístico contextual y nueva tanda de CI

- El adaptador estadístico ahora puntúa fragmentos con el texto objetivo más el contexto anterior y posterior del mismo idioma solicitado. Es una tarea de evidencia ortográfica/documental, por lo que ambos lados son válidos; no se reutiliza el contexto futuro para la predicción neuronal del siguiente grafema.
- La evidencia devuelve solo longitudes UTF-16 y la política de uso del contexto; no devuelve ni registra el texto contextual. El tamaño combinado se limita con el mismo máximo configurado por el scorer de perfiles, para evitar una discrepancia entre el adaptador y el validador.
- Se añadió una prueba que comprueba el uso de ambos contextos y que sus contenidos brutos no aparecen en la respuesta. Commits: `f2423aea` (implementación), `ecd33c5c` (prueba), `f0deaa59` (alineación del límite).
- CI de la prueba [#47634962327](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634962327) y regresiones de política [#47634962332](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634962332) están en ejecución; no se atribuye PASS hasta que finalicen.
- El entrenamiento privado anterior [#47634270675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270675) completó validación de allowlist y preparación de directorio temporal; la adquisición/entrenamiento de las 30 fuentes seguía en ejecución. No hay métricas finales ni checkpoint v0.4.0 confirmados todavía.
- La integración entre áreas [#47634586733](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634586733) completó 34/34 pruebas reales de integración, y suites de Áreas 1 y 2; la suite de Área 3 terminó con 2.879/2.882 y tres fallos heredados de verificaciones LitBank/StorySparkQA. No se atribuyen a RUNTIME-30, pero la integración transversal completa permanece no aprobada.

---

## 2026-12-06 — endurecimiento del preentrenamiento especialista y regresiones aprobadas

- El preentrenamiento autosupervisado de las nueve capas especialistas ya conservaba únicamente claves de características hasheadas, pero utilizaba FNV-1a de 32 bits y agregaba directamente por ese hash. Eso permitía que una colisión teórica fusionara dos características distintas.
- Se corrigió `1/src/runtime30-specialist-corpus-training.ts`: las características exactas se agregan por clave literal solo en memoria transitoria; al crear el artefacto, cada clave se sustituye por SHA-256 de 64 caracteres. Ninguna clave literal se devuelve ni persiste. Se elevó el schema del checkpoint de `1.0.0` a `1.1.0` para identificar el formato nuevo.
- Regresión actualizada en `1/tests/runtime30-specialist-corpus-training.test.mjs`: comprueba el schema, hashes SHA-256 de 64 caracteres y unicidad de los identificadores retenidos. El entrenamiento sigue siendo autosupervisado/distribucional; no convierte frecuencias en anotaciones lingüísticas revisadas ni activa parses de producción.
- [CI RUNTIME-30 #47634270618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270618): TypeScript/build, **2.385/2.385 pruebas PASS**, **9/9 guardas PASS**, incluyendo la regresión del hash especialista y el control de no adquisición de corpus en ese workflow.
- [CI Área 1 #47634270643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270643): build, suite completa y benchmark aprobados; matriz Node.js 26 aprobada en Ubuntu, Windows y macOS. Las etapas históricas de Tatoeba, Common Voice, UD y otros recursos fuera de la allowlist quedaron omitidas; no se adquirieron fuentes adicionales.
- [Integración transversal #47634135550](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634135550): los builds de áreas 1/2/3, suites de áreas 1 y 2, auditoría de 30 idiomas/97 tags y las 34 pruebas de integración real terminaron correctamente. La suite de Área 3 tuvo 3 fallos de pruebas antiguas de LitBank/StorySparkQA porque sus adaptadores están bloqueados por la política de corpus; no son fallos de RUNTIME-30 ni de las 34 pruebas de integración. Se requiere reconciliar esas pruebas con la autorización independiente de Área 3 antes de declarar verde la suite transversal completa.
- El entrenamiento privado actualizado con schema especialista 1.1.0 sigue pendiente de que se ejecute el workflow dedicado [#47634270675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270675); no se declara todavía un nuevo checkpoint entrenado con este formato.
- Commits de esta tanda: `6e8f6d22d1555f16f816cba204be049990cc1dea` (implementación SHA-256) y `31178adb0535ba9ec2b0b2a05ec3280c6d8c5d58` (regresión).
 
---

## 2026-12-06 — corrección de regresión de contexto neuronal y revalidación

- El workflow transversal anterior [47623140765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47623140765) encontró una regresión en `tests/runtime30-neural-engine.test.mjs`: una prueba comparaba dos respuestas completas de solicitudes distintas y esperaba IDs de evidencia idénticos, aunque el motor ya asigna IDs únicos por solicitud. La comparación correcta es el payload de predicción (que debe ser idéntico cuando solo cambia el contexto futuro) y, separadamente, los IDs deben ser distintos.
- Corrección aplicada en `1/tests/runtime30-neural-engine.test.mjs`; commit `66476aadbdfac20a7da215c37fab752d0099b4fa`. La prueba conserva la verificación de que el contexto futuro no modifica la predicción y ahora también verifica la unicidad del ID.
- La corrección activó estas validaciones para el commit:
  - [47633971351](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47633971351): type-check, build, regresiones RUNTIME-30 y guardia de no adquisición de corpus; en ejecución al registrar esta nota.
  - [47633971428](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47633971428): suite completa Área 1, benchmarks y matriz Node.js 26; build y auditorías Unicode completados, suite completa en ejecución. Ubuntu y macOS ya completaron la matriz de conformidad Unicode; Windows estaba terminando el job.
  - [47633971497](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47633971497): entrenamiento privado de las 30 fuentes autorizadas; pendiente/encolado al registrar esta nota.
  - [47633971354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47633971354): integración transversal; pendiente/encolada al registrar esta nota.
- Entrenamiento real histórico verificable: [47621199460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47621199460) terminó correctamente. Su log acredita perfiles estadísticos para 30 idiomas y un predictor neuronal propio entrenado con 30 documentos/idiomas, 134.970 ejemplos de entrenamiento, 44.970 de holdout, 1 época, pérdida final 2,57099 y NLL de holdout 3,05050. El checkpoint fue temporal y se eliminó al terminar; no hay pesos persistentes ni públicos. Ese entrenamiento utilizó la arquitectura anterior con ventana de cuatro puntos de código; no se atribuye a la versión actual v0.4.0/ventana ocho. La repetición actual debe completar para acreditar el modelo vigente.
- No se amplía la allowlist ni se usan fuentes fuera de las 30 entradas exactas CC0/dominio público verificable. Los workflows y scripts que intenten Tatoeba, Common Voice, Universal Dependencies u otra fuente no incluida deben permanecer bloqueados por las guardas de política.
- Estado honesto: corrección de prueba implementada; validación de esta revisión pendiente de los workflows citados. No declarar aún la regresión aprobada ni entrenamiento v0.4.0 completado.

---

## 2026-12-06 — cierre de la validación de locale del adaptador especializado

- El adaptador del motor lingüístico especializado vuelve a validar la etiqueta exacta contra el catálogo canónico antes de ejecutar el runtime. Las etiquetas desconocidas o variantes no aprobadas se abstienen sin invocar recursos.
- Se añadieron pruebas que confirman la abstención para `xx`, `EN-us`, `es-MX` y `pt-AO`, y que una variante registrada como `pt-BR` sí alcanza el runtime.
- Esto protege las rutas de llamada directa, no solo las que pasan por el orquestador.
- Validación automatizada de este commit pendiente.

---

## 2026-12-06 — precisión del informe de holdout del entrenamiento

- Corregí una limitación textual obsoleta del informe: describía el holdout como el último 25% del libro, aunque el código ya separa un bloque de cada cuatro en 16 bloques distribuidos por toda la obra.
- La prueba del informe ahora exige que la descripción coincida con la separación intercalada y rechaza la descripción antigua.
- No cambia el algoritmo ni los datos: evita que los informes del futuro entrenamiento real contradigan el método efectivamente ejecutado.
- Pendiente de CI.

---

## 2026-12-06 — validación de variantes en inferencia neuronal

- La inferencia neuronal ahora consulta el catálogo canónico antes de seleccionar el embedding. Una variante no registrada ya no puede heredar silenciosamente el embedding de su idioma base.
- Se conserva la compatibilidad regional únicamente para variantes explícitamente catalogadas: por ejemplo, `pt-BR` puede utilizar un checkpoint `pt-PT` y declarar el fallback; `pt-AO` debe abstenerse mientras no esté aprobado en el catálogo.
- Se añadieron regresiones para etiquetas desconocidas, formas no canónicas, variantes no aprobadas y fallback regional autorizado.
- El cambio activa nuevamente la validación de Area 1 y el pipeline de corpus al tocar el motor neuronal. Compilación, pruebas y entrenamiento de esta revisión quedan pendientes de CI.

---

## 2026-12-06 — guardas de locale antes del análisis lingüístico especializado

- El adaptador del motor especializado valida ahora la etiqueta contra el catálogo canónico de RUNTIME-30 antes de invocar el runtime o acceder a recursos lingüísticos.
- Etiquetas desconocidas, variantes no aprobadas y formas no canónicas generan abstención explícita; las pruebas verifican que no se ejecuta el runtime en esos casos.
- Esto complementa la validación ya incorporada al motor estadístico y evita que una llamada directa al adaptador eluda la validación que normalmente realiza el orquestador.
- Cambios pendientes de compilación y CI al momento de esta anotación; no se declara validación aprobada hasta que termine la ejecución.
  
---

## 2026-12-06 — cobertura multiescritura y validación del motor estadístico

- El vocabulario neuronal deja de construirse únicamente con el top global de caracteres: ahora reserva una cuota de puntos de código por cada idioma de entrenamiento antes de completar los espacios restantes por frecuencia global. Esto evita que los caracteres frecuentes de unos pocos idiomas expulsen escrituras completas del vocabulario compartido.
- Se añadió una condición explícita: el tamaño del vocabulario debe permitir al menos un carácter por idioma más el token desconocido. Las regresiones cubren inglés, español, chino, árabe y tamil, y prueban que los caracteres de esas escrituras sobreviven al límite.
- El adaptador estadístico ahora resuelve cada etiqueta mediante el catálogo oficial de RUNTIME-30 y se abstiene ante idiomas desconocidos, variantes no autorizadas o etiquetas no canónicas; no produce rankings para una etiqueta inválida.
- Se añadieron pruebas para las abstenciones estadísticas y la cobertura de vocabulario multiescritura.
- Commit: `8b3d43d803e1fc9dd620f736b627c136043746ab` (reserva de vocabulario por idioma y pruebas multiescritura). Los cambios estadísticos y su documentación se agrupan en el commit de seguimiento.
- La compilación y las pruebas de esta última modificación están pendientes de CI; no se declara todavía aprobada la nueva cobertura ni entrenamiento completado.

---

## 2026-12-06 — eficiencia del motor lingüístico especializado

- El especialista ahora omite por completo el runtime lingüístico cuando la solicitud no contiene ninguna capa que le corresponda; por ejemplo, una solicitud solo de ortografía ya no dispara análisis morfológico/sintáctico innecesario.
- Los IDs de evidencia del especialista incorporan el contador de solicitud también para abstenciones y perfiles coincidentes, evitando colisiones al repetir análisis idénticos.
- Se añadieron regresiones que verifican que el runtime no se invoca en solicitudes ajenas y que los IDs cambian entre análisis repetidos.
- Commits: `8d889bcb858e01a11010960396e62b1a39cd7696` (motor) y `494f39cbc817121033c7de332e37d6d045967b8a` (pruebas).
- La integración entre áreas `47623140765` ya completó con éxito los builds independientes de las carpetas 1, 2 y 3 y las auditorías iniciales de los 30 paquetes/idiomas; las suites unitarias y pruebas cruzadas aún estaban en ejecución al actualizar esta nota.
- El workflow de entrenamiento `47623072174` fue cancelado por una nueva actualización de la rama antes de iniciar un job; no se considera entrenamiento ejecutado ni se declara un checkpoint nuevo. Se requiere una ejecución que llegue a completar el job.

---

## 2026-12-06 — correcciones de integración neuronal y trazabilidad de evaluación

- El adaptador neuronal ahora respeta `requestedLayers`: si `orthography` no fue solicitada, omite la inferencia de siguiente punto de código y no emite evidencia fuera del contrato.
- Los IDs de evidencia neuronal incluyen un contador por instancia para evitar colisiones cuando se repite una solicitud idéntica. Se añadieron regresiones para ambos comportamientos.
- Se corrigió el reporte del holdout de entrenamiento: el split real reserva cada cuarto bloque de 16 bloques contiguos (25% intercalado), no el último 25% del texto. El reporte y las pruebas ahora describen el método real.
- Commits: `56e9837e7b5cabbc619aac84da1c5b557d2e1d34` (motor neuronal), `9cfcba568dcc272daa4a5e762945810d97422480` (pruebas neuronales), `df1ad24d5de37a31e3f4b3e954022b490cadd852` (metadatos holdout) y `b56f5dd60594115b115601028839eee43d641ac4` (regresiones holdout).
- La ejecución de entrenamiento dedicada se activó para el commit `9cfcba568dcc272daa4a5e762945810d97422480` (run `47623072174`); la verificación técnica también se activó (run `47623072291`). Ambos estaban pendientes al consultarse. No se declara nuevo checkpoint ni build aprobado hasta que terminen.
- Límite técnico actual: el modelo neuronal sigue siendo un predictor de siguiente punto de código con ventana de cuatro caracteres; el entrenamiento real no demuestra comprensión semántica. Las capas lingüísticas sin recursos revisados continúan absteniéndose explícitamente.

---

## 2026-12-06 — redacción de errores del motor lingüístico especializado

- El adaptador del runtime lingüístico ya no expone el mensaje crudo de errores rechazados; conserva el código estable y redacta los detalles para evitar que un parser/validador filtre fragmentos del manuscrito.
- Se añadió una regresión con texto señuelo que debe permanecer ausente de la respuesta diagnóstica.
- Commits: `c6d18a55f33e7b35ab06fddcad0ca9e0887b888c` (implementación) y `c91ecfc38816da44b7f52d8d4f7a8db2002ff116` (pruebas).
- CI pendiente para estos commits.

## 2026-12-06 — identidad estable de evidencias estadísticas

- El adaptador estadístico asigna ahora un identificador incremental a cada análisis, incluso cuando el mismo texto/idioma se procesa varias veces en una misma sesión.
- Esto evita colisiones de IDs al acumular evidencias de ediciones repetidas y mejora la trazabilidad del ledger sin alterar las puntuaciones del perfil.
- Se añadió una regresión para dos análisis idénticos consecutivos.
- Commits: `5aa200562ca09045ad9d7310514b982daf1dda07` (implementación) y `3669a5dab5a1f313726c6fc0de53e058e07c8a66` (pruebas).
- CI pendiente para el commit de pruebas.

## 2026-12-06 — corrección de compilación detectada por CI

- El workflow `RUNTIME-30 — reference-only policy and regression verification` (run `47622683642`) detectó un error TypeScript en la validación de tags del entrenador neuronal: el acceso a `canonicalTag` no estaba correctamente estrechado por el tipo discriminado.
- Se corrigió resolviendo el tag una sola vez y estrechando explícitamente el resultado antes de leer `canonicalTag`.
- Commit correctivo: `48d89ca10a3a81aed2419790d0f4a8e977c87a49`.
- El run fallido corresponde al commit anterior `c68dd9b59537e0f61860c22e6bb627a6d66531f7`; no debe interpretarse como fallo de la corrección posterior. La nueva ejecución para el commit correctivo todavía no aparece disponible en Actions.
- Por tanto, el error está corregido en código, pero el build y la suite completa siguen **pendientes de revalidación**.

## 2026-12-06 — contratos de evidencia estrictos entre motores

- El orquestador valida ahora cada evidencia antes de agregarla al ledger: motor emisor, idioma exacto solicitado, capa solicitada, ID no vacío y unicidad del ID dentro de la respuesta.
- Una respuesta que viole el contrato se rechaza como fallo aislado de ese motor; los otros motores continúan y sus evidencias válidas se conservan.
- Se añadieron regresiones para idioma/capa incorrectos y IDs duplicados.
- Commits: `af6de55401760005607d5a3703c23794a6135876` (implementación) y `c04e223cd920f13b5fdda2374803f9299445bc52` (pruebas).
- CI aún pendiente para este último cambio.

## 2026-12-06 — protección de privacidad en fallos del orquestador (integración)

- El orquestador ya no copia `Error.message` de motores a los diagnósticos. Las excepciones pueden incluir fragmentos de manuscritos, corpus o datos privados; ahora se conserva el registro del motor/código y se emite un mensaje genérico de redacción.
- Se actualizó la regresión que comprueba fallo parcial y se añadió una prueba con un fragmento señuelo para verificar que no aparece serializado en los fallos.
- Commits: `f614f5177b8c2047c85dedbc3ea945fe1da99384` (código) y `c68dd9b59537e0f61860c22e6bb627a6d66531f7` (pruebas).
- **Validación pendiente:** Actions todavía no ha confirmado build ni suite de motores para estos cambios.

## Política de corpus aplicada — actualización de autorización 2026-12-06

- La autorización del propietario `OWNER-CC0-PD-TRAINING-2026-12-05` permite entrenamiento estadístico privado con las 30 fuentes exactas de `data/external-corpus/authorized-literature-sources-v1.json`.
- La ampliación `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` autoriza además entrenamiento privado del motor neuronal propio con esas mismas 30 fuentes exactas. Esta autorización posterior sustituye la nota histórica de uso exclusivamente para validación; no amplía la allowlist.
- Solo se admiten CC0 1.0 o dominio público verificable por obra y jurisdicción. Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA y cualquier fuente fuera de la lista siguen bloqueados.
- El pipeline dedicado `train-approved-literature-runtime30.mjs` adquiere, verifica, divide, entrena los perfiles estadísticos y el predictor neuronal propio, evalúa un holdout interno y comprueba el consumo por el runtime. No equivale a un corpus anotado ni a validación gold.
- Texto bruto y OCR son transitorios; no se suben ni versionan. Los perfiles derivados, checkpoints y reportes deben permanecer privados, fuera del repositorio, con hashes y procedencia. No se incorporan automáticamente al producto.
- Los adaptadores genéricos/legacy permanecen bloqueados. No copiar código, pesos ni modelos de terceros.

---

## 2026-12-06 — validación estricta de idioma y procedencia en el entrenamiento neuronal

- El entrenador propio ahora rechaza identificadores de fuente vacíos, texto vacío, tags desconocidos y tags no canónicos antes de crear vocabulario o parámetros.
- La validación usa el catálogo local RUNTIME-30; no incorpora servicios ni modelos externos y no amplía la allowlist de fuentes.
- Se añadieron regresiones para tags mal formados/no catalogados y sourceId vacío incluso si aparece en el conjunto permitido suministrado.
- Commits: `e401700b45074bac63bd3b6b2f518a3bdd03139e` (implementación) y `8d91ad864b18b04533780d3f0eca1db57b0c21b4` (pruebas).
- **CI pendiente:** no hay todavía un resultado de build/type-check ni de la suite neuronal para estos commits; no se declara validado hasta consultar Actions.

---

## 2026-12-06 — reconciliación por capa para evitar falsos conflictos entre motores

- Se corrigió `src/language-engine-contracts.ts`: la reconciliación ya no considera que dos evidencias compatibles de capas distintas (por ejemplo, morfología y sintaxis) sean automáticamente ambiguas.
- Ahora compara conflictos entre evidencias solo cuando comparten idioma, capa y spans superpuestos. Las lecturas competidoras dentro de una misma capa siguen provocando abstención conservadora; una contradicción superpuesta también bloquea la selección.
- Cuando hay evidencia `supported` no conflictiva en capas independientes, se pueden seleccionar conjuntamente y el ledger completo se conserva.
- Se añadieron dos regresiones en `tests/language-engine-contracts.test.mjs`: selección simultánea de capas independientes y conflicto limitado a la misma capa.
- Commits en `main`: `70e5d8fc7ebcbd52269772690ff910c87f363a3e` (implementación) y `0993e8af572d7f418302ff93b8f7b70b11dcdb9a` (pruebas).
- **Validación pendiente:** aún no hay resultado de CI asociado al commit de pruebas; no se declara build ni pruebas aprobadas para este cambio hasta verificar Actions.

---

## 2026-12-06 — resultado verificable del holdout estratificado

- CI `47622184814` terminó en `success`: TypeScript/build y guardas de política aprobados; suite reportó `349 pass / 0 fail`.
- El commit validado incluye el split intercalado 16 bloques/25% holdout y las pruebas de no pérdida, no duplicación y cobertura de varias regiones del texto.
- El pipeline privado de entrenamiento real desde las 30 fuentes exactas tiene una ejecución dedicada pendiente/encolada `47622165056`; la ejecución anterior `47621199460` seguía activa al consultar GitHub. No atribuir a este nuevo split un checkpoint final hasta que termine la ejecución de entrenamiento.
- La repetición de validación de runtime y QA multiplataforma continúa separada de la suite sintética; los tres motores no se declaran lingüísticamente completos por haber pasado regresiones de infraestructura.

---

## 2026-12-06 — límites de latencia por motor y trazabilidad de fallback neuronal

- Integración: el orquestador ahora impone un deadline independiente por motor (5.000 ms por defecto, configurable 1–60.000 ms). Un motor lento produce `ENGINE_TIMEOUT`; las evidencias de los motores que sí respondieron se conservan y el resultado se marca parcial. El deadline no afirma cancelar físicamente un trabajo que no admita cancelación.
- Neuronal: la inferencia ahora distingue locale de entrenamiento exacto frente a fallback por lengua base. El payload expone `requestedLanguageTag`, `modelLanguageTag` y `languageResolution`; sin embedding exacto ni de la misma base, el motor se abstiene. Esto evita contabilizar un fallback como entrenamiento de variante.
- Regresiones añadidas para timeout aislado, validación de límites, fallback regional explícito y abstención por falta de embedding.
- Commits: `f44229b656afb239a7d94d16d6d3aa6c620599a9`, `795b18d169f56dba03ff008a47f1b6f6bdc25d6e`, `9eeba5c5e2baaebcaeea96d0a74479b90adb7899`, `8856acbc582f016bc144e9f7897deba9649bc214`.
- CI de estas modificaciones está pendiente de ejecución final. El workflow de adquisición/entrenamiento de las 30 fuentes CC0/dominio público continúa en cola/ejecución según GitHub Actions; no se afirma nuevo checkpoint validado hasta obtener resultado terminal.

---

## 2026-12-06 — endurecimiento de integración y ejecución multilingüe

- Orquestador: `createRuntime30EngineRequest` valida tags BCP 47 canónicos exactos del catálogo, capas soportadas, tipos de texto/contexto y límites (1.048.576 unidades UTF-16 para texto; 65.536 para contexto combinado). No permite fallback a idioma base ni variantes desconocidas.
- Se añadieron pruebas adversariales para tags inválidos/no canónicos, variantes exactas, capas no soportadas, contexto mal tipado y exceso de límites. Se exportaron los límites como parte de la API pública.
- La arquitectura especialista sigue usando recursos aprobados por variante exacta y contexto explícito; cuando falta recurso conserva estado unavailable/abstention en vez de inventar un análisis. El orquestador conserva evidencias contradictorias de los tres motores.
- Commits de este bloque: `57693e2a3d9e7a73bec4664c88653a0548850bd5`, `77f23242cbafbce8a9e6170185e0d30c441284b1`, `78d205b9e9603d37d038f9141e67879df0459a47`, `ab0bb466f9bac52ab5d9c49d460528da125382ec`.
- Entrenamiento externo: el permiso vigente corresponde solo a las 30 obras exactas del manifiesto CC0/dominio público verificable. El workflow privado `47621199460` sigue ejecutando adquisición, entrenamiento y verificación; no se amplía la allowlist. Textos brutos y checkpoints permanecen fuera del repositorio.
- CI de este nuevo commit todavía debe concluir; no se atribuye PASS hasta revisar los resultados.

---

## 2026-12-06 — primera adquisición y entrenamiento neuronal privado 30/30 verificados; ledger IA implementado

### Entrenamiento real completado
- Workflow GitHub Actions [`47618690814`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47618690814), commit de ejecución `6bddc472aa1c5c62881a1e5dcff72f64ef78b7f4`: **success** en adquisición, entrenamiento, consumo por runtime y limpieza final.
- Adquisición: **30/30 idiomas**, una fuente exacta por idioma de la allowlist, **6.000 puntos de código por idioma**; total **180.000**. Cada fuente se dividió 75/25: 4.500 puntos de entrenamiento y 1.500 de holdout.
- Entrenamiento estadístico: perfil Unicode n-gramas de 30 idiomas, 150 registros; tamaño 6.898.255 bytes; SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`.
- Entrenamiento neuronal propio v0.3.0: 30 documentos, **134.970 ejemplos**, ventana de contexto de cuatro puntos, una época; pérdida final de entrenamiento **2,570987**. Holdout interno disjunto: **44.970 ejemplos**, NLL **3,050505**. Estas métricas miden predicción de siguiente punto de código, no comprensión semántica ni calidad lingüística general.
- Checkpoint privado generado durante la ejecución: **50.631 bytes**, SHA-256 `54e9bed5d8460b46760145e2b117a452f75c7ceb021db0623801875a1571b3e9`. El perfil estadístico y el checkpoint fueron consumidos/verificados por el runtime en **30/30 idiomas** y el bundle de tres motores se ejecutó en 30/30.
- Privacidad: `rawTextPersisted=false`, `rawTextUploaded=false`; la limpieza final del runner terminó correctamente. El checkpoint no se conserva ni se publica: esta ejecución acredita entrenamiento y verificación efímeros, no una copia persistente privada disponible para reutilización.

### Ledger de evaluación interna por IA
- Incorporado `src/runtime30-ai-evaluation-ledger.ts`, exportado desde `src/index.ts`, con tests en `tests/runtime30-ai-evaluation-ledger.test.mjs`.
- Deriva estados por tag exacto de catálogo: 30 idiomas base y 97 tags totales. Matriz de 6 dimensiones × 5 escenarios; no hereda aceptación entre idioma base y variante.
- `accepted-internal` exige cobertura completa, implementación completa, ejecución del runtime y CI aprobada. La matriz no está todavía poblada con 97 evaluaciones completas: **no se declara aceptación lingüística por la existencia del ledger ni por los tests de contrato**.

### Validación y corrección
- CI focal [`47620648919`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47620648919): **349/349 pruebas PASS**.
- La ejecución de entrenamiento [`47620867638`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47620867638) falló en el paso de compilación/verificación antes de adquirir fuentes: TypeScript detectó un parámetro implícito `any` en el ledger. Se corrigió con tipo explícito en commit `c7914b439ecb17e9fee18388c54e497f4b3217cb`; esa ejecución fallida no descargó ni entrenó corpus.
- En el commit corregido, Node.js 26 pasó en Ubuntu, Windows y macOS (**3/3**); builds TypeScript de Áreas 1, 2 y 3 pasaron. Las suites completas de Área 1 y la integración cruzada están en ejecución; no se anticipa su resultado.
- Se requiere repetir el entrenamiento con el código corregido antes de considerar validado el checkpoint endurecido. La ejecución exitosa anterior acredita el modelo v0.3.0 y los datos; no acredita la validación adicional de checkpoint incorporada después.

---

## 2026-12-06 — integridad del checkpoint neuronal y trazabilidad del estado v0.3.0

- Frente neuronal: endurecida la validación del checkpoint privado. Ahora se rechazan dimensiones incoherentes, tensores no finitos, vocabulario duplicado o sin `<unk>` final, tags de idioma y fuentes duplicados/vacíos, metadatos de modelo ausentes, hiperparámetros inválidos y ledger de pérdidas por época incompleto o no finito.
- Regresiones añadidas: corrupción de procedencia, tags, vocabulario, ledger, pérdida y dimensiones; además, rechazo explícito de checkpoint sin ledger de entrenamiento.
- Documentación reconciliada: arquitectura de tres motores y guía neuronal actualizadas para describir el modelo contextual v0.3.0 (ventana de cuatro puntos, embeddings de idioma y posiciones relativas), sin presentarlo como parser o comprensión semántica.
- Commits de implementación: `d9010a9657013c284c9778fe7d128922d89b58fd`, `2b2ae988a93db012fd7800678be62560c5da0e0b`, `d3ce97465a1e0cb95793ee92a26520b1d7485d06`. Commits de documentación: `5458afa760324120799b8214b00efb7635207173`, `e2449267ae2d6b0d30e8488628606d72cc1045c0`.
- Evidencia CI previa al cambio: Área 1 [`47618690900`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47618690900) PASS en Node 26 (Ubuntu, Windows y macOS), build/type-check, suite y auditoría de paquetes propios. Integración cruzada [`47618690797`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47618690797) PASS.
- Estado de validación de los nuevos cambios: la ejecución focal [`47620572341`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47620572341) y las suites completas asociadas al commit `d3ce974` están en curso/cola; no se atribuye PASS hasta que concluyan. El entrenamiento real más reciente [`47620581847`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47620581847) está en cola; no se declara checkpoint neuronal real entrenado ni persistido.
- Alcance no alterado: solo las 30 fuentes exactas de la allowlist; texto bruto y pesos/checkpoints fuera del repositorio público; sin modelos, pesos, código o servicios neuronales de terceros. La cobertura objetivo sigue siendo 30 idiomas y 97 variantes, sin inferir aceptación de variantes a partir de cobertura de tags.

---

## 2026-12-06 — entrenamiento neuronal conectado al corpus autorizado e integración concurrente de motores

## 2026-12-06 — los tres motores ya tienen adaptadores al contrato común

### Nueva iteración neuronal v0.2.0 — implementación pendiente de CI

- Sustituido el predictor de contexto de un único carácter por una arquitectura propia de ventana de cuatro puntos de código, embeddings compartidos de caracteres y embeddings aprendidos por idioma, proyección `tanh` y cabeza softmax.
- La inferencia y el evaluador holdout usan ahora el mismo contexto de cuatro puntos y el embedding de idioma; se valida la presencia del idioma en el checkpoint.
- El checkpoint cambia de `runtime30-char-context-v1` a `runtime30-char-context-window-v2`; los pesos v1 no se reinterpretan ni migran.
- Añadidas pruebas de esquema, embeddings por idioma, rechazo de idioma ausente y condicionamiento multilingüe. El cambio está en main en commits `001e5eca`, `45203a0f`, `d73c9dc8`, `114c987a` y `57909f92`.
- **No declarar todavía la nueva arquitectura compilada ni aprobada:** CI está ejecutándose. El modelo continúa limitado a predicción ortográfica local; no equivale a comprensión semántica o sintáctica.
- El workflow de adquisición/entrenamiento con las 30 fuentes exactas `47613339752` permanece en ejecución en el paso de adquisición/entrenamiento. No se ha obtenido un reporte final ni un checkpoint verificable de esa ejecución.


## 2026-12-06 — regresiones de motores y políticas aprobadas
- Repetición completa `47613605644`: **PASS**, TypeScript/type-check, compilación y `npm test`; **2.339 pruebas aprobadas, 0 fallidas**, más 9 guardas de autorización/política aprobadas. Quedaron verificadas las pruebas de adaptadores estadístico y lingüístico, orquestación concurrente, preservación de contradicciones, bundle de tres motores y evaluación neuronal holdout. Los dos fallos previos de sintaxis JavaScript y de expectativa de diagnóstico ya están corregidos.
- El entrenamiento con textos reales sigue en el paso de adquisición/entrenamiento del workflow `47613339752`; compilación y verificación de la allowlist pasaron. Aún no hay resultado final de adquisición ni checkpoint validado.

- **Regresión completa separada:** workflow `47613339797` ejecutó type-check/build y `npm test`, pero falló por dos problemas de pruebas: `language-engine-contracts.test.mjs` contenía anotaciones TypeScript dentro de un archivo JavaScript y el test de abstención del especialista exigía una frase de diagnóstico demasiado específica. Ambos se corrigieron en commits `0f67fdc` y `c3672b1`; la repetición completa `47613605644` sigue en curso. El workflow de 349 pruebas verdes es una suite distinta y no sustituye este gate.


- CI de RUNTIME-30: workflow `47613339720` completado con éxito; compilación/type-check y **349 pruebas aprobadas, 0 fallidas** en el job `Build, synthetic RUNTIME-30 regressions and license-aware policy guards`.
- CI de guardas de política: workflow `47613339750` completado con éxito; las pruebas sintácticas y de política de fuentes bloqueadas pasaron.
- La batería incluye cobertura de los 30 idiomas y pruebas de catálogo/runtime para los 97 tags regionales. Esto prueba que los tags se ejecutan en las pruebas del runtime; no demuestra que cada variante tenga recursos lingüísticos profundos, datos externos propios o generalización validada.
- El workflow de adquisición/entrenamiento `47613339752` superó la verificación de allowlist, compilación y contratos; la etapa de adquisición de las 30 fuentes, entrenamiento estadístico/neural y verificación del runtime está ejecutándose. Hasta que termine no se reportan cantidades adquiridas, perfil estadístico real final ni checkpoint neuronal validado.



- Añadido `Runtime30CharacterNgramStatisticalEngine`: valida el perfil privado y devuelve candidatos ortográficos trazables sin asignar idioma ni convertir log-likelihood en confianza.
- Añadido `Runtime30LanguageDocumentSpecialistEngine`: conecta el runtime lingüístico propio y convierte resultados de morfología, sintaxis, relaciones gramaticales, semántica contextual/relacional, pragmática y reconciliación en evidencias. Si faltan recursos revisados, se abstiene explícitamente.
- Añadido `createRuntime30EngineBundle`: construye los tres motores propios con activos privados verificados. El orquestador los ejecuta en paralelo y conserva discrepancias y fallos parciales.
- Añadido `evaluateRuntime30NeuralModel`: evalúa un holdout disjunto y registra pérdida y exactitud top-1 por idioma/variante; el pipeline de entrenamiento conserva solo el 75% para entrenar y evalúa el 25% restante.
- Las nuevas suites cubren el adaptador estadístico, el adaptador lingüístico, la composición de tres motores, la reconciliación de contradicciones y la evaluación neuronal.
- La ejecución CI de adquisición/entrenamiento de esta tanda está encolada/pendiente al momento del registro. Hasta que finalice no se declara corpus adquirido ni modelo neuronal entrenado con datos reales.
- Cobertura objetivo de 97 variantes no equivale a cobertura demostrada: la allowlist contiene 30 obras (una por idioma base); la generalización regional, dialectal, temporal y de registro sigue sin demostrar.



- El pipeline dedicado `scripts/train-approved-literature-runtime30.mjs` ahora conserva en memoria solo la partición de entrenamiento del 75% de cada una de las 30 obras verificadas y la entrega al entrenador neuronal propio. La partición final del 25% permanece holdout; el texto bruto no se escribe, imprime ni sube.
- El mismo pipeline produce el perfil estadístico Unicode y el checkpoint neuronal separado, con SHA-256, manifiesto de procedencia, idiomas/variantes, cantidad de ejemplos, épocas y pérdida. Ambos artefactos se escriben con permisos privados fuera del repositorio. Los checkpoints de CI se eliminan al terminar el job; no se afirma persistencia privada de largo plazo.
- Añadido `src/runtime30-multi-engine-orchestrator.ts`: ejecuta estadístico, neuronal y especialista lingüístico en paralelo, conserva el libro completo de evidencias y contradicciones, y registra fallos parciales sin elegir ganador por puntuaciones sin calibrar. Añadidas pruebas contractuales y exportación pública.
- El workflow `area-1-runtime30-licensed-literature-training.yml` ya está configurado para activarse por cambios del pipeline autorizado; la ejecución de esta tanda fue observada en estado pendiente/iniciado. Falta revisar su conclusión y los logs antes de declarar entrenamiento real completado.



- Implementación añadida en `src/runtime30-neural-engine.ts`: modelo neuronal propio de contexto de un carácter (embedding, tanh, softmax), entrenamiento SGD determinista, inferencia top-k, serialización/validación de checkpoint e integración con el contrato común. Exports en `src/index.ts`.
- Suite añadida en `tests/runtime30-neural-engine.test.mjs`: determinismo, descenso de pérdida, bloqueo de fuentes no allowlisted, Unicode, round-trip de checkpoint e integración como evidencia candidata ortográfica.
- Guía añadida: `docs/RUNTIME30_NEURAL_ENGINE_BASELINE.md`.
- El baseline es un primer modelo neuronal acotado; no es LLM/Transformer, parser, ni comprensión contextual profunda. **No se ha ejecutado entrenamiento sobre las 30 obras ni existe checkpoint real validado**. El módulo de entrenamiento aún debe conectarse al cargador autorizado y ejecutarse de forma privada.
- La primera CI observada (#47612374525) compiló y pasó type-check, pero falló en una regresión de política obsoleta que aún afirmaba que solo se permitía entrenamiento estadístico. Se actualizó `tests/project-external-corpus-authorization.test.mjs` para reflejar el permiso neuronal del 2026-12-06. La suite de regresiones quedó omitida por el fallo previo; no se declara PASS. Los workflows principales de esa tanda fueron cancelados por commits posteriores y la última revisión no tiene todavía resultado CI consultable.
- Los cambios están en `main`; no se creó rama. El código, pruebas y documentación se incorporaron mediante commits individuales. Próximo gate: CI completa verde y corrección de cualquier fallo del baseline antes de conectar corpus y custodiar checkpoints privados.

---

## 2026-12-06 — primera implementación neuronal propia incorporada

- Añadido `src/runtime30-neural-engine.ts`: baseline neuronal entrenable de siguiente punto de código Unicode (embedding, capa tanh y softmax), entrenamiento SGD determinista, inferencia top-k, serialización/validación de checkpoint e implementación del contrato del motor neuronal.
- Añadida suite `tests/runtime30-neural-engine.test.mjs`: determinismo, descenso de pérdida, bloqueo de IDs fuera de la allowlist entregada, Unicode, round-trip del checkpoint e integración contractual.
- Añadida guía `docs/RUNTIME30_NEURAL_ENGINE_BASELINE.md`; exports públicos añadidos a `src/index.ts`.
- **No afirmar entrenamiento real con corpus externo:** el módulo está implementado, pero aún no se ha ejecutado en CI ni se ha conectado al cargador de las 30 obras autorizadas. No hay checkpoint privado real en esta entrega.
- Limitación explícita: modelo de contexto de un carácter; no es LLM, Transformer, parser ni comprensión semántica. El checkpoint serializado puede contener patrones memorizados y permanece privado hasta auditoría específica.
- Siguiente trabajo paralelo: conectar un cargador de manifiesto con verificación criptográfica y de licencia; construir pruebas estadísticas de perfiles y sesgo; extender los recursos lingüísticos y la evaluación adversarial; ejecutar CI y corregir todos los fallos antes de declarar integración.

---

## 2026-12-06 — autorización expresa para el motor neuronal y desarrollo simultáneo

- El propietario amplió expresamente los permisos RUNTIME-30 mediante `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`: se autoriza diseñar, implementar, entrenar, ajustar, evaluar, ejecutar e integrar un motor neuronal multilingüe propio.
- El entrenamiento neuronal privado puede utilizar exclusivamente las mismas 30 fuentes exactas de la allowlist `1/data/external-corpus/authorized-literature-sources-v1.json`, con verificación individual de licencia/procedencia. No se habilitan nuevas fuentes ni colecciones externas.
- Se autorizan checkpoints/pesos propios privados y trazables. Publicar o distribuirlos requiere auditoría específica de licencia, privacidad y memorización/regurgitación. Se prohíben modelos, pesos, código, APIs y servicios neuronales de terceros.
- Documento normativo: [RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md](docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md). Referencias actualizadas: `AGENTS.md`, `PROJECT_PERMISSIONS.md`, `docs/EXTERNAL_CORPUS_TRAINING_POLICY.md` y `docs/RUNTIME30_ARQUITECTURA_TRES_MOTORES.md`.
- Desarrollo simultáneo obligatorio: (A) motor estadístico, (B) motor neuronal propio, (C) motor lingüístico especializado, (D) integración y evaluación IA. Ningún frente espera a que termine otro; cada tanda debe registrar commits, pruebas, métricas, límites y siguiente trabajo.
- Estado de implementación: autorización concedida y documentada; el modelo neuronal aún no está implementado/entrenado. No contabilizar permiso como avance técnico ni afirmar entrenamiento hasta disponer de checkpoint reproducible, evaluación por idioma/variante y CI verificable.

---

## 2026-12-06 — directiva vigente y deuda técnica de evaluación

- No habrá validación humana externa obligatoria. El asistente asume evaluación IA, revisión adversarial, corrección y regresiones en las cinco capas para 30 idiomas y 97 variantes.
- Política canónica: [RUNTIME30_AI_EVALUATION_POLICY.md](docs/RUNTIME30_AI_EVALUATION_POLICY.md).
- El estado AI-evaluated por idioma/variante/capa está **pendiente de medición**; los contadores históricos 0/30 y 0/97 pertenecen a aceptación humana/gold anterior y no representan el avance actual.
- Deuda técnica identificada: loaders/manifiestos de recursos lingüísticos aún exigen dos referencias de revisores humanos. Deben admitir procedencia `ai-reviewed` trazable antes de activar recursos bajo la ruta de evaluación IA. No inventar revisores.
- La allowlist y los permisos de corpus no cambian.

---

> **POLÍTICA VIGENTE RUNTIME-30 — 2026-12-06:** no se requiere validación humana externa. El asistente asume la evaluación lingüística interna por IA, revisión adversarial, corrección y regresiones. Los contadores históricos `0/30` y `0/97` se referían a aceptación humana y no representan el progreso de evaluación IA. El estado AI-evaluated debe medirse y documentarse por idioma, variante y capa. Las autorizaciones vigentes son: entrenamiento estadístico `OWNER-CC0-PD-TRAINING-2026-12-05` y entrenamiento neuronal privado de modelo propio `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`; ambos limitados a las mismas 30 fuentes exactas de la allowlist. Véanse [política de evaluación IA](docs/RUNTIME30_AI_EVALUATION_POLICY.md) y [autorización neuronal](docs/RUNTIME30_NEURAL_ENGINE_AUTHORIZATION.md).

---

## 2026-12-05 — Segundo entrenamiento real autorizado RUNTIME-30 completado

- Workflow [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761): **success**. La adquisición, el entrenamiento estadístico, las pruebas de consumo por runtime y la etapa final de limpieza del runner terminaron correctamente.
- Cobertura procesada: **30/30 idiomas**, **150 registros** de las 30 fuentes exactas de la allowlist y **180.000 puntos de código muestreados** (máximo configurado: 6.000 por idioma).
- Perfil privado derivado: **6.898.255 bytes**, SHA-256 `ff5376301a0cfb1024ec106834b6d26a510579d2cfa62ee096b784fbf2eb5b42`; **30/30 idiomas** consumieron/verificaron el perfil mediante `processLanguageDocument`.
- Privacidad y tipo de entrenamiento en el informe: `rawTextPersisted=false`, `rawTextUploaded=false`, `neuralModelTrained=false`, `independentGoldValidation=false`. El workflow borró el directorio temporal que contenía textos, OCR y perfil. En Git queda únicamente la documentación agregada y el hash, no el corpus ni el perfil.
- Esto es un perfil estadístico privado de n-gramas de caracteres Unicode 1–3; no es modelo neuronal, parser morfológico/sintáctico, modelo semántico ni demostración de comprensión abierta.
- La CI focal del contrato semántico versionado [#47515713593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713593): build/type-check PASS, **343/343 regresiones PASS**, 0 fallos; **9/9 controles de licencia/autorización PASS**.
- La suite completa de Área 1 [#47515713606](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47515713606) sigue en ejecución al registrar esta entrada; no se le atribuye resultado final aún.
- El contrato semántico/morfológico vigente: reconciliación schema **1.3.0**, engine **0.7.0**; runtime documental schema **1.13.0**, engine **0.6.40**.
- La aceptación independiente sigue en **0/30 idiomas y 0/97 variantes**. El entrenamiento y la CI no se cuentan como validación gold ni como evaluación por hablantes competentes.

---

## 2026-12-05 — RUNTIME-30: verificación ampliada y FEATS de extremo a extremo

- CI de regresiones completas [#47514456807](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514456807): build/type-check PASS, **2.309/2.309 pruebas PASS**, 0 fallos; **9/9 controles de autorización/licencia PASS**. El workflow confirma que no invocó adquisición de corpus.
- Workflow Área 1 completo [#47514456778](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514456778): build, suite completa + benchmark, auditoría de los **30 paquetes de idioma propios** y verificación de las muestras originales finalizaron en success. Node.js 26 pasó en **Ubuntu, macOS y Windows: 3/3**. Los pasos antiguos de Tatoeba, Common Voice y Universal Dependencies quedaron skipped; no descargaron ni entrenaron esas fuentes.
- Integración morfosintáctica pública ampliada: los tests ejercitan el paso de FEATS completos desde paquete morfológico verificado a `processLanguageDocument` y `grammaticalRelationProfiles`; la matriz de 30 idiomas comprueba `Number`, y el caso inglés comprueba además `Case`, `Gender`, `Animacy`, `Definite`, `Aspect`, `Mood`, `Person`, `Tense`, `VerbForm` y `Voice`. Los fixtures son propios/sintéticos, no gold ni validación de hablantes.
- Reconciliación y runtime siguen en schema/motor **1.2.0/0.6.0** y **1.12.0/0.6.39**. CI focal previa [#47514235720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514235720): **339/339** pruebas y **9/9** guardas PASS.
- Entrenamiento autorizado: el único resultado completo confirmado continúa siendo [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) (30/30 idiomas, 90 registros, 120.000 puntos muestreados, 30/30 perfiles consumidos por el runtime). La repetición ampliada [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761) permanece en adquisición/entrenamiento, sin ejecutar aún la limpieza final; otra ejecución [#47514109548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514109548) está en cola. No se atribuye todavía un segundo entrenamiento terminado.
- Aceptación lingüística independiente: **0/30 idiomas y 0/97 variantes**.

---

## 2026-12-05 — RUNTIME-30: evidencia contextual, pragmática y morfosintáctica reforzada

- Reconciliación: schema **1.2.0**, engine **0.6.0**; runtime documental: schema **1.12.0**, engine **0.6.39**.
- Cada extremo de una dependencia preserva todas las lecturas morfológicas FEATS revisadas y el ledger comprueba que coincidan con la salida morfológica original. Una lectura, un rasgo o un span modificado/ausente no se acepta como evidencia íntegra.
- El ledger vuelve a calcular las decisiones de sentido y pragmáticas desde los spans citados, el score, el mínimo de pistas y el margen configurado. Comprueba límites de palabra Unicode y distancia máxima respecto de la expresión. Las puntuaciones no son probabilidades ni confianza calibrada.
- CI focalizada [#47514235720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514235720): build/type-check PASS, **339/339 pruebas PASS**, 0 fallos; controles de autorización/licencia **9/9 PASS**.
- Se añadieron pruebas de score alterado, distancia, pistas mínimas, empates y márgenes. Estas son regresiones del proyecto, no revisión humana ni gold.
- Entrenamiento autorizado: el resultado completo confirmado sigue siendo [#47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) (30/30 idiomas, 90 registros, 120.000 puntos de código y 30/30 perfiles consumidos por el runtime). La repetición ampliada [#47513452761](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47513452761) continúa en adquisición/entrenamiento y la limpieza del runner todavía no está completada; la siguiente ejecución [#47514109548](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47514109548) está en cola. No se contabiliza un segundo entrenamiento hasta que entrenamiento y limpieza acaben en success.
- Se mantiene exclusivamente la allowlist `OWNER-CC0-PD-TRAINING-2026-12-05`; los flujos históricos de Tatoeba, Common Voice y Universal Dependencies siguen bloqueados para adquisición/entrenamiento RUNTIME-30.
- Aceptación lingüística independiente: **0/30 idiomas y 0/97 variantes**. La CI y el perfil n-grama no incrementan ese contador.

---

## 2026-12-05 — RUNTIME-30: conservación integral de FEATS y diagnóstico de confusión del entrenamiento

- Relaciones morfosintácticas: schema **1.6.0**, motor **0.7.0**. Cada extremo de dependencia conserva todas las lecturas morfológicas FEATS revisadas en `morphologyAnalyses`, incluidos rasgos de verbos (Tense, Aspect, Mood, VerbForm, Voice) y rasgos nominales/específicos. La capa no interpreta esos rasgos como reglas universales: los cruces de compatibilidad se mantienen limitados a reglas conservadoras ya declaradas.
- Prueba ampliada de sujeto, predicado y objeto con Animacy, Case, Number, Definite, Tense, Aspect, Mood, VerbForm y Voice. CI focalizada [#47506235240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506235240): build/type-check PASS, **325/325 pruebas PASS**, 0 fallos; **9/9 controles de autorización/licencia PASS**.
- Trainer privado: informe 1.1.0 incorpora márgenes top-1, puntuación del idioma esperado y pares de confusión por idioma. Son puntuaciones de ranking, no probabilidades ni confianza calibrada. Cambios `2b97ce5c`, `f6884fad`, prueba `b23ee88d`, aserción de esquema `e5f3f0e` y política `d20c0ac2`.
- Entrenamiento ampliado hasta 6.000 puntos por idioma: workflow [#47506337643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47506337643) está en cola con el alcance de disparadores ya restringido al entrenador/perfil y módulos de consumo. El workflow ya no vuelve a adquirir obras cuando solo cambian morfología, sintaxis, semántica o pragmática.
- La ejecución anterior #47505526021 seguía en adquisición/entrenamiento, sin limpieza final al último control. No se cuenta como segundo entrenamiento terminado. Primer entrenamiento confirmado #47502984183 continúa siendo el único resultado repetido completado: 30/30, 90 registros, 120.000 puntos, 30/30 runtime-consumidos.
- Aceptación independiente: **0/30 idiomas y 0/97 variantes**.

---

## Actualización RUNTIME-30 — 2026-12-05: diagnóstico estadístico del holdout

- El entrenador genera ahora un informe privado 1.1.0 con puntuación top-1, segundo perfil, margen top-1, puntuación del idioma esperado y pares idioma esperado → perfil top-1 confundido. Estos datos permiten orientar las siguientes mejoras de perfiles lingüísticos. No son probabilidades ni confianza calibrada.
- Implementación: commits `2b97ce5c6e26a01448aa5ff00f8913e0784a5fdf` y `f6884fad408084160deed6f5e1e7f1968c886db1`; prueba: `b23ee88d9c815ccdc87c1d6568318141e7bd4f25`; documentación: `d20c0ac2d78abc6ff9e75b9f7e4e11ccfdb7a867`.
- Las puntuaciones se calculan sobre el 25% final de la misma obra por idioma. Son diagnósticos internos y no gold independiente, revisión humana ni competencia semántica.
- CI del commit del entrenador `e5f3f0e33931a46a41e43f2d312d717af1133b47` sigue en curso en #47505927135; la ejecución de entrenamiento correspondiente #47505927141 está en cola. La ejecución anterior #47505526021 sigue en etapa de adquisición/entrenamiento y no ha completado limpieza, por lo que no se contabiliza como segunda ejecución terminada.
- La aceptación independiente sigue en **0/30 idiomas y 0/97 variantes**.

---

## Actualización RUNTIME-30 — 2026-12-05

- CI focalizada [#47505525988](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47505525988): **325/325 PASS**, guardas de política/licencia 9/9 PASS, build/type-check PASS.
- El runner de corpus real divide texto por oraciones del locale y, para oraciones extensas, por grafemas Unicode; reconstruye exactamente cada muestra y respeta el máximo por fragmento. El diagnóstico informa ocho componentes por separado y mantiene estados desconocidos fuera del recuento de ejecución.
- La adquisición/entrenamiento automático amplía la muestra máxima a 6.000 puntos de código por idioma (hasta 180.000 para 30 idiomas; 75/25 train/holdout interno). El workflow ahora espera en cola y no cancela por commits nuevos; solo un flujo automático realiza la adquisición.
- La nueva ejecución #47505584940 estaba en cola. Los intentos intermedios #47504934508 y #47505468264 se cancelaron antes de terminar adquisición y limpiaron los temporales; no cuentan como entrenamiento nuevo.
- Primer entrenamiento real confirmado #47502984183 permanece como resultado válido (30/30, 90 registros, 120.000 puntos de código); aceptación independiente continúa **0/30 y 0/97**.

---

## Actualización de ejecución de corpus — 2026-12-05

- [Entrenamiento repetido #47504934508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504934508) superó instalación, compilación/type-check y validación de la allowlist de 30 fuentes. Último estado observado: ejecución de adquisición, entrenamiento y verificación de runtime en curso; limpieza final de los temporales pendiente. No contabilizar todavía como una segunda ejecución terminada.
- La CI del arnés actualizado #47504937803 terminó con 323/323 PASS y 9/9 guardas PASS.

---

## 2026-12-05 — validación sobre corpus autorizado: límites de oración/grafema y diagnóstico de ocho componentes

- Se mejoró el validador de literatura de las 30 fuentes exactas autorizadas: cada muestra se divide por oraciones según el locale; oraciones demasiado largas se parten por grafema Unicode; se verifica reconstrucción idéntica y máximo de 12.000 puntos de código por bloque.
- El reporte ya desglosa ocho componentes lingüísticos independientes y distingue ejecución real, estado parcial, indisponibilidad y ausencia de recurso revisado. No agrega texto fuente ni anotaciones al reporte.
- [CI focalizada #47504937803](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504937803): build/type-check PASS, guardas 9/9 PASS, pruebas 323/323 PASS.
- Esto aumenta la calidad del arnés de evaluación con texto literario real; no transforma el perfil estadístico en un modelo semántico/morfológico y no demuestra comprensión si faltan recursos lingüísticos revisados.
- Primer entrenamiento autorizado sigue confirmado en #47502984183: 30/30 idiomas, 90 registros, 120.000 puntos de código, perfil estadístico privado n-gramas Unicode 1–3; temporales eliminados. La repetición #47504934508 aún estaba en preflight/compilación, sin registrar adquisición completa.
- Aceptación independiente: **0/30 idiomas y 0/97 variantes**.

---

## Estado operativo vigente — 2026-12-05

## Estado operativo anterior — 2026-12-05 (supersedido por el permiso de entrenamiento)

## Aclaración de vigencia — permiso de entrenamiento RUNTIME-30

El bloque histórico que sigue fue escrito bajo la restricción anterior de uso exclusivamente test-only. Quedó supersedido por la autorización expresa vigente en `PROJECT_PERMISSIONS.md` y `AGENTS.md`, política `OWNER-CC0-PD-TRAINING-2026-12-05`: entrenamiento estadístico privado permitido solo con las 30 fuentes exactas de la allowlist. El pipeline dedicado puede adquirirlas temporalmente, crear un perfil privado de n-gramas Unicode hasheados, probarlo en el runtime y eliminar los temporales. No autoriza corpus genéricos ni extiende el permiso a otras áreas. El entrenamiento no es gold ni aceptación lingüística.

## 2026-12-05 — primer entrenamiento real RUNTIME-30 completado

- **Resultado:** [workflow de entrenamiento autorizado #47502984183](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47502984183) terminó en `success` sobre el commit `97fcf67b`.
- Se adquirieron y procesaron las 30 fuentes exactas de la allowlist; se entrenaron **30/30 idiomas** con **90 registros de entrenamiento** y se verificó la carga/ejecución del perfil en **30/30 idiomas**.
- Salida: perfil estadístico privado de n-gramas de caracteres Unicode; **5.454.126 bytes**, SHA-256 `38d100360dc468610bba7f03be0fb6ebe0fdb54547d1f49fb9a3d109926b38f5`.
- El reporte confirmó `trained-and-runtime-verified`, `neuralModelTrained: false` e `independentGoldValidation: false`.
- Las **28/28 pruebas** del pipeline de adquisición/entrenamiento pasaron. La etapa de limpieza eliminó el perfil privado y el reporte temporal del runner; no se subió ni versionó el perfil ni el texto fuente.
- Esto acredita entrenamiento estadístico y consumo técnico por el runtime, no comprensión lingüística, modelo neuronal, gold independiente ni aceptación humana. La aceptación lingüística permanece en **0/30 bases y 0/97 variantes**.

## 2026-12-05 — CI integral RUNTIME-30 tras corregir fixtures y permisos

- [Área 1 runtime y corpus #47503971191](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47503971191), commit `82085042`: **2.290/2.290 pruebas PASS**, **9/9 controles PASS**, type-check/build y benchmarks correctos.
- Matriz Node.js 26: **Ubuntu, macOS y Windows PASS**.
- [Guardias de referencia y regresiones #47503971190](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47503971190): `success`; los adaptadores legacy no allowlisted siguen bloqueados.
- [Regresiones sintéticas y política de licencias #47504060161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47504060161): `success`.
- Esta validación es del SHA `82085042`; cambios posteriores en `main` requieren su propia CI. No convierte las pruebas técnicas en aceptación lingüística.

## 2026-12-05 — separación de entrenamiento y holdout por idioma

- El pipeline usa el 75% inicial de cada muestra autorizada para entrenamiento y reserva el 25% final sin solapamiento.
- Los holdouts se puntúan con los 30 perfiles después de entrenar y generan métricas top-1/top-3 por idioma, sin exponer texto fuente.
- La evaluación se marca como interna a la misma obra, no gold, no independiente y sin valor de aceptación lingüística.
- El perfil se valida dentro del runtime de los 30 tags. La ejecución real completa sigue pendiente de CI.

## 2026-12-05 — nuevo pipeline de entrenamiento estadístico con 30 fuentes autorizadas

- Estado de código: **implementado en main; CI real pendiente**. El ejecutor scripts/train-approved-literature-runtime30.mjs consume únicamente las 30 fuentes registradas, fragmenta cada muestra de 4.000 puntos de código por idioma y acumula n-gramas Unicode 1–3 mediante hashes SHA-256.
- El perfil privado se serializa temporalmente, se carga en processLanguageDocument y se comprueba que produce evidencia para 30/30 idiomas. La salida no incluye texto bruto ni n-gramas literales.
- Se añadieron las pruebas del pipeline y el comando verify:approved-literature-runtime30; la CI dedicada instala OCR para el escaneo indonesio, adquiere las fuentes, entrena, prueba el perfil y limpia el runner.
- Repositorio público: **no se publican perfiles/artefactos**. Se elimina el perfil derivado y el informe de procedencia al terminar; solo quedan hashes y métricas no sensibles en logs.
- Todavía no se acredita descarga ni entrenamiento efectivo 30/30 hasta que termine el workflow dedicado. Entrenamiento estadístico no equivale a comprensión morfosintáctica, semántica/pragmática ni validación gold.
- Política: OWNER-CC0-PD-TRAINING-2026-12-05; fuentes Tatoeba/CC BY, Common Voice, UD, LitBank, StorySparkQA y no allowlisted siguen excluidas.
- Aceptación lingüística independiente sigue en **0/30 idiomas y 0/97 variantes**. Revisión por dos hablantes competentes y adjudicación no se ha realizado.

## 2026-12-05 — RUNTIME-30: reconciliación transversal y preservación de ambigüedad

- Se corrigió `language-interpretation-reconciliation.ts`: los candidatos sintácticos con el mismo tramo pero lemas/UPOS distintos ya no se colapsan en la primera lectura. Se registra `ambiguousTokenAnalysisCount`, hallazgo por span y estado sintáctico parcial.
- El reconciliador rechaza spans morfológicos duplicados, tokens malformados y selecciones contextuales/pragmáticas que no existan entre sus candidatos.
- Se añadió una frontera segura: estructuras malformadas de morfología, sintaxis, relaciones, contexto, roles semánticos o pragmática se devuelven como `rejected` tipado, sin excepción no controlada.
- Esquema del ledger: 1.1.0; motor: 0.3.0. La verificación dedicada incluye la prueba de reconciliación en `verify:runtime-30`.
- CI dirigido #47499543420: **296/296 pruebas PASS, 0 fallidas; 9/9 controles PASS; type-check/build PASS**.
- Commits funcionales y de pruebas: `60d8948`, `3db178f`, `a3ad45f`, `a04a1a0`, `1b9be38`, `e947a14`; pruebas/fixtures: `5c41917`, `5bf275b`, `3303434`, `acfdd8f`, `d02be73`, `b1635cc`. Reporte: [RUNTIME30_CROSS_LAYER_INTERPRETATION_2026-12-05.md](docs/RUNTIME30_CROSS_LAYER_INTERPRETATION_2026-12-05.md).
- Suite integral Área 1 #47499544639 seguía en ejecución al corte. No se declara PASS hasta su cierre. La CI de literatura real sigue separada y tampoco equivale a gold lingüístico.
- Al corte de ese commit todavía no se habían usado ni descargado textos externos. Esta observación es histórica y precede al permiso posterior de entrenamiento estadístico acotado para RUNTIME-30.
- Aceptación lingüística acreditada: **0/30 idiomas y 0/97 variantes**, sin cambio.
- Siguiente: cerrar la suite integral, ampliar el parsing sintáctico composicional más allá de plantillas exactas y preparar recursos originales revisados por idioma/variante para que las cinco capas se ejecuten sobre texto real.

---

## 2026-12-05 — RUNTIME-30: observabilidad de las cinco capas sobre texto auténtico

- El runner de literatura autorizada informa por fragmento y por idioma qué perfiles de morfología, sintaxis, significado contextual, relaciones, reconciliación y pragmática se ejecutaron.
- Si faltan paquetes exactos revisados, el estado queda `not-executed-no-reviewed-resource`, no se infiere comprensión desde la lectura del texto.
- Prueba real actual: ingestión UTF-8, locale/estructura, segmentación disponible y reconstrucción exacta; todavía no ejecuta análisis profundo de las capas por no recibir recursos lingüísticos aprobados.
- Implementación/pruebas: `7bb07298683681742256fb82e77dc121f9a6b0bb`, `7b45ee339c56c7f67958acfa2f5a75796375dda1`; documento: [cobertura por capa](docs/RUNTIME30_REAL_TEXT_LAYER_COVERAGE_2026-12-05.md).
- CI confirmado: #47498706279 `success`, **2.266/2.266 pruebas y 9/9 controles**; incluye las dos pruebas nuevas del reporte por capa. #47498706263 (literatura real) sigue pendiente sin jobs. #47498706320 (integración) y #47498706265 (suite adicional Área 1) fueron cancelados después de pushes concurrentes; no se cuentan como PASS ni como fallos.
- Aceptación acreditada permanece en **0/30 idiomas y 0/97 variantes**. Validación humana no realizada.
- Próximo: revisar CI terminal, preparar recursos propios revisados por locale, ejecutar cinco capas sobre texto auténtico sin derivar corpus externo y montar evaluación gold con doble revisión/adjudicación.

---

## 2026-12-05 — regresión de estructura Markdown con separadores Unicode

- Se añadió una prueba sintética que combina encabezado, lista y párrafo separados por U+2028/U+2029.
- Verifica clasificación de bloques, numeración física y reconstrucción literal; no normaliza ni modifica el manuscrito.
- Próximo paso: validar esta regresión en la suite completa y ampliar casos de separadores mixtos en límites de bloques.

## 2026-12-05 — segmentación estructural con separadores Unicode

- `structural-segmenter.ts` reconoce ahora U+2028 LINE SEPARATOR y U+2029 PARAGRAPH SEPARATOR como finales de línea físicos, además de LF, CRLF y CR.
- Se amplió el tipo `StructuralLineEnding` para conservar la identidad del separador sin normalizar ni modificar el texto original.
- Se añadieron pruebas de offsets, numeración de líneas, reconstrucción exacta y separación de párrafos mediante U+2028.
- La segmentación conserva el contrato de evidencia: los offsets siguen siendo UTF-16 y el texto reconstruido debe coincidir exactamente con el texto de origen.

> **REGLA TRANSVERSAL VIGENTE — 2026-12-04:** las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) trabajan simultáneamente. Ninguna espera el cierre de otra para desarrollar componentes, pruebas, datos, análisis o documentación independientes. Los gates son criterios separados de aceptación; las dependencias técnicas solo condicionan la integración que realmente las necesita. Los registros históricos de este documento no reactivan reglas secuenciales. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# Estado y progreso — Área 1

Registro acumulativo. No borrar entradas anteriores.

## Estado operativo anterior — 2026-12-05 (supersedido por el permiso de entrenamiento)

- **Prioridad activa:** RUNTIME-30 propio, con foco en ejecución integrada, revisión de brechas por idioma/variante y validación sin promover datos sintéticos a producción.
- **HEAD de main del último cambio funcional RUNTIME-30:** `e68338ab33909334c1b3ec9fb64d292614930c06`. Corrige la comparación bibliográfica (tokens completos antes que iniciales, sin reutilización) y sincroniza la prueba documental con la prohibición explícita de entrenamiento/perfiles. La validación de literatura sigue siendo temporal y test-only. Revalidar HEAD antes de cada escritura porque otras áreas trabajan en paralelo.
- **CI Área 1, HEAD a334aac (anterior a la corrección del permiso):** [#47492327125](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47492327125): type-check/build, suite completa 2.246/2.246, benchmark y no-adquisición en `success`. No valida el nuevo flujo test-only.
- **CI de regresión y política, HEAD e68338a:** [#47493850517](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850517): **2.247/2.247** pruebas de RUNTIME-30 y **9/9** controles de permiso/procedencia, `success`.
- **Matriz Node.js 26:** [#47493850537](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850537): pruebas de ejecución multilingüe y Unicode `success` en Ubuntu, macOS y Windows; QA adicional de paquetes propios aún ejecutándose al corte.
- **Integración transversal:** [#47493850509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850509): integración de contratos de carpetas 1–3 en curso; compilación de Folder 2 todavía en ejecución al corte.
- **Prueba con literatura real:** [#47493850519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47493850519): compilación y guardas de permiso `success`; adquisición temporal y ejecución del runtime para la allowlist de 30 idiomas todavía `in_progress` al corte. No afirmar 30/30 hasta recibir el reporte final.
- En el workflow general, todas las etapas legacy de Tatoeba, UD, Common Voice y entrenamiento están explícitamente `if: false`; no forman parte de esta ruta.
- **Cobertura técnica:** casos de runtime para las 30 bases y 97 tags catalogados. No equivale a 30 idiomas aceptados ni a cobertura lingüística gold.
- **Aceptación integral:** RUNTIME-30 0/30 bases y 0/97 variantes; DATA-30 0/30; COMPRENSIÓN-30 0/30. Los borradores, catálogos, perfiles históricos y fixtures no se contabilizan como aceptación.
- **Límite concreto:** zh, ja, th y vi requieren un léxico original aprobado para la variante exacta; sin él, la segmentación de palabras permanece `partial` de forma deliberada. También siguen pendientes la revisión nativa/gold, la detección calibrada, la morfosintaxis profunda y la validación bidi visual/multiplataforma.
- **Política vigente:** `OWNER-CC0-PD-TRAINING-2026-12-05` permite entrenamiento estadístico privado solo con las 30 fuentes exactas CC0/dominio público verificadas. Se añadió `train-approved-literature-runtime30.mjs`, con perfil de n-gramas Unicode hasheados, muestra inicial de 4.000 puntos/idioma y verificación del perfil en el runtime para los 30 tags. El repositorio es público; CI no sube perfiles, informes ni texto fuente y elimina los datos del runner al finalizar. Tatoeba, Common Voice, UD, LitBank, StorySparkQA y adaptadores genéricos siguen bloqueados.
- **Correcciones verificadas en esta ronda:** el buscador de pistas de significado/pragmática conserva la evidencia hallada cuando no hay segunda coincidencia; la comparación de autoría Project Gutenberg resuelve primero nombres completos y después iniciales, asignando una palabra distinta por token; la prueba de política exige expresamente no entrenar ni incorporar datos externos.
- **Procedimiento:** antes de cambiar código, inspeccionar el estado actual de `main`, identificar ownership de cada archivo, modificar solo el área asignada, añadir regresiones propias y validar mediante el workflow activo. Registrar SHA, workflow y límites observados.

Fuente detallada del corte: [ESTADO_FASE_1_30_IDIOMAS.md](ESTADO_FASE_1_30_IDIOMAS.md). La política prevalente está en `/AGENTS.md` y `/PROJECT_PERMISSIONS.md`.

---

## Estado inicial histórico — 2026-11-29 (no es el estado actual)

- Al inicio, los paquetes completos de datos reales acreditados eran 0/30. Ese valor describe el comienzo del proyecto y no debe reutilizarse como descripción de los recursos actualmente registrados.
- Los tests de LNG-003D usaban fixtures sintéticos y validaban contratos/integridad, no calidad lingüística.
- El desarrollo de interpretación LNG-012 corresponde a Carpeta 3 y continúa en paralelo. La disponibilidad de paquetes completos condiciona solo las integraciones y declaraciones de aceptación que requieran esos datos.
- La instrucción operativa actual es `docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md`.

## Registro inicial — 2026-11-29

Se estableció el espacio de trabajo autónomo con instrucciones, contrato, plan y estado inicial. En ese momento no se acreditaba código funcional dentro de 1/. Se fijó la restricción de modificar únicamente esta carpeta.

## 2026-11-29 — Primera entrega funcional: lectura TXT/Markdown y auditoría

- Objetivo: iniciar la obtención real de información documental sin duplicar lectores de formato ya existentes en el anfitrión.
- Problema: la carpeta solo contenía documentación operativa. El anfitrión mantiene lectores para TXT/Markdown, EPUB, PDF digital y DOCX; el OCR para PDF sin capa digital no se acreditó como local/funcional.
- Decisión: paquete TypeScript/ESM autónomo, sin servicios remotos y sin cambios fuera de 1/.
- Archivos: .gitignore, package.json, tsconfig.json, src/index.ts, src/text-document-reader.ts, src/extraction-integrity-audit.ts, dos suites de pruebas, dos documentos técnicos y documentos operativos.
- Implementación: lector binario TXT/Markdown; BOM UTF-8/UTF-16LE/BE; UTF-8 estricto; Windows-1252 explícito; rechazo de BOM conflictivo, bytes inválidos y truncamiento; preservación literal de contenido/saltos. Auditoría de evidencia literal, offsets UTF-16, Unicode, jerarquía/ciclos, solapamientos, cobertura y paginación.
- Validación de aquella copia de trabajo: typecheck y build correctos; 29 pruebas aprobadas. Esa ejecución no representa el snapshot exacto publicado.
- Límites: no hay streaming, mapas byte↔UTF-16, segmentación, EPUB/PDF/DOCX propios, OCR, columnas ni integración cruzada.
- Compatibilidad: contrato 1.0.0; offsets de auditoría UTF-16.
- Commit de implementación: 656b115d56ac47b9c8e3d875e5fae263366c3709.
- Commit de documentación: 5deb1a46f41b470d2eb5c238838de6d4e8456dd0.

## 2026-11-29 — Segmentación estructural TXT/Markdown

- Objetivo: convertir el texto leído en bloques documentales referenciables sin alterar el manuscrito.
- Decisión: segmentador conservador autónomo bajo la operación segment-structural-text; no introducir un parser CommonMark completo ni inferir estructura semántica.
- Archivos: src/structural-segmenter.ts, tests/structural-segmenter.test.mjs, docs/STRUCTURAL_SEGMENTER.md; actualización de src/index.ts, src/extraction-integrity-audit.ts, tests/extraction-integrity-audit.test.mjs, estado, plan y bitácora.
- Implementación: párrafos, headings ATX/Setext, listas ordenadas/no ordenadas con offsets de elemento, citas, tablas, cercas de código, separadores temáticos y líneas vacías; conserva LF/CRLF/CR, fragmentos literales y offsets UTF-16 absolutos. Límites duros de texto/líneas/bloques/incidencias. La operación valida exactamente un documentId.
- Pruebas añadidas: 19 casos para clases de bloque, listas sueltas/anidadas/marcadores incompatibles, Unicode, saltos mixtos, reconstrucción, determinismo y presupuestos.
- Validación: una versión aislada anterior pasó 19 pruebas; la implementación final refactorizada y su suite integrada no se han ejecutado todavía en un mismo snapshot. No se declara el paquete completo validado.
- Límites: no es parser CommonMark completo; no procesa inline markup, HTML, footnotes ni árbol semántico completo de listas. No implementa streaming ni mapas byte↔UTF-16.
- Próximo paso: ejecutar typecheck/build y las 45 pruebas del snapshot publicado; instalar/verificar TypeScript ^5.9.3.
- Commit de esta tanda publicado en main: 274fda62abff3ccb8be6644adec32cefce67076e (https://github.com/jmpixelapp-jpg/desarrollo/commit/274fda62abff3ccb8be6644adec32cefce67076e).


## 2026-11-29 — Adopción del objetivo de 30 idiomas y soporte para traducción de libros
- **Objetivo:** preparar Carpeta 1 para la meta transversal de lectura y preservación de libros en 30 idiomas, que alimentará traducción literaria y asistencia de escritura.
- **Decisión:** la responsabilidad de 1 es ingesta fiel, detección/segmentación, Unicode, scripts, RTL, OCR, estructura y procedencia; no traducir ni reinterpretar contenido.
- **Documentación:** se añadió docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md y se actualizaron instrucciones, plan y estado.
- **Implementación funcional:** esta tanda establece alcance y trabajo pendiente; no añade aún lectores ni segmentadores nuevos.
- **Pruebas:** no se añadieron ni ejecutaron pruebas de código en esta tanda documental.
- **Contrato:** se mantiene 1.0.0; cualquier ampliación de EngineLanguage/idioma/variante se presenta como propuesta coordinada, no como cambio unilateral.
- **Límite:** no afirmar soporte de 30 idiomas hasta contar con matriz de formatos, scripts, pruebas y validación real.


## 2026-11-29 — Reorganización del desarrollo integral
- Objetivo: asegurar que las tres carpetas contengan conjuntamente las responsabilidades necesarias, con 30 idiomas y 870 pares direccionales.
- Decisión: adquisición y evidencia en 1; inteligencia narrativa/grafo en 2; análisis literario/escritura/traducción/QA en 3. Se definen DAG, dependencias, caché versionada, presupuestos, auditorías y puertas G0–G6.
- Límites: contrato común 1.0.0 sin cambios; propuesta multilingüe pendiente de acuerdo; sin imports entre carpetas; reutilizar anfitrión mediante adaptadores/fixtures.
- Estado real: cambio documental; no implementa orquestador, OCR, cobertura lingüística completa ni traducción. No se ejecutan pruebas de código en esta tanda.


## 2026-11-29 — Mapa reversible byte↔UTF-16 e integración con el lector

- **Objetivo:** preservar la correspondencia entre los bytes del archivo original y los offsets UTF-16 consumidos por la auditoría y las áreas posteriores.
- **Archivos añadidos:** `src/byte-utf16-offset-map.ts`, `tests/byte-utf16-offset-map.test.mjs`, `docs/BYTE_UTF16_OFFSET_MAP.md`.
- **Archivos modificados:** `src/text-document-reader.ts`, `src/index.ts`, `tests/text-document-reader.test.mjs`, `docs/TEXT_DOCUMENT_READER.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`.
- **Implementación:** checkpoints compactos y búsqueda binaria para UTF-8, UTF-16LE/BE y Windows-1252 explícito; BOM contado en offsets absolutos de archivo; rechazo de offsets dentro de secuencias y pares sustitutos; validación de secuencias truncadas/malformadas, BOM y checkpoints. El lector publica el mapa en cada snapshot completo y comprueba la longitud UTF-16.
- **Decisiones:** checkpoints cada 4096 bytes por defecto, configurable entre 256 bytes y 1 MiB. No se afirma verificar identidad criptográfica del buffer: el consumidor debe asociar el mapa al mismo buffer, documento y revisión. Streaming queda separado.
- **Pruebas focalizadas:** TypeScript global 5.8.3 compiló correctamente y 23 pruebas del mapa/lector pasaron; Node.js 22.16.0. Incluyen Unicode multiescritura, CJK, árabe/hebreo, emoji, BOM, UTF-16, Windows-1252, corrupción, límites y determinismo.
- **Validación pendiente:** no se ejecutó la suite integrada del paquete (45 pruebas originales + 13 nuevas = 58), ni se instaló TypeScript ^5.9.3. El clon local no pudo resolver github.com por DNS; el workflow `.github/workflows/motor-literario-typescript.yml` no incluye `1/**`, así que no se atribuye un resultado CI.
- **Contrato:** permanece en 1.0.0; cambios limitados a `1/`.
- **Commit de implementación:** `aea1d284accb4a7730458bf79364364607f11e69` (https://github.com/jmpixelapp-jpg/desarrollo/commit/aea1d284accb4a7730458bf79364364607f11e69).


## 2026-11-29 — Primera API de lectura incremental con backpressure

- **Objetivo:** leer libros extensos sin exigir que la capa de ingesta retenga todos los bytes ni el texto completo en memoria, manteniendo referencias absolutas.
- **Archivos añadidos:** `src/text-document-stream-reader.ts`, `tests/text-document-stream-reader.test.mjs`, `docs/TEXT_DOCUMENT_STREAM_READER.md`.
- **Archivos modificados:** `src/index.ts`, `docs/TEXT_DOCUMENT_READER.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`.
- **Implementación:** consumo de Iterable/AsyncIterable; decodificación incremental de UTF-8, UTF-16LE/BE y Windows-1252 explícito; BOM dividido entre lecturas; buffer residual para secuencias y pares de sustitutos incompletos; salida por callback con offsets byte absolutos y UTF-16 acumulativos; backpressure al esperar cada callback; límites duros de bytes, texto, número/tamaño de fragmentos; AbortSignal durante la espera de origen y callback; cierre best-effort del iterador y estados explícitos.
- **Pruebas añadidas:** 21 escenarios para BOM/Unicode fragmentado, UTF-16, Windows-1252, límites y contigüidad de offsets, backpressure, cancelación, fallos de origen/consumidor y entradas inválidas.
- **Ejecución del snapshot remoto:** no se pudo ejecutar typecheck/build/tests del paquete desde el checkout de GitHub: el contenedor no resuelve `raw.githubusercontent.com` (DNS) y el workflow no incluye `1/**`. No se afirma que la suite de 26/27 pruebas del repositorio pase; la validación local del harness separado se registra más abajo.
- **Límites:** el streaming no crea mapa global ni texto concatenado; el consumidor debe persistir los fragmentos y descartar resultados parciales si estado no es complete. No hay reanudación automática, acceso aleatorio, adaptador al filesystem ni medición de memoria/latencia aún. La cancelación no revierte efectos externos de un callback ya iniciado.
- **Compatibilidad:** contrato 1.0.0 sin cambios. API aditiva dentro de `1/`.
- **Suite de paquete:** 79 pruebas estimadas (45 existentes + 13 de mapa/lector + 21 de streaming); conteo debe confirmarse con `node --test tests/*.test.mjs`.
- **Próximo paso:** ejecutar la suite completa en entorno local; corregir cualquier fallo TypeScript/ESM y después medir memoria/backpressure con flujo largo.
- **Commit:** `ad543a271998e575f698b5bda491a520a092f0bc` (https://github.com/jmpixelapp-jpg/desarrollo/commit/ad543a271998e575f698b5bda491a520a092f0bc); el commit solo incluye rutas bajo `1/`.


- **Conteo de regresión actualizado:** al añadir la suite de streaming (21 casos) y el caso de integración del lector, el total esperado pasa a 79: 19 de segmentación + 16 de auditoría + 11 de lector + 12 de mapa + 21 de streaming. Confirmar el número real con el runner al ejecutar.


## 2026-11-29 — Validación previa a inicializar el origen y cierre ante fallo del consumidor

- **Problema detectado en revisión:** el lector creaba el iterador antes de comprobar AbortSignal y presupuestos. Aunque no llamaba aún a `next()`, la fábrica `[Symbol.iterator]` / `[Symbol.asyncIterator]` podía ejecutar código con efectos.
- **Corrección:** las validaciones del archivo, callback, señal, codificación y límites ahora ocurren antes de invocar la fábrica del iterador. Si la fábrica arroja una excepción se devuelve `invalid-chunk-source`.
- **Regresiones añadidas:** seis regresiones garantizan que límites, señal y codificación inválidos no inicializan el origen, que una fábrica de iterador que arroja se informa de forma tipada, y que el iterador recibe `return()` cuando falla el consumidor.
- **Conteo actual:** 27 pruebas streaming; 85 pruebas en todas las suites.
- **Ejecución:** no ejecutadas por indisponibilidad DNS del checkout local. Se añade código y prueba, no se presenta como validado.
- **Archivos:** `src/text-document-stream-reader.ts`, `tests/text-document-stream-reader.test.mjs`, estado, plan y esta bitácora.


- **Hallazgo adicional en revisión estática:** al mover la creación del iterador después de validar límites/codificación, dos ramas tempranas conservaban una llamada a `stop()` antes de su definición. Esto produciría una excepción TDZ en solicitudes inválidas. Se corrigió para devolver `rejected()` antes de crear el iterador y se añadieron pruebas de codificación inválida y fábrica defectuosa.
- **Estado tras corrección:** 27 casos streaming y 85 casos totales en los archivos de pruebas. No se ejecutaron; typecheck/build siguen pendientes.


## 2026-11-29 — Corrección del progreso y publicación

- **Cambio:** el callback se ejecuta sincrónicamente al entrar en el helper; si devuelve `void`, se registra como entrega completada y el bucle atiende la cancelación antes de solicitar otro bloque. Si devuelve promesa, AbortSignal puede interrumpir la espera y no se cuenta como completada hasta resolver.
- **Pruebas:** se añadió una regresión que distingue cancelación al final de callback síncrono (progreso 1) de cancelación durante callback asíncrono pendiente (progreso 0). La suite remota contiene ahora 27 pruebas streaming y 85 pruebas totales.
- **Validación local focalizada:** en `/mnt/data/ingestion-stream-check` se ejecutó `tsc --noEmit -p tsconfig.json`, `tsc -p tsconfig.json` y `node --test tests/*.test.mjs`; 21/21 pruebas del harness aislado pasaron. El harness es una copia local parcial, no el árbol remoto exacto ni el paquete integrado; no se considera validación de las 85 pruebas.
- **Commit de código y documentación:** `6976c5ff84d6f259d7759c4e95119e3d009edb6e` (https://github.com/jmpixelapp-jpg/desarrollo/commit/6976c5ff84d6f259d7759c4e95119e3d009edb6e).
- **Pendiente:** typecheck/build/tests sobre el snapshot remoto íntegro y TypeScript declarado `^5.9.3`; el entorno no puede descargar el checkout por DNS y el workflow existente no cubre `1/**`.


## 2026-11-29 — Detección temprana de BOM y medición inicial de streaming

- **Objetivo:** evitar lecturas adelantadas durante el arranque del flujo cuando los primeros bytes ya descartan una BOM.
- **Cambio:** `detectBom` resuelve ausencia de BOM de manera incremental. Si el primer byte no es `EF`, `FE` o `FF`, selecciona sin BOM sin esperar más bytes. Si es uno de esos prefijos, espera solo los bytes necesarios para validar UTF-8/UTF-16LE/BE. BOM partido en fragmentos se mantiene soportado.
- **Prueba nueva:** un origen que entrega primero dos bytes ASCII debe entrar al callback antes de que el iterador produzca el segundo fragmento; el test mantiene el callback pendiente y verifica que `produced === 1` hasta liberarlo.
- **Validación local focalizada:** harness parcial `/mnt/data/ingestion-stream-check`, Node 22.16.0 y TypeScript 5.8.3: `tsc --noEmit`, build y 22/22 pruebas correctas. No es el árbol completo del repositorio ni ejecuta las 86 pruebas remotas.
- **Benchmark preliminar:** 16 MiB: 218,3 ms / 73,3 MiB/s; 64 MiB: 702,2 ms / 91,1 MiB/s. Entrada reutilizada de 64 KiB y consumidor que solo cuenta unidades; 64 MiB exactos decodificados, RSS máximo de proceso observado 39,7 MiB, heap máximo muestreado 8,9 MiB. No se extrapola a disco lento, EPUB/PDF ni callback con persistencia.
- **Límite de cancelación:** `return()` se solicita al iterador, pero puede esperar detrás de un I/O pendiente. La fuente debe observar cooperativamente la misma AbortSignal para liberar I/O interno sin esperar a que termine por sí solo.
- **Conteo actualizado:** 28 pruebas streaming; 86 en total (19 segmentación + 16 auditoría + 11 lector + 12 mapa + 28 streaming).
- **Pendiente:** suite exacta de paquete y TypeScript ^5.9.3; no hay evidencia de ejecución integrada.


## 2026-11-29 — Modelo canónico estructural v1 por documento

- **Objetivo:** unificar snapshot TXT/Markdown y segmentación estructural en un documento serializable, versionado y utilizable como entrada estable para las áreas posteriores.
- **Implementación:** `src/canonical-document-model.ts` crea una raíz de documento y nodos preordenados para párrafos, encabezados, listas, ítems de lista, citas, código, tablas, separadores temáticos y separadores de línea. Preserva texto sin normalización, identidad/revisión, formato, codificación/BOM, byteLength, offsetMap, rangos UTF-16, líneas, orden de lectura, reconstrucción, incidencias y procedencia. Los IDs son deterministas e incluyen projectId/documentId/revision mediante prefijos con longitud para evitar colisiones por separadores.
- **Validación:** comprueba que la segmentación pertenece al mismo proyecto/documento/revisión, que los extractos coinciden exactamente, que los rangos no parten pares sustitutos, que la línea reportada corresponde al offset (LF/CRLF/CR), que los spans no se solapan, que las métricas de cobertura son reales, que los ítems de lista cubren su contenedor y que los atributos pertenecen al tipo de bloque correcto. Rechaza mapas de offsets incoherentes, IDs repetidos y presupuestos excesivos. Congela la salida para no exponer arrays/objetos mutables.
- **Límite semántico deliberado:** un heading sigue siendo heading; no se infiere que represente capítulo, parte, escena o título editorial. No inventa paginación. Esta es una unidad de documento, no aún la composición de un libro multiarchivo.
- **Archivos:** añadido `src/canonical-document-model.ts`, `tests/canonical-document-model.test.mjs`, `docs/CANONICAL_DOCUMENT_MODEL.md`; actualizado `src/index.ts`, estado, plan y bitácora.
- **Pruebas locales del harness parcial:** Node 22.16.0, TypeScript 5.8.3; `tsc --noEmit`, `tsc -p tsconfig.json` y `node --test tests/*.test.mjs`: 44/44 aprobadas (22 del modelo y 22 del lector streaming presentes en el harness). No es el checkout completo del repositorio, no ejecuta las 108 pruebas remotas ni usa TS ^5.9.3.
- **Pendiente:** ejecutar TypeScript/build/tests de la raíz real de `1/` en un solo snapshot; añadir la capa Libro/Volumen/Parte/Capítulo/Página solo cuando cada elemento tenga fuente y procedencia verificables; preparar fixtures EPUB/PDF/DOCX.

- **Commit de implementación del modelo canónico:** `62009d8b547bda468bd0d0d6fa920dacd78f96ac` (https://github.com/jmpixelapp-jpg/desarrollo/commit/62009d8b547bda468bd0d0d6fa920dacd78f96ac). Solo rutas dentro de `1/`.


## 2026-11-29 — Composición canónica del libro

- **Objetivo:** pasar de un manifiesto documental individual a una composición multi-documento que preserve el orden editorial declarado y permita que las áreas posteriores naveguen un libro completo.
- **Implementación:** `src/canonical-book-model.ts` crea nodos `book`, `volume`, `part`, `chapter` y `document`; admite múltiples modelos documentales de una misma identidad de proyecto y una revisión de libro independiente. Los documentos se representan como referencias compactas al modelo canónico original, evitando duplicar los textos grandes.
- **Jerarquía admitida:** libro → volumen/parte/capítulo/documento; volumen → parte/capítulo/documento; parte → capítulo/documento; capítulo → documento. No se inventan subcapítulos, escenas ni páginas. La estructura no decide por sí sola que un heading sea capítulo.
- **Orden:** cada nodo hijo requiere índice entero no negativo y único entre hermanos. El resultado es preorden padre-antes-de-hijo y `readingOrder` documental según la secuencia declarada; la posición del arreglo de entrada no es un fallback oculto.
- **Procedencia:** cada contenedor exige `source-metadata` o `user-declared`, documento origen y locator; opcionalmente conserva evidencia literal con offsets UTF-16 verificados contra el texto exacto. Se rechazan mezcla de proyectos, documentos repetidos, padres ausentes, jerarquía inválida, órdenes duplicados, evidencia falsa, mapas de offsets/documentos inconsistentes e IDs raíz manipulados. Cualquier documento parcial hace parcial el libro.
- **Archivos:** añadido `src/canonical-book-model.ts`, `tests/canonical-book-model.test.mjs`, `docs/CANONICAL_BOOK_MODEL.md`; actualizado `src/index.ts`, estado, plan y bitácora.
- **Pruebas locales del harness parcial:** Node 22.16.0 + TypeScript 5.8.3; `tsc --noEmit`, `tsc -p tsconfig.json`, `node --test tests/*.test.mjs`: 64/64 aprobadas (22 modelo documental + 22 streaming + 20 composición). No representa el checkout completo ni las 128 pruebas remotas; TypeScript ^5.9.3 y el paquete íntegro siguen pendientes.
- **Límite:** los documentos de la versión 1 son TXT/Markdown. Las entradas de volumen/parte/capítulo deben venir de metadatos de formato o declaración explícita, no de adivinación tipográfica. EPUB/PDF/DOCX y páginas no están conectados aún.


## 2026-11-29 — Adaptador de salida EPUB al modelo canónico

- **Propósito:** conectar la salida del lector EPUB ya existente a los modelos canónicos de documento y libro sin duplicar lectura ZIP, descompresión ni parsing XHTML.
- **Implementación:** `src/canonical-epub-adapter.ts` recibe metadatos EPUB, recursos lineales del spine, texto reconstruido, referencias de marcado, saltos de página y un modelo canónico TXT derivado por cada recurso. El adaptador conserva `spineIndex`, `idref`, `manifestId`, `href`, `archivePath`, MIME, títulos y orden, y crea un documento canónico por recurso con ID determinista.
- **Fidelidad:** los modelos derivados deben contener exactamente el texto del recurso y usar UTF-8 sin BOM. Se separa el byteLength del EPUB original del byteLength UTF-8 de los documentos derivados. Las referencias globales de texto pasan a offsets locales UTF-16; se retienen locators XHTML y offsets de marcado explícitamente etiquetados como UTF-16. Los saltos de página solo proceden de marcas explícitas del lector.
- **Semántica:** los recursos del spine se presentan como documentos ordenados, no se promueven automáticamente a capítulos semánticos. El título queda como `matched-in-text` solo cuando coincide con una línea completa; de lo contrario es `metadata-only` y genera warning. Los recursos `linear="no"` omitidos hacen que el resultado sea parcial.
- **Validación:** se rechazan texto previo/posterior no atribuido al spine, separadores inter-recurso divergentes, snapshots en encoding/BOM distinto, identidad/revisión equivocada, orden de recursos/referencias/páginas inconsistente, referencias fuera del archivo correcto, offsets que parten pares sustitutos y modelos derivados con estructura malformada.
- **Archivos:** nuevo `src/canonical-epub-adapter.ts`, `tests/canonical-epub-adapter.test.mjs`, `docs/CANONICAL_EPUB_ADAPTER.md`; actualizado `src/index.ts`, estado, plan y bitácora.
- **Pruebas locales del harness parcial:** Node 22.16.0 / TypeScript 5.8.3; typecheck, build y 90/90 (26 EPUB + 20 libro + 22 documento + 22 streaming). No es el checkout íntegro ni la suite remota completa; TypeScript ^5.9.3 sigue pendiente. La suite remota contabilizada sube de 128 a 154; ejecución integrada pendiente.
- **Límites:** el lector de origen expone recursos del spine y referencias de texto/página, pero no se ha conectado una navegación TOC/NCX estructurada a contenedores chapter/part/volume. Esta primera versión tampoco incorpora aún adaptadores PDF/DOCX.


## 2026-11-30 — Adaptador DOCX al modelo canónico

- Propósito: conectar la salida de readNarrativeDocxFile con los modelos canónicos de documento y libro, sin duplicar apertura ZIP, lectura OOXML o análisis de estilos.
- Implementación: src/canonical-docx-adapter.ts recibe el texto reconstruido, párrafos, relaciones al XML del cuerpo, estilos, tabla/celda, saltos de página y estado de contenido omitido. Crea un snapshot derivado TXT por cuerpo DOCX, un documento canónico y un libro canónico de un documento.
- Estructura preservada: párrafos en orden, offsets UTF-16, IDs/estilos, nombres de estilo, nivel de heading, procedencia de párrafo en cuerpo o tabla, índice de tabla/fila/celda, ruta OOXML, offsets de marcado UTF-16 y saltos de página explícitos/renderizados/page-break-before. Los headings se entregan como style-backed-candidate, no se convierten automáticamente en capítulos.
- Integridad: el cuerpo derivado debe coincidir exactamente con el texto del lector; separadores entre párrafos son exactamente dos saltos LF; se separa byteLength comprimido DOCX de longitud UTF-8 derivada; se validan referencias, rangos, orden y presupuestos. Si el lector declara notas al pie/final, encabezados, pies o comentarios omitidos, el estado del libro es partial y se emiten warnings.
- Pruebas: 23 casos positivos/adversos: preservación de párrafos/tabla/estilos, candidato de encabezado, referencias XML, saltos de página, bytes fuente vs bytes derivados, propagación partial, identidad/revisión, formato/BOM, texto/extracto, saltos inesperados, referencias ausentes, rangos de página, surrogate, shape malformado, determinismo e inmutabilidad.
- Validación local: Node 22.16.0 + TypeScript 5.8.3; tsc --noEmit, build y 113/113 pruebas del harness parcial (23 DOCX + 26 EPUB + 20 libro + 22 documento + 22 streaming). No equivale al checkout completo ni a TypeScript ^5.9.3.
- Conteo remoto: 177 pruebas contabilizadas en los archivos de GitHub; la ejecución integrada de las 177 sigue pendiente.
- Archivos: src/canonical-docx-adapter.ts, tests/canonical-docx-adapter.test.mjs, docs/CANONICAL_DOCX_ADAPTER.md; exportaciones en src/index.ts y actualizaciones de estado/plan/bitácora.
- Límite: el documento canónico actual incluye el cuerpo lineal. Notas, encabezados, pies y comentarios quedan explícitamente omitidos/partial, no absorbidos silenciosamente. Los saltos de página indican marcadores de flujo, no número de página fijo, porque la paginación depende del renderizador.


## 2026-11-30 — Adaptador PDF digital al modelo canónico

- Propósito: componer la salida del lector PDF digital existente en un documento/libro canónico sin duplicar el parser de objetos, filtros ni extracción de streams.
- Implementación: src/canonical-pdf-adapter.ts recibe texto lineal, páginas, referencias de texto y geometría, anotaciones/AcroForm, navegación y outline. Genera un único documento TXT derivado en UTF-8 sin BOM y un libro canónico de un documento; conserva páginas y sidecars como referencias paralelas.
- Páginas: conserva número, dimensiones, rotación, texto exacto, rangos UTF-16 absolutos, líneas y estimación de columnas. Valida que las páginas reconstruyan el texto del lector con los únicos separadores inter-página de dos LF que inserta el lector. Las páginas vacías mantienen un rango vacío y no reciben contenido ficticio.
- Referencias geométricas: mantiene extractos textuales exactos, página, objeto PDF, tipo de fuente, índice de línea, x/y/ancho/alto/tamaño de fuente y sistema de coordenadas de usuario PDF. No vuelve a ordenar el texto por coordenadas; preserva la secuencia del lector y la geometría en paralelo.
- Sidecars: anotaciones y AcroForm se conservan fuera del cuerpo con offsets locales; las navegaciones (incluidas URI) quedan como metadatos inertes, nunca se abren; el outline se conserva como candidatos page-backed/unresolved, sin convertirse automáticamente en capítulos.
- Integridad: valida texto y rangos de página, identidad/revisión, bytes originales vs bytes derivados, páginas y referencias fuera de rango/solapadas, geometría no finita, sidecars locales, destinos de navegación, outline huérfano/cíclico, presupuestos y mapa canónico. Warnings, parcialidad de origen, glifos sin mapa, streams no soportados, navegación no resuelta, rotación o columnas aproximadas conservan status partial.
- OCR: este adaptador solo opera con PDF digital que el lector puede entregar como texto. El lector rechaza PDF sin capa de texto legible; el OCR local para escaneados sigue pendiente.
- Pruebas: 26 casos positivos/adversos para páginas, geometría, offsets, sidecars, navegación/outline, parcialidad, identidad, texto/UTF-8, gaps, referencias, cifrado, presupuesto e inmutabilidad.
- Validación local: Node 22.16.0 + TypeScript 5.8.3; tsc --noEmit, build y 139/139 pruebas del harness parcial (26 PDF + 23 DOCX + 26 EPUB + 20 libro + 22 documento + 22 streaming). No equivale al checkout completo ni a TypeScript ^5.9.3.
- Conteo remoto: 203 pruebas contabilizadas en los archivos GitHub; no ejecutadas juntas.
- Archivos: src/canonical-pdf-adapter.ts, tests/canonical-pdf-adapter.test.mjs, docs/CANONICAL_PDF_ADAPTER.md; exportaciones en src/index.ts y actualizaciones de estado/plan/bitácora.


## 2026-11-29 — Auditoría de validación y cobertura del CI

- **Objetivo:** comprobar el siguiente hito obligatorio antes de ampliar capacidades: typecheck, build y suite completa del paquete en un único snapshot.
- **Snapshot observado al iniciar:** `e78971f95baa36e4a836d04a04e4d0bf2847c53f` en `main`. La documentación y los módulos se leyeron desde la rama publicada; no se trabajó en una rama paralela.
- **Archivos inspeccionados:** `1/package.json`, `1/tsconfig.json`, los diez módulos de prueba y el workflow raíz `.github/workflows/motor-literario-typescript.yml`.
- **Inventario reproducible de pruebas:** 203 casos definidos: segmentación 19; auditoría 16; lector TXT/Markdown 11; mapa byte↔UTF-16 12; streaming 28; modelo documental 22; libro canónico 20; adaptador EPUB 26; DOCX 23; PDF 26.
- **Configuración comprobada:** Node mínimo 22.13.0, TypeScript declarado `^5.9.3`, `npm test` ejecuta typecheck, build y todos los archivos `tests/*.test.mjs`. No se encontró lockfile dentro de `1/`.
- **Brecha de automatización:** el workflow raíz solo filtra cambios de `base de datos/Motor-Literario/**`; no activa ni ejecuta el paquete de `1/`. La reparación de ese workflow requeriría modificar un archivo fuera de la carpeta autorizada, por lo que se deja como propuesta y no se aplica.
- **Intento local:** Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3 están disponibles. `git clone --depth 1 --branch main https://github.com/jmpixelapp-jpg/desarrollo.git` falló con `Could not resolve host: github.com`. No se obtuvieron dependencias ni una copia ejecutable del snapshot.
- **Resultado honesto:** no se ejecutaron typecheck, build ni los 203 tests del snapshot. No hay cambio de implementación en esta tanda porque el entorno no permitió hidratar el código remoto y la puerta de calidad sigue sin demostrarse. La guía especifica cómo ejecutar y cómo incorporar el job al CI una vez autorizado.
- **Decisiones:** no reducir los estándares a TypeScript 5.8.3 global; no inferir aprobaciones por el conteo de pruebas; no editar otras carpetas para forzar CI.
- **Siguiente paso:** ejecutar la guía en un entorno con checkout y red; resolver cada fallo; después ampliar las pruebas de streaming con mediciones reproducibles y definir la reanudación por rango con procedencia verificable.


## 2026-11-29 — Contrato de evidencia OCR local

- Se implementa el validador post-reconocimiento buildLocalOcrPageEvidence y el clasificador conservador assessPdfPagesForOcr.
- El sidecar por página preserva proyecto/documento/revisión, checksum del PDF, checksum y tamaño del raster, página/rotación/dimensiones PDF, DPI, escritura/dirección, jerarquía OCR, cajas en píxeles, orden del backend y offsets UTF-16 locales a la página.
- Las palabras mantienen rangos exactos, geometría y score bruto con escala/métrica; la confianza calibrada requiere un perfil trazable. No se interpreta score bruto como probabilidad ni se agregan scores de palabra para inventar confianza de línea/página.
- Se conserva cada token OCR incluso cuando coincide con una línea digital; solo se marca coincidencia exacta tras normalización conservadora. Las páginas sin texto digital requieren evaluación visual; no se asume página escaneada ni se omiten páginas mixtas.
- Pruebas nuevas: 36 casos positivos/adversos de identidad, hashes, raster, geometría, Unicode/surrogates, orden no geométrico, RTL/ISO 15924, calibración, duplicados, omisiones, revisión, límites y salida inmutable.
- Validación del harness local parcial: 175/175 pruebas combinadas con Node 22.16.0, TypeScript 5.8.3; typecheck y build correctos. No es el paquete entero ni la versión TS ^5.9.3.
- **No se añadió motor OCR ni rasterizador.** No existe aún prueba de reconocimiento de imágenes real. El motor futuro debe superar evaluación de licencia, cobertura 30 idiomas/escrituras, precisión CER/WER, coste de recursos y ejecución aislada/offline.
- El snapshot remoto suma 239 casos definidos; faltan ejecutar npm test desde checkout completo y TS ^5.9.3.


## 2026-11-29 — ING-014: auditoría de límites de grafemas Unicode

- **Objetivo:** añadir una primitiva reusable para proteger offsets UTF-16 frente a rangos que dividen grafemas, sin alterar el texto fuente y sin duplicar capacidades de las otras áreas.
- **Diseño:** `Intl.Segmenter("und", { granularity: "grapheme" })` calcula límites extendidos. Se retorna una tabla compacta `boundariesUtf16` que empieza en 0 y termina en la longitud del texto. Se añaden validadores por búsqueda binaria para límites y rangos seguros [start,end).
- **Validación de entrada:** proyecto/documento/revisión obligatorios; rechaza UTF-16 malformado; máximo 4 Mi unidades UTF-16 y 2.000.000 de grafemas; presupuestos solo se pueden reducir; al excederlos no se devuelve tabla parcial.
- **Cobertura probada:** marcas combinantes, emoji suplementarios, ZWJ, banderas regionales, RTL/mixto, CRLF, texto vacío, offsets/rangos inválidos, identidades y congelación del resultado.
- **Archivos de implementación:** `src/unicode-grapheme-audit.ts`; exportación pública en `src/index.ts`; pruebas `tests/unicode-grapheme-audit.test.mjs`; documentación `docs/UNICODE_GRAPHEME_AUDIT.md`.
- **Gobierno del alcance:** añadido ID `ING-014` en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` y desglose en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`. Plan y estado actualizados. Todo cambio pertenece a `1/`; no se modificó ninguna carpeta de otras áreas ni el CI raíz.
- **Ejecución focalizada:** Node.js 22.16.0, ICU 77.1, TypeScript global 5.8.3; `tsc --noEmit -p tsconfig.json`, `tsc -p tsconfig.json` y `node --test tests/*.test.mjs` del harness aislado: 11/11 aprobadas. El harness contenía únicamente este módulo y su suite; no es `npm test` del paquete real.
- **Conteo estático del paquete tras el cambio:** 214 casos en once archivos. No se afirma que estén ejecutados juntos.
- **Limitación crítica:** `Intl.Segmenter` usa los datos Unicode del runtime/ICU; releases distintos pueden cambiar límites para secuencias nuevas o casos frontera. El resultado es derivado y debe acompañarse de metadatos del runtime para reproducibilidad. No se implementó normalización NFC ni segmentación lingüística de palabras/oraciones.
- **No verificado:** TypeScript `^5.9.3`, compilación completa del paquete, todas las pruebas unificadas, corpus de los 30 idiomas, comportamiento de navegadores/ICU distintos y procesamiento de grafemas partidos entre bloques streaming.
- **Commits de implementación:** fuente `c5111815f5f0042bdd2575f0c99e29943ff484d6`; suite focalizada `6e51e1f413c9f4137c6a4bd50ce944c55156f71c`; exportación pública `97b19ff1421c0b56098b1a793fa5ba4b19cfeee0`. Los documentos posteriores se publicaron secuencialmente en `main`.
- **Siguiente paso:** superar la puerta integrada de typecheck/build/214 pruebas; después diseñar pruebas por escritura y una política explícita para versionar la segmentación Unicode.


## 2026-11-29 — ING-015: normalización Unicode reversible con mapa UTF-16

- **Objetivo:** ofrecer NFC/NFD sin modificar la fuente original ni romper las referencias de evidencia.
- **Implementación:** `normalizeTextWithOffsetMap` crea una proyección derivada y dos tablas paralelas: límites en fuente y límites en texto normalizado. Cada índice de ambas tablas identifica el mismo límite lógico de grafema. Se añadieron convertidores de offsets y rangos en ambas direcciones.
- **Regla de exactitud:** solo se aceptan límites exactos de grafema. Un offset dentro de una marca combinante, grafema descompuesto, emoji ZWJ o secuencia indivisible se rechaza, sin aproximación. La normalización por grafema se compara con `text.normalize(form)`; si no coincide, no se emite mapa.
- **Formas y límites:** solo NFC y NFD; NFKC/NFKD rechazadas. Fuente máxima 1 Mi unidades UTF-16, salida 4 Mi e 1.000.000 grafemas. Texto fuente UTF-16 malformado rechazado.
- **Persistencia:** `restoreReversibleNormalizationProjection` valida un mapa JSON (identidad, forma, texto normalizado, arrays, orden, cobertura y presupuestos), copia y congela las tablas. Las consultas posteriores usan búsqueda binaria. El anfitrión sigue obligado a recuperar la proyección asociada a la misma revisión inmutable del libro; el mapa no almacena una copia ni huella criptográfica de la fuente.
- **Cobertura de pruebas:** 16 casos focalizados: NFC/NFD; rangos bidireccionales; combinantes; emoji ZWJ/banderas; Hangul; CRLF; RTL; muestras de chino/japonés/coreano/tailandés/hindi/bengalí/tamil; entradas malformadas; NFKC; límites; corrupción y restauración JSON; determinismo e inmutabilidad.
- **Archivos:** `src/reversible-unicode-normalization.ts`; `tests/reversible-unicode-normalization.test.mjs`; exports `src/index.ts`; `docs/REVERSIBLE_UNICODE_NORMALIZATION.md`; inventario ING-015 y backlog técnico; plan, estado y bitácora.
- **Ejecución focalizada:** Node.js 22.16.0 / TypeScript global 5.8.3; en harness temporal aislado reconstruido a partir de la implementación: `tsc --noEmit -p tsconfig.json`, `tsc -p tsconfig.json` y `node --test tests/*.test.mjs`: 16/16 aprobadas. No se pudo ejecutar el checkout remoto completo ni TypeScript `^5.9.3`.
- **Conteo del paquete:** 266 casos definidos en trece archivos tras añadir 16 pruebas. No se afirma ejecución conjunta.
- **Limitaciones:** la segmentación de grafemas depende de ICU/runtime; no hay fingerprint Unicode en el contrato; el anfitrión debe asociar restauración con la revisión correcta; no hay corpus completo de los 30 idiomas ni segmentación de palabras/oraciones.
- **Siguiente paso:** ejecutar el paquete completo desde el checkout bajo Node y TypeScript declarados; después crear corpus legal por escritura/idioma, medir regresiones entre runtime Unicode e integrar la proyección donde las áreas de ingesta necesiten texto normalizado derivado.


### Endurecimiento de ING-015 — restauración ligada a la fuente

La restauración JSON ahora exige un segundo argumento con la instantánea fuente original (projectId, documentId, revision, text). Verifica identidad, revisión, longitud, UTF-16 bien formado y presupuesto; vuelve a segmentar fuente y proyección normalizada y compara ambos conjuntos de límites con las tablas persistidas. También comprueba que la fuente genera exactamente el texto normalizado NFC/NFD. Una discrepancia rechaza la restauración. La creación inicial también verifica que los límites proyectados son límites de grafema en el texto normalizado, no solo en la fuente. Se exportó NormalizationSourceSnapshot desde src/index.ts.

- **Pruebas:** la suite focalizada sigue en 16 casos; ahora cubre mapa JSON ligado a la revisión original, revisión distinta y texto fuente distinto con igual longitud.
- **Validación local actualizada:** TypeScript 5.8.3 / Node 22.16.0; typecheck, build y 16/16 pruebas del harness aislado, aprobadas. La ejecución sigue sin ser npm test del checkout completo ni TS ^5.9.3.
- **Límite que permanece:** la autoridad sobre que una revisión de documento sea inmutable corresponde al repositorio anfitrión; el módulo compara la instantánea suministrada, pero no administra versiones.


## 2026-11-29 — LNG-007: perfil de escritura y dirección Unicode por bloque

- **Objetivo:** crear la primera capa técnica de perfiles de los 30 idiomas sin inferir lenguaje por la escritura.
- **Implementación:** `profileUnicodeScriptAndDirection` registra letras para 13 scripts ISO 15924: Latn, Cyrl, Grek, Arab, Hebr, Hani, Hira, Kana, Hang, Deva, Beng, Thai y Taml. Distingue `single-script`, `mixed-script`, `unclassified` y `no-letters`; calcula flow LTR/RTL/mixto/neutral, primera letra fuerte, conteos y controles bidi.
- **Regla de no inferencia:** el resultado lingüístico es siempre `und`; no adjudica idioma, variante ni dialecto. La matriz deja LANG-02 pendiente. Ejemplos: Latin no distingue los 16 idiomas que lo comparten; Arabic no decide entre ar/ur/fa; Han no distingue por sí solo zh/ja/ko.
- **Dirección:** es una heurística de escritura fuerte (primera letra clasificada + conteos), no implementa UBA ni bidi visual completo, ni escritura vertical. No se debe usar para reordenar o renderizar texto.
- **Procedencia:** requiere proyecto, documento, revisión, bloque y offset UTF-16 absoluto; el rango se puede validar contra la longitud total del documento. Rechaza UTF-16 malformado, overflow, bloque fuera del documento y bloques sobre 256 Ki unidades. Salida inmutable.
- **Archivos:** `src/unicode-script-profile.ts`; `tests/unicode-script-profile.test.mjs`; exportaciones en `src/index.ts`; `docs/UNICODE_SCRIPT_PROFILE.md`; registro de LNG-007 en inventario y backlog; nota parcial en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`; plan y estado actualizados.
- **Pruebas focalizadas:** Node.js 22.16.0, ICU 77.1, TypeScript global 5.8.3; typecheck estricto con `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`, build y `node --test`: 17/17 aprobadas en harness aislado de este módulo.
- **No verificado:** paquete integrado, TypeScript `^5.9.3`, 283 pruebas conjuntas, todas las 30 fichas lingüísticas, detector de idioma/variante, UBA completo, matriz por formato y ejecución en runtime distintos.
- **Estado:** LNG-007 primera versión parcial; LANG-02 permanece PENDIENTE. No se promueve ningún idioma a validado.
- **Siguiente paso:** conectar el perfil al flujo de bloques canónicos con sus localizadores y, después, crear un detector lingüístico independiente basado en evidencia, cobertura y abstención; no reutilizar scripts como etiquetas de idioma.


### Ajuste de seguridad lingüística de LNG-007 — dirección no determinada

La primera revisión devolvía `neutral` cuando solo veía letras de scripts no soportados. Eso podía confundirse con una dirección neutral real. Se corrigió la salida: `unclassified` cuando no hay ninguna dirección reconocida y existen letras sin clasificar; `partially-determined` cuando hay letras conocidas junto con letras no clasificadas. La etiqueta `neutral` queda reservada a bloques sin letras ni señales de dirección. La mezcla LTR+RTL reconocida continúa como `mixed`.

- Se añadieron aserciones a los casos de escritura no clasificada y mezcla con Latin; el total permanece en 17 pruebas.
- Reejecución focalizada en Node 22.16.0 / ICU 77.1 / TypeScript global 5.8.3: typecheck, build y 17/17 pruebas aprobadas en el harness aislado.
- Inventario y matriz actualizados para reflejar la incertidumbre explícita. LANG-02 permanece pendiente; ningún idioma se marca como detectado o validado.


## 2026-11-29 — LNG-008: perfil agregado desde el documento canónico

- **Objetivo:** conectar LNG-007 con la estructura de lectura canónica para que se ejecute sobre bloques reales del documento, sin límites inventados ni doble conteo.
- **Implementación:** `profileCanonicalDocumentScripts(canonicalDocument, limits?)` lee nodos terminales en `structure.readingOrder`, salta separadores y procesa `list-item` en lugar del contenedor `list` cuando hay hijos. Cada perfil preserva `nodeId`, kind, proyecto, documento, revisión y rango UTF-16; el texto analizado es el slice literal de la instantánea.
- **Validación defensiva:** comprueba versión/esquema, fuente UTF-16, raíz, rangos/extractos, IDs/órdenes únicos, conectividad de árbol, relación padre/hijo, terminalidad y lectura sin solapamientos. Rechaza modelos incoherentes antes de entregar salida.
- **Agregación:** suma scripts, letras conocidas/no clasificadas, dirección observada, primera dirección fuerte, bloques con/sin letras, cobertura procesada/omitida, warnings y razones explícitas. La salida global y cada bloque mantienen el idioma en `und`; no equivale a detección de idioma.
- **Presupuestos:** 25.000 bloques predeterminados, 100.000 máximo; 16 Mi unidades UTF-16 por operación; 256 Ki por bloque; hasta 1.000 detalles de omisión; 1.000.000 nodos del modelo y 64 Mi unidades UTF-16 del documento. Los bloques fuera del presupuesto se omiten íntegros.
- **Estados conservadores:** `not-profiled` y `coverage-incomplete` evitan declarar "sin letras" cuando no se examinó todo el contenido. `writingSystem.coverageComplete` separa conteos observados de cobertura completa.
- **Archivos:** `src/canonical-document-script-profile.ts`; exportación y tipos en `src/index.ts`; `tests/canonical-document-script-profile.test.mjs` (25 casos definidos); `docs/CANONICAL_DOCUMENT_SCRIPT_PROFILE.md`; inventario, backlog, matriz, plan y `docs/PROPUESTA_CI_AREA_1.md`.
- **Pruebas:** los 20 escenarios están definidos (documento completo, listas, LTR/RTL, Unicode, parcialidad, límites y modelo corrupto), pero **no se ejecutaron**. No se ejecutó `npm test`: no se pudo clonar el checkout remoto por fallo DNS desde el contenedor. El workflow principal observado tampoco cubre `1/**`; no hay resultado CI verificable del paquete.
- **Conteo estático:** 308 pruebas en quince archivos, incluida esta suite de 25; ninguna ejecución conjunta acreditada.
- **Límites:** modelo canónico consumido ahora solo cubre TXT/Markdown. EPUB/DOCX/PDF/OCR requieren adaptadores equivalentes con páginas/coordenadas y procedencia. LANG-02 (idioma/variante/mezcla), corpus legal por idioma y validación de los 30 siguen pendientes.
- **Siguiente paso:** habilitar CI del paquete 1 con trigger específico, ejecutar typecheck/build/303 tests sobre un SHA único y luego adaptar el perfil a otros formatos sin perder su procedencia.


### Endurecimiento de integridad canónica de LNG-008

La revisión estática identificó que verificar solo rangos individuales y métricas declaradas no bastaba para descartar un modelo manipulado que afirmara cobertura completa con huecos internos. Se añadió validación independiente:

- recalcular suma de cobertura desde los hijos directos de la raíz y compararla con `coveredUnitsUtf16`, `uncoveredUnitsUtf16` y `reconstructionExact`;
- exigir que los hijos de cada contenedor cubran de forma contigua todo su rango;
- exigir que la raíz sea el primer nodo, de orden 0 y sin padre;
- exigir que los valores `order` coincidan con la posición real de cada nodo en el array preorden;
- rechazar nodos estructurales no raíz con rango vacío.

Se añadieron cinco regresiones a la suite LNG-008: cobertura raíz falsamente completa, hueco dentro de los ítems de lista, orden preorden alterado, raíz desplazada y consumo del presupuesto por un bloque sobredimensionado. El archivo de pruebas de LNG-008 pasa a **25 casos definidos**, no ejecutados. El inventario estático del área pasa a **308 pruebas en 15 archivos**, tampoco ejecutadas conjuntamente.

No se ejecuta typecheck/build/tests en este turno: se intentó clonar el repositorio en el contenedor, pero DNS no pudo resolver `github.com`. No se declara ningún resultado de test. Se actualizan documentación técnica, inventario, backlog, plan y estado para mantener visible la incertidumbre.


### Ajuste de presupuesto por bloques

El límite `maxBlocks` ahora contabiliza cada bloque al que se intenta aplicar perfil, aunque el bloque luego se omita por superar el presupuesto individual de 256 Ki unidades UTF-16. Esto evita que una secuencia de bloques sobredimensionados permita examinar bloques posteriores sin consumir el presupuesto. Se agregó una prueba para el primer bloque sobredimensionado seguido de otro pequeño: el primero se omite por tamaño y el segundo por agotamiento de bloques. La suite focalizada LNG-008 alcanza **25 casos definidos**, no ejecutados; el inventario estático del área alcanza **308 pruebas en 15 archivos**, sin ejecución conjunta acreditada.


## 2026-11-29 — LNG-009: perfil agregado desde el libro canónico

- **Objetivo:** agregar los perfiles de escritura por documento en la escala del libro, sin volver a extraer EPUB/DOCX/PDF ni perder el orden editorial.
- **API:** `profileCanonicalBookScripts(input, limits?)`, exportada desde `src/index.ts`, con tipo público `CanonicalBookScriptProfileInput`. Acepta la forma plural `{book, documents}` de EPUB y libros compuestos, y la singular `{book, document}` de DOCX/PDF.
- **Orden y referencias:** recorre `CanonicalBookModel.structure.readingOrder`, ignora el orden accidental de `documents[]`, valida raíz/árbol/preorden/jerarquía/IDs/órdenes y compara cada `documentRef` con proyecto, documento, revisión, rootId, esquema, estado, fuente y longitudes del documento proporcionado.
- **Agregación:** combina scripts/cuentas de letras/dirección/primera señal en orden de libro. Mantiene idioma `und`. Distingue documentos parciales de origen y perfiles parciales. Si falta cobertura, `firstStrongScope` informa `observed-documents-only` y no afirma que esa señal sea global al libro.
- **Presupuestos:** 2.000 documentos por defecto (100.000 máximo), 25.000 bloques por defecto (100.000 máximo), 64 Mi unidades UTF-16 por defecto (100 Mi máximo), 500.001 nodos y 10.000 detalles de omisión. Los límites se comparten entre documentos, no se reinician por archivo; el límite de 256 Ki por bloque se hereda del perfil documental.
- **Compatibilidad de formatos:** recibe las salidas de modelos canónicos para los tres adaptadores actuales. El formato informado es el snapshot textual canónico TXT/Markdown, no el formato original del archivo. Page-breaks, coordenadas, referencias markup, TOC y OCR no se reemplazan ni se perfilan por página.
- **Archivos:** `src/canonical-book-script-profile.ts`; `src/index.ts`; `tests/canonical-book-script-profile.test.mjs` (27 casos definidos); `docs/CANONICAL_BOOK_SCRIPT_PROFILE.md`; inventario, backlog, matriz, plan y estado actualizados.
- **Pruebas:** 27 escenarios definidos para orden de libro, mezcla de scripts, formas adapter plural/singular, presupuestos globales, modelos parciales, cobertura, revisión/proyecto/IDs, integridad, Unicode malformado, determinismo e inmutabilidad. **No se ejecutaron** por no disponer del checkout local y persistir el fallo DNS de GitHub. No afirmar typecheck/build/test de este módulo.
- **Estado:** LNG-009 parcial. Los adaptadores pueden alimentar el agregador a nivel de documento; perfiles espaciales/página, OCR local, LANG-02 y corpus verificable de los 30 idiomas continúan pendientes.
- **Conteo estático:** 335 pruebas definidas en dieciséis archivos, no ejecutadas juntas.


### Promoción de estado parcial de PDF — LNG-009

El adaptador PDF puede elevar el estado del documento hoja dentro del libro a `partial` por advertencias de extracción, aunque el snapshot documental adjunto permanezca `complete`. El agregador ahora permite esta única discrepancia ascendente solo si el resultado de importación exterior declara `status: "partial"`. Se añadieron comprobaciones positiva y negativa: con estado exterior parcial se perfilan los bytes canónicos; sin esa señal, se rechaza. Proyecto/revisión/raíz/formato/longitud deben seguir coincidiendo. LNG-009 queda con **27 pruebas definidas**, ninguna ejecutada.


### Mezcla de escritura conocida y no clasificada — LNG-009

El resumen agregado se corrigió para considerar `mixed-script` una muestra con script conocido y letras de escrituras fuera del conjunto clasificado, siempre que la cobertura sea completa. La dirección queda `partially-determined`, y las letras no clasificadas se cuentan aparte. Además, `documentsWithIncompleteLetterCoverage` ahora cuenta cualquier documento sin cobertura completa aunque sí se hayan observado algunas letras. Se añadió el escenario de regresión; LNG-009 suma **27 pruebas definidas**, no ejecutadas.


## 2026-11-29 — LNG-010: perfil por página y referencia espacial PDF

- **Objetivo:** subir del perfil de libro a evidencia real del PDF: página completa y fragmentos con geometría, sin reextraer el archivo.
- **API:** `profileCanonicalPdfPagesAndSpatialText`, exportada desde `src/index.ts`, consume `CanonicalPdfImportResult` ya construido por el adaptador.
- **Capas separadas:** perfil de página basado en el rango UTF-16 exacto de cada página; perfil independiente por cada referencia espacial que el lector entrega. Los conteos agregados de escritura se calculan solo a partir de páginas, nunca sumando referencias de línea duplicadas.
- **Procedencia:** página, dimensiones, rotación, columnas estimadas, rango UTF-16, excerpt, referencia/objeto, sourceKind, coordenadas x/y/ancho/alto, tamaño de fuente, línea y coordinateSpace. Los saltos inter-página no se asignan a una página.
- **Validación:** valida identidad del PDF/libro/documento, documentRef, raíz de libro, UTF-16, cobertura secuencial de páginas, excerpts literales, referencias dentro de página y no solapadas, geometría finita, líneas y orden.
- **Presupuestos:** 5.000 páginas y 50.000 referencias por defecto; texto compartido 64 Mi unidades UTF-16 por página+referencias; máximos 20.000 páginas, 1.000.000 refs, 100 Mi unidades; 256 Ki máximo por texto individual.
- **Ámbitos auxiliares:** anotaciones y AcroForm no se integran a offsets del cuerpo ni se perfilan aún; se cuenta su volumen y se informa advertencia. Sin OCR, sin layout multi-columna y sin UBA completo.
- **Archivos:** `src/canonical-pdf-script-profile.ts`; `src/index.ts`; `tests/canonical-pdf-script-profile.test.mjs` (31 pruebas definidas); `docs/CANONICAL_PDF_SCRIPT_PROFILE.md`; inventario/backlog/matriz/estado/plan.
- **Pruebas:** 31 casos definidos (páginas, RTL, mezcla, Japanese/Han, emoji, combining marks, referencias espaciales, offsets, páginas vacías, límites, parcialidad, geometría, anotaciones y corrupción). No ejecutadas; no se declara typecheck/build.
- **Cobertura:** PDF digital con texto y referencias del lector. PDF escaneado/OCR y perfiles espaciales OCR siguen pendientes. LANG-02 y los 30 idiomas siguen pendientes de detección/validación independiente.
- **Conteo estático:** 366 pruebas en 17 archivos, no ejecutadas conjuntamente.


### Integridad del libro de un solo PDF — LNG-010

La validación de entrada ahora exige que el CanonicalBookModel del import result contenga exactamente la raíz de libro y un único nodo documento hoja; el orden de lectura debe apuntar a ese documento y las métricas de contenedores/documentos deben coincidir con documentRef. Se añadió una regresión para un hijo no registrado y otra para métricas manipuladas. La suite LNG-010 queda en **31 casos definidos**, no ejecutados; el inventario del área asciende a **362 pruebas en 17 archivos**, sin ejecución conjunta acreditada.


### Integridad profunda y cobertura explícita de LNG-010

- Antes de perfilar páginas se ejecuta `profileCanonicalDocumentScripts` sobre el documento con presupuestos cero; esto fuerza validación de esquema, raíz, árbol, orden de lectura, rangos, extractos y métricas `covered/uncovered` sin volver a analizar texto.
- Se protegen shapes malformados: faltas de estructura/raíces no provocan una excepción accidental, sino un rechazo de contrato.
- La validación de anotaciones/AcroForm comprueba UTF-16 local, página, índice de objeto, tipo de fuente, geometría finita y límites de texto/referencias auxiliares.
- La salida añade `coverage.auxiliaryContentCoverageComplete`. Si el PDF tiene contenido auxiliar preservado que aún no se perfila, el estado global pasa a `partial`. La cobertura del cuerpo y las referencias espaciales sigue informándose por separado.
- El estado también permanece `partial` cuando rotación/columnas impiden interpretar el layout, aunque el texto haya sido perfilado.
- Cuatro nuevas regresiones elevan LNG-010 a **31 pruebas definidas**. Total del área: **366 pruebas en 17 archivos**, no ejecutadas conjuntamente.
- La ejecución integrada sigue pendiente: el checkout local no está disponible y GitHub no resuelve DNS desde el contenedor.


## 2026-11-30 — ING-016: perfil Unicode granular de OCR

- **Objetivo:** perfilar escritura/dirección en OCR por bloque, línea y token, sin confundir escritura con idioma.
- **Archivos nuevos:** tests/canonical-local-ocr-script-profile.test.mjs; docs/CANONICAL_LOCAL_OCR_SCRIPT_PROFILE.md.
- **Archivos modificados:** src/index.ts, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md, BITACORA_DE_DESARROLLO.md y docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md.
- **Implementación:** claims del backend, offsets UTF-16 absolutos, cobertura granular, presupuestos y parcialidad.
- **Pruebas:** 20 escenarios definidos para perfiles, offsets, abstención de idioma, claims, escritura no clasificada, límites, corrupción, parcialidad, página no-text, serialización e inmutabilidad. No se ejecutaron en checkout completo.
- **Validación:** Node 22.16.0, npm 10.9.2; TypeScript global 5.8.3. GitHub no resuelve DNS desde este contenedor; typecheck/build/npm test no ejecutados.
- **Decisión:** no añadir rasterizador, motor de reconocimiento OCR, dependencias externas ni inferencia de idioma. La función opera solo sobre evidencia OCR normalizada.
- **Resultado:** 386 pruebas definidas en 18 archivos, sin ejecución conjunta acreditada. ING-016 permanece parcial hasta superar la validación integrada y disponer de corpus OCR representativo.
- **Commit de implementación:** 511388beb472be7ebefd1f917a2efea1d00b9654 (exportación pública). Los commits de prueba y especificación figuran inmediatamente antes en el historial de main.


### CI cruzada aprobada — 386/386 pruebas del área 1 — 2026-11-30

- **Primer resultado:** typecheck/build de las tres áreas correctos; la suite del área 1 obtuvo 384 pass y 2 fail. Los fallos fueron un fixture que asumía incorrectamente que Devanagari estaba sin clasificar (el perfil ya reconoce Deva) y una comprobación legítima de inmutabilidad profunda que detectó hijos no congelados bajo nodos ya congelados.
- **Corrección de implementación:** deepFreeze ahora recorre también los descendientes cuando el contenedor ya está congelado. Commit: 53eeff5459f2cfabc5afcf0456e98d1214f07998.
- **Corrección del fixture:** se sustituyó Devanagari por georgiano (script no incluido en el catálogo actual de 13 scripts), manteniendo el caso de mezcla conocida/no clasificada. Commit: ef69af2b70e641b6b0e5b2e18aef29f664976efe.
- **Validación final:** workflow Cross-area contract integration, run 46348822073, conclusión success. Typecheck/build de 1/2/3 correctos; área 1 386/386, área 2 421/421, área 3 622/622 e integración cruzada 14/14.
- **Alcance de la aprobación:** valida el perfil OCR granular, la API pública y todas las pruebas del paquete en ese snapshot. No valida un motor OCR real ni el soporte completo de 30 idiomas, que continúan pendientes.


## 2026-11-30 — Correcciones de compatibilidad detectadas por CI 1→2→3

- Se corrigieron plantillas literales escapadas inválidamente en `canonical-book-model.ts` y el fixture de prueba correspondiente.
- Se reforzó el perfil de libro: narrowing explícito de la estructura canónica, narrowing del resultado de cada documento y límites por documento acotados a los máximos del perfil individual.
- Se separó la completitud de extracción de texto PDF de la interpretación de layout: una revisión de rotación/columnas puede dejar el perfil parcial sin declarar incompleta la extracción literal.
- Se corrigió el tipo de buffers de lectura incremental a `Uint8Array<ArrayBufferLike>`.
- Se reforzó el perfil OCR local: validación de tipos de cajas, salida congelada sin mutar entrada y caso de escritura no clasificada usando un script no incluido en el catálogo (Old Italic).
- Se corrigió el orden de validación al restaurar mapas Unicode: offsets no enteros, fuera de rango o no crecientes se rechazan antes de comparar la tabla con el texto fuente.
- Se repararon fixtures de pruebas con templates/unicode escapes mal formados y la ruta correcta de cobertura agregada.
- **Validación:** GitHub Actions [Cross-area contract integration #46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256), commit de código `2ee131b62ebfcaed7aadc477a8499aeb4e9161d6`. Typecheck/build aprobados; Área 1 **386/386**, Área 2 **421/421**, Área 3 **628/628**, integración 1→2→3 **14/14**.
- **Límite:** estas correcciones cierran los bloqueos del paquete y las pruebas del snapshot; no añaden un motor OCR ni equivalen a validación lingüística de 30 idiomas.


## 2026-11-30 — Benchmark reproducible del lector streaming

- **Objetivo:** convertir la medición preliminar de flujos largos en un procedimiento repetible y validable en CI, sin materializar el libro completo.
- **Archivos nuevos:** bench/stream-reader-benchmark.mjs; tests/stream-reader-benchmark.test.mjs.
- **Archivos modificados:** package.json (npm run bench; npm test incorpora el benchmark), docs/TEXT_DOCUMENT_STREAM_READER.md, PLAN_DE_TRABAJO.md, ESTADO_Y_PROGRESO.md.
- **Escenarios:** 16 MiB y 64 MiB ASCII con bloques de entrada/salida de 64 KiB; 1 MiB con consumidor lento y salida de 32 Ki UTF-16.
- **Mediciones:** tiempo total, throughput, latencia media/máxima del callback, fragmentos de entrada/salida, offsets contiguos y RSS/heap muestreados. Se rastrea el máximo de fragmentos de entrada simultáneamente pendientes.
- **Pruebas nuevas:** 4 casos: baseline 16 MiB, baseline 64 MiB, consumidor lento y límites inválidos. Total estático del paquete: 390 pruebas en 19 archivos.
- **Límites metodológicos:** la fuente es ASCII sintética y el callback descarta texto; RSS/heap son muestras periódicas, no perfilado de asignaciones. No extrapolar a PDF/EPUB/DOCX, escrituras multibyte ni móviles.
- **Validación:** pendiente de CI del snapshot que añade ING-017. No registrar throughput ni memoria del nuevo runner hasta obtener el log del workflow.


### Revalidación posterior — 2026-11-30

- Tras el endurecimiento del dispatcher de Área 3, el workflow [#46349421147](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349421147) volvió a ejecutar typecheck/build y las suites completas.
- Resultado: Área 1 **390/390**, Área 2 421/421, Área 3 639/639; integración 1→2→3 14/14. Todo aprobado.
- Commit de código validado: `745c1cc3130fa555c2d5b9365aed86e6fdaa2df2`.


## 2026-11-30 — Resultados CI del benchmark streaming

- **Run:** GitHub Actions Cross-area contract integration #46349541441; commit probado d9802c82e519d45cc3aff047f33010d89a14e84f; conclusión success.
- **Puertas:** typecheck/build áreas 1/2/3 aprobados; Área 1 390/390; Área 2 421/421; Área 3 639/639; integración cruzada 14/14.
- **16 MiB:** 256,254 ms; 62,44 MiB/s; RSS muestreado 72.155.136 B; heap muestreado 5.355.096 B; 256 fragmentos de entrada y salida.
- **64 MiB:** 850,909 ms; 75,21 MiB/s; RSS muestreado 97.845.248 B; heap muestreado 6.879.944 B; 1.024 fragmentos de entrada y salida.
- **Consumidor lento 1 MiB:** 50,133 ms; 19,95 MiB/s; callback medio 1,067 ms/máximo 1,511 ms; RSS muestreado 98.893.824 B; heap 6.589.208 B.
- **Backpressure:** máximo de un fragmento de entrada pendiente en todos los escenarios; pendientes al finalizar: cero; rangos byte/UTF-16 contiguos.
- **Interpretación:** benchmarks ASCII sintéticos con memoria muestreada; no son una garantía de pico RSS ni rendimiento en libros reales, texto multibyte, OCR, PDF/EPUB/DOCX o Android/desktop.
- **Resultado:** ING-017, runner de benchmark reproducible, implementado y validado por CI. El siguiente paso es ampliar el corpus a UTF-8 multibyte/escrituras mixtas y evaluar lectura por rango/reanudación segura.


## 2026-11-30 — Extensión multibyte del benchmark streaming

- **Objetivo:** no limitar la prueba de adquisición incremental a ASCII; verificar que el decodificador conserve UTF-8 cuando una secuencia multibyte se divide entre fragmentos de origen.
- **Implementación:** el generador puede producir un patrón mixto Latin + Arabic + Han + emoji con UTF-8 de 16 bytes y 11 unidades UTF-16; la longitud de archivo se valida como múltiplo del patrón.
- **Chunking adverso:** el escenario usa fragmentos de entrada de 65.535 bytes, deliberadamente no múltiplos de la longitud del patrón, para dividir secuencias de varios bytes en límites de entrada.
- **Archivos modificados:** bench/stream-reader-benchmark.mjs y tests/stream-reader-benchmark.test.mjs; documentación y conteos en estado, plan, guía y documento del lector.
- **Prueba nueva:** 16 MiB, comprobación de bytes leídos, unidades UTF-16 esperadas, rangos contiguos, backpressure y cierre sin fragmentos pendientes.
- **Conteo estático:** 391 casos en 19 archivos. La ejecución CI anterior aprobó 390/390; el caso multibyte nuevo queda pendiente de la siguiente ejecución.


### Revalidación vigente — 2026-11-30

- [CI completo #46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099): typecheck/build de las tres áreas aprobados; Área 1 **391/391**, Área 2 421/421, Área 3 650/650; E2E 1→2→3 14/14.


## 2026-11-30 — Validación final del benchmark UTF-8 mixto

- **Run:** GitHub Actions Cross-area contract integration #46349942846.
- **Commit de código probado:** 922a553e2877b4567e94067d15154eb0cfdbf2be.
- **Resultado:** success. Typecheck/build de áreas 1/2/3; Área 1 391/391; Área 2 421/421; Área 3 650/650; integración 14/14.
- **ASCII 16 MiB:** 517,854 ms; 30,90 MiB/s; RSS muestreado 76.128.256 B; heap 6.529.576 B.
- **ASCII 64 MiB:** 1.909,666 ms; 33,51 MiB/s; RSS 133.746.688 B; heap 9.905.488 B.
- **UTF-8 mixto 16 MiB:** 126,548 ms; 126,43 MiB/s; 11.534.336 unidades UTF-16; RSS 134.139.904 B; heap 8.666.456 B. Entrada de 65.535 bytes corta secuencias multibyte entre fragmentos y preserva offsets continuos.
- **Consumidor lento 1 MiB:** 64,503 ms; 15,50 MiB/s; latencia media 1,065 ms/máxima 1,264 ms; productor con un fragmento máximo pendiente y cero al terminar.
- **Conclusión:** benchmark y 391 pruebas del área 1 validados. Las muestras de memoria son de un runner CI; no prueban máximo teórico ni rendimiento en dispositivos u orígenes de libros reales.
- **Siguiente trabajo:** ampliar los corpus de RTL/CJK y texto mixto, comparar fragmentación variable y estudiar acceso por rango/reanudación segura.


## 2026-11-30 — Revalidación final del benchmark en main

- **Run:** Cross-area contract integration #46350028099; commit 10bacec52ed22527d769f3f687bb73dfa62e3e6e; conclusión success.
- **Puertas:** typecheck/build áreas 1/2/3; Área 1 391/391; Área 2 421/421; Área 3 650/650; E2E 1→2→3 14/14.
- **ASCII 16 MiB:** 753,229 ms; 21,24 MiB/s; RSS 75.780.096 B; heap 6.587.664 B.
- **ASCII 64 MiB:** 2.898,836 ms; 22,08 MiB/s; RSS 133.005.312 B; heap 9.587.440 B.
- **UTF-8 mixto 16 MiB:** 199,361 ms; 80,26 MiB/s; 11.534.336 unidades UTF-16 preservadas; RSS 133.398.528 B; heap 8.460.904 B.
- **Consumidor lento 1 MiB:** 78,393 ms; 12,76 MiB/s; callback promedio 1,008 ms y máximo 1,317 ms; un fragmento pendiente como máximo.
- **Límites:** RSS/heap son muestras periódicas del proceso. Las métricas cambian con la carga de CI; no representan un máximo teórico ni rendimiento en dispositivos móviles/escritorio.
- **Próxima prioridad:** ampliar los corpus CJK/RTL y libros reales; diseñar acceso por capítulo/rango y reanudación con verificación de fuente/revisión.


### Último snapshot completo — 2026-11-30

- [CI #46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): Área 1 391/391, Área 2 421/421, Área 3 651/651, E2E 14/14; typecheck/build de las tres áreas aprobados.


### Snapshot más reciente — 2026-11-30

- [CI completo #46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): Área 1 398/398, Área 2 434/434, Área 3 669/669, E2E 14/14; typecheck/build aprobados.


## 2026-11-30 — ING-018: checkpoint de reanudación de streaming

- **Objetivo:** continuar una lectura incremental después de cancelar/cerrar el proceso sin perder orden, mezclar revisiones ni reconstruir offsets desde cero.
- **API añadida:** TextDocumentStreamSourceIdentity y TextDocumentStreamResumeCursor; resumeFrom en TextDocumentStreamInput; resumeCursor opcional en cada TextDocumentStreamChunk; constante de versión exportada desde src/index.ts.
- **Identidad:** projectId, documentId, revision, byteLength y SHA-256 declarado. El cursor incluye codificación, BOM, siguiente byte absoluto, siguiente UTF-16 absoluto e índice global del siguiente chunk.
- **Semántica:** la aplicación vuelve a abrir la fuente y entrega chunks desde nextByteOffset. El lector no vuelve a detectar el BOM y conserva offsets globales. El cursor se persiste solo cuando el callback ya confirmó el fragmento.
- **Validaciones:** proyecto/documento/revisión/longitud/hash diferentes, versión/offset/codificación/BOM inválidos, codificación solicitada conflictiva y longitud real distinta de la declarada se rechazan antes de aceptar la continuación.
- **Límite de confianza:** el lector valida el hash declarado como metadato, pero no calcula SHA-256 ni firma el cursor. El cargador debe verificar el archivo completo y el seek; un cursor no es un token de autorización.
- **Pruebas:** siete casos añadidos a tests/text-document-stream-reader.test.mjs. Total estático: 398 casos en 19 archivos. La última CI previa (#46350028099) aprobó 391/391; la validación del nuevo snapshot está pendiente.
- **Archivos modificados:** src/text-document-stream-reader.ts, src/index.ts, tests/text-document-stream-reader.test.mjs, docs/TEXT_DOCUMENT_STREAM_READER.md, docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md, docs/INVENTARIO_MAESTRO_CAPACIDADES.md, ESTADO_Y_PROGRESO.md, PLAN_DE_TRABAJO.md y docs/VALIDACION_Y_CI_INGESTA.md.


## 2026-11-30 — ING-019: adaptador de fuente de lectura por rangos

- **Objetivo:** conectar almacenamiento con seek a la API streaming y permitir que el host lea desde byte cero o desde cursor ING-018.
- **API:** readTextDocumentStreamFromRangeSource; TextDocumentStreamRangeSource (identity/readRange/close); TextDocumentStreamRangeSourceInput. Exportación pública en src/index.ts.
- **Lectura:** pide rangos consecutivos, admite respuestas cortas, limita cada solicitud al presupuesto de chunk, rechaza respuestas más largas que el rango, y deja que la validación de identidad detecte EOF/truncamiento.
- **Reanudación:** lee desde cursor.nextByteOffset y conserva offsets globales, codificación, BOM e índice de fragmentos.
- **Recursos:** copia identity al comenzar; pasa AbortSignal a readRange; llama close exactamente una vez al finalizar/fallar/cancelar, incluyendo rechazo de parámetros después de aceptar la fuente.
- **Límite:** no implementa filesystem ni calcula SHA-256. El storage host debe verificar hash/revisión y garantizar que readRange devuelve los bytes correctos para el offset pedido. readRange debe cooperar con AbortSignal o close debe interrumpir I/O pendiente.
- **Pruebas:** siete casos nuevos en tests/text-document-stream-reader.test.mjs. Total estático: 405 pruebas en 19 archivos; CI previa 398/398 y validación del nuevo snapshot pendiente.


## 2026-11-30 — ING-019: cierre verificable ante excepciones no convencionales

- **Objetivo:** evitar que un fallo de liberación de la fuente por rangos se pierda cuando `close()` lanza un valor que no es una instancia de Error.
- **Hallazgo:** el adaptador guardaba el valor lanzado en `sourceCloseError` y evaluaba `sourceCloseError !== undefined`. En JavaScript es válido ejecutar `throw undefined`; por tanto, ese caso se confundía con un cierre correcto.
- **Corrección:** se añadió `sourceCloseFailed`, un indicador booleano independiente del valor de la excepción. Cuando el cierre falla, el adaptador emite `range-source-close-failed`, conserva los offsets de progreso y da precedencia al error de limpieza.
- **Regresión de lectura:** nueva prueba donde `readRange` rechaza con error de disco; el resultado conserva `stream-source-failed` y verifica que `close` se ejecute exactamente una vez.
- **Regresión de cierre:** nueva prueba donde el método asíncrono `close` lanza `undefined`; se espera `range-source-close-failed` y se comprueban los bytes recibidos y consumidos.
- **Documentación:** se amplió `docs/TEXT_DOCUMENT_STREAM_READER.md`, `ESTADO_Y_PROGRESO.md`, `PLAN_DE_TRABAJO.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md` y `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. Se separaron de nuevo los bullets ING-018 e ING-019 del inventario.
- **Pruebas:** dos casos nuevos; total **407 pruebas aprobadas** en el paquete de 19 archivos, según CI #46351747614. Typecheck/build, pruebas de las tres áreas e integración cruzada finalizaron correctamente.
- **Alcance:** cambios limitados a `1/`; el cargador sigue siendo responsable de verificar SHA-256/revisión y de asegurar que `readRange` devuelve los bytes correspondientes al offset pedido.


### Validación del endurecimiento ING-019 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46351747614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351747614).
- **Commit probado:** `e88eaaf12807823a9b5a490562f82759c7f7a67e`.
- **Resultado:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** área 1 **407/407**, área 2 **444/444**, área 3 **706/706**; integración cruzada **14/14**.
- **Regresiones cubiertas:** error de lectura con cierre garantizado y cierre asíncrono que lanza `undefined`, conservando bytes recibidos/consumidos.
- **Benchmarks del mismo job:** ASCII 16 MiB: 1.173,323 ms / 13,64 MiB/s; ASCII 64 MiB: 3.880,863 ms / 16,49 MiB/s; UTF-8 mixto 16 MiB: 249,041 ms / 64,25 MiB/s; consumidor lento 1 MiB: 97,144 ms / 10,29 MiB/s. En todos los escenarios el productor mantuvo como máximo un fragmento de entrada pendiente, cero al final y rangos contiguos.
- **Límite de medición:** RSS/heap son muestras del runner, no picos garantizados ni proyecciones a Android/desktop. Los corpus son sintéticos.


## 2026-11-30 — ING-020: adaptador nativo Blob/File para lectura local

- **Objetivo:** proporcionar una implementación concreta y sin dependencias de la fuente por rangos para archivos seleccionados localmente en navegador/WebView, manteniendo la misma API de lectura incremental.
- **API:** `createBlobTextDocumentRangeSource(blob, identity)`, exportada desde `src/index.ts`, devuelve una fuente compatible con `readTextDocumentStreamFromRangeSource`.
- **Integridad:** valida la estructura de identidad y la igualdad exacta entre `blob.size` y `identity.byteLength`. No calcula SHA-256 ni firma el cursor; el cargador mantiene responsabilidad de verificar huella y revisión.
- **Memoria:** lee `Blob.slice(start,end).stream()` por rangos. Cada resultado materializado se limita al tamaño solicitado, cuyo máximo es 1 MiB. No utiliza `arrayBuffer()` para el archivo completo.
- **Cancelación:** comprueba AbortSignal y llama a `ReadableStreamDefaultReader.cancel()` al recibir abort; libera el lock en `finally`.
- **Cierre:** `close()` es no-op porque Blob/File no posee un descriptor que el adaptador deba cerrar; la lectura y el reader de cada rango se cierran por separado.
- **Pruebas:** tres casos para lectura BOM/UTF-8, reanudación absoluta y límites/identidad/abort preexistente. CI #46352295987 aprobó typecheck/build de 1/2/3; Área 1 410/410, Área 2 446/446, Área 3 725/725 e integración 14/14.
- **Límite:** no abre rutas del sistema de archivos ni reemplaza un FileHandle nativo de Electron/Node; recibe el Blob/File que el host ya obtuvo mediante su selector local.


### Validación CI de ING-020 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46352295987](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46352295987).
- **Commit probado:** `5e9bbc1fb208922449e97103f6934440fdabe239`.
- **Conclusión:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** área 1 **410/410**, área 2 **446/446**, área 3 **725/725**; integración cruzada **14/14**.
- **Pruebas nuevas ING-020:** lectura de Blob/File con BOM y UTF-8 mixto por rangos; reanudación serializada sobre el mismo Blob; rechazo de identidad/tamaño/rangos inválidos y señal abortada.
- **Benchmark del job:** ASCII 16 MiB: 1.175,854 ms / 13,61 MiB/s; ASCII 64 MiB: 3.881,682 ms / 16,49 MiB/s; UTF-8 mixto 16 MiB: 251,934 ms / 63,51 MiB/s; consumidor lento 1 MiB: 94,428 ms / 10,59 MiB/s. En los cuatro escenarios, máximo de un fragmento de entrada pendiente, cero al finalizar y rangos contiguos.
- **Límite:** RSS/heap son muestras del runner; las mediciones usan fuentes sintéticas y no garantizan rendimiento en dispositivos. La prueba Blob demuestra la implementación web nativa, no la integración del selector del anfitrión.


## 2026-11-30 — ING-021: adaptador de FileHandle nativo Node/Electron

- **Objetivo:** conectar archivos abiertos por la capa anfitriona de Node/Electron con la API streaming existente, sin incluir imports de Node ni alterar el runtime portable del paquete.
- **API:** `createNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options)`, exportada desde `src/index.ts`; opción `closeOnFinish`.
- **Validación de origen:** `stat()` debe devolver un archivo regular; `size` debe ser entero seguro e igual a `identity.byteLength`. El hash y la revisión siguen siendo verificados por el cargador.
- **Lectura:** `read(buffer, bufferOffset, length, position)` con posición absoluta; una lectura más corta que la solicitada se devuelve como rango parcial para que ING-019 continúe sin omitir bytes.
- **Propiedad:** por defecto el adaptador asume propiedad del descriptor y lo cierra al finalizar, incluso en rechazo preflight. `closeOnFinish: false` conserva la propiedad del anfitrión; el adaptador deja de ser utilizable al acabar y el anfitrión debe cerrar el handle.
- **Independencia:** no abre rutas, no importa `node:fs`, no toca el cursor compartido y no incorpora dependencias.
- **Cancelación:** `FileHandle.read` no recibe AbortSignal. Se valida antes/después de la llamada, pero una lectura nativa en curso no puede interrumpirse mediante esta API. El cierre puede esperar a que el I/O pendiente termine.
- **Pruebas:** seis escenarios nuevos; Área 1 **416/416 aprobadas** en CI #46353080692. Typecheck/build 1/2/3 aprobados; Área 2 446/446, Área 3 746/746 e integración 14/14.
- **Límite de plataforma:** los tests usan un FileHandle real de Node en el runner; la integración en Electron y la selección de archivos siguen siendo responsabilidad del anfitrión y no se modifican aquí.


### Validación CI de ING-021 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46353080692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46353080692).
- **Commit probado:** `936d405cab207071187f445b6ffe734721eed39f`.
- **Conclusión:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** área 1 **416/416**, área 2 **446/446**, área 3 **746/746**; integración cruzada **14/14**.
- **Pruebas FileHandle:** archivo temporal real, lectura UTF-8/BOM, offsets absolutos, cancelación/reanudación tras reabrir, lecturas cortas sin pérdida, validación de archivo regular/tamaño, cierre por defecto, propiedad explícita del anfitrión y señal abortada previa.
- **Benchmark:** ASCII 16 MiB: 1.426,863 ms / 11,21 MiB/s; ASCII 64 MiB: 4.896,781 ms / 13,07 MiB/s; UTF-8 mixto 16 MiB: 268,019 ms / 59,70 MiB/s; consumidor lento 1 MiB: 113,636 ms / 8,80 MiB/s. En todos los escenarios hubo máximo de un fragmento pendiente, cero al terminar y rangos contiguos.
- **Límites:** RSS/heap son muestras del runner, no picos garantizados. Las pruebas de FileHandle verifican Node en CI; no prueban todavía el selector/permiso/propiedad del host Electron.


## 2026-11-30 — ING-022: identidad SHA-256 real para FileHandle

- **Objetivo:** cerrar la brecha entre un SHA-256 declarado con formato correcto y la huella real del archivo leído por el adaptador Node/Electron.
- **Algoritmo:** nuevo src/sha256.ts con clase incremental Sha256; algoritmo SHA-256 estándar propio, sin paquetes externos ni imports de Node/WebCrypto. Consume bytes en bloques y permite actualizar con fragmentos de cualquier tamaño.
- **API:** createVerifiedNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options), exportada desde src/index.ts; clase Sha256 exportada para uso y pruebas.
- **Pase previo:** lee el archivo entero desde el mismo descriptor con offsets posicionales; bloque predeterminado 256 KiB, máximo 1 MiB. Compara el digest calculado con identity.sha256 antes de exponer la fuente.
- **Estabilidad:** compara size/dev/ino/mode/mtimeMs/ctimeMs antes/después del hash y antes/después de cada rango posterior. Rechaza EOF prematuro, contador de lectura inválido, hash incorrecto o mutación visible.
- **Memoria:** no acumula el archivo; usa un buffer de verificación acotado, el bloque de 64 bytes del algoritmo y el estado hash.
- **Propiedad:** por defecto cierra el FileHandle si verificación o lectura fallan/terminan; closeOnFinish: false deja el descriptor al anfitrión.
- **Pruebas:** seis vectores/propiedades SHA-256 y siete casos de integración con FileHandle; Área 1 429/429 aprobadas en CI #46354259322. La extensión a Blob/File añadió cinco casos y se validó en #46354792749 (Área 1 434/434).
- **Límite:** un FileHandle no es una instantánea inmutable. Las firmas de metadatos detectan cambios ordinarios, pero no un atacante/proceso que pueda modificar contenido y restaurar metadatos. El host debe evitar escritura concurrente o usar snapshot/copias protegidas. AbortSignal no interrumpe read ya pendiente.


### Validación final ING-022 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46354259322](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354259322).
- **Commit funcional probado:** 57ed07568b61c09bfa037a7df5cfeeb730ef688a; fix de tipado: 788bda075a7d5391d1bed9ea808afec7a94ff74a; correcciones de test: 7fe01488edf588dfee7b9a21296b059d15ba4775.
- **Conclusión del workflow:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** área 1 **429/429**, área 2 **446/446**, área 3 **778/778**; integración cruzada **14/14**.
- **Corrección durante validación:** el primer CI del código detectó dos expectativas de prueba incorrectas: la prueba de tipo de error post-digest esperaba TypeError en lugar del Error de estado finalizado; el fixture de mutación cambiaba metadatos durante la preparación de la fuente en vez de justo antes de la primera lectura. Se corrigieron ambas condiciones sin retirar casos y el segundo workflow aprobó todos los tests.
- **Benchmark:** ASCII 16 MiB: 1.061,063 ms / 15,08 MiB/s; ASCII 64 MiB: 3.970,780 ms / 16,12 MiB/s; UTF-8 mixto 16 MiB: 256,088 ms / 62,48 MiB/s; consumidor lento 1 MiB: 97,529 ms / 10,25 MiB/s. Máximo de un fragmento pendiente, cero al terminar y rangos contiguos en los cuatro escenarios.
- **Límite:** RSS/heap son muestras del runner. Hash y firmas de metadatos validan el contenido en el momento observado; el descriptor no es una instantánea inmutable y el anfitrión debe controlar escrituras concurrentes.


## 2026-11-30 — ING-022: verificación SHA-256 para Blob/File del navegador

- **Objetivo:** cerrar la diferencia de confianza entre la fuente FileHandle verificada y el adaptador web Blob/File, que antes aceptaba una huella declarada sin recalcularla.
- **API:** createVerifiedBlobTextDocumentRangeSource(blob, identity, options), exportada desde src/index.ts; reutiliza la clase incremental Sha256 de src/sha256.ts.
- **Lectura:** porciones Blob.slice(start,end).stream(); tamaño predeterminado 256 KiB, configurable hasta 1 MiB. No utiliza arrayBuffer() sobre el archivo completo ni añade dependencias externas.
- **Validación:** comprueba identidad, tamaño exacto, recepción completa de cada porción y SHA-256 real igual al declarado antes de crear la fuente por rangos. Admite Blob vacío solo con digest vacío correcto.
- **Cancelación:** AbortSignal entre porciones; cancela el reader de la porción activa. No interrumpe una lectura de Blob ya pendiente.
- **Pruebas:** cinco casos nuevos (hash correcto, hash incorrecto, Blob vacío, tamaño inconsistente, cancelación/límite). Total esperado: 434 pruebas en 20 archivos. CI pendiente.
- **Límite:** la fuente Blob/File es un snapshot inmutable en términos de la API Blob; la fábrica no abre rutas ni controla permisos del selector anfitrión.


### Validación CI de la extensión Blob/File ING-022 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46354792749](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354792749).
- **Commit probado:** `45f9077cdefdd2b356f1c34525f5351fe0865cf0`.
- **Conclusión:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** área 1 **434/434**, área 2 **447/447**, área 3 **788/788**; integración **15/15**.
- **Pruebas nuevas Blob:** hash correcto sobre BOM/UTF-8 mixto, rechazo de SHA-256 incorrecto, Blob vacío con digest real vacío, tamaño incompatible y cancelación/tamaño de porción inválido.
- **Benchmark:** ASCII 16 MiB: 836,389 ms / 19,13 MiB/s; ASCII 64 MiB: 3.112,908 ms / 20,56 MiB/s; UTF-8 mixto 16 MiB: 202,443 ms / 79,03 MiB/s; consumidor lento 1 MiB: 83,827 ms / 11,93 MiB/s. Máximo de un fragmento pendiente, cero al terminar y rangos contiguos en los cuatro escenarios.
- **Límites:** RSS/heap son muestras del runner. El test de Blob usa un Blob controlado, no el selector de la aplicación anfitriona; la integración de selección/permisos y la asociación del SHA-256 a la revisión abierta siguen pendientes del host.


## 2026-11-30 — LNG-001: catálogo versionado de 30 idiomas y variantes

- **Objetivo:** proporcionar un registro único y determinista de los 30 idiomas comprometidos, sus escrituras de referencia, dirección predeterminada y variantes BCP 47 regionales/por script.
- **Implementación:** `src/language-catalog.ts`, exportada desde `src/index.ts`; versión de catálogo 1.0.0, 30 entradas inmutables.
- **Resolución:** `resolveLanguageTag` devuelve etiquetas canónicas registradas; distingue `catalogued`, `unsupported-language`, `unsupported-variant`, `unsupported-tag-shape`, `undetermined` y `multiple-languages`. No transforma una variante desconocida en el idioma base.
- **Alcance BCP 47:** esta versión registra una lista curada y acepta la forma `language[-Script][-REGION]`. No implementa toda la sintaxis del registro IANA: extensiones, subetiquetas privadas, extlang y variantes complejas se rechazan explícitamente hasta decisión/pruebas posteriores.
- **Escritura/dirección:** usa los códigos ISO 15924 ya definidos por `unicode-script-profile.ts`; la dirección es predeterminada por idioma, no sustituye el análisis de dirección por bloque ni resuelve bidi.
- **No inferencia:** catálogo no es detector de idioma, no acredita soporte de segmentación, gramática, OCR, traducción ni análisis para los idiomas listados. `und`/`mul` se mantienen separados.
- **Pruebas:** 15 pruebas focalizadas del catálogo y una prueba que resuelve cada variante registrada. Área 1 450/450 aprobadas en CI #46355699177; Área 2 447/447, Área 3 805/805 e integración cruzada 15/15.


### Corrección de expectativa de LNG-001 — 2026-11-30

La primera CI del catálogo ejecutó 450 pruebas y encontró una sola expectativa incorrecta en `language-catalog.test.mjs`: los espacios externos se clasifican como `rejected`, mientras que las formas de etiqueta no admitidas se clasifican como `unsupported-tag-shape`. Se separaron los dos grupos de aserciones; no se eliminó ningún caso ni se modificó el resolver. Las áreas 2/3 y la integración cruzada pasaron en esa ejecución; repetir CI para certificar el área 1.


### Validación final de LNG-001 — 2026-11-30

- **Workflow:** Cross-area contract integration [#46355699177](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355699177).
- **Commit de código:** `bfc04c76b512b5f63ea85613ffccf4a4fe5ed6e9`; corrección de expectativas: `96ae670e3efebae174948be566f90323714c269a`.
- **Conclusión:** success.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** área 1 **450/450**, área 2 **447/447**, área 3 **805/805**; integración cruzada **15/15**.
- **Primera ejecución:** la CI inicial encontró una expectativa incorrecta que mezclaba espacios externos (`rejected`) con formas de etiqueta no admitidas (`unsupported-tag-shape`). Se separaron los asserts, no se retiraron casos y no se cambió el comportamiento del resolver. La segunda CI aprobó todo.
- **Pruebas nuevas:** 15 pruebas del catálogo y una prueba transversal que recorre cada variante registrada, verifica unicidad y confirma que resuelve a su idioma base.
- **Límite:** catálogo curado y subconjunto de sintaxis BCP 47; no detector ni prueba de capacidad operativa por idioma.


## 2026-11-30 — LNG-002: manifiestos de perfil runtime versionados

- **Objetivo:** reunir en un perfil por idioma las políticas actuales y las brechas, sin confundir metadatos con algoritmos lingüísticos validados.
- **Implementación:** `src/language-runtime-profile.ts`; API `listLanguageRuntimeProfiles()` y `resolveLanguageRuntimeProfile(input)`; exportado desde `src/index.ts`. Esquema 1.0.0, 30 perfiles base inmutables.
- **Herencia:** reutiliza LNG-001 como única fuente de idioma, variantes, nombre, scripts y dirección. Las variantes conservan la etiqueta canónica solicitada y apuntan al perfil base hasta que tengan reglas específicas probadas.
- **Normalización:** preservación del texto fuente y proyecciones NFC/NFD reversibles con offsets; reglas específicas por idioma pendientes.
- **Segmentación:** distingue bloques estructurales TXT/Markdown ya existentes de palabras/oraciones/cláusulas/diálogo aún no implementados; enumera requisitos por escritura.
- **Puntuación y tipografía:** puntuación literal sin sustitución; dirección/script de referencia, sin line breaking ni reconstrucción visual bidi declarados.
- **Transliteración y recursos:** no se declaran esquemas ni recursos; cada recurso futuro requerirá fuente, versión, checksum, licencia, cobertura y pruebas.
- **Pruebas:** 16 casos de perfiles, variantes, políticas, requisitos CJK/RTL, ausencias explícitas, serialización e inmutabilidad. Total esperado 466 en 24 archivos; CI pendiente.
- **Estado honesto:** LNG-002 es parcial: el manifiesto está implementado, pero no habilita ni valida segmentadores o recursos específicos para ninguno de los 30 idiomas.


## 2026-11-30 — LNG-002: corrección de falso positivo en serialización

- **Área exclusiva:** carpeta `1/`; se mantiene la rama `main`.
- **Evidencia inicial:** CI #46356736809, typecheck/build de las áreas 1/2/3 aprobados; Área 1 465/466; Área 2 449/449; Área 3 814/814; integración 15/15.
- **Fallo exacto:** la prueba aplicaba `/Map|Set|undefined/` al texto JSON completo. La propiedad `offsetMapModule` contiene el texto `Map`, aunque su valor es una cadena serializable. El patrón no demostraba presencia de una instancia `Map`.
- **Cambio:** reemplazo de la búsqueda textual por una inspección recursiva de la estructura runtime. Se rechazan instancias Map/Set/Date/RegExp, undefined, funciones, símbolos, bigint, objetos no planos y números no finitos; se comprueba determinismo y round-trip JSON.
- **Cobertura:** no se elimina ningún caso ni se modifica el manifiesto runtime; se mantienen 16 pruebas LNG-002 y 466 pruebas esperadas para el paquete.
- **Documentación:** se actualizan plan, estado y especificación técnica y se crea `docs/LANGUAGE_RUNTIME_PROFILE.md`.
- **Resultado de validación:** pendiente de la CI disparada por este commit. No se afirma typecheck, build o test local porque no se ejecutó un checkout local en esta sesión.
- **Próximo paso:** revisar los logs de la nueva CI; con 466/466 y build/typecheck aprobados, cerrar LNG-002 únicamente como manifiesto declarativo validado, no como soporte lingüístico operativo.


### LNG-002 — corrección de sintaxis tras la primera revalidación

- **CI:** #46359366260; typecheck/build 1/2/3 aprobados; Área 1 falló al cargar un archivo de pruebas por `SyntaxError: Invalid or unexpected token`; Área 2 449/449; Área 3 814/814; integración 15/15.
- **Causa:** un template literal anidado dentro del texto generado terminó prematuramente la cadena externa y dejó el valor por defecto de `path` dividido en dos líneas.
- **Acción:** reescribir el bloque de test con cadenas de código simples, concatenación y sin backticks anidados. Se conserva la inspección recursiva de Map/Set/Date/RegExp, undefined, funciones, símbolos, bigint, prototipos y números no finitos.
- **Validación:** pendiente de la siguiente CI. No declarar éxito por la compilación TypeScript: Node debe poder importar y ejecutar el archivo .mjs.


## 2026-11-30 — Saneamiento del test LNG-002 en la punta concurrente de main

- **Historial:** #46356736809 reveló falso positivo de regex; #46359366260 reveló cadena partida; #46359537303 reveló cola duplicada fuera del último test.
- **Concurrencia:** la punta de main cambió entre ejecuciones por commits de otras áreas. Se reaplicó el saneamiento sobre la SHA vigente, sin force-push y limitando el cambio a `1/`.
- **Implementación:** test de serialización con inspección recursiva de tipos/prototipos y round-trip; se mantiene el conteo de 16 pruebas del módulo y 466 esperado en el paquete.
- **Verificación estática del archivo publicado:** 16 declaraciones `test()`; cierre en el último test original; sin fragmento residual `) => {`.
- **Validación CI:** pendiente para el nuevo commit. No afirmar aprobación local ni remota hasta obtener el resultado.


## 2026-11-30 — Validación final LNG-002 en CI

- **Commit validado:** `62d15dfb9eb74eb49a6533b5d89b229a765ef097`.
- **Workflow:** [Cross-area contract integration #46359850663](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46359850663).
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Resultados:** Área 1 **466/466**; Área 2 **463/463**; integración cruzada **18/18**. Área 3 **830/835**, con cinco fallos de sus adaptadores de hallazgos; los errores reportados fueron cuatro expectativas de longitud de `limitations` y un `ReferenceError: convert is not defined`. No se modificó carpeta 3.
- **Cierre:** LNG-002 se valida como manifiesto de metadatos versionados/inmutables para 30 idiomas, no como soporte lingüístico operativo. `readiness: metadata-only`.
- **Próximo trabajo:** LNG-003, detección de idioma/variante/mezcla conservadora por nivel documental, evidencia/calibración y abstención.


## 2026-11-30 — LNG-003A: preclasificación de evidencia lingüística

Se implementa una primera capa determinista que recoge compatibilidad de escritura y marcadores léxicos curados para los 30 idiomas. Cada coincidencia conserva texto literal y offsets UTF-16 absolutos. La salida ofrece candidatos ordenados y contadores auditables, sin exponer referencias mutables.

**Abstención obligatoria:** no asigna idioma ni variante. El idioma permanece `und` porque la lista inicial de marcadores no está calibrada con corpus representativos. Escrituras compartidas conservan varios candidatos; CJK/Thai no reciben segmentación léxica artificial.

Se agregan límites de texto/tokens/spans/candidatos, rechazo de UTF-16 malformado, estados partial/rejected, pruebas de offsets, scripts, ambigüedad y serialización. CI/typecheck/build del nuevo snapshot pendientes.


## 2026-11-30 — LNG-003A: ajuste de expectativa tras CI

La CI #46361213848 aprobó typecheck/build de las tres áreas y 10/11 pruebas nuevas de LNG-003A. Área 1 quedó 476/477 por una única expectativa demasiado alta: la frase española de prueba contiene cuatro marcadores distintos registrados en el manifiesto (la, está, el, noche), no cinco. Las otras pruebas nuevas (30 catálogos/escrituras, offsets UTF-16, candidatos Arab compartidos, kana/hangul, abstención, presupuestos, entradas inválidas, inmutabilidad y variantes) pasaron.

Área 2 aprobó 473/473; Área 3, 841/841; integración cruzada, 18/18. Se cambia solo la expectativa para que refleje los cuatro marcadores reales; no se modifica la lógica ni se afirma que cuatro señales basten para identificar idioma. La salida continúa siendo und. Revalidación CI pendiente.


## 2026-11-30 — Validación CI de LNG-003A

La CI [#46361396493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46361396493), commit `93bd66c441bd54665d196c2261245285e89acb7c`, aprobó typecheck/build de las tres áreas y todas las suites: Área 1 **477/477**, Área 2 **473/473**, Área 3 **841/841**, integración **18/18**.

LNG-003A queda validado como recolección determinista de evidencia/candidatos por bloque. Se conserva `language.tag = und`, sin variantes confirmadas, probabilidades ni cobertura lingüística añadida. Los 30 perfiles de LNG-001/002 no se promueven por esta implementación.

**Próximo paso:** LNG-003B — construir corpus de evaluación con uso autorizado, estratificado por idioma, variante, escritura, longitud, género y formato; medir precisión/recall y falsos positivos; diseñar umbrales y abstención por idioma antes de asignar una etiqueta.


## 2026-11-30 — LNG-003B: harness de evaluación de candidatos

Se implementa un evaluador de datasets etiquetados que exige procedencia, versión y atestación de revisión de derechos. Calcula candidate recall micro/macro, recuperabilidad completa de fixtures mixtos, candidate pressure sobre unknown, amplitud de candidatos, sobreinclusión y métricas por idioma. No asigna etiquetas ni transforma métricas en confianza. Se limita a 500 fixtures y 2 Mi unidades UTF-16 agregadas; la CI está pendiente.


## Estado técnico al 2026-11-30 — LNG-003B

El evaluador está implementado, pero la primera ejecución integrada se detuvo en typecheck: el acceso a `metrics/warnings` no quedó estrechado desde la unión de resultados de LNG-003A. La corrección usa la presencia de `error` como discriminante. Además se corrige la interpretación de precisión: las métricas gold incluyen solo fixtures etiquetados; unknown se reporta por separado. Revalidación pendiente; LNG-003B no se marca validado.


## Estado técnico — 2026-11-30 — corrección de límites LNG-003B

La primera CI del commit `1f3f93023686589159933d6a84be07b535c1b3d4` aprobó typecheck/build 1/2/3 y las suites de Área 2 (473/473), Área 3 (845/845) e integración cruzada (18/18). Área 1 obtuvo 487/488: falló el caso de parcialidad porque LNG-003B no reenviaba los límites opcionales por fixture. Se corrige la propagación real y se añade rechazo de límites inválidos; la revalidación está pendiente.


## 2026-11-30 — LNG-003B validado como harness de evaluación

La CI [#46363075309](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363075309), commit `ed0c0d90ffb5749c068dd866e87f6a6ed11b2f61`, aprobó typecheck/build 1/2/3, Área 1 488/488, Área 2 473/473, Área 3 863/863 e integración cruzada 18/18. Los benchmarks del lector ejecutaron cuatro escenarios completos, con rangos contiguos y un máximo de un fragmento pendiente. LNG-003B queda validado solo como evaluador: falta corpus legal, representativo y revisado para determinar cobertura/precisión lingüística real. El preclasificador conserva `und`; no se eleva el estado de los 30 idiomas.


## LNG-003C — estratificación de la evaluación (implementación inicial)

Se extiende el evaluador con dimensiones por formato y género declarados, bandas de longitud UTF-16, escritura Unicode observada y dirección. Las métricas de cada estrato separan fixtures etiquetados y unknown, y exponen soporte, recall, precisión gold y tasa unknown. Los metadatos declarados se validan; los grupos se ordenan de forma determinista y las dimensiones no disponibles (variante) no se inventan.

**Estado:** implementación inicial; typecheck/build/CI pendientes. No acredita un corpus representativo ni detección lingüística real.


### Ajuste pendiente de CI — normalización genre

Se corrigió el patrón de whitespace en la normalización de género y se amplió el fixture para verificar que `"Fantasy   Adventure"`, `" fantasy adventure "` y `"FANTASY ADVENTURE"` se agrupan bajo la misma clave normalizada. Revalidación CI pendiente.


## 2026-11-30 — LNG-003C validado en integración

La implementación estratificada (commit `71d4c5542b0aef1aa9cd689573a7558b2c77b790`) quedó validada mediante la CI integrada [#46364095452](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364095452) sobre el snapshot `81a66c0311618bd2209c96f50f87ae1a447e4e2a`. Typecheck/build 1/2/3: aprobados; Área 1: **491/491**; Área 2: **473/473**; Área 3: **864/864**; integración: **18/18**. Los benchmarks del lector completaron cuatro escenarios, con rangos contiguos y máximo de un fragmento pendiente.

LNG-003C queda validado como diagnóstico estratificado del **preclasificador de candidatos**. No hay corpus lingüístico externo representativo ni evaluación experta en esta entrega; no se afirma exactitud real de detección, soporte de variantes ni aumento de cobertura operativa. El resultado sigue siendo `und`.


### LNG-003C — tipos de estratificación expuestos en API pública

Los tipos correspondientes al esquema 1.1.0 ya están reexportados desde `src/index.ts`. La API pública expone dimensiones, metadatos de fixture y métricas estratificadas sin exigir imports desde módulos internos. Revalidación CI pendiente.


## LNG-003D — implementación inicial del manifiesto de corpus

Se implementa un contrato metadata-only para corpus de evaluación: procedencia, derechos, privacidad, particiones, etiquetas gold y doble revisión, escrituras/dirección, SHA-256 por registro y hash determinista del manifiesto. Se incorpora verificación incremental sobre `AsyncIterable<Uint8Array>`, con límites por bytes/chunks y sin concatenar el archivo.

**Estado:** build/typecheck aprobados; primera CI con Área 1 505/506 por una prueba que envió un array sin el objeto manifiesto requerido. Se corrige el fixture sin debilitar el validador. La suite de Área 2 tuvo un fallo independiente en su registry test; Área 3 e integración cruzada aprobaron. Revalidación pendiente. No hay corpus externo, acceso de red ni evaluación de exactitud lingüística real.


## 2026-11-30 — LNG-003D: enlace de manifiesto con texto canónico y cierre de brechas de regresión

- **Estado previo comprobado:** el commit `393d0b4f92a0676e18d10868dd0e3fd0d54557d3` pasó CI integrada #46365594643: typecheck/build 1/2/3 aprobados; Área 1 506/506, Área 2 477/477, Área 3 868/868 e integración 18/18. Esa aprobación corresponde a la versión anterior del manifiesto.
- **Ampliación concurrente preservada:** el commit `e6e09ae2aa77235f3e846ab1209a28947a76d7e2` introduce esquema 1.1.0, offsets absolutos `sourceStartUtf16`, digest y longitud UTF-8 del texto canónico, y `evaluateLanguageCorpusPartition`. La evaluación enlaza textos por `recordId`, valida UTF-16/UTF-8/SHA-256, limita la partición explícita y no devuelve el manuscrito.
- **Hallazgo en CI:** el run #46366119085 aprobó typecheck/build y las suites de áreas 2/3 e integración; falló el paso de pruebas del área 1. La revisión encontró una expectativa de versión fija 1.0.0 que debía seguir el esquema 1.1.0, y una prueba de fuga de particiones que enviaba un array inválido en vez del manifiesto completo.
- **Corrección:** la prueba de versión compara con `LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION`; la prueba de particiones comprueba explícitamente `document-partition-leakage`. Se añade una regresión para varios segmentos de un mismo archivo fuente en una misma revisión/partición.
- **Integridad de archivos por segmentos:** `contentSha256`/ `byteLength` describen el archivo original; varios segmentos pueden compartir ese digest únicamente cuando documento, revisión, partición y longitud coinciden. Reutilizar el digest entre documentos/revisiones/particiones se rechaza. Cada segmento conserva un digest separado para el texto canónico.
- **Alcance:** no se incorporaron corpora externos ni manuscritos de usuarios. La evaluación usa texto suministrado explícitamente en memoria; el archivo original aún requiere verificación separada por `verifyLanguageCorpusDigest`.
- **Validación de esta corrección:** pendiente de la CI del nuevo commit. No marcar LNG-003D completo hasta que pasen typecheck/build y la suite integrada del snapshot corregido.


## 2026-11-30 — LNG-003D: aislar la regresión de digest canónico

- **CI:** [Cross-area contract integration #46366544843](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46366544843), commit `5a6a85507ca1e51d02179dd0250f5f0551df4b0e`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Resultados de suites:** Área 1 **512/513**; Área 2 **482/482**; Área 3 **868/868**; integración cruzada **19/19**.
- **Fallo único:** `rechaza texto cuyo hash o longitud no coincide con el manifiesto`. El texto alterado también tenía una longitud UTF-16 distinta; el validador rechazó primero por `canonical-text-length-mismatch`, antes de comparar el digest. El comportamiento del validador es correcto; el fixture no aislaba la condición del hash.
- **Corrección del test:** el texto alterado sustituye `moon` por `Mars`, manteniendo exactamente la misma longitud UTF-16 para que la prueba alcance y compruebe `canonical-text-digest-mismatch`. La prueba de longitud distinta permanece separada.
- **Estado:** revalidación CI pendiente. No modificar el orden de controles ni debilitar el validador para satisfacer una expectativa mal aislada.


## 2026-11-30 — LNG-003D validado como pipeline de corpus y evaluación por partición

- **CI:** [Cross-area contract integration #46366732789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46366732789); commit `709bf72a5f753113de00737af7a7ce29b6215278`, resultado `success`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **513/513**, Área 2 **482/482**, Área 3 **868/868**, integración cruzada **19/19**.
- **Integridad por segmentos:** los manifiestos 1.1.0 comprueban procedencia/derechos/privacidad, revisión gold doble, particiones, offsets UTF-16 y hashes separados de archivo original y texto canónico. Los segmentos de un mismo archivo comparten el digest original solo dentro del mismo documento, revisión y partición.
- **Evaluación:** `evaluateLanguageCorpusPartition` exige la partición explícita y un texto canónico íntegro por registro; comprueba UTF-16, byteLength UTF-8 y SHA-256. El resultado no contiene el texto fuente. La verificación del archivo original sigue separada por `verifyLanguageCorpusDigest`.
- **Regresiones cerradas:** la prueba comprueba el error específico `document-partition-leakage`; los hashes de archivo se pueden compartir por segmentos del mismo documento/revisión/partición, pero se rechazan entre documentos o revisiones; el test de digest modifica texto manteniendo la longitud para alcanzar el control SHA-256.
- **Benchmark CI:** ASCII 16 MiB **15,18 MiB/s**; ASCII 64 MiB **16,47 MiB/s**; UTF-8 mixto 16 MiB **63,11 MiB/s**; consumidor lento 1 MiB **10,37 MiB/s**. Los cuatro escenarios terminaron en `complete`, con rangos contiguos, máximo de un fragmento pendiente y cero al finalizar. Son mediciones de este runner, no garantías de rendimiento general.
- **Alcance validado:** contrato metadata-only, controles de integridad y ejecución reproducible del harness sobre texto sintético autorizado. No equivale a exactitud lingüística real.
- **Pendiente externo:** aún no se incorporó corpus multilingüe real ni gold revisado externamente. Las variantes gold se registran pero no se evalúan; la salida del preclasificador sigue en `und`. No se eleva la cobertura operativa de los 30 idiomas.
- **Siguiente dependencia:** obtener corpus de uso explícitamente autorizado, con procedencia/licencias verificables, privacidad validada y doble revisión lingüística; solo entonces medir cobertura y calibrar por idioma/variante sin inventar umbrales universales.


## 2026-11-30 — LNG-004A: segmentación explícita por locale y franjas mixtas

- **Objetivo:** iniciar segmentación lingüística sin identificar idioma por escritura ni inventar palabras mediante heurísticas por carácter.
- **Implementación:** src/language-segmenter.ts y API pública segmentLanguageText(input); granularidades grafema/palabra/oración con ECMAScript Intl.Segmenter.
- **Idiomas y mezcla:** word/sentence requieren locale catalogado LNG-001 seleccionado por el llamador. Texto mixed admite franjas absolutas completas en languageSpans; no se asigna idioma por detector. Grapheme puede operar con und.
- **Offsets:** UTF-16 absoluto; las franjas se verifican contra límites de grafemas para no cortar combinantes ni secuencias emoji.
- **Calidad:** se registra locale solicitado/resuelto; el fallback del runtime degrada a partial. Unknown, variantes no catalogadas o mixed sin franjas se rechazan para word/sentence.
- **Recursos:** no añade paquetes ni corpus externos. La salida depende de ICU/CLDR del runtime anfitrión.
- **Pruebas nuevas:** tests/language-segmenter.test.mjs con 15 escenarios; typecheck/build/CI pendientes al publicar.
- **Documentación:** docs/LANGUAGE_SEGMENTER.md, API pública, plan y bitácora.
- **Estado:** implementación inicial; no se declara segmentación validada para ningún idioma ni se promueve LANG-03.


## 2026-11-30 — LNG-004A validado por CI integrada

- **Commit de implementación:** `58571b9960f345f4256a9fb3065d5cae52112140`.
- **CI:** [Cross-area contract integration #46368141247](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46368141247), resultado `success`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **528/528**; Área 2 **485/485**; Área 3 **875/875**; integración cruzada **20/20**.
- **Capacidad:** `segmentLanguageText` segmenta grafemas, palabras y oraciones con `Intl.Segmenter`; exige locale catalogado declarado para word/sentence y franjas completas para texto mixto; conserva texto literal y offsets UTF-16 absolutos.
- **Regresiones cubiertas:** inglés, chino, japonés, tailandés, árabe con marcas, oraciones, mezcla explícita, offsets, límites grapheme, variantes no registradas, und/mul, presupuesto parcial, UTF-16 inválido e inmutabilidad.
- **Benchmark streaming del mismo runner:** ASCII 16 MiB **19,06 MiB/s**; ASCII 64 MiB **20,62 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,77 MiB/s**. Cuatro escenarios `complete`, rangos contiguos, máximo de un fragmento pendiente y cero al finalizar. Estas cifras describen ese runner, no una garantía general.
- **Estado honesto:** LNG-004A queda validado como contrato/uso de `Intl.Segmenter` en este runtime. No demuestra precisión lingüística humana, cobertura certificada para un idioma/variante, detección de idioma ni análisis morfológico/sintáctico. LANG-03 sigue parcialmente implementado y pendiente de corpus gold y revisión especializada por idioma/variante.

## 2026-11-30 — ING-023: intervalos de encabezados DOCX como candidatos verificables

- **Hallazgo:** el lector DOCX anfitrión ya produce intervalos lineales por encabezado (`chapters`), pero el adaptador canónico solo conservaba el título y el rango del párrafo. Esa omisión perdía información de alcance útil para las áreas posteriores.
- **Decisión:** conservar el intervalo como `readerSpanStartUtf16` / `readerSpanEndUtf16` dentro de `CanonicalDocxHeadingCandidate`, junto al rango del párrafo. No convertirlo en nodo canónico `chapter`: el estilo/outline no basta para confirmar semántica o jerarquía narrativa.
- **Validación de entrada:** se exige correspondencia uno-a-uno entre párrafos con headingLevel e intervalos del lector; se comprueban índice, párrafo origen, título literal, nivel, inicio, fin exacto en el siguiente encabezado, límites UTF-16 y registro fallback cuando no hay encabezados.
- **Pruebas añadidas:** cinco casos para intervalos de dos niveles, fin desplazado, título distinto, candidato omitido y documento sin encabezados; la suite DOCX pasa de 23 a 28 escenarios definidos.
- **Archivos modificados:** `src/canonical-docx-adapter.ts`, `tests/canonical-docx-adapter.test.mjs`, `docs/CANONICAL_DOCX_ADAPTER.md`, `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`, `PLAN_DE_TRABAJO.md`, `ESTADO_Y_PROGRESO.md`, `BITACORA_DE_DESARROLLO.md` (todos dentro de `1/`).
- **Validación:** la ejecución integrada de typecheck/build/suite y los checks cruzados queda pendiente de CI sobre el commit que agrupa código, pruebas y documentación. No se declara ING-023 validado antes de ese resultado.
- **Límites:** no se modificó el lector anfitrión, no se analiza OOXML adicional, no se confirman capítulos y no se modifica ningún archivo fuera de `1/`.

## 2026-11-30 — ING-023: coherencia de fixtures tras primera CI

- **CI #46463929536:** typecheck/build de las tres áreas aprobados; la suite unitaria del área 1 falló. Las suites de las áreas 2 y 3 finalizaron correctamente; la integración cruzada seguía ejecutándose al registrar esta corrección.
- **Diagnóstico por inspección del fixture:** los escenarios nuevos que alteraban el estilo de un párrafo no actualizaban el `styleId` de su referencia OOXML correspondiente; el escenario sin encabezados eliminaba el estilo del párrafo, pero lo dejaba en la referencia. El adaptador rechazó correctamente la inconsistencia `docx-source-reference-mismatch`.
- **Corrección:** los fixtures ahora mantienen sincronizados los metadatos de párrafo y referencia. No se cambia ni relaja ninguna validación de producción.
- **Estado:** nueva suite y CI integrada pendientes de ejecutar sobre el commit corregido. ING-023 continúa IMPLEMENTADA_SIN_VALIDAR hasta obtener resultado verde.

## 2026-11-30 — Resultado de CI de ING-023

- **Snapshot:** `24bde48eb997cff97b7c670ef72bf6b5be531ff1`.
- **CI:** [Cross-area contract integration #46464335369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464335369). Typecheck/build de áreas 1/2/3 aprobados; suite unitaria de Área 1 aprobada; suite de Área 2 aprobada; integración real cruzada aprobada.
- **Fallo global:** la suite unitaria de Área 3 falló; el workflow concluyó `failure`. No se atribuye ese fallo al trabajo de Área 1 ni se declara verde la CI global.
- **Cierre del entregable:** ING-023 queda VALIDADA en Área 1. Los 28 escenarios de `canonical-docx-adapter.test.mjs` se ejecutaron dentro de la suite del área con resultado satisfactorio.
- **Próximo pendiente DOCX:** contenido auxiliar (notas al pie/finales, encabezados, pies y comentarios) sigue omitido por el lector y mantiene el estado parcial correspondiente; la ampliación requerirá respetar la propiedad del lector anfitrión y no duplicar OOXML.


## 2026-11-30 — LNG-010 validado: perfil de sidecars auxiliares PDF

- **Commit de implementación:** `954498d7deb04f7757ca97cf41132cae11c5cf8c`.
- **CI integrada:** [#46467134816](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46467134816), resultado `success`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suites:** Área 1 **538/538**; Área 2 **495/495**; Área 3 **887/887**; integración cruzada **20/20**. Los 36 escenarios de LNG-010 forman parte de la suite validada de Área 1.
- **Implementación:** anotaciones y AcroForm ahora se perfilan como sidecars independientes. Se preservan offsets UTF-16 locales, geometría y procedencia disponibles; página 0 identifica AcroForm documental sin widget. Los contadores del cuerpo se siguen agregando solo desde páginas.
- **Presupuestos:** límites separados para bloques y referencias auxiliares, con presupuesto total UTF-16 compartido con el texto de páginas y referencias del cuerpo. Cada omisión queda contabilizada y tipada.
- **Límites pendientes:** OCR de PDF escaneado, UBA completo/layout de columnas, detector de idioma y validación por corpus de los 30 idiomas no quedan cubiertos por este cambio.
- **Archivos:** `src/canonical-pdf-script-profile.ts`, `src/index.ts`, `tests/canonical-pdf-script-profile.test.mjs`, documentación técnica, inventario, backlog, plan, estado y bitácora; solo dentro de `1/`.


## CI parcial de ING-023 — 2026-11-30

- **Commit evaluado:** `aaec803896dc04d193e104af573f6119f0ed8af8`.
- **Workflow:** [Cross-area contract integration #46468704593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46468704593).
- **Dependencias:** instalación de dependencias completada.
- **Área 1:** `npm run typecheck` y `npm run build` terminaron correctamente en el paso secuencial del workflow.
- **Área 2:** typecheck/build también terminaron correctamente.
- **Área 3:** el build/typecheck se detuvo por errores fuera del alcance de Área 1: `src/narrative-preparation-audit.ts(230,23)` y `(236,23)` no encuentran `setupById` (el compilador sugiere `setupsById`); `src/narrative-preparation-finding-adapter.ts(36,7)` no incluye la clave `payoff-linked-setup-outside-thread` exigida por el tipo.
- **Consecuencia:** el job marcó el paso global de build como fallido y omitió las suites unitarias de las tres áreas y la integración cruzada. Por tanto, las 33 pruebas DOCX definidas en esta extensión **no se han ejecutado todavía**.
- **Estado honesto:** solo se confirma typecheck/build de Área 1 en ese snapshot. ING-023 extensión 1.1.0 permanece IMPLEMENTADA_SIN_VALIDAR hasta ejecutar las pruebas y la CI integrada; no se atribuyen los errores de Área 3 a esta modificación.
- **Límite de actuación:** no se modificó código de Área 3 ni archivos fuera de `1/`.


## Resultado validado del adaptador DOCX 1.1.0 — CI integrada #46469157319

La ejecución [Cross-area contract integration #46469157319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469157319), sobre el snapshot `aefcabf18b28d62cf59bfc266952d3821c3515d9` (que incluye el commit de Área 1 `aaec803896dc04d193e104af573f6119f0ed8af8`), terminó en **success**.

- Typecheck y build de Áreas 1, 2 y 3: aprobados.
- Área 1: **543/543** pruebas; se ejecutaron y aprobaron las cinco regresiones específicas de footnotes, endnotes, headers, footers y comments, además del caso sin omisiones.
- Área 2: **495/495** pruebas.
- Área 3: **890/890** pruebas.
- Integración real entre áreas: **20/20** pruebas.
- Benchmark de Área 1 en ese runner: ASCII 16 MiB **19,04 MiB/s**; ASCII 64 MiB **20,53 MiB/s**; UTF-8 mixto 16 MiB **78,06 MiB/s**; consumidor lento 1 MiB **12,04 MiB/s**. Los cuatro escenarios terminaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero al final. Son mediciones del runner de esa ejecución, no garantías generales.

**Cierre:** la ampliación del adaptador DOCX 1.1.0 queda VALIDADA por CI. La extracción del contenido auxiliar en sí (texto, IDs, anclas y procedencia de cada historia) sigue pendiente de la ampliación del lector anfitrión; esta validación solo cubre la propagación y semántica de las señales que el lector entrega actualmente. La primera CI fallida #46468704593 queda registrada como antecedente y fue superada por esta ejecución exitosa.


## ING-023 — cobertura auxiliar DOCX explícita (esquema 1.1.0)

El adaptador conserva los cinco booleanos `omitted` por compatibilidad y publica `auxiliaryCoverage` con estado independiente para notas al pie, notas finales, encabezados, pies y comentarios. `omitted` significa que el lector declaró omisión; `not-reported` significa solamente que no la declaró. No se interpreta como ausencia de contenido ni como extracción.

Las cinco regresiones aisladas, el caso combinado y el caso sin omisiones fueron aprobados en CI #46469157319. El adaptador queda VALIDADO; la extracción efectiva de historias auxiliares queda como dependencia del lector anfitrión, documentada en `docs/PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md`.


## Validación integrada más reciente — CI #46469633686

- **Snapshot:** `5ad3a6a874555890370c23866441323ac7b70029`; workflow [Cross-area contract integration #46469633686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469633686), resultado **success**.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **543/543**; Área 2 **495/495**; Área 3 **895/895**; integración real **20/20**.
- **Regresiones DOCX:** casos 120–124 (footnotes, endnotes, headers, footers y comments) y caso 125 (cobertura `not-reported`) aprobados.
- **Benchmarks Área 1 en ese runner:** ASCII 16 MiB **15,22 MiB/s**; ASCII 64 MiB **16,41 MiB/s**; UTF-8 mixto 16 MiB **63,79 MiB/s**; consumidor lento 1 MiB **10,64 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque pendiente y cero al final. Son cifras del runner, no garantías universales.
- **Resultado:** la extensión DOCX 1.1.0 permanece VALIDADA. La extracción efectiva de historias auxiliares sigue siendo una dependencia distinta del lector anfitrión.


## 2026-11-30 — LNG-004B: orquestación de segmentación por documento canónico

- Módulo: `src/canonical-document-language-segmentation.ts`; API pública añadida a `src/index.ts`.
- Recorrido: validación profunda del modelo, `readingOrder`, bloques terminales e ítems de lista; separadores en colección independiente.
- Idioma: caller-declared; word/sentence exige locale catalogado; `mul` exige franjas por bloque, completas y explícitas. Sin inferencia desde escrituras ni locale del sistema.
- Franjas: offsets UTF-16 absolutos, sin huecos/solapamientos dentro de bloques, sin cruzar nodos, separadores ni grafemas.
- Salida: segmentos globales con ID/tipo de bloque, offsets, texto literal, locale e índices; cobertura y omisiones tipadas; inmutabilidad.
- Presupuestos: límites globales de bloques/texto/segmentos y límite individual por bloque.
- Pruebas: 17 escenarios en `tests/canonical-document-language-segmentation.test.mjs`.
- Validación: VALIDADA en CI integrada #46474538852; typecheck/build 1/2/3, Área 1 560/560, Área 2 495/495, Área 3 908/908 e integración 20/20. Snapshot 02afd80360d188e92199dd09a5c68785b3572fc0.
- Alcance: no detecta idioma ni promueve LANG-03/los 30 idiomas/870 pares; ICU/CLDR varía por runtime.


## 2026-11-30 — LNG-004B: validación integrada cerrada

CI integrada [Cross-area contract integration #46474538852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46474538852), snapshot `02afd80360d188e92199dd09a5c68785b3572fc0`, resultado **success**:
- Typecheck/build Áreas 1, 2 y 3: aprobados.
- Pruebas: Área 1 **560/560**, Área 2 **495/495**, Área 3 **908/908**.
- Integración real: **20/20**.
- Benchmarks del runner (mediciones puntuales, no garantías generales): ASCII 16 MiB **19,01 MiB/s**; ASCII 64 MiB **20,55 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,68 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero pendientes al finalizar.

**Corrección de regresión de prueba:** una primera ejecución aprobó typecheck/build pero encontró que la prueba de rangos solapados no había cambiado el rango (el encabezado comenzaba ya en 0). Se ajustó la fixture para solapar un párrafo con el separador anterior y conservar excerpt literal. No se alteró el código productivo para acomodar la expectativa. En el snapshot final, las 560 pruebas de Área 1 aprobaron.


## 2026-11-30 — LNG-003E: primera capa de evidencia candidata por oración

- **Objetivo:** localizar evidencia lingüística dentro de un bloque con granularidad de oración, sin asignar el idioma ni perder la procedencia.
- **Implementación:** nuevo módulo `src/language-evidence-sentence-segmentation.ts`; cada oración se evalúa con el preclasificador LNG-003A y conserva texto literal, offsets UTF-16 absolutos, escritura/dirección, candidatos y spans.
- **API pública:** exportación de la operación, límites y tipos desde `src/index.ts`.
- **Presupuestos:** límites agregados para texto, oraciones, tokens, registros candidatos y spans. El primer rango omitido se informa con motivo y cantidad.
- **Abstención:** el idioma permanece `und`; no se devuelve idioma/variante, score ni confianza por oración. Los candidatos de escrituras compartidas no se fusionan.
- **Locale:** se solicita `und`; si ICU/CLDR resuelve un locale concreto del runtime, el resultado se marca `partial` y se informa el locale efectivo.
- **Pruebas añadidas:** 11 escenarios en `tests/language-evidence-sentence-segmentation.test.mjs`: idiomas en oraciones sucesivas, árabe/escrituras compartidas, offsets con astrales, límites, vacío, entradas inválidas, inmutabilidad y fallback.
- **Documentación:** guía técnica LNG-003E, backlog técnico, inventario maestro, matriz de cobertura, plan y bitácora actualizados; todos los archivos dentro de `1/`.
- **Estado:** IMPLEMENTADA_SIN_VALIDAR al preparar el commit. Typecheck/build/suite completa/CI del nuevo snapshot pendientes; no se afirma que se hayan ejecutado.
- **Límites:** no detecta el idioma real, no atribuye cambios dentro de una oración, no trata variantes/citas/nombres y no cambia LANG-02/LANG-03 ni la matriz de 30 idiomas/870 pares.


### LNG-003E — resultado de la primera CI y corrección tipada

- **CI:** [Cross-area contract integration #46478345111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478345111), commit `1352e33139b0adfb678cfc3901ad4038e51867f7`.
- **Resultado:** instalación completada; typecheck de Área 1 falló con TS2339 en accesos a `metrics`, `warnings`, `writingSystem` y `direction`. Las suites de las tres áreas y la integración fueron omitidas por la condición de build.
- **Causa:** el compilador no estrechó el tipo unión al comprobar `status === "rejected" || status === "unavailable"`.
- **Corrección aplicada en el siguiente snapshot:** se usa `"error" in candidateResult`, campo exclusivo de la variante fallida; no se introduce cast ni se cambia el contrato.
- **Estado:** sigue IMPLEMENTADA_SIN_VALIDAR hasta que una nueva CI ejecute y apruebe typecheck, build, pruebas y contrato cruzado.


### LNG-003E — segunda CI y ajuste de advertencia global

- **CI:** [Cross-area contract integration #46478732751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478732751), commit `241d6a1adf52419f1276a36b18f31bff2602d168`.
- **Typecheck/build:** aprobados para las áreas 1, 2 y 3.
- **Pruebas:** Área 1 **570/571** (un fallo); Área 2 **495/495**; Área 3 **937/937**; integración real **20/20**.
- **Único fallo:** el test de locale de reserva esperaba que el resumen global incluyera la advertencia; la advertencia existía por oración, pero no en `result.warnings`.
- **Corrección:** el resultado global repite la resolución efectiva y declara que se utiliza el locale predeterminado del runtime; se conserva la advertencia local de cada oración.
- **Estado:** IMPLEMENTADA_SIN_VALIDAR hasta que la nueva CI apruebe las 571 pruebas del Área 1 y todo el workflow integrado.


### LNG-003E — bloqueo externo y nueva oportunidad de validación

- **CI:** [#46479208288](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479208288), snapshot `a9161db89c5ca853d6e7d0d9c36de68f1e405587`.
- **Área 1:** typecheck y build aprobados.
- **Bloqueo:** el typecheck del Área 2 falló en `2/src/narrative-object-events.ts`, líneas 15 y 92, porque ese snapshot contenía secuencias literales `\\n` en lugar de saltos de línea reales (TS1127/TS1131). La suite del Área 1 no comenzó por la condición de build integrado.
- **Corrección externa:** commit `39d8e9ff4508bb9dc0f26c3b403f5899bc19ef93`, del propietario del Área 2. La versión actual de `main` fue comprobada y ya está separada en líneas reales.
- **Acción:** Área 1 registra el bloqueo y solicita una nueva CI sin modificar carpetas ajenas.
- **Estado:** IMPLEMENTADA_SIN_VALIDAR hasta que la suite del Área 1 y el workflow completo terminen correctamente.



## LNG-003E — validación integrada final — 2026-11-30

<badge color="success">VALIDADA — implementación y contrato técnico</badge>

- **CI integrada:** [#46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504), snapshot `cf20659e3ee37cc46f73d20cccc231c417a92b3b`, resultado **SUCCESS**.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **571/571**; Área 2 **502/502**; Área 3 **941/941**; integración real **20/20**.
- **Benchmark streaming Área 1:** ASCII 16 MiB 15,15 MiB/s; ASCII 64 MiB 15,72 MiB/s; UTF-8 mixto 16 MiB 63,45 MiB/s; consumidor lento 1 MiB 10,29 MiB/s. Todos completos, rangos contiguos, máximo un bloque de entrada pendiente y cero al terminar. Métricas específicas del runner.
- **Cobertura específica LNG-003E:** los 11 escenarios nuevos pasaron dentro de la suite de Área 1.
- **Resultado funcional:** evidencia candidata por oración, escritura/dirección, spans literales y offsets UTF-16 absolutos; presupuestos compartidos y omisiones tipadas; salida serializable/inmutable; locale de fallback declarado como parcial; idioma sin asignar (`und`).
- **Estado:** LNG-003E VALIDADA como implementación/API y compatibilidad técnica en CI. No es validación lingüística de un detector.
- **Pendiente independiente:** LANG-02 y LANG-03; corpus gold/legal, calibración y revisión humana por idioma/variante. Ningún idioma de los 30 ni par de los 870 asciende de estado por LNG-003E.



## 2026-11-30 — Auditoría de reutilización de lectores anfitriones

- **Snapshot auditado:** main 864b84ff0aa1edcb0ab3318426c91dc180b728e2.
- **Documento:** docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md.
- **Trabajo:** inspección de rutas y contratos de TXT/Markdown, EPUB, DOCX, PDF y ZIP; revisión del despachador, límites, errores y tests declarados; contraste con canonical-epub/docx/pdf adapters y contrato OCR de Área 1.
- **Decisión:** reutilizar los lectores anfitriones; no duplicar parsers ni añadir dependencias externas. Los adaptadores canónicos de Área 1 son la frontera para revisar salidas y componer modelos.
- **Hallazgos:** el importador de archivos está exportado pero no se observó conectado a HostEngineApi/LiteraryEngine; la lectura de bytes acumula el archivo antes de parsear; EPUB no expone TOC/nav normalizado; DOCX declara cinco clases auxiliares omitidas; PDF escaneado requiere OCR no implementado.
- **Validación del paquete 1:** CI integrada #46486001669, typecheck/build de 1/2/3 aprobados, Área 1 571/571, Área 2 518/518, Área 3 941/941 e integración real 21/21. Benchmarks streaming completados con rangos contiguos y máximo un bloque pendiente; mediciones puntuales del runner: 30,20 / 32,60 / 124,06 / 15,47 MiB/s.
- **Alcance honesto:** el CI valida la suite de 1/ y los contratos cruzados existentes, pero no demuestra una importación extremo a extremo desde cada lector anfitrión hasta el libro canónico.
- **Siguiente tarea:** ING-024, fixtures serializables de conformidad lector→adaptador dentro de 1/, sin imports ni modificaciones externas.


## 2026-11-30 — ING-024: puente lector→adaptador canónico

- **Módulo:** src/host-reader-canonical-bridge.ts; exportaciones en src/index.ts.
- **Operaciones:** salida TXT/Markdown, EPUB, DOCX y PDF digital.
- **Comportamiento:** convierte solo el texto lineal ya leído a una instantánea UTF-8 derivada; ejecuta el lector estructural y el constructor canónico; utiliza los adaptadores de formato existentes.
- **Integridad de offsets:** conserva índices UTF-16 sobre el texto lineal. El mapa byte↔UTF-16 se limita expresamente a los bytes UTF-8 derivados; no se hace pasar por mapa de bytes originales, markup OOXML/XHTML ni posiciones PDF.
- **Metadatos y sidecars:** mantiene el tamaño original aparte; los adaptadores siguen validando referencias por spine/ruta OOXML/página/geometría y separan las anotaciones/AcroForm del cuerpo. La cobertura DOCX conserva omitted y not-reported.
- **Pruebas:** 12 escenarios añadidos en tests/host-reader-canonical-bridge.test.mjs con fixtures JSON round-trip y casos negativos.
- **Límite:** no importa ni ejecuta módulos anfitriones; no demuestra conexión de ingestNarrativeBookFile con HostEngineApi/LiteraryEngine. No añade OCR ni extracción DOCX auxiliar.
- **Estado:** VALIDADA en CI integrada #46488761943 (snapshot 502cb77c138f8a42246602ba15395ffbdc0eed93). Typecheck/build 1/2/3 aprobados; Área 1 583/583, Área 2 524/524, Área 3 941/941 e integración 21/21.


## 2026-11-30 — ING-024 validada por CI integrada

- **Commit:** 502cb77c138f8a42246602ba15395ffbdc0eed93.
- **Workflow:** [Cross-area contract integration #46488761943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488761943), SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 583/583 (12 nuevas), Área 2 524/524, Área 3 941/941; integración real 21/21.
- **Benchmarks streaming de Área 1:** ASCII 16 MiB 21,74 MiB/s; ASCII 64 MiB 23,38 MiB/s; UTF-8 mixto 16 MiB 85,85 MiB/s; consumidor lento 1 MiB 12,54 MiB/s. Todos completos, rangos contiguos, máximo un bloque pendiente y cero al final; mediciones puntuales de CI.
- **Estado:** ING-024 VALIDADA como puente de contratos con fixtures JSON serializables. No equivale a ejecutar los parsers anfitriones reales ni a conectar la importación de archivos desde HostEngineApi/LiteraryEngine.


## 2026-11-30 — ING-025: libro canónico para TXT/Markdown

- **API:** buildCanonicalTextBookFromHostReaderOutput en src/host-reader-canonical-bridge.ts, exportada desde src/index.ts.
- **Salida:** documento canónico UTF-8 derivado y libro canónico con un único documento hoja; orden editorial 0, sin contenedores ni capítulos inferidos.
- **Título:** acepta un título explícito; si falta, utiliza el nombre base del archivo como título cuando no está vacío.
- **Integridad:** conserva identidad y revisiones de documento/libro por separado, tamaño original en metadata y mapa UTF-8 derivado con alcance declarado.
- **Versión del puente:** 1.1.0; el esquema del libro permanece 1.0.0.
- **Pruebas añadidas:** 3 escenarios; suite total 15.
- **Estado:** VALIDADA por CI integrada #46490952583 (snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e). Typecheck/build 1/2/3 aprobados; Área 1 586/586, Área 2 534/534, Área 3 943/943 e integración 21/21.


### ING-025 — resultado integrado final

- **Commit con la implementación:** 7b79db22adb4b75f7400a5f7cb45f6218f7e1dfd.
- **CI integrada:** [#46490952583](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490952583), snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e, SUCCESS.
- **Typecheck/build:** áreas 1/2/3 aprobadas.
- **Pruebas:** Área 1 586/586; Área 2 534/534; Área 3 943/943; integración 21/21.
- **Pruebas específicas:** 15 escenarios en host-reader-canonical-bridge, incluidos tres para libro TXT/Markdown.
- **Alcance:** libro canónico de un documento, orden 0, sin inferir capítulos. La salida textual conserva metadatos de bytes originales por separado del mapa UTF-8 derivado.
- **Estado:** ING-025 VALIDADA.


## 2026-11-30 — ING-026: sidecar de navegación EPUB

- **Módulo:** `src/canonical-epub-adapter.ts`; exports públicos añadidos a `src/index.ts`.
- **Contrato:** `source.navigation` opcional con `complete`, `partial` o `not-present`; ausencia de la propiedad significa not-reported.
- **Contenido conservado:** TOC, page-list y landmarks, IDs, orden hermano, relaciones padre-hijo, href, ruta del documento de navegación y destino tipado.
- **Integridad:** IDs únicos, padre existente del mismo tipo, orden hermano único, ciclos/huérfanos, profundidad máxima 128, límite de 100.000 entradas; destino lineal validado contra archivo e índice del spine.
- **Parcialidad:** destinos sin resolver y entradas omitidas requieren estado parcial y se propagan al estado del libro.
- **Seguridad del locator:** rutas ZIP relativas normalizadas; href de recursos relativos y sin controles/backslash; solo se conserva metadato externo http/https/mailto, nunca se abre.
- **Regla editorial:** no se crean capítulos, partes ni volúmenes desde el nivel del TOC o sus etiquetas. El sidecar no afirma evidencia textual.
- **Pruebas:** 9 nuevos casos del adaptador EPUB (35 total) y 1 del puente (16 total).
- **Dependencia externa:** el lector anfitrión todavía no emite navegación. `docs/PROPUESTA_NAVEGACION_EPUB.md` especifica el ajuste necesario sin modificar rutas fuera de `1/`.
- **Estado tras CI:** VALIDADA para el consumidor DOCX 1.2.0 por CI integrada #46497860157.


## 2026-11-30 — ING-026 validada por CI integrada

- **Commit de implementación:** `92fb88eba72487a9980ba4ab20ae9e653f206785`.
- **Snapshot validado en main:** `b23a619d4c0ee359e3ef7e77e6162ea1d324388f` (contiene el commit de Área 1; los SHA de sus nueve archivos no cambiaron).
- **Workflow:** [Cross-area contract integration #46494697008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46494697008), SUCCESS.
- **Type-check/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **596/596**, Área 2 **539/539**, Área 3 **958/958**, integración real **21/21**.
- **Pruebas focalizadas:** adaptador EPUB **35/35** (9 nuevos en ING-026); puente lector **16/16** (1 nuevo en ING-026). Ambas suites están incluidas en el total de Área 1.
- **Estado:** ING-026 VALIDADA para el adaptador/contrato serializable y los invariantes de navegación/locators.
- **Límite:** CI no ejecuta el parser anfitrión real ni demuestra que el lector entregue `source.navigation`. La propuesta de integración está en `docs/PROPUESTA_NAVEGACION_EPUB.md`; no se alteraron módulos de fuera de `1/`.


## 2026-11-30 — ING-027: contrato consumidor de historias auxiliares DOCX

- **Módulo nuevo:** `src/canonical-docx-auxiliary-adapter.ts`; integrado desde `src/canonical-docx-adapter.ts` y exportado mediante `src/index.ts`.
- **Entrada:** propiedad opcional `source.auxiliaryStories`, sidecar serializable 1.0.0; cinco categorías: footnotes, endnotes, headers, footers y comments.
- **Estados:** extracted, partial, not-present, omitted y not-reported por categoría; extracted/unresolved por historia. `not-reported` no equivale a ausencia.
- **Contenido:** ID/orden/ruta/relación, texto y bloques con estilo; roles separator/continuation para entradas especiales de notas; autor/iniciales/fecha opcionales para comentarios.
- **Offsets/anclas:** offsets de bloque locales a la parte XML; posiciones de cuerpo absolutas sobre texto DOCX y locales a word/document.xml; referencias de nota, rangos de comentarios y referencias de sección con variante/herencia para headers/footers.
- **Salida:** `auxiliaryContent` independiente del cuerpo, con sourceDocumentId/bodyDocumentId/revisión. Sin sidecar se preserva esquema 1.1.0; con sidecar, esquema 1.2.0. El cuerpo y sus offsets no se alteran.
- **Límites:** 100.000 historias; 250.000 bloques y anclas; 16 Mi UTF-16 por historia; 64 Mi unidades UTF-16 y 128 MiB UTF-8 agregados. Rechazo de path traversal, claves desconocidas, rangos/gaps incoherentes, UTF-16 inválido, IDs/órdenes repetidos, anclas incompatibles y discrepancias con booleanos heredados.
- **Pruebas añadidas:** 13 escenarios a `tests/canonical-docx-adapter.test.mjs` (42 total) y 2 a `tests/host-reader-canonical-bridge.test.mjs` (18 total).
- **Límite:** no se modificó el lector anfitrión. Este todavía no entrega historias auxiliares; la implementación de Área 1 valida el contrato consumidor con fixtures serializables, no la extracción real desde OOXML.
- **Estado al preparar publicación:** IMPLEMENTADO_SIN_VALIDAR; typecheck/build y CI integrada pendientes.


## 2026-11-30 — ING-027 validada por CI integrada

- **Commit de implementación:** \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`.
- **Workflow:** [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), resultado **SUCCESS**.
- **Type-check/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **611/611**, Área 2 **546/546**, Área 3 **989/989**, integración real **21/21**.
- **Pruebas focalizadas:** adaptador DOCX **42/42** (13 nuevos escenarios); puente lector **18/18** (2 nuevos escenarios). Ambas suites están incluidas en Área 1.
- **Cierre:** ING-027 VALIDADA para el consumidor/validador del sidecar DOCX, estados de cobertura, identidad, texto/bloques, offsets, anclas, límites, compatibilidad 1.1.0/1.2.0 y fixtures serializables.
- **Límite:** no se cambió el lector anfitrión DOCX. Este todavía no entrega \`source.auxiliaryStories\`; el productor de las historias/relaciones reales desde OOXML sigue pendiente de su propietario. La validación CI no certifica ese recorrido.


## 2026-11-30 — LNG-008/LNG-009 validadas por CI integrada

- **Snapshot:** a0b599141c5cabd15c2db1b3c17ce29f6009280c.
- **Workflow:** [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), SUCCESS.
- **Type-check/build:** áreas 1/2/3 aprobadas.
- **Pruebas integradas:** Área 1 611/611, Área 2 546/546, Área 3 989/989, integración real 21/21.
- **LNG-008:** 25/25 escenarios observados en los logs del run y aprobados; API profileCanonicalDocumentScripts exportada.
- **LNG-009:** 27/27 escenarios observados en los logs del run y aprobados; API profileCanonicalBookScripts exportada.
- **Estado:** ambos hitos VALIDADA en el alcance de perfilado de escrituras/dirección por documento y libro, con cobertura/offsets. El idioma permanece und.
- **Límites:** no se valida detección de idioma, corpus gold ni soporte operativo de los 30 idiomas/870 pares; tampoco OCR, bidi visual completo ni perfiles espaciales por página.

## 2026-11-30 — ING-028: compositor canónico de PDF OCR local

- **Código:** añadido `src/canonical-pdf-ocr-adapter.ts` y exportaciones públicas en `src/index.ts`.
- **Pruebas:** `tests/canonical-pdf-ocr-adapter.test.mjs`, 20/20 aprobadas; forman parte de Área 1 631/631 en CI integrada #46501149828.
- **Capacidad:** consume resultados por página del contrato OCR local, los vuelve a validar, exige cobertura explícita de todas las páginas y construye un documento/libro canónicos con procedencia de PDF, geometría, sidecars y offsets UTF-16 absolutos. Páginas omitidas tienen código/razón; páginas procesadas sin texto se conservan como `no-text`, sin afirmar que estén en blanco.
- **Separación:** transcript OCR solamente; no concatena ni sustituye la capa de texto digital. Se mantiene `language: und`. Los offsets locales del sidecar se convierten mediante `textOffsetBaseUtf16`; las coordenadas permanecen en raster-pixel-top-left.
- **Límites:** no implementa rasterizador, reconocimiento, selección/instalación de modelos, conservación de bytes de imagen ni verificación directa de hashes del PDF/raster. La declaración de ejecución local debe ser garantizada por el backend anfitrión. OCR integral/ING-005 sigue PARCIAL.
- **Validación:** CI #46501149828 SUCCESS sobre el descendiente de main `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4`, que incluye el commit de implementación `ef09c6d6d6e8d4033322f697ecd69ff80b5a64b7`. Typecheck/build 1/2/3 aprobados; Área 1 631/631, Área 2 555/555, Área 3 1004/1004 e integración 21/21. Los 20 escenarios propios de ING-028 aprobaron.

## 2026-11-30 — Cierre de validación de ING-028

- **Commit de implementación:** [ef09c6d6d6e8d4033322f697ecd69ff80b5a64b7](https://github.com/jmpixelapp-jpg/desarrollo/commit/ef09c6d6d6e8d4033322f697ecd69ff80b5a64b7).
- **CI integrada posterior:** [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828), SUCCESS, snapshot descendiente `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4).
- **Validación:** typecheck/build 1/2/3 aprobados; Área 1 **631/631**, Área 2 **555/555**, Área 3 **1004/1004**, integración **21/21**. Suite focalizada ING-028 **20/20**.
- **Historial de la primera ejecución:** CI #46501062438 sobre el commit de implementación mostró Área 2 550/555, con cinco fallos que también estaban presentes en el CI del commit padre #46500824220. La corrección de tests del área 2 se realizó en su propia carpeta y commits posteriores; el código de 1 no se modificó. La ejecución descendiente #46501149828 pasó todas las suites.
- **Estado:** ING-028 VALIDADA únicamente para el adaptador consumidor/compositor. No se declara OCR integral: rasterizador PDF local, motor/modelos de reconocimiento, conservación de binarios raster, corpus y calibración siguen pendientes.

## 2026-11-30 — ING-029: planificador/orquestador de rasterización local PDF

- **Código:** añadido `src/local-pdf-rasterizer.ts`; API pública incorporada en `src/index.ts`.
- **Pruebas:** añadido `tests/local-pdf-rasterizer.test.mjs` (28 escenarios previstos). Aún no se ejecutó CI sobre el nuevo snapshot.
- **Planificación:** comprueba proyecto/documento/revisión, SHA-256 de origen declarado, orden y número de páginas, CropBox finito, UserUnit, rotación ortogonal, DPI, dimensiones raster, total de píxeles y pico estimado de memoria. Calcula una matriz afín que rota y transforma coordenadas PDF a píxel con origen arriba a la izquierda.
- **Ejecución:** el PDF se verifica criptográficamente y se entrega como copia al renderer inyectado; se vigila que no sea mutado. Una sesión secuencial renderiza una página, comprueba PNG/CRC/chunks/IHDR/dimensiones/SHA, llama al consumidor local y libera el flujo antes de iniciar la siguiente. El informe no almacena imágenes.
- **Límites:** el módulo no implementa parser/renderizador PDF, no dibuja las páginas y no contiene backend. El lector del anfitrión no expone todavía CropBox/UserUnit en el contrato inspeccionado. La comprobación PNG no infla/valida DEFLATE ni inspecciona los píxeles decodificados. Cancelación durante I/O depende del backend.
- **Validación:** CI #46503881674 SUCCESS sobre `cd653311e37e9946b027fc0f8fc463b16f83c059`: typecheck/build 1/2/3 aprobados; Área 1 659/659, Área 2 555/555, Área 3 1012/1012 e integración 21/21. Los 28 escenarios ING-029 aprobaron. El primer intento falló en TS2339 del guard AbortSignal; corregido en `cd653311`.

## 2026-11-30 — Cierre de validación ING-029

- **Implementación:** [5fc602c91ee51c3bccf0de753955f2e8c5db23c4](https://github.com/jmpixelapp-jpg/desarrollo/commit/5fc602c91ee51c3bccf0de753955f2e8c5db23c4).
- **Corrección de tipo:** [cd653311e37e9946b027fc0f8fc463b16f83c059](https://github.com/jmpixelapp-jpg/desarrollo/commit/cd653311e37e9946b027fc0f8fc463b16f83c059).
- **CI:** [Cross-area contract integration #46503881674](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46503881674), SUCCESS en el SHA corregido.
- **Typecheck/build 1/2/3:** aprobados.
- **Suite Área 1:** **659/659**; Área 2 **555/555**; Área 3 **1012/1012**; integración real **21/21**. Los tests ING-029 corresponden a los escenarios 482–509: **28/28**.
- **Incidencia:** el primer intento #46503734780 falló en TS2339 al acceder a `aborted` desde `object`; se corrigió el narrowing con tipo estructural y el workflow completo posterior pasó. No se alteró ni debilitó la cobertura.
- **Estado:** ING-029 VALIDADA para planificador, límites, matrices, validación de bytes y orquestación secuencial del renderer inyectado. Rasterización real sigue **PARCIAL**, porque aún no existe renderer PDF local y el lector no expone CropBox/UserUnit. No declarar OCR operativo hasta cerrar estas dependencias.


## 2026-11-30 — ING-030: validación del flujo PNG local

- **Implementado:** IHDR conserva color type, bit depth e interlace; se identifican los rangos IDAT sin copiar los datos y se ejecuta descompresión zlib/DEFLATE local y progresiva.
- **Integridad:** se exige la longitud exacta de las scanlines calculada para el modo normal o Adam7; se valida cada byte de filtro (0–4). El decoder verifica la integridad zlib, incluido Adler-32.
- **Errores:** invalid-png-image-data para DEFLATE/Adler/longitud/filtro inválido; png-decoder-unavailable cuando faltan las API estándar. Cancelación durante el consumo detiene la verificación y registra la página y las restantes como canceladas.
- **Pruebas incorporadas:** IDAT fragmentado, Adler alterado, stream truncado/excedente, filtro fuera de rango, Adam7, grayscale 1-bit, RGB 16-bit y paleta indexada.
- **No cubierto:** no se reconstruyen píxeles ni se certifica fidelidad visual; no existe todavía renderer PDF productivo ni CropBox/UserUnit exactos emitidos por el lector anfitrión.
- **Estado:** IMPLEMENTADA_SIN_VALIDAR hasta typecheck/build y CI integrada de este snapshot.

### Cierre de ING-030 por CI integrada — 2026-11-30

- **Snapshot validado:** `2234b891200ff7054b9e7632fdbe8080d1e67656`.
- **CI:** [Cross-area contract integration #46506884842](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506884842), **SUCCESS**.
- **Typecheck/build:** áreas 1/2/3 aprobadas.
- **Pruebas integradas:** Área 1 **662/662**, Área 2 **562/562**, Área 3 **1020/1020**, integración real **21/21**, fallos **0**.
- **Pruebas específicas:** rasterizador PDF **31/31**; los tres grupos nuevos de ING-030 aprobaron con DEFLATE/Adler, límites de scanline/filtros y Adam7/formatos empaquetados.
- **Corrección previa:** la ejecución #46506710832 detectó TS2345 y TS2322 en el nuevo límite Web Streams/códigos públicos; se corrigió sin eliminar ni relajar aserciones. La segunda ejecución fue completamente verde.
- **Estado:** ING-030 **VALIDADA** para la verificación incremental zlib/DEFLATE, longitud/filtros de scanlines e interlace Adam7. **Límite:** no se reconstruyen píxeles ni se certifica fidelidad visual. La rasterización PDF real y OCR completo siguen PARCIALES por falta de renderer local y de CropBox/UserUnit expuestos por el lector anfitrión.


## 2026-11-30 — LNG-001 1.1.0: parser estructural BCP 47

- Implementado parser serializable de la estructura RFC 5646: idioma primario, extlangs, script, región, variants, extensions, private-use y grandfathered.
- Canonicaliza casing ASCII de script/región sin depender del locale. Rechaza subtags malformados, longitudes, orden y duplicados.
- Resolver conserva la allowlist de 30 idiomas/variantes; no aplica fallback. Private-use-only y grandfathered quedan diferenciados.
- Límite: no valida IANA Registry, Prefix, Preferred-Value ni semántica de extensión. No detecta idioma ni aumenta cobertura de 30 idiomas/870 pares.
- Estado: IMPLEMENTADA_SIN_VALIDAR hasta CI integrada del snapshot exacto.


### Corrección de compatibilidad LNG-001 1.1.0 con LNG-004

La primera CI del parser (#46511301539) detectó que `src/language-segmenter.ts` leía `resolution.error` para todo estado no catalogado. Los estados `private-use-only` y `unsupported-grandfathered-tag` son resultados explicativos y no llevan `error`. Se actualizó el consumidor con un switch exhaustivo que comunica el motivo específico; no se relaja la allowlist ni se acepta el locale. Se añadieron pruebas para etiqueta exclusivamente privada, grandfathered y private-use asociado a una lengua.


### Segunda corrección LNG-001/LNG-004 — CI #46511566498

La CI ejecutó typecheck/build correctamente, pero la suite del área 1 tuvo **673/675** pruebas. Los dos fallos se aislaron: (1) el texto del error no contenía literalmente la expresión que verificaba la prueba sobre validez IANA; (2) parseInput de LNG-004 devolvía un mensaje genérico antes de consultar el resolver en tags no catalogados. El mensaje de LNG-001 se precisa y el segmentador ahora deriva la razón del helper exhaustivo para variantes, tags privados y grandfathered, conservando el rechazo y los offsets. CI #46511566498: áreas 2 y 3 e integración 21/21 pasaron; el snapshot completo sigue sin validar hasta repetir el workflow.


## Resultado de validación LNG-001 1.1.0 — CI #46511898787

- Snapshot de código validado: `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`.
- Workflow: [Cross-area contract integration #46511898787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46511898787), **SUCCESS**.
- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **675/675**; Área 2: **574/574**; Área 3: **1030/1030**; integración real: **21/21**; fallos: **0**.
- Suites focalizadas: `language-catalog.test.mjs` con 27 casos y `language-segmenter.test.mjs` con 16; pasaron extlangs, variantes, extensiones, private-use, grandfathered, duplicados y propagación explícita de motivos.
- Incidencias previas: #46511301539 detectó la suposición de `error` para estados explicativos; #46511566498 mostró dos fallos de expectativa/ruta temprana. Se corrigieron sin eliminar pruebas ni permitir fallback.
- **Cierre:** gramática sintáctica BCP 47 y resolución conservadora del catálogo **VALIDADAS en el alcance descrito**. La pertenencia al registro IANA/Prefix/Preferred-Value, la detección del idioma y la cobertura operativa por variante/idioma siguen pendientes.


## 2026-11-30 — LNG-003F: evidencia candidata de variantes regionales

- Implementado recolector independiente de marcadores ortográficos/lexicales para en-US/en-GB, pt-BR/pt-PT y es-ES/es-MX.
- Conserva evidencia literal/UTF-16, contadores, límites, omisiones y ambigüedad entre tags de la misma lengua.
- No asigna variante ni idioma; mantiene und y enumera las variantes no evaluadas.
- Estado: IMPLEMENTADA_SIN_VALIDAR hasta typecheck/build/tests/CI del snapshot. El corpus gold y la evaluación de precisión/recall por variante siguen pendientes.


## Validación integrada LNG-003F — CI #46514401499

- **Commit de implementación:** `62d88ec1e62bb8b375300146c3882b5f2b2c681b`.
- **Snapshot completo validado:** `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; el commit concurrente que lo completa modificó solo `2/src/built-in-handlers.ts`, sin alterar `1/`.
- **Workflow:** [Cross-area contract integration #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **687/687**; Área 2 **587/587**; Área 3 **1030/1030**; integración real **21/21**; fallos **0**.
- **LNG-003F:** los **12/12** casos de `tests/language-variant-evidence.test.mjs` pasaron dentro de la suite de Área 1. Se cubrieron marcadores ortográficos ingleses, lexicales portugueses y españoles, ambigüedad, tags no evaluados, offsets, Unicode, límites, parcialidad, determinismo e inmutabilidad.
- **Incidencia previa y separación de áreas:** la primera CI #46514130702 pasó 1/1/3 y la integración, pero falló 4/587 en Área 2: tres pruebas de `action-relation-graph-handler.test.mjs` y una de `extractor-registry.test.mjs`. La corrección quedó en el commit independiente `52f1c6269ec0e69b2ae6f20148f2a096f734e1de` de Área 2; la nueva CI pasó todas las suites. Área 1 no modificó ni sustituyó esos archivos.
- **Cierre de alcance:** LNG-003F queda **VALIDADA como recolector de evidencia candidata** para los seis tags declarados, no como detector ni asignador de variantes. El idioma sigue `und`. La cobertura de las demás variantes, corpus gold por región, métricas de recall/precision, calibración y revisión humana permanecen pendientes.


## 2026-11-30 — LNG-003G: evaluación de evidencia regional contra gold

- **Implementado:** el evaluador de particiones de corpus integra el recolector LNG-003F después de validar texto canónico, longitud, SHA-256 y partición.
- **Salida:** `variantAnalysis` con recuperación gold por variante, candidatos adicionales dentro de idiomas anotados, ambigüedad, parcialidad, omisiones, registro individual y consumo agregado de tokens. Schema 1.1.0.
- **Abstención:** no hay etiquetas gold → `not-evaluated`/recall `null`; variantes no cubiertas o presupuestos agotados → omisiones explícitas; scans parciales no cuentan sus ausencias como misses. No se emite idioma ni variante.
- **Pruebas añadidas:** recuperación, misses/candidato adicional, ambigüedad, tag no soportado, ausencia de gold, presupuesto agregado, rechazo de límites, determinismo, inmutabilidad y no exposición del texto.
- **Estado al publicar:** IMPLEMENTADA_SIN_VALIDAR. Typecheck/build/suite/CI del snapshot exacto pendientes. La validez lingüística requiere corpus gold autorizado y adjudicado; no se amplía cobertura validada de los 30 idiomas ni de 870 pares.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Pendiente lingüístico:** corpus autorizado, gold regional adjudicado, revisión humana y evaluación estratificada. No se promueve ningún idioma de los 30 ni ninguna de las 870 direcciones de traducción.


## 2026-11-30 — LNG-003G: regresión de gold mixto

- Añadida prueba para un registro multilingüe con `en-GB` cubierta y `pt-PT` aún no cubierta.
- Se confirma estado parcial del registro/global; métricas solo del tag cubierto; el tag fuera de alcance se cuenta en no evaluados, no en misses.
- Se conserva el candidato adicional en-US como evidencia diagnóstica.
- La métrica de recall por tag evaluado debe interpretarse junto con los contadores/status de cobertura no completa.
- Pendiente CI del snapshot nuevo.


Nota de contrato: el manifiesto limita las variantes gold a una por base en un registro. El caso cubierto/no cubierto se prueba entre dos idiomas base distintos (`en-GB` y `es-AR`).


## 2026-11-30 — ING-003: UTF-32LE/BE

- **Implementado en código:** lector TXT/Markdown completo; mapa reversible byte↔UTF-16; lector incremental y lector por rangos; cursor serializable 1.1.0.
- **Comportamiento:** BOM UTF-32LE/BE de cuatro bytes con prioridad correcta; UTF-32 sin BOM solo con encoding explícito; sin BOM ni encoding se mantiene UTF-8 estricto. Se preserva U+FEFF interno y no se corrige silenciosamente ningún dato.
- **Validación de scalar:** rechazo de sustitutos UTF-32, valores mayores a U+10FFFF y payloads no alineados/truncados.
- **Offsets:** límites byte solo entre scalars completos; UTF-16 intermedio de un emoji se rechaza; checkpoints compactos preservan el rango absoluto que incluye BOM.
- **Pruebas añadidas:** lectura LE/BE, BOM/conflicto, UTF-32 explícito sin BOM, scalars inválidos, offsets y reanudación streaming byte a byte. CI pendiente para el nuevo snapshot.
- **Estado:** IMPLEMENTADA_SIN_VALIDAR. No se afirma ING-003 completa; permanecen pendientes codificaciones heredadas justificadas, formatos contenedores y validación por corpus/plataforma.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.


## 2026-11-30 — ING-001A: matriz declarativa de capacidades por formato

- **Implementación:** `src/format-capability-matrix.ts`, exportada desde `src/index.ts`; catálogo 1.0.0 con diez IDs: txt, markdown, epub, pdf-digital, pdf-scanned, docx, raster-image, html, rtf y odt.
- **Salida:** ownership lector/adaptador, extensión/MIME/hints de firma, encoding, entrada estructural, elementos preservados/no producidos, metadatos, errores/estados parciales, límites por módulo, fidelidad, brechas y rutas de evidencia.
- **Abstención de soporte:** EPUB/DOCX/PDF digital se etiquetan como adaptadores consumidores, no parsers de bytes; PDF OCR se mantiene parcial; imagen independiente, HTML, RTF y ODT siguen no implementados. La matriz no valida firmas ni inspecciona archivos.
- **Pruebas añadidas:** 35 escenarios de IDs, lookup, inmutabilidad, determinismo, formato/ownership, encodings, preservación, límites, OCR, sidecars y formatos no implementados.
- **Estado:** VALIDADA_TECNICAMENTE en CI #46521736920 sobre commit `12454c40`: typecheck/build 1/2/3 aprobados, Área 1 745/745, Área 2 587/587, Área 3 1036/1036, integración 21/21, fallos 0. ING-001 general permanece parcial; ING-002 (detección binaria/seguridad) es la siguiente dependencia.


### Corrección de test ING-001A — 2026-11-30

- La CI #46521014049 aprobó typecheck/build, Área 2 587/587, Área 3 1036/1036 e integración 21/21.
- Área 1 quedó 710/711 porque Node rechazó al cargar el archivo de pruebas una regex con separadores `/` sin escapar.
- Se cambia esa comprobación por `String.includes`; no fue un fallo de comportamiento del módulo ni una aserción ejecutada.
- Estado permanece IMPLEMENTADA_SIN_VALIDAR hasta repetir CI completa.


### Segunda corrección de carga de tests ING-001A — 2026-11-30

La CI #46521263274 confirmó que el fichero de pruebas aún tenía expresiones regulares inválidas para cadenas con barras. Se sustituyen comparaciones de Motor/modelos OCR, PNG/JPEG/TIFF e Identidad/revisión por String.includes. Estado sigue IMPLEMENTADA_SIN_VALIDAR hasta nueva CI completa.


### Ajuste semántico de aserciones ING-001A — 2026-11-30

La matriz ya fue importada y sus 35 escenarios se ejecutaron. Primera ejecución funcional de los tests: 33/35 aprobaron; las dos fallas eran diferencias de capitalización en descripciones. Se robustecen las aserciones con `toLowerCase` en vez de alterar el contenido descriptivo. El estado sigue IMPLEMENTADA_SIN_VALIDAR hasta CI verde.


## Validación técnica ING-001A — CI #46521736920

- **Commit funcional validado:** `12454c404bbd261f179cf080691e9983507faa6d`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46521736920 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 745/745 (incluye 35 pruebas de la matriz); Área 2 587/587; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-001A VALIDADA para el inventario declarativo, sus contratos públicos, ownership, límites y estado de madurez.
- **Alcance no promovido:** ING-001 completa sigue PARCIAL; la matriz no inspecciona archivos ni implementa firmas/MIME, parsing de EPUB/DOCX/PDF ni OCR independiente. Esas capacidades requieren ING-002 y sus propios lectores/productores.


## 2026-11-30 — ING-002A: prevalidación binaria superficial

- **Implementación:** `src/format-preflight.ts`, API `preflightDocumentFormat` exportada desde `src/index.ts`; contrato 1.0.0, integrado con la matriz ING-001A.
- **Cobertura:** PDF, ZIP genérico, PNG/JPEG/TIFF, RTF, HTML débil y BOM UTF-8/16/32; MIME/extensión/firma, truncamiento relevante, tamaño y nombres con semántica de ruta/control.
- **Abstención:** no parsea ni descomprime; ZIP solo produce `requires-container-validation`; no determina PDF digital frente a escaneado; no autentica contenido por MIME/extensión. Cifrado, paths internos, CRC, expansión, objetos PDF y XML hostil constan como `not-inspected`.
- **Límites:** 64 MiB global, 20 MB para contenedores/PDF, PDF magic search hasta 1024 bytes. Resultado sin bytes ni texto fuente, serializable e inmutable.
- **Pruebas añadidas:** 68 escenarios sintéticos para firmas, conflictos, BOM, ZIP genérico, MIME, truncamientos, presupuesto, entrada hostil y privacidad.
- **Estado:** VALIDADA_TECNICAMENTE_EN_CI en commit `30bd9570`, workflow #46525379322 SUCCESS: typecheck/build 1/2/3, Área 1 813/813, Área 2 604/604, Área 3 1036/1036 e integración 21/21; cero fallos. ING-002 global sigue PARCIAL.


### Corrección de sintaxis ING-002A — 2026-11-30

CI #46524735943 reportó un error TS1005 por un paréntesis de cierre ausente en la condición de conflicto MIME/firma de `src/format-preflight.ts`. Se corrige únicamente la sintaxis; ING-002A sigue IMPLEMENTADA_SIN_VALIDAR hasta completar build, suites e integración.


### Corrección de contratos TypeScript ING-002A — 2026-11-30

CI #46524887910 reportó que la unión de checks omitía `not-found` y que los casts `RecordValue as FormatPreflightInput` no eran válidos con TS ^5.9.3. Se añade el literal a la unión y se construye el objeto de entrada tipado solo después de validar todos los campos. Repetir CI; ING-002A permanece IMPLEMENTADA_SIN_VALIDAR.


### Ajuste de semántica MIME y límites ING-002A — 2026-11-30

La CI #46525060505 ejecutó 813 pruebas de Área 1 (809 pasaron, 4 fallaron), y todas las pruebas de áreas 2/3 e integración pasaron. Se detectó una regla MIME redundante que rechazaba `text/plain` para Markdown aunque la ficha de extensión lo admite; se elimina la segunda intersección genérica porque la compatibilidad de extensión ya se comprueba contra su lista MIME propia. Se alinean las expectativas entre `generic` (application/octet-stream para PDF) y `generic-container` (application/zip para EPUB), y se corrige un fixture que fijaba `maxBytes: 1` pero esperaba el límite por defecto. La configuración de caller continúa pudiendo reducir el presupuesto.

La validación final quedó aprobada en CI #46525379322, commit `30bd9570`.


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.


## 2026-11-30 — LNG-001B: parser local de registro IANA y validador Prefix

- Entrega: src/language-subtag-registry.ts; API pública añadida a src/index.ts.
- Parser: interpreta File-Date, separadores %% y records language/extlang/script/region/variant/grandfathered/redundant; tolera campos desconocidos, conserva campos repetidos y continuaciones; calcula SHA-256 y produce una instantánea inmutable.
- Validación: comprueba membership de cada componente y restricciones Prefix en orden; detecta deprecated y expone Preferred-Value sin reescritura; diferencia valid, partial, deprecated e invalid.
- Privacidad y recursos: consume un string local; no descarga registro ni envía texto a servicios. Límites: 16 Mi UTF-16, 100.000 registros, 128 campos por registro, 8.192 unidades por valor y 16.384 por línea.
- Pruebas añadidas: tests/language-subtag-registry.test.mjs con fixture sintético; cubre fechas, duplicados, campos, membership, Prefix, deprecated, private-use, extensions, límites, digest e inmutabilidad.
- Estado al corte de esta entrada: **REVALIDACIÓN PENDIENTE** tras la auditoría RFC 5646. La CI #46527863972 corresponde al snapshot anterior, que comparaba Prefix por igualdad exacta y exigía Prefix en variantes genéricas. El resultado final de la corrección y su nueva CI se registra posteriormente en «Cierre de conformidad y CI — LNG-001B».
- Límites: no autentica ni actualiza el snapshot; depende de la fecha y el contenido suministrados por el llamador. Extensiones y private-use quedan fuera de esta comprobación; LNG-001 mantiene su allowlist y no hace fallback.


### Corrección de expectativa en las pruebas LNG-001B — CI #46527618876

La compilación/typecheck de las tres áreas pasó. La primera suite de Área 1 quedó en 829/830 por una expectativa errónea del test de variantes: hepburn sí está registrado en el fixture y en el caso en-Latn-hepburn produce un conflicto Prefix, no un subtag sin registrar. Se sustituye el caso de subtag ausente por en-unknown y se conserva el caso explícito de Prefix incompatible. Área 2: 604/604; Área 3: 1046/1046; integración cruzada: 21/21. Repetición de CI pendiente; LNG-001B no se declara validada en esta ejecución.


## Historial de validación inicial LNG-001B — CI #46527863972 (snapshot anterior)

- **Commit funcional:** `2243caec6475ff8ca34672897b17bd0f4608d098` (implementación) y `cfd3448bf0595ba6f541b9cca1950bbb2aa5f118` (corrección de expectativa de test).
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46527863972 — **SUCCESS** sobre el commit `cfd3448`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **830/830**; Área 2 **604/604**; Área 3 **1046/1046**; integración real **21/21**. Fallos: **0**.
- **Cobertura añadida:** 17 escenarios específicos en `tests/language-subtag-registry.test.mjs`: formato/continuaciones/repeticiones, claves duplicadas, fechas/ASCII, límites, membership, Prefix para extlang/variant, deprecación/Preferred-Value, grandfathered, extensiones/private-use, instancias no confiables, inmutabilidad y digest determinista.
- **Cierre:** LNG-001B queda validada técnicamente para el contrato y el comportamiento cubierto por sus fixtures sintéticos. El parser de sintaxis LNG-001 y su allowlist siguen separados de la comprobación IANA.
- **Límites:** no se verificó un snapshot completo oficial en esta suite; no se autentica ni actualiza automáticamente el registro. Extensiones necesitan registros propios; private-use no tiene membership comprobable. No se aplica Preferred-Value, no se detecta idioma y no se certifica soporte operativo de los 30 idiomas ni de traducción.


## Revisión de conformidad RFC 5646 — LNG-001B (2026-11-30)

Una auditoría posterior del texto normativo encontró tres diferencias en la primera implementación: (1) el campo Prefix debe compararse con el algoritmo Extended Filtering de RFC 4647, no mediante igualdad de toda la secuencia previa; (2) los registros variant pueden carecer de Prefix; (3) los registros extlang deben tener exactamente un Prefix. Se corrigió además la regla de ubicación de Suppress-Script: RFC 5646 permite el campo en registros language y extlang. Se añadieron escenarios para prefijos con subtags intermedios, variantes genéricas y Prefix extlang duplicado. La CI anterior queda como evidencia histórica del snapshot anterior, no como validación de esta corrección. En ese corte la revalidación seguía pendiente; el cierre posterior se registra en la sección de CI final.


## LNG-001C — metadatos y referencias IANA (implementación incorporada; CI pendiente)

Se añadió `validateIanaLanguageSubtagRegistryMetadata` como segunda fase opcional. Comprueba Added/Changed/Deprecated, Scope, Macrolanguage, Suppress-Script, Preferred-Value por tipo, referencias adelantadas, Prefix y reglas de Description. Devuelve un informe inmutable sin modificar la entrada. Se expone por `src/index.ts` y se añade una suite independiente `tests/language-subtag-registry-metadata.test.mjs`. Pendiente de typecheck/build/CI y revisión sobre el registro completo.


## Cierre LNG-001C — VALIDADA TÉCNICAMENTE EN CI (2026-11-30)

- **Workflow:** [#46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437) — SUCCESS sobre `a256a3e864218b87b1ddfc848c5ecff25dda5a8f`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 842/842; Área 2 635/635; Área 3 1054/1054; integración 21/21; fallos 0.
- **Entrega:** `validateIanaLanguageSubtagRegistryMetadata`, exportada desde `src/index.ts`; 10 grupos de tests en `tests/language-subtag-registry-metadata.test.mjs`. Se validan fechas, Scope, Macrolanguage, Suppress-Script, Preferred-Value, Prefix, descripciones y referencias adelantadas, sin mutar el snapshot.
- **Alcance:** fixtures sintéticos basados en registros oficiales; no se ha auditado exhaustivamente el snapshot IANA completo ni autenticado su origen/hash. No acredita detección de idioma ni soporte operativo/traducción de 30 idiomas/870 direcciones.
- **Siguiente tramo:** ingestión controlada de snapshot oficial con hash/procedencia reproducibles y reporte de excepciones de registros, sin red dentro del parser.


## LNG-001D — verificación de snapshot IANA (implementación añadida; CI pendiente)

Se añade `verifyIanaLanguageSubtagRegistrySnapshot` para comparar texto recibido con un ancla externa que debe fijar URL oficial, File-Date, SHA-256 y número de registros. El resultado distingue `matched`, `mismatch` y `rejected`, encadena parser y metadata validation y solo expone la instancia en estado matched. Sin red ni escritura. Suite nueva de 8 grupos. Pendiente de CI.


## LNG-001D — VALIDADA TÉCNICAMENTE EN CI (2026-11-30)

- **Commit:** `47b2f916034e98ea72d21e7eb63bfe27b05214ed`.
- **Workflow:** [#46536733800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536733800) — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 850/850; Área 2 635/635; Área 3 1054/1054; integración 21/21; cero fallos.
- **Entrega:** `verifyIanaLanguageSubtagRegistrySnapshot` y tipos públicos exportados. Comprueba URL canónica, File-Date, SHA-256 UTF-8 y recordCount contra ancla externa; encadena parseo y metadata validation; estados `matched`, `mismatch`, `rejected`; devuelve registro solo en matched. Sin HTTP ni actualización automática.
- **Límite de confianza:** el host debe autenticar el ancla (configuración fiable o manifiesto firmado). El verificador solo demuestra igualdad con el pin recibido. No se ha fijado aún el hash del snapshot oficial ni se ha auditado el fichero oficial completo.


## RFC 4647 §2.2 — singleton en Preferred-Value (revisión pendiente de CI)

Revisión normativa adicional: Extended Language Range de Preferred-Value debe aceptar subtags singleton (1–8 alfanuméricos) conforme a RFC 4647 §2.2. La implementación y el test nuevo para `en-u-ca` están incorporados; la CI de esta corrección está pendiente.


## Revalidación LNG-001C — RFC 4647 §2.2 (2026-11-30)

La gramática de Preferred-Value para `grandfathered`/`redundant` ahora permite subtags posteriores de 1–8 caracteres alfanuméricos o `*`. Se añadió test `en-u-ca`. **CI #46538259738 SUCCESS** sobre `e58ae9a9e28b129ad13c8494921b6d0f4f670aca`: typecheck/build áreas 1/2/3; Área 1 851/851, Área 2 638/638, Área 3 1058/1058, integración 21/21, fallos 0. La validez se demuestra en fixtures, no en auditoría exhaustiva del snapshot oficial.


## LNG-001E — CLI local de auditoría IANA (implementación incorporada; CI pendiente)

Se añadió `scripts/audit-iana-language-subtag-registry.mjs`, comando `npm run audit:iana` y suite `tests/language-subtag-registry-audit-cli.test.mjs` con 5 grupos. Acepta snapshot local y ancla JSON externa, verifica UTF-8 estricto, genera salida JSON e informa códigos de salida; `--report` crea un nuevo archivo sin sobrescritura. No hace red ni autentica firma del ancla. CI pendiente.


## LNG-001E — VALIDADA TÉCNICAMENTE EN CI (2026-11-30)

- Commit: `7c475508dda4f40d777de2785d6b0953f3f69116`.
- Workflow: [#46539262907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46539262907) — SUCCESS.
- Typecheck/build: áreas 1/2/3 aprobadas.
- Pruebas: Área 1 856/856; Área 2 638/638; Área 3 1061/1061; integración 21/21; cero fallos.
- Se añadió `scripts/audit-iana-language-subtag-registry.mjs`, script npm `audit:iana` y cinco grupos de tests. El CLI lee archivos locales, produce JSON, no sobrescribe entradas y no hace red.
- Límites: el host autentica el ancla; el CLI no verifica firmas ni adquiere el snapshot. Pendiente ejecutar sobre el registro IANA completo con un manifest autenticado.


## LNG-001F — auditoría íntegra del snapshot IANA 2026-11-18

Se añade un fixture completo congelado del Language Subtag Registry y una prueba offline que ejecuta el CLI real. La prueba exige coincidencia de File-Date, SHA-256 UTF-8, tamaño binario, total de registros, desglose de siete tipos, conteos Scope y cero incidencias de validación semántica. Los datos IANA se usan bajo CC0 1.0; el fixture no incorpora código ni dependencias de terceros y no forma parte del runtime.

**Procedencia:** el texto se materializó desde una copia espejo inmutable que declara origen IANA sin modificaciones; se contrastaron cabecera, registros de control y cierre contra el endpoint canónico en vivo. Esta corroboración no equivale a una firma digital ni autentica criptográficamente la adquisición. El pin versionado es un ancla de conformidad del test, no un manifiesto autenticado de producción.

**Archivos:** `fixtures/iana/2026-11-18/language-subtag-registry.txt`, `trust-anchor.json`, `SOURCE.md`, `tests/language-subtag-registry-official-snapshot.test.mjs`; el informe de la CLI incorpora `recordTypeCounts`.

**Cobertura esperada:** 9.298 registros — language 8.276, extlang 258, script 225, region 305, variant 141, grandfathered 26, redundant 67. Scope: individual 8.349, macrolanguage 63, collection 117, special 4, private-use 1. Bytes UTF-8: 732.254. SHA-256: `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`.

**Estado inicial:** IMPLEMENTADA_SIN_VALIDAR. La CI debe demostrar parseo y validación de todos los registros antes de promover LNG-001F.


## LNG-001F — clasificación explícita de advertencias del snapshot oficial

La primera auditoría completa permitió parsear los 9.298 registros, pero el validador detectó colisiones históricas de `Description`. La revisión de RFC 5646 §§3.1.5–3.1.6 distingue las colisiones de alias con sustitución de los registros deprecated que declaran expresamente que no tienen `Preferred-Value`: estos últimos no tienen mapeo de reemplazo y el motor no debe inventarlo. Además, las designaciones `AA`, `ZZ`, `QM..QZ` y `XA..XZ` comparten intencionalmente la descripción `Private use`, al estar reservadas para uso privado como regiones.

La API separa ahora:
- `valid`: cero errores y cero advertencias.
- `valid-with-warnings`: cero errores; todas las excepciones permanecen listadas y tipificadas.
- `invalid`: al menos un error estructural o de metadatos.

El informe conserva `issueCount` e incorpora `errorCount` y `warningCount`. El verificador de snapshot puede devolver `matched` si la huella/fecha/recuento coinciden y el validador queda en `valid` o `valid-with-warnings`; nunca acepta `invalid`.

**Advertencias conocidas en File-Date 2026-11-18:** 23 registros de idioma deprecated sin `Preferred-Value` que comparten descripción con el código vigente (agp, baz, bjq, daf, djl, duj, gji, kpp, kxu, lno, nbf, nlr, rmr, sap, sdm, sul, wgw, wiw, wit, wya, yen, yiy, zua); y cuatro designaciones regionales de uso privado (AA, ZZ, QM..QZ, XA..XZ). Total esperado: 27 advertencias, cero errores. No se generan sustituciones automáticas para los 23 idiomas sin Preferred-Value. Las colisiones con dos códigos activos o con Preferred-Value incompatibles siguen siendo errores.

**Pruebas:** se incorporan escenarios sintéticos para la advertencia por ausencia explícita de reemplazo, las cuatro regiones privadas y una colisión real de Preferred-Value que continúa siendo error. La prueba del snapshot completo exige 9.298 registros, las siete categorías, conteos Scope, 23+4 advertencias y cero errores. Typecheck/build y CI integrada del snapshot actualizado: pendientes hasta el resultado del commit más reciente.

**Interpretación:** `valid-with-warnings` no equivale a afirmar conformidad normativa perfecta de cada dato editorial del registro. Significa que la estructura y las reglas bloqueantes implementadas pasan, mientras las excepciones del origen permanecen visibles, reproducibles y sin canonización inventada.

## Cierre LNG-001F — snapshot IANA completo auditado en CI

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el snapshot fijado 2026-11-18.

**Commit de test:** c92b741cb63deab47d4570d15b5fb8a6803b29ed.
**Workflow:** [#46542746088](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46542746088) — SUCCESS, sobre el snapshot documental 37e8043e837e015f13931cdabf2a294d985e85ee.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: 861/861; Área 2: 656/656; Área 3: 1075/1075.
- Integración real: 21/21; fallos: 0.
- El CLI se ejecutó sobre el fixture íntegro y confirmó File-Date 2026-11-18, SHA-256 8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b, 732.254 bytes UTF-8 y 9.298 registros.
- La auditoría de metadatos registró 0 errores y 27 advertencias: 23 registros de idioma deprecated sin Preferred-Value (no hay sustitución automática) y cuatro designaciones regionales reservadas para uso privado. Estado valid-with-warnings, verificación matched y contadores errorCount/warningCount en la CLI. Las colisiones de Preferred-Value incompatibles siguen siendo errores.
- Se añadieron regresiones para Preferred-Value de tipo variant (heploc -> alalc97), deprecated sin reemplazo, regiones privadas y colisiones incompatibles.

**Límite de confianza:** el test prueba igualdad con el pin del fixture; no autentica por firma la adquisición del snapshot ni convierte ese pin en trust anchor de producción. El host deberá obtener el snapshot por HTTPS con TLS validado y proteger su manifiesto mediante firma/configuración confiable. La validación no promueve detector de idioma, segmentadores específicos ni cobertura operativa de los 30 idiomas/870 direcciones.


## Orden de ejecución incorporado — 2026-12-01

La prioridad P0 es LNG-011, documentada en `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`. Próximo trabajo: LNG-011A (inventario de fuentes y brechas de los 30 idiomas); luego adquisición local LNG-011B, corpus/gold LNG-011C y auditoría G-DATA-30 LNG-011D. El estado no se promueve por catálogo o perfiles: inicio 0/30 paquetes completos y ningún corpus gold real incorporado. LNG-012/interpretación queda bloqueada hasta 30/30. Mantener esta prioridad al retomar una sesión, incluso si existen tareas lingüísticas parciales en el backlog.


## LNG-011A — reconocimiento inicial de fuentes, 2026-11-30

Se añade `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. El listado oficial de Universal Dependencies 2.19 muestra treebanks para los 30 códigos del objetivo. Esto acredita una ruta candidata para datos anotados de POS/morfología/sintaxis, no un paquete aprobado: cada repositorio debe superar revisión de su `LICENSE`, `README`, fuente textual, tamaño, género, splits, variante y derechos del contenido base. UD es una colección de licencias diferentes y algunas treebanks están limitadas a uso no comercial; la licencia de la anotación puede no cubrir el texto fuente.

Se documentan también CLDR 49 (locale/formatos; cobertura variable), OMW (wordnets; revisar componente y proyecto original), OPUS-100 (paralelo, inglés-céntrico/no balanceado) y Common Voice (voz/transcripción, licencia por dataset y condiciones de privacidad). Ningún recurso se ha descargado ni incorporado durante el reconocimiento inicial.

**Estado real:** 30/30 idiomas con al menos un treebank candidato UD 2.19; 0/30 paquetes propios completos; 0 recursos acreditados con derechos finales aprobados; corpus reales/gold del proyecto no incorporados. G-DATA-30 continúa bloqueada.

**Próximo paso obligatorio — LNG-011A.2:** auditar los repositorios/treebanks concretos y la licencia de sus datos fuente uno por uno, verificar volumen y splits, locales/variantes y cobertura. No iniciar LNG-011B con un recurso no aprobado. Fuentes y tabla por idioma en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`.


## 2026-11-30 — Consolidación maestra de documentación y corte de continuidad

Se crea `GUIA_MAESTRA_DOCUMENTACION.md` como punto único de entrada para futuras sesiones. La guía enlaza las fuentes de verdad, orden de lectura, inventario de módulos y pruebas, evidencia de CI, reglas de propiedad/concurrencia y el siguiente procedimiento operativo. Se actualiza `INSTRUCCIONES_IA.md` para exigir su lectura.

**Corte de adquisición reafirmado (sin promoción de estado):**
- Catálogo: 30/30 idiomas.
- Universal Dependencies 2.19: 30/30 con al menos un treebank candidato listado; cada repositorio, licencia y texto fuente aún requiere auditoría individual.
- Recursos con derechos definitivos aprobados para este proyecto: 0 acreditados.
- Paquetes locales completos aprobados: 0/30.
- Corpus reales con gold revisado e incorporados: 0 acreditados.
- G-DATA-30: BLOQUEADO. LNG-012/interpretación: BLOQUEADA hasta superar el gate.

**Trabajo de esta actualización:** documentación y referencias cruzadas. No se descargaron datasets, no se añadieron corpus, no se cambiaron módulos TypeScript, no se alteró el contrato compartido y no se ejecutaron pruebas de código en esta tanda. La guía no constituye evidencia de adquisición ni de calidad lingüística.

**Próximo paso obligatorio:** LNG-011A.2 — auditar individualmente cada treebank/dataset candidato: README, LICENSE, derechos del texto subyacente, versión, variante, tamaño, género/dominio, splits, etiquetas, restricciones de uso/redistribución y brechas por familia. Solo después de aprobar recursos se inicia LNG-011B.


## 2026-11-30 — Evidencia de CI posterior a la guía maestra

La ejecución [Cross-area contract integration #46545528804](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46545528804), disparada por el commit que añadió `GUIA_MAESTRA_DOCUMENTACION.md`, terminó en `failure` durante el paso de compilación secuencial de las áreas.

**Atribución comprobada por el log:**
- Área 1: `npm run typecheck` y `npm run build` completaron correctamente en ese snapshot.
- Área 2: falló el typecheck en `src/narrative-graph-envelope.ts(717,5)`, error TS2322: `readonly JsonValue[]` no es asignable al tipo mutable `JsonValue[]`.
- Área 3, suites unitarias e integración cruzada: no llegaron a ejecutarse en ese job después del fallo de compilación.

**Conclusión:** este resultado no señala un fallo de compilación de Área 1; el bloqueo visible corresponde a Área 2. Tampoco permite declarar la CI global aprobada ni certificar suites de Área 1, pues fueron omitidas. Las ejecuciones posteriores sobre nuevos commits de `main` deben verificarse antes de actualizar el estado global.


## Resultado LNG-011A.2 — revisión documental inicial de licencias, 2026-11-30

Se creó `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`, con candidatos por cada uno de los 30 códigos, referencias exactas a README/LICENSE de la release UD 2.19, licencias declaradas, límites de tamaño/género/variantes y bloqueos de procedencia. Los SHA son de metadata README/LICENSE, no de archivos de datos.

**Hallazgos principales:** se seleccionaron candidatos no-NC para la mayoría de los idiomas, pero quedan sin aprobación porque la licencia del treebank no prueba por sí sola que el texto original sea redistribuible. Spanish-AnCora tiene una discrepancia entre el campo CC BY 4.0 y la nota de que hereda GNU del corpus original. Urdu-UDTB es NC-SA 4.0; ALIF es BY-SA 4.0 pero el preview declara 5.000 ejemplos en train; Maḵẖzan declara 6,26M palabras y permite análisis/desarrollo, pero no redistribuir texto bruto. Bengalí (BRU), griego (GUD), turco (GB), tailandés (TDT) y tamil (MWTT) tienen candidatos con cobertura reducida. Norwegian Bokmål y Nynorsk deben seguir separados.

**Política pendiente que no se puede saltar:** comprobar si se autoriza data externa BY/SA como datos separados del runtime o si la restricción de proyecto propio/no terceros exige crear/encargar los corpora con derechos del proyecto. No integrar ningún dataset antes de esa decisión documentada y del permiso del texto fuente.

**Progreso honesto:** 30/30 idiomas con candidatos de datos anotados identificados; 0 recursos con permiso final acreditado para el proyecto; 0 archivos de corpus descargados; 0 checksums de datos; 0/30 paquetes completos. G-DATA-30 BLOQUEADA.

**Siguiente paso histórico de LNG-011A.3 (corte 2026-11-30; no es la tarea operativa actual):** derechos del texto fuente y compatibilidad de licencia. Este hito describe el antiguo flujo de revisión de fuentes. La prioridad vigente es crear contenido nuevo en los idiomas conforme a AUT-DATA-30 y docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md.


## 2026-11-30 — Regla de desarrollo propio PROPIO-01 y primera capa CLDR de referencia

**Decisión del propietario:** todo el software del Motor Literario es desarrollo propio. No integrar ni llamar programas, bibliotecas, frameworks, SDK, motores, parsers, segmentadores, OCR, modelos preentrenados, APIs o servicios de terceros. Cada componente funcional debe ser diseñado e implementado por nuestro equipo. La política operativa de Área 1 es `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`; la auditoría de manifiesto está en `docs/AUDITORIA_DESARROLLO_PROPIO_AREA_1.md` y permanece parcial.

**Infraestructura:** `1/package.json` declara cero dependencias de runtime y TypeScript `^5.9.3` como dependencia de desarrollo; Node.js `>=22.13.0` es el entorno. No añadir dependencias funcionales ni binarios.

**Adquisición de referencia CLDR 49:** se preparó snapshot con 30/30 archivos XML base, fallback root, licencia completa y SHA-256 por archivo en `data/reference/cldr/49/MANIFEST.json`; total 32 archivos / 18.905.899 bytes. Fuente fijada al commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`. El adquisidor/verificador `scripts/acquire-cldr-reference-data.mjs` es código propio y no instala ni ejecuta software externo. CLDR se clasifica únicamente como referencia/evaluación aislada, no runtime ni contenido de autoría propia.

**Estado no promovido:** CLDR 30/30 como referencia ≠ paquetes lingüísticos completos. Paquetes completos propios 0/30; corpus/gold propios 0; G-DATA-30 BLOQUEADA; LNG-012 BLOQUEADA.

**Próximo trabajo:** auditar dependencias/imports/procesos en Área 1 y construir el esquema y pipeline propio para crear/encargar corpus reales con derechos del proyecto, variaciones lingüísticas, anotación revisada, particiones, SHA-256 y validación offline.


## 2026-11-30 — Primera CI de CLDR 49: corrección de SHA-256 del fallback root

- **Workflow:** [Cross-area contract integration #46548109996](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548109996), commit `ecf7183ee44bda41f474186a84bab4288b687cc9`.
- **Build/typecheck:** las tres áreas aprobaron.
- **Área 1:** 864/866 pruebas aprobadas. Fallaron únicamente dos comprobaciones del mismo archivo `common/main/root.xml`: el digest SHA-256 del manifiesto no coincidía con el digest calculado por Node.js al verificar la copia local.
- **Detalle:** manifiesto inicial `7447cc014ecf1ce2629f061c62bce6aee3c0ff4de40c25e6669408d3fd971ace`; valor calculado de forma independiente por Node `7447cc014ec93a1425a2ab51e3d2b5cc48e6865c95350caa0fca36cbebcc93e6`. Los 30 archivos de locale base aprobaron tamaño, identidad XML, aviso SPDX y SHA-256.
- **Otras suites:** Área 2 666/666; integración cruzada 21/21 en el job. El resultado global fue `failure` por las dos pruebas del recurso root.
- **Corrección:** se sustituye únicamente el digest de `root.xml` en `data/reference/cldr/49/MANIFEST.json`; no se alteran los bytes del XML ni los 30 checksums de idioma. La suite se repite en el siguiente commit.


## 2026-11-30 — CI de corrección del snapshot CLDR 49: éxito

- **Workflow:** [Cross-area contract integration #46548448481](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548448481).
- **Commit evaluado:** `e8f273639fa345c7f543995ffe7717419f56d734` (manifiesto con el SHA-256 corregido de `root.xml`).
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Área 1:** **866/866** pruebas aprobadas. Incluye 30 XML locale con tamaño, identidad, SPDX y SHA-256; fallback root; LICENSE; imports built-in del script; ejecución CLI `--check` sin red.
- **Área 2:** **666/666** pruebas aprobadas.
- **Área 3:** **1085/1085** pruebas aprobadas.
- **Integración real 1→2→3:** **21/21** aprobadas.
- **Resultado:** workflow SUCCESS. La discrepancia del hash root registrada en la primera ejecución quedó corregida. Los 30 SHA-256 de locale no cambiaron.
- **Límite:** esta CI valida la adquisición/verificación de la subcapa CLDR de referencia. No transforma CLDR en recurso propio, no valida corpus gold ni paquetes lingüísticos completos, y no abre G-DATA-30 (continúa 0/30).


## 2026-11-30 — LNG-011B: validador propio y registro de 30 paquetes

Se implementa `src/language-data-package.ts` con API pública: valida manifiestos de paquetes funcionales propios, origen (autoría propia/encargo con cesión), derechos del proyecto, privacidad, familias, variantes BCP 47, scripts/dirección, revisión doble, umbrales de corpus y gold con adjudicación. La verificación de archivos consume flujos `Uint8Array`, limita bytes y fragmentos y compara SHA-256/longitud sin almacenar todo el recurso en memoria.

Se crean 30 fichas vacías bajo `data/own-language-packs/packages/{code}/manifest.json` y `registry.json`. Se añade `scripts/audit-own-language-packages.mjs`, que inspecciona los paquetes locales y clasifica su estado. El formato se documenta en `docs/OWN_LANGUAGE_DATA_PACKAGE_FORMAT.md`.

**Conteo no promovido:** 30/30 plantillas; recursos reales 0; paquetes READY_OFFLINE 0/30; G-DATA-30 BLOQUEADO. El snapshot CLDR de 30/30 archivos sigue siendo referencia externa aislada y no aumenta este conteo.

**Próximo trabajo:** cerrar la CI del validador/auditor; después poblar los paquetes con corpus/datos creados o encargados con derechos transferidos al proyecto, revisados por idioma y variante, con familias completas, gold y hashes.


## 2026-11-30 — CI de paquetes propios 30 idiomas: Área 1 validada

- **Workflow:** [Cross-area contract integration #46550627567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627567).
- **Commit evaluado:** `2d7b8d14cb870ffd7bd9619597f9f862db8394ff`.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobaron.
- **Área 1:** **886/886** pruebas, 0 fallos. Incluye el nuevo validador `language-data-package.ts`, las reglas de origen/titularidad/privacidad/revisión/gold, la integridad SHA-256 por streaming, las 30 plantillas, las variantes contra el catálogo y el auditor local. La prueba `el auditor no confunde las plantillas vacías con datos adquiridos y bloquea G-DATA-30` pasó (caso 726 del runner).
- **Auditor:** la suite prueba que las 30 plantillas vacías se clasifican como PENDING; READY_OFFLINE 0/30; G-DATA-30 permanece BLOQUEADA. Ninguna plantilla cuenta como dato real.
- **Área 2:** **688/689** pruebas; falló una prueba de la política de imports estáticos. El log sitúa el problema en `2/tests/own-development-policy.test.mjs:44`: el escáner extrajo el texto `], key:` de `2/src/verbal-ellipsis-candidates.ts` y lo interpretó como si fuera un módulo externo. No se atribuye ese fallo a Área 1 ni se modifica la carpeta 2 desde aquí.
- **Área 3:** **1115/1115** pruebas, 0 fallos.
- **Integración real 1→2→3:** **21/21** pruebas, 0 fallos.
- **Resultado global:** workflow `failure` únicamente por el test de Área 2; las suites de Área 1/3 y la integración cruzada pasaron.
- **Conclusión de Área 1:** el esquema, sus controles y el auditor local quedan validados por CI en este snapshot. **No** significa que se hayan adquirido recursos lingüísticos reales: recursos propios dentro de los paquetes **0**, paquetes READY_OFFLINE **0/30**, G-DATA-30 **BLOQUEADA**.
- **Próximo trabajo:** mantener la propiedad de esta carpeta y comenzar a incorporar corpus/recursos originales o encargados con derechos del proyecto, por idioma y variante, hasta cumplir familias, revisión doble, gold y hashes. No iniciar LNG-012.


## 2026-11-30 — LNG-011B.2: pipeline local de entrada de recursos propios

**Implementación:** se añade `scripts/stage-own-language-resource.mjs` y el comando `stage:own-data`. La herramienta copia un archivo local regular, preserva sus bytes originales, calcula SHA-256 incremental, comprueba límites, derechos/procedencia, idioma/variante, escritura, dirección, privacidad y estado de revisión; utiliza lock por paquete y evita sobrescrituras/IDs duplicados. La actualización del manifiesto es atómica y aumenta la versión patch.

**Pruebas añadidas:** `tests/stage-own-language-resource.test.mjs`, con casos para bytes multiescritura exactos, digest independiente, estado pending, origen externo rechazado, contadores de corpus insuficientes, duplicados, lock y gold sin adjudicación.

**Alcance no acreditado:** el pipeline no genera ni descarga datos. En este cambio no se incorporan corpus con contenido; las 30 plantillas siguen sin recursos. Paquetes READY_OFFLINE 0/30; G-DATA-30 BLOQUEADO; LNG-012 no iniciada como fase de producto. La aprobación de derechos, la veracidad de los contadores y la revisión lingüística siguen siendo humanas.

**Validación:** los tests se añaden a la suite `node --test tests/*.test.mjs`; el resultado de CI del commit se debe registrar una vez que termine el workflow de integración. No declarar éxito de pruebas antes de consultar el run correspondiente.

**Siguiente paso de aprobación de corpus (requisito separado, no tarea que suspenda la producción):** cuando existan documentos humanos auténticos o encargados, incorporar sus expedientes de derechos y ejecutar `audit:own-data`. En paralelo y como tarea inmediata de cada sesión, AUT-DATA-30 ordena seguir creando contenido original en los 30 idiomas y 97 variantes. No esperar corpus humano para redactar los borradores propios.


## 2026-11-30 — LNG-011B.3: entrada verificable por documento y variantes

Se implementa el formato JSONL 1.0.0 para corpus literarios, diálogo y gold: originalidad, monolingüismo, fuente/proveedor, titular separado, derechos y privacidad aprobados, script presente en el texto, dirección coherente, tres particiones sin cruce de fuentes, mínimos por variante, detección de duplicados y revisión gold por documento. La API añade una salida serializable `documents[]` con hash/tamaño del texto UTF-8 preservado, evidencia de derechos/privacidad, gold y snapshot. El staging conserva los bytes completos del archivo JSONL y fija SHA-256 del recurso.

El catálogo 1.2.0 añade las etiquetas explícitas de Bokmål y Nynorsk al paquete noruego, y actualiza su manifiesto para exigir cobertura independiente. Se añaden pruebas para los 30 idiomas por escritura declarada y para chino simplificado/tradicional, las tres lenguas RTL Arab, y las dos formas noruegas.

**Límite:** los hashes por documento cubren el texto literal dentro del JSONL; no certifican un archivo externo PDF/DOCX ni una extracción OCR. La salida metadata gold no reemplaza un DTO por fenómeno/span para métricas de interpretación. Se documenta la correspondencia y brechas en `docs/AREA1_AREA3_JSONL_EVIDENCE_BRIDGE.md`.

**Sin promoción:** no se suministraron corpus reales ni contratos de autor en esta tanda; fixtures sintéticos solo validan lógica; READY_OFFLINE 0/30, G-DATA-30 BLOQUEADO, LNG-012 bloqueado.
**Validación:** pendiente del workflow de CI del commit final. No declarar verde hasta confirmar build, tests e integración del snapshot.


## 2026-11-30 — LNG-011B.4: entrada incremental por variantes

El staging de corpus JSONL ahora requiere `--variant-tags` para indicar una o varias variantes objetivo cubiertas por el archivo. La herramienta comprueba que esos tags pertenezcan al manifiesto y que el JSONL cubra de manera íntegra cada uno; el resto de las variantes del paquete puede recibirse en lotes posteriores y queda visible como brecha. Se evita así exigir un único JSONL que mezcle todas las regiones/variedades de un idioma y se evita promover una variante ausente por declaración.

Se añadieron pruebas de dos lotes en un mismo paquete (`es` y `es-MX`), rechazo de `es-AR` no objetivo y rechazo de `--variant-tags` omitido. La documentación del intake, el contrato JSONL y el formato de paquete reflejan el nuevo flujo.

**Estado de adquisición sin promoción:** no se incorporaron corpus reales en esta tanda. Recursos READY_OFFLINE 0/30; 97 etiquetas objetivo; 0/97 variantes con evidencia aceptada; G-DATA-30 BLOQUEADA; interpretación LNG-012 BLOQUEADA.
**Validación:** pendiente de la CI del commit final. Los fixtures sintéticos no cuentan como adquisición.


## Reconciliación de alcance 97 aplicada en Área 3

La discrepancia entre el snapshot 93 y los 97 tags del catálogo propietario fue corregida en Área 3. La nota histórica es `docs/PROPUESTA_RECONCILIACION_VARIANTES_AREA3_97.md`. El catálogo consumidor reconoce `nb`/`nb-NO` y `nn`/`nn-NO` como variantes independientes del grupo `no`. No queda pendiente el ajuste de scope; permanece pendiente la adquisición de datos para esas y todas las demás variantes.


## 2026-11-30 — LNG-011B.5: auditoría granular de cobertura

El auditor `scripts/audit-own-language-packages.mjs` se amplía a esquema de salida 1.1.0. Ahora calcula el alcance de los 30 manifiestos, cobertura por tag de las 14 familias, listas de familias cubiertas/faltantes, pares familia × variante faltantes, y recursos con revisión pendiente/rechazada. El resumen global muestra pares requeridos, cubiertos y faltantes y permite comprobar la identidad aritmética de cobertura.

Se amplía `tests/own-language-package-registry.test.mjs` para verificar el alcance 97, la suma 1358, la correspondencia del informe con los manifiestos y la integridad de las listas. Los tests dejan de exigir que los paquetes permanezcan vacíos, de modo que sigan siendo válidos cuando se incorporen documentos auténticos.

**Estado de datos al momento de este cambio:** sigue siendo 0/30 paquetes READY_OFFLINE; las plantillas permanecen vacías; 0/97 variantes y 0/1358 pares aceptados. El código de auditoría no crea datos. G-DATA-30 y LNG-012 continúan bloqueadas.

**Validación:** pendiente de CI del commit que contiene el nuevo informe y pruebas.


## Validación CI confirmada — LNG-011B.4

El commit `054c9a4b8dc5e980f045a45e6a1cf9e711306b28` pasó el workflow #46562278838: build/typecheck de las tres áreas, Área 1 923/923, Área 2 741/741, Área 3 1135/1135 e integración 21/21; todos con 0 fallos y 0 omitidos. Esto valida el flujo de recepción incremental por variante, no la adquisición de corpus reales. El estado sigue 0/97 variantes y 0/30 paquetes completos.


## Auditoría 1.1.0 — separación de declaración, integridad y aprobación

El reporte distingue pares familia × variante declarados en manifiesto, pares con bytes/SHA-256 verificados y pares cuyos recursos están aprobados. Un manifiesto puede declarar una familia sin que su archivo sea íntegro; un archivo íntegro puede tener revisión pendiente. Las listas `missingFamilyVariantPairs`, `unverifiedFamilyVariantPairs` y `unapprovedFamilyVariantPairs` evitan confundir estas situaciones. La puerta G-DATA-30 sigue basándose en `READY_OFFLINE` y aceptación global, no en el simple recuento declarado.


## Validación de auditoría 1.1.0 — 2026-12-01

El auditor granular de paquetes se encuentra en `scripts/audit-own-language-packages.mjs` y emite el esquema 1.1.0. El reporte distingue los pares declarados, los pares con archivos SHA-256/byteLength verificados y los pares con recursos aprobados. Produce tres listas: `missingFamilyVariantPairs`, `unverifiedFamilyVariantPairs` y `unapprovedFamilyVariantPairs`. El detalle por variante enumera las 14 familias por cada tag de los manifiestos.

**CI aprobada:** commit `240bf791acc2233f651f5bb2d9f7961e507d7a87`, run [#46563430660](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46563430660): build/typecheck 1/2/3 exitosos; Área 1 923/923, Área 2 755/755, Área 3 1143/1143 e integración 21/21; 0 fallos y 0 omitidos.

**Adquisición real sin promoción:** el registro sigue con 30 paquetes y 97 variantes objetivo; ninguna plantilla recibió recursos auténticos nuevos en esta tanda. Estado actual: 0/30 READY_OFFLINE, 0/97 variantes con evidencia aceptada, 0/1358 pares family×variant aprobados. G-DATA-30 y LNG-012 continúan bloqueadas.

## 2026-11-30 — LNG-011B.6: adquisición real de 29 locales regionales CLDR 49

**Adquisición incorporada en GitHub `main`:** se añadieron 29 XML originales desde el commit inmutable CLDR `96e54b273d2da4ec6fbad350ba19ff23fa24a588`, con 6.140.835 bytes totales y 18 grupos de idioma cubiertos. Archivos en `data/reference/cldr/49/common/main/`; detalle por tag, longitud y SHA-256 en `data/reference/cldr/49/VARIANT_MANIFEST.json`.

**Capa de verificación:** nuevo `scripts/verify-cldr-variant-reference-data.mjs`, comando `npm --prefix 1 run verify:cldr-variant-reference` y prueba `tests/cldr-variant-reference-data.test.mjs`. Se verifica ruta segura, archivo regular, byteLength, SHA-256, aviso SPDX Unicode-3.0 e identidad XML de idioma/script/región. Añadido a `package.json`.

**Auditoría honesta del objetivo 97:** el árbol fuente contiene 59 XML con contenido (30 base + 29 regionales), 34 XML de identidad solamente y 4 tags sin archivo directo. No se contabilizan los 34 stubs ni se inventan archivos para los 4 alias pendientes. Los 29 XML regionales son datos externos de referencia, con niveles de detalle desiguales y herencia de locale; no son léxicos, corpus, gramáticas ni gold.

**Estado funcional sin promoción:** CLDR base 30/30; locales regionales de referencia adicionales 29; paquetes funcionales propios READY_OFFLINE 0/30; variantes con recursos propios aprobados 0/97; pares family×variant aprobados 0/1358; G-DATA-30 BLOQUEADA; LNG-012 BLOQUEADA.

**Validación:** se añadió test de manifiesto y ejecución integrada del nuevo verificador, pero typecheck/build/suite/CI de este cambio todavía no se consideran aprobados hasta comprobar el workflow del commit que contiene la ampliación.

## 2026-11-30 — LNG-011B.7: adquisición de 7 recursos suplementarios CLDR

Se incorporaron 7 XML de `common/supplemental/` desde CLDR 49 commit `96e54b273d2da4ec6fbad350ba19ff23fa24a588`: `likelySubtags.xml`, `supplementalMetadata.xml`, `dayPeriods.xml`, `grammaticalFeatures.xml`, `numberingSystems.xml`, `ordinals.xml` y `plurals.xml`. Total: 1.244.989 bytes. Manifiesto: `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`.

Se añadió `scripts/verify-cldr-supplemental-reference-data.mjs`, prueba `tests/cldr-supplemental-reference-data.test.mjs` y comando `npm --prefix 1 run verify:cldr-supplemental-reference`. La verificación valida hash, bytes, estructura de raíz y licencia global Unicode-3.0 preservada; no exige SPDX inline cuando el archivo fuente no lo incluye.

**Estado de CI:** la prueba está incorporada; ejecución y resultado del workflow actualizado aún pendientes de confirmar.

**Alcance sin promoción:** ahora hay 30 XML base, 29 XML regionales y 7 XML suplementarios CLDR en referencia externa. No son recursos propios ni corpora gold. Paquetes propios READY_OFFLINE 0/30; variantes propias aceptadas 0/97; pares aprobados 0/1358; G-DATA-30 y LNG-012 BLOQUEADAS.

## 2026-11-30 — LNG-011B.8: auditoría automatizada de alias y herencia CLDR

Se documentó la resolución de los cuatro nombres directos ausentes:
- zh-CN → likely zh_Hans_CN; XML de identidad → hereda contenido de zh.
- zh-TW → likely zh_Hant_TW; XML de identidad → hereda contenido de zh-Hant.
- zh-HK → likely zh_Hant_HK; archivo zh_Hant_HK.xml con contenido adquirido.
- no-NO → likely no_Latn_NO; no hay no_NO.xml; conserva no.xml como locale de contenido y no se colapsa en nb/nn.

Se incorporó el auditor `scripts/audit-cldr-locale-aliases.mjs`, el comando `npm --prefix 1 run audit:cldr-locale-aliases` y el test `tests/cldr-locale-aliases.test.mjs`. El test verifica reglas likely-subtags, aliases Bokmål/Nynorsk, ausencia de los cuatro nombres directos y payload heredado vs. propio.

**Validación:** TypeScript/build del workflow previo ya había terminado correctamente, pero la suite de Área 1 para el commit que contiene las últimas pruebas aún está en ejecución; no se marca como aprobada hasta verificar el resultado final.

**Estado funcional:** referencia CLDR ampliada, pero paquetes propios 0/30, variantes propias aprobadas 0/97, pares aprobados 0/1358; G-DATA-30 y LNG-012 BLOQUEADAS.

## 2026-11-30 — evidencia adicional de herencia CLDR

Se conservaron cinco XML CLDR solo de identidad para sostener la auditoría de herencia: zh_Hans, zh_Hans_CN, zh_Hant_TW, nb_NO y nn_NO. Manifiesto `data/reference/cldr/49/IDENTITY_ONLY_MANIFEST.json`, 2.342 bytes. Estos archivos están expresamente excluidos de los 29 regionales con contenido y no se cuentan como datos regionales adquiridos.

La regresión `tests/cldr-locale-aliases.test.mjs` ahora verifica SHA-256/byteLength, SPDX y que no exista payload después del nodo identity. La suite completa del workflow que incluye esta corrección aún está pendiente; no declarar aprobado hasta revisar CI.

Los paquetes funcionales propios permanecen 0/30 READY_OFFLINE, 0/97 variantes aprobadas y 0/1358 pares aprobados.

## 2026-11-30 — LNG-011B.9: snapshot suplementario CLDR ampliado a 20 XML

El conjunto de referencia suplementario pasó de la selección inicial de 7 archivos al total de **20 XML** de `common/supplemental/` del commit inmutable CLDR 49. Nuevos recursos: attributeValueValidity, characters, coverageLevels, genderList, languageGroup, languageInfo, metaZones, pluralRanges, rgScope, subdivisions, supplementalData, units y windowsZones.

**Volumen actualizado:** 2.231.696 bytes. El manifiesto `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json` contiene 20 entradas, byteLength y SHA-256. Se ajustaron `scripts/verify-cldr-supplemental-reference-data.mjs` y `tests/cldr-supplemental-reference-data.test.mjs` para verificar 20/20 XML; el aviso Unicode-3.0 global sigue preservado.

**CI:** ejecución de la suite actualizada pendiente de confirmar. Una ejecución anterior había detectado dos defectos en la validación regional/suplementaria, corregidos en commits posteriores; no declarar el conjunto validado hasta revisar la nueva CI.

**Sin promoción funcional:** referencia CLDR base 30/30 + 29 regionales content-bearing + 20 XML suplementarios; 5 XML identity-only se mantienen en manifiesto separado. Paquetes propios 0/30 READY_OFFLINE, variantes propias aprobadas 0/97, pares aprobados 0/1358; G-DATA-30 y LNG-012 permanecen bloqueadas.

## 2026-11-30 — LNG-011B.10: adquisición de UCD 18.0.0 como referencia técnica

Se incorporó una selección curada de 28 archivos de Unicode Character Database 18.0.0 desde `unicode-org/unicodetools`, commit inmutable `013a5971c6dd7b2129a4048a58a0db38d289f2dd`. Total: **10.214.045 bytes** de datos originales. El manifiesto `data/reference/ucd/18.0.0/MANIFEST.json` registra SHA-256, Git blob SHA, tamaño, ruta fuente y familia para cada archivo.

La selección cubre scripts/extensions, propiedades de caracteres, width, propiedades índicas, line break, normalización/casing, shaping árabe, bidi, grapheme/word/sentence break y Emoji. Se preservó la licencia Unicode License V3 original en `data/reference/ucd/18.0.0/LICENSE`.

Se añadió el verificador `scripts/verify-ucd-reference-data.mjs`, el comando `npm --prefix 1 run verify:ucd-reference` y la prueba `tests/ucd-reference-data.test.mjs`. La documentación detallada es `docs/UCD18_REFERENCIA_ADQUIRIDA.md`.

**Validación:** el workflow de CI del commit que incorpora esta prueba debe confirmarse antes de marcar el verificador aprobado. Typecheck/build y test suite de área 1 se informarán por separado.

**Límite:** UCD es referencia externa de propiedades Unicode, no diccionario, corpus ni gramática, y no identifica por sí sola idiomas naturales. La selección no es UCD completa; omite Unihan, BidiTest, charts PDF y software.

**Sin promoción funcional:** paquetes propios 0/30; variantes propias aprobadas 0/97; pares familia×variante aprobados 0/1358; G-DATA-30 y LNG-012 continúan bloqueadas.

## 2026-11-30 — Auditoría de adquisición propia y regla estricta de originalidad

- **Mandato histórico confirmado al 2026-11-30; alcance general supersedido el 2026-12-06:** en ese corte se prohibió incorporar contenido de terceros incluso para evaluación. Esa prohibición ya no rige como política general: PROJECT_PERMISSIONS.md autoriza el uso de corpus externos admitidos para desarrollo en las áreas 1/2/3, sujeto a derechos y términos de cada fuente/release. Este registro conserva el snapshot de que, en aquel corte, los inventarios externos se trataban únicamente como antecedentes. La exigencia de materiales originales propios sigue aplicando solo a los intake DATA-10/DATA-11 y no excluye el uso externo autorizado en otros flujos.
- **Verificación del snapshot:** los 30 paquetes propios permanecen como manifiestos sin recursos; no se encontraron archivos originales listos para staging. La cobertura objetivo es 97 variantes × 14 familias = 1.358 pares; adquisición aprobada: 0/30.
- **Hallazgo de repositorio:** hay 125 archivos de referencia de terceros almacenados fuera de los paquetes propios (91 CLDR, 31 UCD, 3 IANA). No cuentan como adquisición; permanecen aislados de los paquetes funcionales, pero impiden afirmar que el repositorio completo esté libre de contenido de terceros. Se registran para una limpieza coordinada posterior sin romper los verificadores/tests que dependen de ellos.
- **No se fabricaron corpus, derechos, fuentes ni revisiones.** No se incorporó ningún dato este turno porque no había archivos originales con procedencia y derechos verificables.
- **Siguiente acción efectiva:** recibir materiales originales creados por el equipo o encargados con cesión al proyecto, junto con referencias reales de autoría, titularidad, privacidad y revisión. Usar el flujo `stage:own-data`; no sustituir esta entrada por CLDR/UD/UCD/IANA ni por fixtures sintéticos.
- **Validación:** no se ejecutaron typecheck/build/tests en esta actualización documental; no hubo cambios de código ni se afirma una validación de software.

## 2026-11-30 — ampliación UCD 18.0: prueba de conformidad de salto de línea

Se añadió `auxiliary/LineBreakTest.txt` al snapshot UCD 18.0.0. La selección pasa de 28 a **29 archivos** y de 10.214.045 a **13.392.795 bytes**. El manifiesto y verificador ahora esperan 29 archivos. La prueba de conformidad LineBreak se incluye junto con GraphemeBreak, WordBreak y SentenceBreak.

**Pendiente explícito:** `BidiTest.txt` no se pudo transferir completo por el conector (7,9 MB); permanece excluido. Sí se mantienen `BidiBrackets`, `BidiMirroring`, `ArabicShaping` y `DerivedBidiClass`.

**Validación:** ejecución CI de la versión UCD 29 archivos pendiente. Paquetes propios 0/30; G-DATA-30 bloqueada.

## 2026-11-30 — Primera entrega de datos propios: 30 semillas léxicas

- Estado: **30/30 idiomas con un recurso léxico original inicial registrado**; 480 entradas originales (16 por idioma).
- Cobertura: 30/97 variantes objetivo y 30/1.358 pares familia × variante declarados; únicamente familia `lexicon`.
- Integridad: cada manifiesto declara byteLength y SHA-256 calculados sobre su JSONL UTF-8. Verificación interna de formato/filas ejecutada antes de publicar; auditor local pendiente.
- Revisión humana: 0 recursos aprobados; 30 recursos pendientes de revisión lingüística independiente. Ningún paquete está READY_OFFLINE.
- G-DATA-30: **BLOQUEADA**. Siguen pendientes las otras 13 familias por variante, las variantes regionales, el corpus auténtico, gold revisado y la auditoría local.
- Originalidad: material redactado para el proyecto en esta sesión; no se incorporó contenido de terceros.

## 2026-11-30 — Verificación remota de integridad de la semilla léxica

- Se recuperaron desde `main` los 30 recursos y sus manifiestos.
- Resultado: 30/30 SHA-256 coincidentes; 30/30 byteLength coincidentes; 16 registros JSON válidos por idioma; 480 registros en total.
- Esta comprobación se hizo sobre bytes UTF-8 reconstruidos del contenido remoto. No equivale a ejecutar `audit:own-data` en el runtime Node del proyecto.
- La revisión lingüística sigue pendiente en los 30 recursos; no se promueve ningún paquete a READY_OFFLINE.

## 2026-11-30 — Segunda expansión léxica original para los 30 idiomas (LNG-011B.6)

- **Contenido incorporado:** 32 conceptos nuevos por idioma, 960 registros adicionales. Acumulado léxico: 48 entradas por idioma, 1.440 registros en 30 idiomas.
- **Archivos:** `resources/own-expanded-lexicon-0.2.0.jsonl` añadido en cada uno de los 30 paquetes; cada manifiesto actualizado a `0.0.2`, conservando el recurso `0.1.0`.
- **Cobertura:** 30/97 variantes base y una sola familia cubierta (`lexicon)); no contar las 32 entradas como 32 familias ni como variantes.
- **Integridad previa a publicación:** SHA-256 y byteLength recalculados; 32 líneas JSON por archivo, controlado para los 30 idiomas.
- **Revisión:** 30/30 nuevos recursos pendientes de revisión competente. No hay paquete READY_OFFLINE; G-DATA-30 sigue BLOQUEADA.
- **No incorporado:** corpus de terceros, paquetes de idiomas descargados, diccionarios o modelos externos.
- **Pendiente:** verificación remota completa y auditor local `npm --prefix 1 run audit:own-data`.

## Verificación remota — LNG-011B.6

- Recuperación desde `main`: 30/30 recursos JSONL de expansión disponibles.
- Integridad recalculada: SHA-256 30/30 coincidente y byteLength 30/30 coincidente.
- Estructura: 32 filas JSON por idioma, 960 registros nuevos.
- Total léxico acumulado: 48 registros por idioma, 1.440 en conjunto.
- Revisión humana/lingüística: sigue pendiente. No se marcan paquetes como READY_OFFLINE.
- CI/status: la consulta al commit no devolvió status checks; no se afirma CI exitosa.
- Auditor local `audit:own-data`: pendiente de ejecución en Node.

## 2026-11-30 — Primera adquisición propia de muestras ortográficas/Unicode (LNG-011B.7)

- **Contenido:** 6 muestras por idioma (180 registros) para la familia `orthography-unicode`, con secuencias distintivas, marcas/composición, puntuación, cifras y mezcla de escritura.
- **Archivos:** `resources/own-orthography-unicode-0.1.0.jsonl` añadidos a los 30 paquetes; manifiestos actualizados a `0.0.3`, conservando ambos recursos léxicos.
- **Cobertura declarada:** 60 de 1.358 pares familia × variante (lexicon + orthography-unicode para el tag base de cada idioma). Sigue pendiente 12/14 familias por variante y 67 tags regionales/variantes no base.
- **Integridad previa:** 6 filas por idioma, codePoints[] recalculado por punto de código y SHA-256/byteLength calculados sobre UTF-8.
- **Revisión:** todos los recursos siguen pending; no hay paquetes READY_OFFLINE. G-DATA-30 continúa bloqueada.
- **Pendiente:** verificación remota de los 30 nuevos archivos y ejecución del auditor local.

## Verificación remota de LNG-011B.7

- Archivos de escritura/Unicode recuperados desde `main`: 30/30.
- Muestras estructuradas: 6 por archivo; 180 registros totales.
- SHA-256: 30/30 coincidente; byteLength: 30/30 coincidente.
- Status checks de GitHub para el commit de datos: ninguno reportado por la consulta; no se atribuye CI exitosa.
- Auditor local `audit:own-data` pendiente; revisión lingüística pendiente en los 30 paquetes.


## 2026-12-01 — expansión léxica propia asistida por IA v0.3.0

Se incorporó un tercer lote léxico de 32 conceptos por cada uno de los 30 idiomas base: 960 filas nuevas en 30 JSONL, con manifiestos en versión 0.0.4. Los recursos quedan etiquetados como borrador asistido por IA y todos siguen en revisión pendiente. No se presentan como corpus humano, gold ni datos aprobados.

Verificación remota posterior a la publicación: 30/30 archivos recuperados; 32 filas JSONL parseables por archivo; 960 filas totales; 30/30 SHA-256 y byteLength coinciden con los manifiestos. Resultado limitado a integridad de los bytes y esquema superficial del lote; no es validación lingüística.

Acumulado de los tres paquetes léxicos: 80 borradores por idioma base / 2.400 filas totales. Más las 180 muestras previas de ortografía/Unicode. Cobertura sigue en 2/14 familias y 30/97 variantes (60/1.358 pares declarados); 0/30 READY_OFFLINE; G-DATA-30 continúa bloqueada. No se ejecutaron auditoría oficial local, typecheck, build ni suite completa en esta sesión. El detalle, lista de idiomas, commits y límites está en `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32_V03.md`.

## Corrección posterior a CI — resguardo del lote v0.3.0 (2026-12-01)

El tercer lote elevó temporalmente a 80 el recuento de filas por idioma; la prueba de Área 2 fija 48 y dos recursos, y el workflow `46574829593` detectó `80 !== 48`. Para no modificar `2/`, los 30 JSONL se trasladaron a `packages/{code}/drafts/`, se quitaron de `manifest.resources` y se restauraron los manifiestos a `0.0.3`. No se perdió contenido.

Commits de resguardo: `d8e34218819e8e8955d7c013d62715cb6baeb3ef`, `c1c25daf15aca9b7b76b9381a6fe7c86c9c26f29`, `6ecba0131a7218ece3758deca456cc184b3080f9`, `0ada939991e7c11a7de9cf670978fde87adccfb8` y `6b7932b7536a25ce5367cb11b5b05b1a4fbbeaca`.

Los 30 borradores se verificaron después del movimiento: 32 filas JSONL cada uno, metadatos y etiquetas correctos, byteLength y SHA-256 coincidentes. Se añadieron índice, verificador ejecutable y test dedicado. Los borradores no están en runtime.

CI para HEAD `f3d440fff9abd15c244fd52c967abf93bf5004c0`: typecheck/build correcto, Área 2 818/818, integración 21/21; Área 1 931/934 (3 fallos CLDR/UCD) y Área 3 1.156/1.157 (fallo `zh-Hans`). No se tocaron esas áreas.

Estado: paquetes activos = 1.440 filas léxicas en 60 recursos y 180 muestras Unicode; borrador adicional = 960 filas. Todas las filas siguen pendientes de revisión humana; no son corpus ni gold. G-DATA-30 sigue bloqueada; 0/30 READY_OFFLINE.




## Corrección definitiva de integridad y compatibilidad — 2026-12-01

Las huellas SHA-256 del índice preliminar se habían calculado sobre una representación textual intermedia y no coinciden con los bytes exactos leídos por Node; la prueba de CI detectó el error. Se reemplazan por identificadores `gitBlobSha1` obtenidos del árbol de GitHub. El test recalcula el hash del objeto Git desde los bytes (`blob {length}\0` + contenido) y calcula además SHA-256 directamente con `node:crypto`. Esta referencia binaria sustituye a los hashes preliminares.

El borrador sigue separado en `packages/{code}/drafts/`; los manifiestos siguen en `0.0.3`, con 48 filas léxicas activas por idioma. No activar hasta resolver el contrato 48/2 de Área 2 y obtener revisión humana.

Verificador: `npm run verify:lexicon-drafts`; índice exacto: `data/own-language-packs/drafts/lexicon-v0.3.0/registry.json`.


## 2026-12-01 — lote propio de puntuación y tipografía v0.1.0

Se prepararon 180 muestras originales (6 × 30 idiomas base) para la familia candidata `punctuation-typography`: cierre de enunciado, pregunta, cita, diálogo, cifra/fecha y puntos suspensivos. Se conservan como borrador no registrado en `data/own-language-packs/drafts/punctuation-typography-v0.1.0/`. No se modificaron los 30 manifiestos ni los contratos de otras áreas.

La revisión nativa y la confirmación formal de derechos siguen pendientes. El lote no es corpus humano, gold ni norma tipográfica; solo cubre tags base. Verificación técnica: `npm --prefix 1 run verify:punctuation-drafts`. La suite nueva incluye prueba positiva y alteración negativa de bytes. No se afirma calidad lingüística aprobada por pasar el verificador. G-DATA-30 sigue BLOQUEADA; 0/30 READY_OFFLINE; sin efecto en cobertura declarada o aprobada.


## Evidencia CI — muestras tipográficas v0.1.0 (2026-12-01)

Commit de datos probado: \`d72fd65bd40637e3573d917f25a077d64a373fdd\`.

- Typecheck y build de las áreas 1, 2 y 3: **correctos**.
- Área 1: **934/937** pruebas. Las dos pruebas nuevas del lote pasaron (180 filas/30 idiomas y rechazo de alteración de bytes). Los tres fallos restantes corresponden a referencias CLDR/UCD: hashes suplementarios, conteo UCD 29 frente a 28 y digest de \`auxiliary/LineBreakTest.txt\`.
- Área 2: **798/800**. Dos módulos de prueba existentes fallaron al parsearse por sintaxis en \`2/tests/entity-mentions.test.mjs\` y \`2/tests/reviewed-descriptive-references.test.mjs\`. Área 1 no modificó esa carpeta.
- Área 3: **1180/1180**. Integración real entre áreas: **21/21**.
- El workflow global terminó en **FAILURE**; no se declara CI global verde.

El lote permanece como borrador fuera de \`manifest.resources\`, con revisión nativa y confirmación formal de derechos pendientes. No es corpus empírico ni gold, solo cubre tags base y no añade cobertura aprobada. G-DATA-30 sigue BLOQUEADA; 0/30 paquetes READY_OFFLINE.


## 2026-12-01 — LNG-011B.13: validación del léxico propio

Se añadió validación JSONL tipada para la familia lexicon e integración con stage:own-data y audit:own-data. Se comprueban un mínimo estructural de 16 entradas por variante, campos requeridos, IDs/conceptos únicos dentro y entre recursos, procedencia declarada y aprobación por fila respaldada por dos revisores, evidencia y fecha. La validación no juzga corrección lingüística.

No se incorporaron ni modificaron datos/manifiestos. Los 48 registros léxicos existentes por idioma siguen pendientes de revisión nativa; no son corpus humano ni gold. Se añadieron pruebas unitarias y de staging; CI debe confirmar typecheck, build y ejecución real. G-DATA-30 sigue bloqueada y 0/30 READY_OFFLINE.


## 2026-12-01 — LNG-011B.14: validación técnica de ortografía y Unicode

Se añadió el contrato JSONL orthography-unicode para los seis tipos de muestra por variante. El validador compara cada punto de código Unicode con el texto literal, detecta sustitutos aislados, rechaza categorías/IDs duplicados y bloquea recursos aprobados con muestras pendientes. Se integró en staging y auditoría offline, y se añadieron pruebas unitarias, de staging y de los 30 paquetes reales.

No se generó contenido nuevo ni se alteraron manifiestos. Los 180 ejemplos actuales siguen pendientes de revisión nativa y no acreditan corrección lingüística. La ejecución de CI para este cambio está pendiente de confirmación. G-DATA-30 sigue bloqueada.


## CI de adquisición: verificación real en 30 paquetes — 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582265331 (commit probado a42d1e72a5b4da05d6563484c104e3a3e8e5a35e).

- Type-check y build de las tres áreas: **correctos**.
- Área 1: **968/971** pruebas. Las pruebas nuevas del léxico y ortografía Unicode, las validaciones de staging y las dos comprobaciones de recursos reales en los 30 idiomas pasaron. Se verificaron 60 JSONL léxicos / 1.440 filas y 30 JSONL Unicode / 180 muestras; bytes, SHA-256, UTF-8, estructura, codepoints y unicidad.
- Área 2: **855/855**.
- Área 3: **1185/1190**; permanecen cinco fallos en pruebas del contrato de idiomas/variantes (595, 600, 601, 602, 617), fuera de esta modificación de Área 1.
- Integración entre áreas: **21/21**.
- El workflow general queda **FAILURE**, no verde. Los tres fallos restantes de Área 1 son previos y están en verificación de referencias CLDR/UCD: prueba 320 (hashes de XML suplementarios CLDR), y 941/943 (manifiesto y verificación de archivos UCD). No se alteraron ni corrigieron esos recursos externos.

Las nuevas pruebas no aprobaron los datos: el resultado solo demuestra integridad estructural y de bytes. Los 1.440 registros léxicos y 180 muestras Unicode siguen siendo contenido original asistido por IA con revisión nativa pendiente. G-DATA-30 permanece BLOQUEADA; 0/30 READY_OFFLINE.


## 2026-12-01 — LNG-011B.15: validador de puntuación y tipografía

Se añadió contrato tipado para punctuation-typography e integración del staging/auditoría. El validador comprueba seis categorías por variante, texto y puntos de código Unicode, scripts y dirección, unicidad, autoría propia y estados independientes de revisión lingüística/derechos. Añadidas pruebas unitarias, prueba del borrador real de 180 muestras en 30 idiomas y pruebas de staging.

El borrador permanece fuera de manifiestos: 180 muestras, 30 idiomas, 6 por idioma, 0 aprobadas; rights review pendiente en todas. No cambia el cómputo de cobertura: se mantienen 60 pares declarados/íntegros y 0 aprobados. No se incorporó ningún dato externo.


## CI de punctuation-typography — verificación 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583043969 (commit probado 3def0d3bc3aaea34d73e4af4e41b4f14c545b6ae).

Type-check y build de las tres áreas: correctos. La nueva suite de puntuación validó las 180 muestras originales de los 30 idiomas (seis tipos por idioma, SHA-256, revisión lingüística pendiente y derechos pendientes). También pasaron los tests de validación JSONL y las tres pruebas de staging: conservación de bytes, rechazo de aprobación con derechos pendientes y bloqueo de tipos duplicados. El bloque de puntuación no produjo fallos.

Resultado global: Área 1, 987/990 pruebas; las tres fallidas son las comprobaciones CLDR/UCD preexistentes (320, 960, 962). Área 2, 855/855. Área 3, 1185/1190; permanecen cinco fallos de contrato de idioma/variante (595, 600, 601, 602, 617), fuera de este cambio. Integración entre áreas, 21/21. Workflow general: FAILURE; no se declara CI verde.

El borrador de puntuación sigue unregistered-draft y no aumenta cobertura: no se añadió a ningún manifiesto y sus 180 muestras conservan revisión nativa y confirmación formal de derechos pendientes.


## Verificación cruzada de léxico v0.3.0 — CI 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793 (commit probado 2dcef9ca558359839924ccaf901c0814aa13e013).

Type-check/build de las tres áreas: correcto. Área 1: **988/991**; las pruebas nuevas de validación de borradores, los 30 idiomas, el contrato léxico compartido y la mutación negativa de solapamiento pasaron. Tres pruebas ajenas a este cambio siguen fallando en referencias CLDR/UCD (320, 961, 963). Área 2: **855/855**. Área 3: **1185/1190**, con cinco fallos del catálogo de variantes (595, 600, 601, 602, 617). Integración entre áreas: **21/21**. Workflow global: **FAILURE**, no verde.

El verificador confirma 30 archivos de borrador con 32 filas por idioma (960), 60 recursos activos con 48 filas por idioma (1.440), y cero solapamientos de conceptId entre v0.3.0 y el contenido activo. La prueba negativa cambia una copia temporal de un concepto activo a BREAD y confirma que el verificador lo rechaza. v0.3.0 sigue fuera de manifiestos, revisión nativa pendiente; no aumenta la cobertura ni sustituye la integración pendiente con Área 2.


## Auditoría de la expansión léxica v0.3.0 — 2026-12-01

Se verificaron además **30 archivos de borrador v0.3.0, 32 términos por idioma (960 filas)**. El mismo validador JSONL aplicado a los recursos activos y a estos borradores confirma esquema válido y **cero solapamiento de conceptId** con los 1.440 términos activos (48 por idioma). Una prueba de mutación demuestra que el auditor rechaza el caso de solapamiento si se introduce artificialmente en una copia temporal.

Estos 960 términos siguen fuera de los manifiestos y no cuentan como adquisición aceptada. Son borradores originales asistidos por IA con revisión nativa pendiente. La integración permanece bloqueada hasta actualizar y probar el contrato/consumidor de Área 2; esta auditoría no cambia los 60 pares activos, los 1.298 pares faltantes ni el estado 0/30 READY_OFFLINE.

Ejecución de CI de la validación cruzada: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793. Type-check/build correctos; nuevas pruebas aprobadas. Workflow global no verde por los tres fallos CLDR/UCD previos de Área 1 y cinco fallos del catálogo de variantes de Área 3.


## 2026-12-01 — LNG-011B.17: borradores textuales propios en 30 idiomas

Se añadió una colección preliminar de **90 textos** (3 por cada uno de los 30 códigos base) con tres clases: descripción, micro-narración y diálogo de dos turnos. El lote está guardado en `data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`; cada fila marca autoría asistida por IA, revisión nativa pendiente, derechos pendientes, privacidad pendiente y exclusión explícita de corpus empírico/gold.

Se añadieron:
- `scripts/verify-own-original-language-samples.mjs`: verificador propio de JSONL, IDs, cobertura por código/tipo, dirección declarada, bytes y SHA-256.
- `tests/own-original-language-samples.test.mjs`: pruebas de lote completo, estados no aprobados y rechazo de colección incompleta.
- `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md`: especificación, cobertura y límites.
- `verify:original-language-samples` en `package.json`.

**Límite de aceptación:** no se incorporaron muestras a los manifiestos de los 30 paquetes. No hay revisión lingüística humana ni expediente de derechos/privacidad acreditado para estos textos; no son corpus empírico, corpus de diálogo gold ni datos aprobados. La colección solo prepara material para revisión competente.

**Estado global no cambia:** 60/1.358 pares declarados, 1.298 pares faltantes, 1.358 pares sin aprobación, 0/30 `READY_OFFLINE`; G-DATA-30 sigue `BLOCKED`. Las pruebas recién añadidas están pendientes de ejecución en CI; no se declara typecheck, build ni suite aprobada por este cambio.

## Evidencia CI — LNG-011B.17 (2026-12-01)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692796574  
**Commit probado:** `d3163b458a5c7b4aaff68fbda599304906826bfc`.

- Type-check y build de las áreas 1, 2 y 3: correctos.
- Las tres pruebas de la colección nueva pasaron en Área 1: casos 808, 809 y 810 (90 registros/30 idiomas, parseo y estados de revisión pendientes, rechazo del lote incompleto).
- Área 1: 991/994 pruebas; las tres fallidas no pertenecen a la colección nueva:
  1. `tests/cldr-supplemental-reference-data.test.mjs:38`: digest de `attributeValueValidity.xml` distinto del valor fijado en el manifiesto (esperado `4ad5862f…`, observado `146734bb…`).
  2. `tests/ucd-reference-data.test.mjs:12`: el test espera 28 recursos y el inventario actual devuelve 29.
  3. `tests/ucd-reference-data.test.mjs:48`: `auxiliary/LineBreakTest.txt` conserva digest provisional de ceros; el archivo leído devuelve `fd9ff9ec…`.
- Integración real entre áreas: 21/21 aprobada.
- El workflow completo terminó en FAILURE por fallos independientes de las suites de áreas 1, 2 y 3; no se declara CI global verde.

**Conclusión acotada:** la compilación y las tres pruebas nuevas de LNG-011B.17 están verificadas en el commit indicado. No se acredita revisión lingüística humana, derechos/privacidad aprobados, corpus empírico ni gold. G-DATA-30 sigue bloqueada y la cobertura oficial no cambia.


## 2026-12-01 — AUT-DATA-30 / LNG-011B.18: creación propia de las 67 variantes adicionales

El propietario instruyó que cualquier material faltante necesario para avanzar debe crearse directamente por el equipo, sin esperar que el usuario aporte corpus. Se formalizó en `docs/REGLA_CREACION_PROPIA_Y_TRAZABILIDAD_30_IDIOMAS.md` y se incorporó a las instrucciones y a la guía maestra. La regla exige desarrollo y datos originales sin terceros, procedencia completa y separación estricta entre borrador asistido, recurso propio revisado, corpus humano empírico y gold adjudicado. La autorización para crear no permite inventar revisores, fuentes, cesiones ni aprobaciones, ni rebajar G-DATA-30.

**Datos creados:** `data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl`, un párrafo original candidato por cada una de las 67 variantes regionales adicionales. Se cubren los 30 grupos lingüísticos; el noruego incluye las etiquetas `no-NO`, `nb`, `nb-NO`, `nn` y `nn-NO`. Junto con las 90 muestras de los 30 códigos base, se dispone de al menos una muestra preliminar por las 97 etiquetas objetivo.

**Herramientas nuevas:** `scripts/verify-own-regional-variant-seeds.mjs`, `tests/own-regional-variant-seeds.test.mjs` y el comando `verify:regional-variant-seeds`. Las pruebas comprueban conteo exacto, tags sin faltantes/duplicados, JSONL, identidad de registro, dirección declarada y estados de revisión pendientes.

**Límite de aceptación:** todo el lote queda en `drafts/`, fuera de los 30 manifiestos. Un texto por variante no completa familias, no satisface mínimos de corpus, no es gold ni confirma norma dialectal. Revisión nativa/regional, derechos y privacidad siguen pendientes. No se altera el cómputo oficial ni se abre G-DATA-30. La verificación automatizada se ejecutará en la CI del commit que publique estos cambios; hasta entonces no se declara prueba aprobada.


## Corrección CI — verificador regional y longitud Unicode (2026-12-01)

El workflow 46694666542 confirmó typecheck/build, Área 2 885/885 e integración 21/21, pero fallaron las tres pruebas nuevas del lote regional. Diagnóstico: el verificador imponía `text.length >= 40`, una medida UTF-16 no comparable entre escrituras; algunos textos CJK válidos quedaban debajo del umbral. El test de lote incompleto también se detenía en esa primera falla, antes de llegar al conteo.

Corrección preparada: cambiar la condición a mínimo de 20 puntos de código Unicode mediante `[...text].length`, para que el mismo criterio sea consistente entre escrituras. El nuevo CI debe confirmar las tres pruebas. Los fallos preexistentes CLDR/UCD de Área 1 y el fallo independiente de Área 3 se mantienen separados.


## 2026-12-01 — LNG-011B.19: suplemento de 134 textos para variantes regionales

Se añadió `data/own-language-packs/drafts/own-regional-variant-supplement-134-v0.1.0.jsonl`: dos textos originales por cada una de las 67 variantes adicionales, una micro-narrativa y un diálogo. Junto con el párrafo regional de LNG-011B.18, cada variante tiene tres clases de borrador. Los 30 códigos base ya tenían tres muestras cada uno. Total: **291 textos originales asistidos para 97 etiquetas**.

Se añadieron `scripts/verify-own-regional-variant-supplement.mjs`, `tests/own-regional-variant-supplement.test.mjs`, `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SUPPLEMENT_134.md` y el comando `verify:regional-variant-supplements`. El verificador exige 134 filas, 67 tags, dos clases exactas por etiqueta, IDs únicos, texto medible por puntos de código Unicode, procedencia y revisión pendiente.

Los materiales se mantienen en `drafts/`. No son corpus empírico, no satisfacen independencia de fuentes ni gold, no se incorporan a los manifiestos y no modifican G-DATA-30. CI del nuevo commit y de la corrección del verificador de longitud Unicode: pendiente.

## Evidencia CI — AUT-DATA-30 / LNG-011B.18–19 (2026-12-01)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46696533948  
**HEAD probado:** `f1be208209c51e006d0ac836c23ccc3ec76e5ba0`.

### Resultado de Área 1

- Type-check y build de las áreas 1, 2 y 3: correctos.
- Suite de Área 1: **997/1000** pruebas aprobadas.
- Las seis pruebas nuevas de los lotes regionales pasaron:
  - casos 811–813: cobertura de 67/67 tags, identidad/estado pendiente y rechazo de lote regional incompleto;
  - casos 814–816: 134 textos, dos clases por cada tag y rechazo de suplemento incompleto.
- También pasaron las pruebas de las 90 muestras base (casos 808–810).
- Los tres fallos de Área 1 son verificaciones preexistentes de referencias externas CLDR/UCD, no de los textos propios:
  1. caso 320, hashes de varios XML del snapshot CLDR suplementario distintos de los fijados en el inventario (incluye `attributeValueValidity.xml`, `characters.xml` y `coverageLevels.xml`);
  2. caso 970, el test del manifiesto UCD espera 28 recursos y el inventario leído devuelve 29;
  3. caso 972, `auxiliary/LineBreakTest.txt` conserva SHA-256 provisional de ceros, frente al digest calculado `fd9ff9eca411080085b41471bba79ae19d9db2e16924f9770b8509f1affd3f95`.
- No se alteraron los snapshots CLDR/UCD durante esta entrega.

### Resultado de las otras áreas y del contrato

- Área 2: **887/889**; dos fallos en el piloto de auditoría de corpus asistido por IA. Su mensaje de identidad/variante requiere coordinación con la carpeta propietaria; no se editó Área 2.
- Área 3: **1202/1206**; permanecen cuatro fallos en los tests de readiness/report y contrato de locale que están bajo su propiedad. Los tests de readiness siguen esperando recursos admitidos para candidate-ready; los borradores de Área 1 están deliberadamente fuera de `manifest.resources`.
- Integración real entre áreas: **21/21** aprobada.
- Workflow global: **FAILURE**. No se declara CI global verde.

### Conclusión

Las seis pruebas nuevas de los borradores regionales y las tres pruebas de la colección base pasaron en el HEAD indicado. El resultado demuestra estructura, cobertura declarada, campos de texto y procedencia pendiente, no calidad lingüística nativa ni derechos aprobados. Los borradores continúan sin ser corpus humano empírico ni gold; G-DATA-30 no cambia.


## 2026-12-01 — LNG-011B.20: muestras propias de ortografía/Unicode para 67 variantes

Se creó `data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/` con **402 muestras (67 variantes × 6 tipos)**: `base-script`, `distinctive-letter-sequence`, `combining-or-composition-sample`, `punctuation-sample`, `digit-sample` y `mixed-script-sample`. El índice conserva cada etiqueta BCP 47, base, escritura/dirección declaradas, seis IDs, byteLength y SHA-256 por variante; el archivo completo mide 409.576 bytes, SHA-256 `09353006abdef791006a3fe1bca83d37c546464189d859c37fb200f1d6a36443`.

Se añadieron:
- `scripts/verify-regional-orthography-drafts.mjs`: valida cobertura contra las 67 etiquetas del proyecto, JSONL, contrato ortográfico, IDs/tipos, puntos Unicode, byteLength/SHA-256 global y por variante, y duplicados entre recursos.
- `tests/regional-orthography-drafts.test.mjs`: cobertura 67/67, seis tipos por variante, rechazo de codePoints alterados y rechazo de variante incompleta.
- `docs/OWN_ORIGINAL_REGIONAL_ORTHOGRAPHY_67.md`: especificación, clases, procedencia, verificación y límites.
- comando `verify:regional-orthography-drafts` en `package.json`.

El conjunto base ya tenía seis muestras en 30 idiomas (180); combinado con este lote son **582 muestras preliminares** para las 97 etiquetas objetivo en esta familia. Todo permanece en `drafts/`, con revisión nativa y confirmación formal de derechos pendientes. No se modifica ningún manifiesto ni se eleva el contador de pares aprobados. G-DATA-30 sigue bloqueada. La ejecución CI de esta nueva entrega está pendiente; no se declara prueba aprobada hasta que termine.


## Resultado definitivo CI — LNG-011B.20, ortografía Unicode regional (2026-12-01)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46699327222  
**HEAD probado:** `1e095324bd84cf14edca2bcc349e0331c70e3ff7`.

La primera ejecución encontró un espacio final en una muestra mixta `en-CA`; se corrigió el texto de todas las filas con trim de bordes, se recalcularon los puntos de código y se actualizaron el índice y los digests. La versión final publicada es:
- 402 muestras / 67 variantes / 30 grupos de idioma.
- 6 tipos por variante; 67/67 variantes con cobertura estructural.
- 409.466 bytes UTF-8.
- SHA-256: `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`.
- Pruebas nuevas aprobadas: casos 819–822 (4/4).

**CI completa:** Type-check/build de las tres áreas correctos; Área 1 1001/1004 (tres fallos preexistentes CLDR/UCD: test 320 hashes XML suplementarios; test 974 conteo UCD esperado 28 frente a 29; test 976 hash provisional de `auxiliary/LineBreakTest.txt`); Área 2 891/891; Área 3 1215/1221 (seis fallos de readiness/report/locale en su carpeta propietaria); integración cruzada 21/21. Workflow global FAILURE, no verde.

El lote de ortografía sigue en `drafts/`, no registrado en los manifiestos funcionales, con revisión nativa y derechos pendientes. No es gold ni corpus empírico; no aumenta la cobertura aprobada ni cambia G-DATA-30.


## 2026-12-01 — LNG-011B.21: sondas candidatas de segmentación de grafemas para 67 variantes

Se creó `data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0/` con 402 registros (67 × 6 clases): secuencia básica, combinantes, unidad compleja de escritura, puntuación/espacio, emoji extendido y mezcla de escrituras. Cada fila guarda `candidateClusters` y `candidateBoundariesUtf16` expresados en unidades UTF-16.

El archivo tiene 258.052 bytes y SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Se añadieron un verificador de estructura/integridad, cuatro pruebas positivas/negativas, índice por variante, documentación y el comando `verify:grapheme-segmentation-drafts`.

**Alcance honesto:** son propuestas de segmentación asistidas, no gold, no empíricas ni una implementación propia del algoritmo de grafemas. El verificador confirma reensamblaje exacto, secuencias UTF-16 bien formadas, offsets y SHA-256; no evalúa corrección lingüística ni compara contra `Intl.Segmenter`. Revisión independiente pendiente. El lote permanece en `drafts/`, sin manifiestos ni cambios a G-DATA-30. La CI de esta entrega está pendiente.


## Evidencia CI — LNG-011B.21, sondas candidatas de grafemas (2026-12-01)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700995728  
**HEAD probado:** `1cd7ad59c663ab4b55ccdebe63141e6af0fe41f8`.

El archivo publicado contiene **402 filas / 67 variantes / 30 grupos lingüísticos**, seis clases por variante, 258.052 bytes UTF-8 y SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Los cuatro tests nuevos pasaron (casos 443–446): cobertura íntegra, reconstrucción desde clusters/offsets, rechazo de offsets alterados y rechazo de lote incompleto.

**CI global:** Type-check/build de Áreas 1 y 2 correctos; Área 3 no compila por cinco errores TypeScript de valores potencialmente `undefined` en `3/src/multilingual-corpus-readiness.ts` (líneas 176, 180 y 182). Área 1 1005/1008; los tres fallos corresponden a las mismas verificaciones previas CLDR/UCD (hashes XML suplementarios, conteo UCD 28 esperado frente a 29 y digest placeholder de `auxiliary/LineBreakTest.txt`). Área 2 893/893; auditoría transversal del corpus asistido 30/97 correcta. Las pruebas de Área 3 y la integración cruzada se omitieron por el fallo de compilación de Área 3. Workflow FAILURE; no se declara CI global verde.

El lote de grafemas es una propuesta asistida y permanece en `drafts/`. El verificador acredita estructura e integridad, no corrección normativa de los límites; no es gold ni corpus empírico, no se registra en manifiestos ni modifica G-DATA-30.


## Actualización 2026-12-01 — procedimiento de captación original LNG-011B.22

Se publicó docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md, con la recepción por idioma/variante, requisitos de corpus por tag, pauta específica de captación para los 30 idiomas, control de derechos/privacidad, revisión humana y flujo de staging/auditoría. La entrega es documental/operativa: no incorpora datos nuevos ni cambia manifiestos. Borradores asistidos por IA, fixtures y metadata siguen excluidos del conteo empírico. **Estado oficial conservador: 0/30 paquetes completos acreditados; G-DATA-30 BLOQUEADA.** Próximo paso: recibir material original humano con cesión directa y revisión independiente; luego ingresarlo y verificarlo mediante las herramientas existentes.

Commit: ea2a104f84cd60dfe4042b363662cbe3e484ac74.


## Actualización 2026-12-01 — LNG-011B.23: cola de trabajo familia × variante

Se incorporó un generador reproducible de matriz de captación que usa los 30 manifiestos y las 14 familias oficiales. El comando es npm --prefix 1 run plan:own-data. Expone 1358 pares esperados con el alcance actual (97 variantes), sin crear datos ni alterar manifiestos. Los estados separan recurso no declarado, revisión pendiente/incorrecta y revisión aprobada aún sin verificación de integridad. Tests añadidos para expansión, clasificación y rechazo de registros inválidos; CI pendiente de evidencia. La matriz no representa adquisición. Estado conservador: 0/30 paquetes completos acreditados; G-DATA-30 BLOQUEADA.


## Evidencia CI — matriz LNG-011B.23

Workflow 46704105645 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704105645), commit 7d805bb15aec49af6a67ef5c26741a6fe7b3c47d: Área 1 build/typecheck OK y 3/3 pruebas iniciales del generador OK. Suite total de Área 1 1008/1011 por tres fallos CLDR/UCD preexistentes; Área 2 893/893; Área 3 build falló y la integración quedó omitida. La auditoría de QA IA 30/97 pasó, sin convertir esas muestras en corpus empírico. Se agregó luego un test contra los manifiestos reales (97 variantes/1358 pares), pendiente de CI. G-DATA-30 sigue BLOQUEADA, 0/30 paquetes completos acreditados.


## Evidencia CI — LNG-011B.23, matriz real 97/1358

Workflow 46704368900 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704368900), commit de prueba 83cfb3bca1c30c60dd6bf16f3866f4efd4de1acd: Área 1 build/typecheck OK; 4/4 tests de matriz OK. El test de integración con manifiestos reales confirmó 97 variantes y 1358 pares familia × variante. Suite total de Área 1 1009/1012 por los mismos tres fallos CLDR/UCD anteriores. Área 2 893/893 y auditoría QA asistida 30/97 OK (no empírica); Área 3 build falló, integración omitida; CI global FAILURE. El generador solo planifica, no adquiere datos. G-DATA-30 permanece BLOQUEADA y 0/30 paquetes completos acreditados.


## Estado LNG-011B.24 — borrador léxico para variantes regionales

Se publicaron 1.072 candidatos léxicos propios para las 67 variantes no-base (16 conceptos por variante), derivados del léxico base ya existente en los 30 idiomas. Dos JSONL: 672 filas/269.391 bytes y 400 filas/160.365 bytes; SHA-256 fijados en `data/own-language-packs/drafts/lexicon-regional-67-v0.1.0/registry.json`. No se inventan diferencias regionales; cada tag está marcado como baseline compartido, revisión pendiente y no empírico. No se integran los manifiestos activos ni cambia la matriz oficial de 1.358 pares: estos 1.072 registros siguen en borradores. Tests actuales incluyen el lote real y validación de cada variante; CI en curso. Paquetes completos acreditados: 0/30; G-DATA-30 BLOQUEADA.


## LNG-011B.25 — puntuación/tipografía regional candidata

Publicadas 372 muestras originales asistidas en 62 de 67 variantes no-base; seis tipos por variante. La colección se hereda del lote base de 30 idiomas y no afirma convenciones regionales. Se excluyeron `zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-TW`, `zh-HK` hasta crear material chino tradicional específico. Dos JSONL suman 397.902 bytes; sus hashes están en `data/own-language-packs/drafts/punctuation-regional-variants-67-v0.1.0/registry.json`. Revisión nativa y de derechos pendientes; estado no empírico y no integrado. CI del test de reproducibilidad de los archivos publicados pendiente. G-DATA-30 no cambia.


## LNG-011B.26 — suplemento Hant publicado

Añadidas 30 muestras de puntuación/tipografía en escritura tradicional para `zh-Hant`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-TW` y `zh-HK` (seis por variante). Archivo de 22.489 bytes, SHA-256 `fe8d4ea442c709a3682c2d863785b45c06d6845953600d4d36712c1030ccadae`. Está separado de la baseline simplificada; borrador asistido, no empírico y pendiente de revisión nativa/derechos. Sumado al lote de 62 variantes, el inventario de puntuación/tipografía tiene candidatos en 67/67 variantes y 402 muestras. No cambia familias activas, paquetes READY_OFFLINE ni G-DATA-30.


## CI comprobada — puntuación/tipografía en 67 variantes

Workflow 46709093229 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46709093229), HEAD `cdc67c491439b945019fab94f245c37d93eee72c`: Área 1 build/type-check OK; 1.020/1.023 tests PASS. Todas las pruebas nuevas del lote de 62 variantes y del suplemento tradicional chino de cinco variantes pasaron, incluidas validación por variante y bytes/SHA-256 publicados. Los tres fallos de Área 1 son previos CLDR/UCD (SHA de XML suplementarios, conteo esperado UCD 28 vs real 29, digest auxiliar `LineBreakTest.txt`). Área 2 898/898 PASS, auditoría QA IA 30/97 PASS; Área 3 build y 1248/1248 PASS; integración 21/21 PASS. CI global FAILURE por esos tres checks heredados.

Cobertura candidata de puntuación/tipografía: 67/67 variantes no-base, 402 muestras. Todas continúan como borradores asistidos no empíricos, pendiente revisión humana/derechos, sin integración de manifiestos. Paquetes READY_OFFLINE: 0/30; G-DATA-30 BLOQUEADA.


## LNG-011B.27 — segmentación de palabras candidata

Se publicó una base candidata de segmentación de palabras para 30 idiomas y 97 variantes: 194 sondas, dos por tag. Incluye spans UTF-16 exactos y separa los casos con espacios de los casos zh/ja/th sin espacios; Hans y Hant mantienen ejemplos distintos. Se mantiene como borrador IA no empírico, no gold, revisión nativa pendiente, sin integración. La validación estructural y reproducción byte a byte quedan a la espera de CI. No altera los 1358 pares obligatorios ni el conteo de paquetes completos. G-DATA-30 BLOQUEADA.


## CI comprobada — LNG-011B.27

Workflow 46711157937 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711157937), HEAD `507e44fc2e4c3736324e9f4090349e8a8faa9049`: Área 1 build/type-check OK; 1.024/1.027 tests PASS. Las 4 pruebas de segmentación candidatas pasan, incluida la reproducción byte a byte del lote y del SHA-256 (370.784 bytes; `ebaff336388505c68556fec29c3bdfc2bdd7d1f9d42d0dea9dacb5be278736b0`). Los tres fallos son checks CLDR/UCD previos, no de esta entrega. Área 2 898/898 y auditoría IA 30/97 PASS; Área 3 build + 1259/1259 PASS; integración 21/21 PASS. CI global FAILURE solo por los tres checks previos.

La familia `word-segmentation` ya tiene una baseline candidata para 97/97 variantes: 194 sondas con spans UTF-16. Sigue no empírica, no gold y pendiente de revisión nativa; no se integra en manifiestos. Paquetes completos acreditados: 0/30; G-DATA-30 BLOQUEADA.


## LNG-011B.28 — segmentación de oraciones candidata

Publicado un lote candidato para 97/97 variantes: 194 muestras y 388 spans de oración. Los segmentos y separadores conservan offsets UTF-16 contiguos; Hans/Hant se distingue por forma de escritura y Hani como script; RTL y el caso tailandés se anotan por separado. Borrador IA no empírico/no gold; revisión nativa y adjudicación pendientes; sin integración a paquetes activos. Comprobación CI del generador/contrato/bytes pendiente. El registro oficial de paquetes no cambia: 0/30 completos y G-DATA-30 BLOQUEADA.


## CI comprobada — LNG-011B.28

Workflow 46713702008 (https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46713702008), HEAD `64d9641f3ffb66d722dfa66bd3c45b64484fd741`: Área 1 build/type-check OK; 1.029/1.032 tests PASS. Las cinco pruebas de `sentence-segmentation` pasan, incluida la reproducción JSONL/registro con las 97 variantes, 194 muestras y 388 spans. Los tres fallos son checks CLDR/UCD anteriores: SHA de XML suplementarios, recuento UCD 29 vs 28 y hash de `LineBreakTest.txt`. Área 2 909/909; auditoría de QA IA 30/97 PASS no empírica; Área 3 build + 1272/1272; integración 21/21. CI global FAILURE por los tres checks previos de Área 1.

Cobertura candidata de sentence-segmentation: 97/97 variantes, 194 muestras, 388 fronteras candidatas. Pendiente de revisión humana y adjudicación; no gold, no corpus empírico, sin integración en manifiestos activos. Paquetes completos acreditados: 0/30; G-DATA-30 BLOQUEADA.


## LNG-011B.29 — recepción de revisión humana independiente

Se añadió un kit reproducible para 194 muestras de sentence-segmentation, cada una ligada al hash exacto del texto y con dos espacios de revisión. Las respuestas requieren revisores opacos distintos, competencia/evidencia referenciadas, declaración de independencia y fecha UTC. Los desacuerdos requieren una tercera persona y una razón/evidencia de adjudicación. El auditor valida offsets UTF-16 y rechaza hashes obsoletos; nunca aprueba gold ni integra el paquete. No se han recibido revisiones humanas: plantillas 194, revisiones reales 0, gold aprobados 0, integración 0. Pruebas y CI pendientes.


## Estado actualizado — kit LNG-011B.29 publicado

El kit de revisión humana ya está versionado en `data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0/`: 194 expedientes enlazados al hash exacto del texto, 97 variantes y dos espacios de revisión por muestra (388 espacios). Aún no hay respuestas humanas incorporadas. El auditor valida dos revisores distintos, referencias de competencia/evidencia, independencia, fecha UTC, hash y spans UTF-16; exige adjudicador distinto si hay desacuerdo. No promueve a gold ni integra paquetes. La prueba de reproducibilidad del kit quedó añadida y requiere confirmación CI.


## 2026-12-01 — LNG-011B.30: sondas de grafemas para los 30 idiomas base

Se creó un lote original asistido de 180 sondas (seis clases por cada uno de los 30 códigos base) en `data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0/`. Cada fila conserva clusters candidatos y offsets UTF-16. Se añadieron índice con SHA-256 global/por idioma, verificador, cuatro pruebas, comando npm y documentación específica. El lote permanece en `drafts/`: `assistant-authored-original-draft`, revisión competente pendiente, no gold, no corpus empírico, sin integración en manifiestos. No se inventan revisores ni derechos. G-DATA-30 no cambia y los paquetes completos acreditados siguen en 0/30. CI pendiente de la ejecución asociada al commit de publicación.


## Evidencia CI — LNG-011B.30 (workflow 46719198431, 2026-12-01)

Commit probado: `3babf36541379f9e4270f3abc96037519578ce1d`.

- Type-check/build de Áreas 1, 2 y 3: PASS.
- Área 1: 1.039/1.043 pruebas PASS; 4 FAIL preexistentes y ajenos al nuevo lote: (1) SHA de `attributeValueValidity.xml` en snapshot CLDR suplementario; (2) regeneración del kit de revisión de `sentence-segmentation` no coincide con JSONL publicado (hashes de texto fuente anteriores); (3) expectativa UCD de 28 archivos frente a 29 registrados; (4) hash placeholder cero de `auxiliary/LineBreakTest.txt`.
- Las cuatro pruebas nuevas de grafemas base pasaron (tests 810–813): 180 filas/30 idiomas, reconstrucción y offsets UTF-16, rechazo de offsets manipulados y rechazo de lote incompleto.
- Área 2: 920/920 PASS.
- Auditoría de QA asistido para 30 idiomas/97 variantes: PASS, conservando clasificación no empírica.
- Área 3: 1.312/1.312 PASS.
- Integración cruzada: 21/21 PASS.

**Resultado global del workflow: FAILURE**, exclusivamente por los cuatro tests de Área 1 enumerados. La compilación del nuevo módulo y sus cuatro tests pasaron; no se declara CI completamente verde. Los fallos de snapshots y del kit anterior quedan como pendientes separados y no se modificaron en esta tanda.

El lote base publicado contiene 180 filas y SHA-256 global `59fb2251b9a39684bc756b19b5cf994f0f0d91ea5d725431c3695aeaa76e5262`; permanece en borradores, no gold, no corpus empírico y sin integración. Paquetes READY_OFFLINE: 0/30; G-DATA-30: BLOQUEADA.


## 2026-12-01 — LNG-011B.31: kit de revisión de oraciones sincronizado

Se corrigió el desfase detectado en CI entre las muestras actuales de `sentence-segmentation` y el kit vacío de revisión. Se regeneraron las 194 plantillas para las 97 variantes (388 espacios de revisión), con hashes vigentes del texto fuente, longitudes UTF-8/UTF-16 y SHA-256 del JSONL y del registro fuente. La carpeta del kit contenía solo el registro y las plantillas vacías; no había revisiones humanas ni adjudicaciones que preservar.

Registro actualizado: fuente `ef1c55f9738af0e206e6384fde70fe8ae3926b7a24cb6e7b3392e92d9386ea9f`, registro fuente `2fdf19f4346e5a774dcc56b4a1de4c26e8932462ecbeacda5600144c6b07d758`, kit `af0126042a5cb2888de246559a92f080717f3072a32e56cf7f979e29d7cffce1` (248.769 bytes). No se fabricaron respuestas, revisores ni aprobaciones. El kit continúa `empty-review-template`; revisiones humanas recibidas: 0; gold aprobado: 0; integración: false; G-DATA-30 sin cambios. Prueba de reproducción tras la regeneración: pendiente de CI.


## 2026-12-01 — LNG-011B.32: kit de revisión humana doble para word-segmentation

Se añadió `scripts/word-segmentation-review-intake.mjs`, con funciones exportadas para crear el kit y auditar revisiones. La fuente se verifica contra `dataFileByteLength` y `dataFileSha256`; cada plantilla conserva el texto literal, su hash, variante, modo de tokenización y spans candidatos UTF-16. El auditor permite `accept`, `revise` o `reject`; comprueba que los spans correspondan al texto, no se solapen, no corten pares sustitutos y no dejen letras/números sin clasificar. La decisión `accept` conserva exactamente los límites candidatos; para corregirlos se usa `revise`.

Se publicó `data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0/`: 194 plantillas, 97 variantes, 30 idiomas y 388 slots vacíos. Dos revisores diferentes son obligatorios por muestra; un desacuerdo requiere un adjudicador tercero, distinto de ambos. Referencias de revisor/evidencia no deben contener nombres, correos ni datos personales. El auditor fuerza `approvedGoldCount=0` y no toca manifiestos.

Se agregaron siete pruebas y comandos `create:word-segmentation-review-kit`, `audit:word-segmentation-reviews` y `verify:word-segmentation-review-intake`. **Ejecución CI de estos tests: pendiente al registrar esta actualización.**

No se recibió ninguna revisión humana nueva. Las plantillas son infraestructura de revisión, no datos reales adquiridos, corpus empírico ni gold. Estado de custodia sin cambios: 60/1.358 pares declarados/integridad verificada, 0 revisados/aprobados, 1.298 sin recurso, 0/30 READY_OFFLINE; G-DATA-30 BLOQUEADA.


## 2026-12-01 — revisión profunda de órdenes: AUT-DATA-30 / CONTENIDO-30-97

Se revisaron las instrucciones de arranque, guía maestra, prioridad 30 idiomas, plan, estado, bitácora, procedimientos de captación y README de paquetes/borradores. Se detectaron órdenes históricas que desviaban cada continuación hacia auditorías externas de treebanks, kits vacíos o espera de corpus humanos; el plan B22 podía interpretarse como prohibición de crear nuevas muestras asistidas. Se corrigen esas contradicciones y se establece docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md como mandato operativo único.

**Orden vigente:** cada continuación debe producir contenido lingüístico sustantivo en archivos de datos. Primera tanda pendiente: 120 textos nuevos, cuatro por cada uno de los 30 idiomas base y cuatro clases distintas. Después se amplían las 67 variantes con contenido específico por tag y se crean datos estructurados de morfología/sintaxis, léxico, nombres/transliteración, narrativa y diálogo. Scripts, kits, pruebas y documentación son soporte, no entregables sustitutivos.

**Métricas separadas:** el contenido original asistido sí cuenta como producción propia creada; no cuenta automáticamente como corpus empírico humano, gold, recurso aprobado ni paquete READY_OFFLINE.

**Baseline aprobado vigente:** 60/1.358 pares declarados e íntegros, 0 pares aprobados, 1.298 faltantes, 0/30 READY_OFFLINE; G-DATA-30 BLOQUEADA. Este cambio es documental: no añade textos ni recursos lingüísticos nuevos y no modifica los manifiestos activos.


## 2026-12-01 — RUNTIME-30: primer recorrido integrado de los 30 idiomas

Se añadió `tests/runtime-30-integration.test.mjs`. La prueba utiliza exclusivamente el punto de entrada público de Área 1 para construir un documento TXT canónico por idioma. Comprueba el perfil de escritura/dirección y recorre las granularidades grafema, palabra y oración para cada uno de los 30 códigos base. Se validan reconstrucción exacta, continuidad y correspondencia de spans UTF-16, locale declarado y ausencia de omisiones.

**Validación observada:** commit `d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949`; [Cross-area contract integration #4279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772163478) terminó en `success`. Typecheck/build independientes de Área 1, suite `npm test --prefix 1` e integración real entre áreas completados correctamente.

**Interpretación:** 30/30 pasan el smoke test técnico en el entorno CI; no se promueven a aceptación integral. Las frases son fixtures sintéticos originales; la segmentación depende de ICU/CLDR, el perfil de escritura no detecta idioma y las 97 variantes, la calidad humana y las capacidades morfosintácticas continúan pendientes.

## 2026-12-01 — segunda cohorte RUNTIME-30 y corrección de abstención direccional

Se amplió `tests/runtime-30-integration.test.mjs` con 30 casos Unicode complejos (uno por idioma). La primera ejecución reveló un único desacuerdo en la expectativa de dirección de japonés mixto: el perfil devolvía `partially-determined`, no `ltr`. Se mantuvo el comportamiento conservador del runtime y se corrigió la expectativa del test, sin alterar el código de perfil.

**Validación final:** commit `f090ab1db59556424e55fa9f650c54fcc8a658ce`; [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) `success`. Área 1 1112/1112, Área 2 932/932, Área 3 1372/1372, integración 22/22. Typecheck/build de las tres áreas, auditoría de paquetes y comprobación de muestras completados. Resultado técnico: 60 muestras originales (dos por idioma) × 3 granularidades = 180 recorridos. No implica detección de idioma, gold humano, variantes ni cierre integral RUNTIME-30.


## 2026-12-02 — LNG-003A.1: marcadores internos para zh/ja/th y formas aglutinadas ta

Se amplió `collectLanguageEvidenceCandidates` con evidencia por subcadena para chino, japonés y tailandés —donde los espacios no delimitan de forma fiable las palabras— y para tamil, donde ciertos marcadores pueden aparecer dentro de formas aglutinadas. El resultado diferencia `whole-token` de `substring`, mantiene texto literal y offsets UTF-16 absolutos, registra `substringMarkerOccurrences` y conserva `language.tag = und`. El análisis por oración LNG-003E propaga el contador por frase y en cobertura agregada.

**Validación final observada:** [Cross-area contract integration #4348](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46775863308) `success`, sobre el commit de pruebas `388f7c5d120e073baeeb8ed561038295bbf8c325`. Typecheck/build de las tres áreas: success. Área 1 **1114/1114**, Área 2 **932/932**, Área 3 **1390/1390**, integración real **23/23**. Auditoría de paquetes, verificación de muestras e ingestión local también success.

La primera CI detectó dos errores de QA (fixture japonés sin el marcador declarado y expectativa de esquema de oración 1.0.0); ambos se corrigieron sin relajar aserciones. La CI final pasó completa. El cambio no añade dependencias funcionales externas ni modifica archivos de otras carpetas. Los resultados son señales candidatas, no detección calibrada ni aceptación lingüística.


## 2026-12-02 — LNG-003F.1: indicios ortográficos zh-Hans / zh-Hant

Se amplió `src/language-variant-evidence.ts` de seis a ocho tags evaluados. La nueva búsqueda identifica quince caracteres contrastivos simplificado/tradicional en secuencias Han continuas, sin depender de espacios. Cada señal conserva el carácter fuente y su span UTF-16 absoluto, incluso después de prefijos astrales. Se añadieron pruebas para texto simplificado, tradicional, mezcla de ambas escrituras y ausencia de marcadores. Se mantiene `language.tag = und`; no se infieren China continental, Taiwán, Hong Kong ni otros territorios. `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW` y `zh-HK` permanecen no evaluados. Estado de código y pruebas: publicados; typecheck/build/CI: pendientes de confirmación.


## 2026-12-02 — LNG-003F.1a: contrato de variantes y protección CJK mixta

La primera CI del commit `235ec291e69304ffc2eba327e570e7d67660d5c6` detuvo el type-check de Área 1: `language-corpus-evaluation.ts` tipaba su mapa de idioma base para seis variantes, pero la unión pública ya contenía ocho. Se amplió el mapa para `zh-Hans -> zh` y `zh-Hant -> zh`, y se añadió una prueba gold de ambas formas (2/2) al evaluador. Se protegió además la evidencia Han: no se generan candidatos chinos si el bloque contiene Hiragana, Katakana o Hangul; se añadieron regresiones de japonés y coreano. Nueva validación CI pendiente.


## 2026-12-02 — LNG-003G.1b: fixture gold chino con procedencia de archivo válida

La suite CI detectó 1 fallo dentro de 1.123 pruebas de Área 1: el nuevo fixture `zh-Hans/zh-Hant` reutilizaba el digest de archivo fuente predeterminado para dos documentos distintos. El manifiesto exige un `contentSha256` distinto por documento/revisión cuando cambia la referencia fuente. Se asignaron dos hashes sintéticos diferentes en el test (sin cambiar los hashes del texto canónico) y se documentó el requisito de procedencia. El recolector y su typecheck/build ya habían pasado; nueva CI pendiente.


## 2026-12-01 — CONTENIDO-30.2: 120 textos originales nuevos

Se creó y publicó `data/own-language-packs/drafts/own-original-language-content-120-v0.2.0.jsonl` con **120 registros nuevos**: cuatro por cada uno de los 30 idiomas base, en cuatro clases distintas (descripción, micro-narración, instrucciones y diálogo de varios turnos). IDs `{code}-004` a `{code}-007`; junto con los 90 borradores previos, el inventario de prosa breve queda en **210 textos, 7 por idioma**.

El contenido se redactó directamente en cada idioma y no procede de traducción matriz ni de fuentes externas. Los estados de revisión nativa, derechos y privacidad continúan pendientes; `goldStatus=not-gold` y `empiricalCorpusStatus=not-empirical-corpus`. No se cambia el contador de runtime, no se promueve ningún paquete activo y no se declara DATA-30 aprobado.

Verificación añadida: `scripts/verify-own-language-content-batch-120.mjs`, `tests/own-language-content-batch-120.test.mjs` y comando `npm --prefix 1 run verify:content-batch-120`. Pendiente de resultado CI en el commit que incorpora el comando y la documentación.

## CONTENIDO-30.2 — corrección de longitud tras primera CI

La primera suite que incluyó el verificador del lote detectó seis textos por debajo del mínimo estructural de 70 unidades UTF-16: cuatro chinos y dos japoneses. Se ampliaron directamente en sus idiomas, conservando los cuatro géneros y sin reducir el umbral del verificador. Revisión local del archivo publicado después de la corrección: 120 registros, 30 códigos, cuatro clases por idioma, perfiles de escritura/dirección coherentes y longitud mínima observada de 73. La CI de repetición corresponde al commit de corrección; no se considera aprobada hasta su conclusión.


## CONTENIDO-30.2 — cierre de validación del lote (2026-12-02)

CI #46781343951 sobre el commit `3de83f85ae96253b770e4d17ef1fbfa6a13d091d`: type-check/build de las tres áreas PASS; Área 1 **1127/1127**, Área 2 **936/936**, auditoría QA 30/97 PASS e integración real **23/23** PASS. El nuevo verificador y las cuatro pruebas de CONTENIDO-30.2 quedaron incluidos en Área 1.

El workflow general terminó FAILURE por un único test de Área 3: `3/tests/narrative-temporal-relation-candidates.test.mjs:59`, marcador de simultaneidad de ruso (`ru`, esperado 1, observado 0; suite 1412/1413). No pertenece a los archivos de Área 1 ni al lote de contenido. No se modifica Área 3.

Inventario verificado: lote anterior 90 + lote nuevo 120 = **210 borradores únicos**, siete por idioma base. El lote nuevo tiene 120 IDs únicos, cuatro clases por idioma, longitud mínima 73 y revisión/derechos/privacidad pendientes. No es corpus humano ni gold; no promueve paquetes activos ni contadores RUNTIME/DATA.


## 2026-12-02 — CONTEXTUAL-LEXICON-180: seis conceptos nuevos en 30 idiomas

Se añadió `data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl` con **180 entradas**: seis conceptos léxicos nuevos por cada uno de los 30 idiomas base. Los conceptos son `COMPASS`, `HAND_LANTERN`, `FOOTPRINT_MARK`, `DOOR_HINGE`, `WATER_RIPPLE` y `WHISPER`. Cada fila incluye lema, POS, definición contextual y ejemplo original en la lengua objetivo, escritura/dirección y procedencia asistida explícita.

IDs `{code}-{concept}-004`. El lote permanece en drafts y no cambia manifest.resources. La verificación compara entryId, conceptId y lemma con los 80 registros léxicos previos de cada idioma (core v0.1, activo v0.2 y borrador v0.3); cualquier solapamiento detiene la validación. Se añade script, cuatro tests y comando `npm run verify:contextual-lexicon-180`.

Revisión por hablantes competentes, derechos y privacidad: pendientes; corpus empírico y gold: cero; integración a paquetes: false. Typecheck/build/CI del lote: pendiente de ejecución.


## CI CONTEXTUAL-LEXICON-180 #46782440924 — resultado

El lote de 180 entradas y su verificador se validaron en [Cross-area contract integration #46782440924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46782440924), commit probado `e804563974d6b01ef17fd0f39165595ef867bbab`: type-check/build Áreas 1/2/3 PASS; Área 1 **1131/1131**; Área 2 **936/936**; auditoría QA 30/97 PASS; integración real **23/23 PASS**. Las cuatro pruebas de CONTEXTUAL-LEXICON-180 están incluidas en el total de Área 1.

La conclusión global fue FAILURE por un único test de Área 3: `3/tests/narrative-temporal-relation-candidates.test.mjs:59`, simultaneidad para hindi (`hi`, esperado 1, observado 0), suite 1412/1413. No pertenece a Área 1 y no se modificó la carpeta 3.

El lote mantiene 180 entradas nuevas y únicas (6 × 30), con lema, definición y ejemplo en la lengua objetivo. Los 6 conceptId no se solapan con el léxico anterior; el script también compara IDs y lemas por idioma. No se registra en manifiestos, no cuenta como gold ni corpus humano y permanece en revisión pendiente.

## 2026-12-01 — OWN-MORPH-SYNTAX-120

Se publicó el borrador `data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl`: **120 registros nuevos, cuatro por cada uno de los 30 idiomas base**. Se cubren dos clases morfológicas (paradigma o estrategia analítica de número; derivación/composición) y dos sintácticas (cláusula declarativa y relación subordinada-principal).

**Verificación sobre el archivo recuperado de `main`:** 120 filas JSONL parseables; 30 códigos; exactamente 4 filas por idioma; 120 IDs únicos; 4 clases por idioma; spans y conectores sintácticos coinciden con el texto mediante offsets UTF-16. Tamaño UTF-8 exacto: **149.031 bytes**. SHA-256: `67e95ca682514d5edd7c9d1507f7642c01a650073693c0d3d6e9fe7f5fbde7ba`.

**Estado del recurso:** borrador original asistido, redactado directamente en cada lengua; revisión nativa, derechos y privacidad pendientes; no es corpus empírico humano ni gold; no se incorpora a manifiestos funcionales. El lote no incrementa aceptación RUNTIME-30 ni G-DATA-30. No se ejecutaron typecheck, build ni CI porque este cambio añade datos y documentación, no código de runtime.

Detalle completo: `docs/OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md`. Commit del archivo de datos: `0962a0379d953808bddd42531146f185790ad3df`. Commit de la ficha documental: `d981a24da3c863b0d18b1d965d032b65f8dda3a1`.

## 2026-12-01 — OWN-REGIONAL-LEXICAL-67

Se publicó un lote de 67 registros originales, uno por cada tag regional adicional. Verificación sobre el archivo recuperado de `main`: 67 filas JSONL parseables; 67 etiquetas exactas coincidentes con el inventario regional; 67 IDs únicos; 78.864 bytes UTF-8; los estados de autoría original asistida, revisión pendiente y no integración se comprobaron por fila. Archivo: `data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`. Commit: `77308c5179de62b3c88d10e503f38e0310ce0ccd`. Ficha: `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`, commit `8e7f29ebc56603191447659de4ca74fb09ea63be`.

El lote contiene candidatos léxicos contextuales; no certifica normatividad, frecuencia, exclusividad ni representatividad. No se usó corpus humano ni datasets de terceros. Revisión nativa/regional, derechos y privacidad siguen pendientes; no es gold y queda fuera de manifiestos. No se ejecutaron typecheck/build/CI porque solo se agregaron datos y documentación.

## 2026-12-01 — OWN-REGIONAL-DIALOGUE-NARRATIVE-134

Se publicó `data/own-language-packs/drafts/own-regional-dialogue-micronarrative-67-v0.1.0.jsonl`: 67 registros, uno por cada variante regional adicional, con un diálogo de dos turnos y una micro-narrativa por registro (134 unidades). Verificación sobre `main`: 67 filas JSONL; 67 tags únicos coincidentes con inventario; 67 IDs únicos; 134 unidades; 89.970 bytes UTF-8; dos turnos, narrativa y banderas de autoría/revisión/no integración validadas por fila. Commit de datos: `29c08d05a75913edc92a23a74165b492e1eef3d4`. Ficha: `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`, commit `ae058cf149fc53d69163e6350a9b35ae4aa0825e`.

Los textos son borradores originales asistidos por IA, no corpus empírico humano ni gold; revisión regional/nativa, derechos y privacidad pendientes. No se incorporan a manifiestos. No se ejecutaron typecheck/build/CI porque esta tanda añadió datos y documentación, no código de runtime.

## 2026-12-01 — OWN-REGIONAL-MORPH-SYNTAX-134

Publicado `data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl`: 134 registros, dos por cada una de las 67 variantes regionales adicionales, con una muestra morfológica y una sintáctica por tag. Ver `docs/OWN_REGIONAL_MORPHOLOGY_SYNTAX_134.md`. Son borradores originales asistidos, no corpus humano ni gold; revisión nativa/regional, derechos y privacidad pendientes. El lote se recuperó desde `main` y se verificó: 134 filas JSONL, 67 tags, 134 IDs únicos, dos familias por tag y offsets UTF-16 correctos. Bytes UTF-8: 187712; SHA-256: `9df05f35e56766c31e087dc35c91221de55f9f3fb3d4353605413318b6662015`. Archivo: `73d4b8065c9b8fe3b969d36fe23d5785184a75e9`. La siguiente tarea es ampliar fenómenos verbales y construcciones sintácticas en los 30 idiomas base, sin confundir muestras de tag con diferencias normativas demostradas.

## 2026-12-01 — OWN-BASE-VERB-AND-SYNTAX-60

Se publicó `data/own-language-packs/drafts/own-original-verb-syntax-60-v0.1.0.jsonl`: 60 registros, dos por cada idioma base. Incluye 30 paradigmas verbales (o construcciones analíticas) y 30 oraciones con subordinación causal. Tras recuperar el archivo de `main` se verificaron 60 filas JSONL, 30 idiomas, dos filas por idioma, 60 IDs únicos y offsets UTF-16 correctos para subordinada, principal y nexo. Tamaño UTF-8: 82698 bytes; SHA-256: `396d7642810f86934bb1eb94906169c9bd6d8c86dbca59b421a7c90892f4979f`. Commit del archivo: `34347200c776b27b75b7c34efeb2c54eedde9d1d`. Detalle en `docs/OWN_ORIGINAL_VERB_SYNTAX_60.md`.

Los datos son borradores originales asistidos, no corpus humano ni gold; revisión nativa, derechos y privacidad pendientes. No se ejecutaron typecheck/build/CI: no hubo cambios de runtime.

## 2026-12-01 — OWN-BASE-DERIV-COND-60

Se publicó `data/own-language-packs/drafts/own-original-derivation-conditional-60-v0.1.0.jsonl`: 60 registros, dos por cada idioma base (30 derivación/formación de palabras y 30 subordinadas condicionales). Se recuperó desde `main` y se verificaron 60 filas JSONL, 30 idiomas, 60 IDs únicos, dos filas por idioma y offsets UTF-16 correctos. Bytes: 73364; SHA-256: `19febea4a927de459b72c475748f00e87de8ed5955f3aa18a022e3bb866d9ecf`. Commit: `451cf65d4be2030d58e0e4e3093245f1078d620c`. Ficha: `docs/OWN_ORIGINAL_DERIVATION_CONDITIONAL_60.md`.

Borrador original asistido, no corpus humano ni gold; revisión nativa, derechos y privacidad pendientes. No se ejecutaron typecheck/build/CI por no cambiar el runtime.


## 2026-12-01 — OWN-BASE-RELATIVE-COMPLEMENT-60

- **Objetivo:** ampliar datos sintácticos propios de los 30 idiomas base con cláusulas relativas y complementos oracionales.
- **Archivo:** `data/own-language-packs/drafts/own-original-relative-complement-60-v0.1.0.jsonl`.
- **Resultado:** 60 registros nuevos (30 relativos + 30 completivos), exactamente dos por idioma; cada uno tiene oración redactada en la lengua objetivo, spans UTF-16 y metadatos de procedencia.
- **Verificación sobre el archivo recuperado de `main`:** 60 filas, 60 IDs únicos, 30/30 códigos, dos por idioma, 30/30 registros de cada clase y cero offsets inconsistentes. Tamaño: 83336 bytes UTF-8. SHA-256: `115c1a18aa320ad6889d64ceb993a62691192adbd947631478b5554de25ad62d`.
- **Commit:** `f9ae19fa3e0c1c6065b1e01af676180014c48d90`. Ficha: `docs/OWN_ORIGINAL_RELATIVE_COMPLEMENT_60.md`.
- **Estado:** borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus empírico, no gold y fuera de manifiestos.
- **Pruebas:** no se ejecutaron typecheck/build/CI porque no hubo cambios de runtime. La verificación de JSONL, cobertura, unicidad y offsets se ejecutó sobre el contenido publicado.


## 2026-12-01 — OWN-BASE-AGREEMENT-ORDER-60

- **Objetivo:** crear para los 30 idiomas base patrones originales de concordancia/invariancia y orden de constituyentes.
- **Archivo:** `data/own-language-packs/drafts/own-original-agreement-order-60-v0.1.0.jsonl`.
- **Contenido:** 30 registros de concordancia/invariancia y 30 de orden (dos por idioma); la anotación distingue concordancia visible, parcial e invariancia sin imponer categorías inexistentes.
- **Verificación publicada:** 60 filas JSONL, 60 IDs únicos, cobertura 30/30, dos por idioma, cero spans UTF-16 inválidos y cero discordancias entre orden lineal anotado y posiciones reales de los constituyentes. Tamaño: 80936 bytes UTF-8. SHA-256: `b883c3203653515ed40d91839fc17d6e9269e2018c866661a3aaf4189c8a2cc6`.
- **Estados:** 19 concordancia visible, 4 parcial y 7 invariancia en las muestras.
- **Commit de datos:** `464d2a8de6e38941ea40bdceaba9389db27d3efb`. Ficha: `docs/OWN_ORIGINAL_AGREEMENT_ORDER_60.md`.
- **Límites:** borradores IA; revisión nativa, derechos y privacidad pendientes; no corpus empírico, no gold y fuera de manifiestos.
- **Pruebas:** se verificaron JSONL, unicidad, cobertura, procedencia, spans y secuencia superficial contra el archivo recuperado de `main`. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.


## 2026-12-01 — OWN-BASE-NEGATION-INTERROGATIVE-60

- **Objetivo:** añadir datos sintácticos originales para negación y preguntas polares en los 30 idiomas base.
- **Archivo:** `data/own-language-packs/drafts/own-original-negation-interrogative-60-v0.1.0.jsonl`.
- **Contenido:** 30 oraciones negativas con alcance/marcadores/estrategia y 30 preguntas sí/no con marcadores interrogativos o estrategia de orden, partícula, morfología, entonación y puntuación.
- **Verificación sobre la versión final recuperada de `main`:** 60 filas, 60 IDs, cobertura 30/30, dos filas por idioma, 30 por clase, cero offsets UTF-16 inconsistentes, procedencia válida y notas explicativas en español. Tamaño: 82738 bytes UTF-8; SHA-256: `747c2a929e0583988ad7ae6941487993b11a80b871a7fbcdcb9cef27b5110b81`.
- **Commit final de datos:** `9aaf6f34352bd52a8a0353c3087df7352c6d4d09`. Ficha: `docs/OWN_ORIGINAL_NEGATION_INTERROGATIVE_60.md`.
- **Estado:** borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus empírico, no gold y fuera de manifiestos.
- **Pruebas:** verificación de JSONL, IDs, cobertura, spans y metadatos ejecutada sobre el archivo publicado. No se ejecutaron typecheck/build/CI porque no cambió código de runtime.


## OWN-BASE-VOICE-MODALITY-60 — 60 ejemplos originales de voz/diátesis y modalidad (2026-12-01)

`own-original-voice-modality-60-v0.1.0.jsonl` añade 60 registros nuevos: un ejemplo de voz/diátesis pasiva y uno de modalidad de obligación/necesidad por cada idioma base. Las anotaciones preservan el paciente, agente, partes del predicado y marcadores de voz, o expresión modal y alcance, usando offsets UTF-16. Se adaptan estrategias perifrásticas, morfológicas y analíticas; las lecturas sensibles al contexto quedan marcadas como candidatas. Verificación sobre el archivo recuperado de `main`: 60 filas, 60 IDs, 30 idiomas, 30 por clase, cero errores de offsets/procedencia. Bytes UTF-8: 78.839; SHA-256: `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`. Ficha: `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.

Borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración al runtime. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Siguiente tanda:** 60 registros originales para los 30 idiomas base: 30 ejemplos de aspecto verbal (progresivo, habitual, resultativo o estrategia equivalente según la lengua) y 30 ejemplos de referencia temporal/relación temporal, con construcciones propias de cada idioma, spans UTF-16 y notas de análisis en español.


## CONTENIDO-30 — lote OWN-BASE-ASPECT-TEMPORAL-60 (2026-12-01)

- Añadido `data/own-language-packs/drafts/own-original-aspect-temporal-60-v0.1.0.jsonl`.
- 60 registros originales asistidos por IA: 30 de aspecto en curso y 30 de relación temporal; dos filas por cada uno de los 30 idiomas base.
- Se anotaron predicados, marcadores, eventos y offsets UTF-16. La generación comprobó que cada subcadena coincide con el texto y que hay 60 IDs/oraciones únicos.
- Se añadieron verificador reproducible, tres pruebas automatizadas y ficha técnica del lote.
- Estados: revisión nativa pendiente; derechos pendientes; privacidad pendiente; no corpus empírico; no gold; no integración en paquetes.
- No aumenta DATA-30 aprobado, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. CI remota debe confirmar el resultado del commit.
- Próxima familia: aspecto perfectivo/resultativo y referencia de pasado/futuro en los 30 idiomas.


## OWN-BASE-PERFECTIVE-PAST-FUTURE-60 — entrega de contenido original (2026-12-01)

- **Datos publicados:** `data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl`.
- **Cobertura:** 60 registros; 30 idiomas base; exactamente dos por idioma: 30 ejemplos de aspecto perfectivo/resultativo y 30 contrastes de evento pasado con referencia futura.
- **IDs:** 60 identificadores nuevos y únicos en el espacio `own-base-ext9-{code}-...`.
- **Anotación:** predicados/estrategias de aspecto, marcadores y eventos temporales con offsets UTF-16; notas de análisis en español; escritura y dirección por idioma.
- **Correcciones pre-cierre:** los offsets de los auxiliares de una letra en francés/rumano se ajustaron para apuntar al auxiliar y no al nombre propio; el perfil hebreo se corrigió a RTL.
- **Soporte de validación añadido:** `scripts/verify-own-perfective-past-future-60.mjs`, `tests/own-perfective-past-future-60.test.mjs`, comando `npm run verify:perfective-past-future`.
- **Prevalidación realizada:** 60 filas parseables; 30/30 idiomas; 60 IDs únicos; offsets comprobados contra subcadenas exactas UTF-16 en la generación. La lógica de prueba incluye negativos para offset corrupto, fila ausente y orden temporal invertido.
- **Pruebas no ejecutadas:** no se ejecutaron Node.js/npm, typecheck, build, suite completa ni CI en esta sesión. No afirmar que el verificador automatizado haya pasado hasta ejecutar el comando en el entorno Node del repo y revisar CI.
- **Estado:** borrador original asistido por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no recurso aprobado, no integración en manifiestos ni paquetes READY_OFFLINE.
- **Próximo lote:** 60 ejemplos de evidencialidad y modalidad epistémica, dos por idioma base. No repetir aspecto o contraste pasado/futuro.


## OWN-BASE-EVIDENTIAL-EPISTEMIC-60 — contenido original en 30 idiomas (2026-12-01)

- **Datos:** `data/own-language-packs/drafts/own-original-evidential-epistemic-60-v0.1.0.jsonl`.
- **Cobertura:** 60 registros; 30 idiomas base; 30 inferencias a partir de evidencia visual y 30 ejemplos de posibilidad/incertidumbre epistémica.
- **Anotación:** señal observacional/proposición inferida o marcador/alcance epistémico; offsets UTF-16; nota analítica en español; tag, escritura y dirección.
- **IDs:** 60 nuevos y únicos, espacio `own-base-ext10-{code}-...`.
- **Soporte:** verificador `scripts/verify-own-evidential-epistemic-60.mjs`, cuatro pruebas `tests/own-evidential-epistemic-60.test.mjs`, comando `npm run verify:evidential-epistemic`, ficha `docs/OWN_ORIGINAL_EVIDENTIAL_EPISTEMIC_60.md`.
- **Prevalidación:** 60 filas, 30/30 idiomas, 60 IDs únicos, 30 por clase; todos los spans coinciden con las subcadenas UTF-16 durante la generación. Node/npm, suite y CI de este commit no se ejecutaron desde el entorno de edición.
- **Estado:** borradores asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y no integrado a paquetes.
- **Siguiente lote:** 60 ejemplos de gradación comparativa/superlativa y cuantificación escalar.


## OWN-BASE-COMPARISON-QUANTITY-60 — contenido original en 30 idiomas (2026-12-01)

- **Datos:** `data/own-language-packs/drafts/own-original-comparison-quantity-60-v0.1.0.jsonl`.
- **Cobertura:** 60 registros; 30 idiomas base; 30 comparativos de grado y 30 de cuantificación de cantidad pequeña/restringida.
- **Anotación:** construcción comparativa, elemento comparado y estándar; marcador cuantificador y alcance nominal; spans UTF-16, tags, escritura y dirección.
- **IDs:** 60 nuevos y únicos, espacio `own-base-ext11-{code}-...`.
- **Soporte:** verificador `scripts/verify-own-comparison-quantity-60.mjs`, cuatro pruebas `tests/own-comparison-quantity-60.test.mjs`, comando `npm run verify:comparison-quantity`, ficha `docs/OWN_ORIGINAL_COMPARISON_QUANTITY_60.md`.
- **Prevalidación:** 60 filas, 30/30 idiomas, 60 IDs únicos, 30 por clase y subcadenas que coinciden con sus offsets UTF-16. Node/npm, pruebas y CI para este lote no se han ejecutado desde el entorno de edición.
- **Estado:** borradores asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y no integrado.
- **Siguiente lote:** 60 ejemplos de relaciones espaciales, trayectorias y localización.


## OWN-BASE-SPATIAL-PATH-60 — contenido original en 30 idiomas (2026-12-01)

- **Datos:** `data/own-language-packs/drafts/own-original-spatial-path-60-v0.1.0.jsonl`.
- **Cobertura:** 60 registros; 30 idiomas base; 30 relaciones locativas estáticas y 30 trayectorias de movimiento.
- **Anotación:** entidad localizada/marcador/referencia espacial; actor/origen/recorrido/meta; spans UTF-16, tags, escritura y dirección.
- **IDs:** 60 nuevos y únicos, espacio `own-base-ext12-{code}-...`.
- **Soporte:** verificador `scripts/verify-own-spatial-path-60.mjs`, cuatro pruebas `tests/own-spatial-path-60.test.mjs`, comando `npm run verify:spatial-path`, ficha `docs/OWN_ORIGINAL_SPATIAL_PATH_60.md`.
- **Prevalidación:** 60 filas, 30/30 idiomas, IDs únicos y subcadenas que coinciden con spans UTF-16. Node/npm, pruebas y CI para este lote todavía deben ejecutarse.
- **Estado:** borradores asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y sin integración.
- **Siguiente lote:** 60 ejemplos de cláusulas relativas y completivas.



## 2026-12-01 — OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60

- **Contenido publicado:** 60 oraciones originales candidatas en 30 idiomas base: una estructura tópico–comentario y un ejemplo de discurso referido indirecto por idioma.
- **Archivo:** `1/data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_INFORMATION_STRUCTURE_REPORTED_SPEECH_60.md`.
- **Procedencia:** borradores asistidos por IA escritos para Motor Literario; `translatedFrom: null`, `externalTextCopied: false`; no se usaron datasets ni textos de terceros.
- **Prevalidación efectuada durante generación:** 60 filas, 30/30 códigos, 60 IDs únicos, 30 registros por clase y 0 errores de spans UTF-16. Tamaño UTF-8: 99.131 bytes.
- **Verificación reproducible agregada:** `scripts/verify-own-information-structure-reported-speech-60.mjs`; prueba `tests/own-information-structure-reported-speech-60.test.mjs`; comando `npm run verify:information-structure-reported-speech`.
- **Pruebas no ejecutadas en esta sesión:** Node.js/npm, typecheck, build, suite y CI. No marcar estas pruebas como PASS hasta observar una ejecución real.
- **Estado:** CONTENIDO-30 aumenta en 60 borradores; revisión nativa, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado, sin integración. No aumenta DATA-30 ni RUNTIME-30 ni COMPRENSIÓN-30.
- **Continuidad:** siguiente tanda propuesta: 30 ejemplos de foco contrastivo/realce y 30 preguntas indirectas o interrogativas subordinadas, uno de cada clase por idioma base.



### Evidencia CI posterior — lote de tópico-comentario/discurso indirecto

En el workflow `46803876137` (commit `e570066512cf748da4222f51b75486c5c9d3754f`) se observó: typecheck/build de Carpeta 1 **PASS** y suite de Carpeta 1 **1.172/1.172 PASS**. Los cuatro tests añadidos para el lote nuevo aparecen como `ok` en los logs: cobertura, span desplazado, ID duplicado y fila ausente.

El workflow de integración global terminó en FAILURE por dos incidencias ajenas a Carpeta 1: una prueba de Carpeta 2 espera `0.5.0` pero recibe `0.6.0`; el typecheck de Carpeta 3 falla por carácter inválido en `src/narrative-event-entity-linking.ts:36`. No se modificaron esas carpetas. La validación propia de Carpeta 1 queda aprobada para ese commit; no se declara aprobada la integración cruzada. [Actions #46803876137](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803876137).



## 2026-12-01 — OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60

- **Contenido publicado:** 60 oraciones originales candidatas en los 30 idiomas base: 30 construcciones de foco contrastivo y 30 interrogativas indirectas/subordinadas (23 preguntas de contenido y 7 polares).
- **Archivo:** `1/data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_CONTRASTIVE_FOCUS_INDIRECT_QUESTIONS_60.md`.
- **Procedencia:** borradores originales asistidos por IA, redactados directamente en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false`; no se usaron fuentes de terceros.
- **Prevalidación durante generación:** 60 filas, 30/30 idiomas, 60 IDs únicos, dos filas por idioma, 0 errores de spans UTF-16. Tamaño: 97.139 bytes UTF-8.
- **Soporte:** verificador `scripts/verify-own-contrastive-focus-indirect-questions-60.mjs`; test `tests/own-contrastive-focus-indirect-questions-60.test.mjs`; comando `npm run verify:contrastive-focus-indirect-questions`.
- **Pruebas no ejecutadas en la sesión de publicación:** Node.js/npm, typecheck, build, suite y CI. No marcar los tests como PASS hasta observar ejecución real.
- **Estado:** aumenta CONTENIDO-30 en 60 borradores; revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico humano, no gold, no aprobado, sin integración. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
- **Continuidad:** siguiente tanda propuesta: 30 ejemplos de evidencialidad reportativa y 30 de reformulación/eco correctivo del discurso, uno de cada clase por idioma base.



## 2026-12-01 — OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60

- **Contenido publicado:** 60 oraciones originales candidatas en 30 idiomas base: 30 reportativas con fuente documental identificada y 30 de autocorrección/reformulación discursiva.
- **Archivo:** `1/data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_REPORTATIVE_EVIDENCE_DISCOURSE_SELF_REPAIR_60.md`.
- **Procedencia:** borrador original asistido por IA, escrito directamente en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false`; no se usaron textos/datasets de terceros.
- **Prevalidación de generación:** 60 filas, cobertura 30/30, 60 IDs únicos, dos por idioma y cero errores de spans UTF-16. Tamaño UTF-8: 104.191 bytes.
- **Soporte:** verificador `scripts/verify-own-reportative-evidence-discourse-self-repair-60.mjs`; prueba `tests/own-reportative-evidence-discourse-self-repair-60.test.mjs`; comando `npm run verify:reportative-evidence-discourse-self-repair`.
- **Pruebas no ejecutadas en la sesión de publicación:** Node.js/npm, typecheck, build, suite y CI. No afirmar PASS hasta que una ejecución real lo confirme.
- **Estado:** aumenta CONTENIDO-30 en 60 borradores; revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico, no gold, no aprobado, sin integración. No aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
- **Continuidad:** siguiente tanda propuesta: evidencialidad testimonial/observacional con testigo identificado y reformulación metalingüística, 30 por familia, sin duplicar las familias previas.



## Anexo de validación CI — 2026-12-02 UTC

El workflow [Cross-area contract integration #46805262186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46805262186), ejecutado sobre el commit `7edda6ad8ae70691c8aa5e392bfcbb8223fab00c`, confirmó para Carpeta 1:

- Typecheck/build independientes: **PASS**.
- Suite completa de Carpeta 1: **1.180/1.180 PASS**, 0 fallos y 0 omitidas.
- Los cuatro casos de este lote aparecen como `ok`: cobertura reportativa/autocorrección en 30 idiomas (test 887), rechazo de fuente con span desplazado (888), rechazo de IDs duplicados (test 889 dentro de la secuencia; el registro general de duplicados también se mantiene) y rechazo de expresión corregida con span desplazado (890).

El workflow global terminó en `failure` por el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36` informa TS1127 (carácter inválido) y errores sintácticos derivados. Carpeta 1 no presenta fallos en esta ejecución; no se modificó la carpeta de otra área. La integración cruzada permanece pendiente.


## CONTENIDO-30 — OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60

- **Datos nuevos:** 60 oraciones originales candidatas en los 30 idiomas base: 30 de observación testimonial auditiva directa con testigo identificado y 30 de reformulación metalingüística por precisión de palabra/etiqueta.
- **Archivo:** `1/data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`.
- **Ficha:** `1/docs/OWN_ORIGINAL_TESTIMONIAL_OBSERVATION_METALINGUISTIC_REFORMULATION_60.md`.
- **Procedencia:** borradores IA compuestos directamente en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false`; sin dataset de terceros.
- **Prevalidación:** 60 registros, 30/30 idiomas, 60 IDs únicos, dos por idioma y 0 errores de spans UTF-16. Tamaño 109.418 bytes.
- **Soporte:** `scripts/verify-own-testimonial-observation-metalinguistic-reformulation-60.mjs`; `tests/own-testimonial-observation-metalinguistic-reformulation-60.test.mjs`; comando `npm run verify:testimonial-observation-metalinguistic-reformulation`.
- **Ejecución Node/npm y CI:** pendiente de confirmación para este commit; no marcar PASS anticipadamente.
- **Límites:** revisión nativa/regional, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado ni integrado. Aumenta CONTENIDO-30; no cambia DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.



## Validación CI — ejecución #46806089532

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806089532), sobre la revisión que incluye estos datos, confirmó:

- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.184/1.184 PASS**, 0 fallos y 0 omitidas.
- Los cuatro tests añadidos por este lote aparecen aprobados: cobertura 30 idiomas (test 900), identidad del testigo con span desplazado (901), ID duplicado (902) y término corregido con span desplazado (903).

La integración general encontró un error independiente en el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36`, TS1127 (carácter inválido), junto con errores sintácticos derivados. En el momento de registrar esta nota, el workflow seguía en curso en otros pasos. No se modificó Carpeta 3.



## CONTENIDO-30 — OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60

- 60 oraciones originales candidatas: 30 de coordinación alternativa/disyuntiva y 30 de cláusulas consecutivas/resultativas de grado.
- Archivo: `1/data/own-language-packs/drafts/own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`.
- Ficha: `1/docs/OWN_ORIGINAL_ALTERNATIVE_COORDINATION_RESULTATIVE_CLAUSES_60.md`.
- Procedencia: borradores IA compuestos para el proyecto y directamente en cada idioma; `translatedFrom: null`, `externalTextCopied: false`, sin datasets de terceros.
- Prevalidación: 60 registros, 30/30 idiomas, 60 IDs únicos, 60 oraciones distintas, dos por idioma y 0 errores de spans UTF-16; 103.789 bytes UTF-8.
- Soporte: `scripts/verify-own-alternative-coordination-resultative-clauses-60.mjs`; `tests/own-alternative-coordination-resultative-clauses-60.test.mjs`; comando `npm run verify:alternative-coordination-resultative-clauses`.
- CI de la revisión actual pendiente; no declarar PASS hasta resultado real.
- Revisión nativa/regional, derechos y privacidad pendientes; no corpus humano/empírico, no gold, no aprobado ni integrado. Aumenta CONTENIDO-30; no cambia DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.



## Validación CI — ejecución #46806604951

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806604951), correspondiente al commit que registra el verificador npm de esta tanda:

- Typecheck/build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.188/1.188 PASS**, 0 fallos.
- Los cuatro tests nuevos aparecen aprobados: cobertura de disyunción/resultativas (821), coordinante desplazado (822), ID duplicado (823) y cláusula resultativa desplazada (824).

El workflow global terminó en `failure` por errores independientes en Carpeta 2: `src/source-acquisition-batch.ts:172` y `src/source-acquisition-gold-evaluation.ts:180`, ambos TS1002 (`Unterminated string literal`). No se modificó Carpeta 2. La suite y compilación de Carpeta 1 sí finalizaron satisfactoriamente.


## CONTENIDO-30 — DATA-75 marcadores de confirmación (2026-12-02)

- Se agregaron 60 borradores originales: 30 afirmativos y 30 negativos con marcador confirmatorio final, una pareja por idioma base.
- Datos/ficha/verificación: `data/own-language-packs/drafts/own-original-confirmation-tags-60-v0.1.0.jsonl`, `docs/OWN_ORIGINAL_CONFIRMATION_TAGS_60.md`, `npm run verify:confirmation-tags` y `tests/own-confirmation-tags-60.test.mjs`.
- Prevalidación de sesión: 60/60 filas, 30/30 idiomas y spans UTF-16 exactos. CI #46841259277 confirmó typecheck/build de Carpeta 1 PASS y suite 1.428/1.428 PASS, 0 fallos; verificador DATA-75 PASS (60 filas, 30/30 idiomas, 30 positivas/30 negativas; SHA-256 3949b12851e3f83f0ff0730e3ef58a91b14a3a6d92bf7d90522585c2fb3aad29). El workflow global falló por el build independiente de Carpeta 3; sus pruebas e integración quedaron omitidas.
- No corpus humano/empírico, no gold, revisión nativa/derechos/privacidad pendientes, fuera de manifiestos; no altera DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CONTENIDO-30 — DATA-76 preguntas retóricas (2026-12-02)

- Datos nuevos: 60 borradores originales candidatos en 30/30 idiomas base: 30 preguntas retóricas evaluativas negativas y 30 preguntas retóricas de afirmación evidente.
- Datos: data/own-language-packs/drafts/own-original-rhetorical-questions-60-v0.1.0.jsonl; ficha: docs/OWN_ORIGINAL_RHETORICAL_QUESTIONS_60.md.
- Soporte: scripts/verify-own-rhetorical-questions-60.mjs; tests/own-rhetorical-questions-60.test.mjs; comando npm verify:rhetorical-questions.
- Prevalidación: 60 filas, 30/30 idiomas, estrategias equilibradas, IDs/textos únicos y spans UTF-16 correctos; 105.365 bytes UTF-8.
- CI #46842562247 confirmó typecheck/build y suite completa de Carpeta 1: 1.436/1.436 PASS, 0 fallos; verificador PASS, SHA-256 40b6774004206acc7d988463ec8ff56f91977b91cc1776998c8966cfc5de486f.
- El workflow global terminó en FAILURE por errores TypeScript en el build independiente de Carpeta 3; su suite e integración cruzada quedaron omitidas.
- Procedencia y límites: borradores originales asistidos por IA, sin datasets de terceros; no corpus humano/empírico, no gold, revisión competente/derechos/privacidad pendientes, sin integración funcional. No cambia DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CONTENIDO-30 — DATA-77 felicitación/condolencia (2026-12-02)

- Se añadieron 60 borradores originales asistidos por IA: 30 felicitaciones por logro y 30 condolencias por duelo con ofrecimiento de compañía, cobertura 30/30 idiomas base.
- Archivos: `data/own-language-packs/drafts/own-original-congratulation-condolence-60-v0.1.0.jsonl`, `docs/OWN_ORIGINAL_CONGRATULATION_CONDOLENCE_60.md`, `scripts/verify-own-congratulation-condolence-60.mjs`, `tests/own-congratulation-condolence-60.test.mjs`; comando `verify:congratulation-condolence`.
- Prevalidación: 60/60 filas, 30/30 idiomas, IDs/textos únicos, spans UTF-16 exactos; 110081 bytes.
- Estado: candidate; revisión lingüística/cultural competente, derechos y privacidad pendientes; no corpus humano/empírico, no gold ni integrado. No incrementa DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-77 — validación final tras corregir el test (2026-12-02)

Workflow [#46843890130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46843890130), commit `a85472327f8223d2a23787d0269b311b9b793b94`:

- Carpeta 1 typecheck/build: **PASS**; suite completa: **PASS**.
- Carpeta 2 typecheck/build y suite: **PASS**; auditoría QA 30/97: **PASS**.
- Workflow global **FAILURE** por errores TypeScript del build independiente de Carpeta 3; su interpretación, suite e integración cruzada se omitieron.
- La primera suite fallida de DATA-77 llevó a corregir un import dinámico dentro de callback síncrono y a exigir unicidad global de oraciones. El JSONL y sus 60 textos no cambiaron.


## CONTENIDO-30 — DATA-78 invitaciones/ofrecimientos prácticos (2026-12-02)

- Se añadieron 60 borradores originales asistidos por IA, 30/30 idiomas base: una invitación a una actividad conjunta y un ofrecimiento de ayuda práctica por idioma.
- Archivos: `data/own-language-packs/drafts/own-original-invitation-practical-offer-60-v0.1.0.jsonl`, ficha `docs/OWN_ORIGINAL_INVITATION_PRACTICAL_OFFER_60.md`, verificador `scripts/verify-own-invitation-practical-offer-60.mjs`, suite `tests/own-invitation-practical-offer-60.test.mjs`; comando `verify:invitation-practical-offer`.
- Prevalidación: 60 filas, 30/30 idiomas, IDs/oraciones únicos y spans UTF-16 comprobados; 109828 bytes UTF-8.
- Estado: candidate, no corpus humano/empírico/gold ni integrado; revisión nativa/regional, cortesía, registro, derechos y privacidad pendientes. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Validación CI — DATA-78 / workflow #46845704754

[GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46845704754), commit de corrección `92697ce84e8d586fdfa703e4577a960dd6d7d058`:

- Carpeta 1 typecheck/build: **PASS**.
- Suite completa de Carpeta 1: **1.453/1.453 PASS**, cero fallos. Los nueve tests de DATA-78 pasaron (tests 998–1006), incluida la cobertura 30/30, los cinco rechazos de spans UTF-16, duplicados/procedencia y ejecución CLI del verificador.
- Carpeta 2 typecheck/build: **PASS**; suite: **1.027 PASS / 3 FAIL** por expectativas previas de DATA-70 sobre recuentos/fixtures e ingesta de textos. No son fallos de DATA-78.
- Auditoría de paquetes lingüísticos, validación de muestras base 30/30, ingesta local y auditoría QA 30/97: **PASS**.
- Workflow global: **FAILURE** por errores TypeScript del build independiente de Carpeta 3 y los tres tests DATA-70 de Carpeta 2. La interpretación de borradores, suite F3 e integración cruzada quedaron omitidas.
- Corrección aplicada en DATA-78: cinco tests negativos de span esperaban el mensaje de subcadena, pero la validación detecta antes la longitud UTF-16 incorrecta. Se corrigieron las expectativas; el JSONL y sus 60 oraciones permanecen sin cambios.


---

## Corte operativo actualizado — 2026-12-04

Se armonizó este registro con la CI más reciente que se inspeccionó en `main`. Los workflows de Área 1 y de integración aprobaron sus pasos técnicos; la adquisición/importación/entrenamiento externo quedó omitida. El estado no autoriza reutilizar artefactos de campañas anteriores. Los lanzadores históricos permanecen bloqueados. Véase [ESTADO_FASE_1_30_IDIOMAS.md](ESTADO_FASE_1_30_IDIOMAS.md) para los contadores, URLs de CI y gates de aceptación.
---

## Validación terminal de código e integración — 2026-12-04

**Commit validado:** `d3ef43a2f5668a1024b201357644a1fc9a5cd2be`.

- [Área 1 #47278461730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461730): `success`; build/type-check, auditorías Unicode, **2.005/2.005 pruebas**, benchmark, auditoría de los 30 paquetes propios y verificación de muestras originales. Node.js 26 en Ubuntu, Windows y macOS: `success`.
- [Integración transversal #47278461668](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461668): `success`; builds de las tres áreas, ingesta de recursos originales locales en Área 2, interpretación de borradores sintéticos originales en los 30 idiomas, suites: Área 1 **2.005/2.005**, Área 2 **1.204/1.204**, Área 3 **2.583/2.583**, integración real **23/23**.
- [Regresiones sintéticas y guards de política #47278461805](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461805): `success`.
- [Guardas de código histórico Common Voice #47278461678](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461678) y [hard-stop de launchers Windows #47278461629](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461629): `success`.
- La ejecución de adquisición/entrenamiento externo [#47278461768](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278461768) quedó `skipped`, conforme a `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`. No se descargaron ni incorporaron corpus externos.

**Interpretación:** la compilación, las suites técnicas y la integración entre áreas están verificadas. La aceptación lingüística gold sigue en **0/30 idiomas y 0/97 variantes**; estos PASS no equivalen a certificación de hablantes nativos, cobertura completa de variantes ni comprensión narrativa aprobada.



## 2026-12-05 — reactivación controlada del entrenamiento lingüístico con Tatoeba

- Se sustituyó la política de referencia-only por `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`: se autoriza entrenamiento/evaluación externos cuando el permiso de cada fuente cubre el uso.
- El registro `1/data/external-corpus/sources.json` ahora habilita exclusivamente texto Tatoeba con licencia por registro `CC0 1.0` o `CC BY 2.0 FR`; no audio. Se exige conservar atribución del colaborador, URL de sentencia y URL de licencia para CC BY, excluir licencias desconocidas/problemáticas y mantener staging privado.
- `1/scripts/external-corpus-policy.mjs` permite solo el pipeline Tatoeba con validación de manifiesto/licencia; CLDR, Common Voice, UD y otros importadores siguen bloqueados hasta tener adaptadores con auditoría equivalente.
- `1/scripts/acquire-tatoeba-corpus.mjs` valida la nueva autorización del propietario y el registro de fuentes. Se habilitaron comandos de adquisición, auditoría, preparación, lectura verificada y entrenamiento de perfiles n-grama.
- Workflow `.github/workflows/area-1-authorized-corpus-training.yml` activado para hasta 1.000 registros por idioma (30 idiomas solicitados), con salida agregada únicamente y sin subir corpus ni modelos.
- Workflow de entrenamiento run #47451774951: queued al documentar este estado; aún no se ha adquirido ni entrenado ningún registro. No declarar cobertura ni entrenamiento 30/30 hasta que finalice y se audite el resultado.
- Fuente oficial: Tatoeba indica que el texto usa por defecto CC BY 2.0 FR y que existe un subconjunto CC0; cada registro debe conservar su licencia y atribución. No se incluyen archivos de audio. Referencias: https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus y https://tatoeba.org/en/downloads.
- Tatoeba es un recurso de oraciones, útil para perfiles ortográficos y señales lingüísticas de RUNTIME-30; no sustituye textos narrativos completos ni evaluación de comprensión profunda de COMPRENSIÓN-30.


## 2026-12-05 — entrenamiento Tatoeba activo; CI de política aprobada

- La suite específica de regresión/política RUNTIME-30 #47452468668 terminó SUCCESS: build/type-check, 16/16 verificaciones de política y 151/151 regresiones sintéticas, 0 fallos.
- La ejecución completa de entrenamiento Tatoeba #47452468650 superó instalación, type-check, compilación, regresiones y benchmarks; está ejecutando adquisición/auditoría/entrenamiento privado. No hay resultado final todavía.
- Un intento anterior #47451774951 falló antes de adquirir datos porque tres tests conservaban rutas/expectativas antiguas. Se corrigieron esas pruebas y el nuevo run avanzó hasta el paso de adquisición/entrenamiento.
- No afirmar registros adquiridos, idiomas completados ni perfiles entrenados hasta recibir el resumen final del run #47452468650.


## 2026-12-05 — entrenamiento Tatoeba activo; CI de política aprobada

- La suite específica de regresión/política RUNTIME-30 #47452468668 terminó SUCCESS: build/type-check, 16/16 verificaciones de política y 151/151 regresiones sintéticas, 0 fallos.
- La ejecución completa de entrenamiento Tatoeba #47452468650 superó instalación, type-check, compilación, regresiones y benchmarks; está ejecutando adquisición/auditoría/entrenamiento privado. No hay resultado final todavía.
- Un intento anterior #47451774951 falló antes de adquirir datos porque tres tests conservaban rutas/expectativas antiguas. Se corrigieron esas pruebas y el nuevo run avanzó hasta el paso de adquisición/entrenamiento.
- No afirmar registros adquiridos, idiomas completados ni perfiles entrenados hasta recibir el resumen final del run #47452468650.


## 2026-12-05 — adquisición Tatoeba realizada; bloqueo preentrenamiento diagnosticado

- El run #47452468650 adquirió y auditó en staging privado 29.574 registros de texto repartidos en los 30 códigos de idioma solicitados. El resultado final fue `blocked-before-training`; `trainingExecuted=false`. Los datos temporales se limpiaron y no se generaron perfiles.
- Diagnóstico técnico: el generador de manifiestos aún ejecutaba la auditoría de Common Voice aunque esa fuente no está autorizada/activada. Se modificó `prepare-external-training-manifest.mjs` para incluir Common Voice solo si su fuente tiene permiso específico y licencias de entrenamiento habilitadas; el manifiesto Tatoeba-only registra Common Voice como `not-enabled`.
- Se actualizó la prueba de manifiesto para comprobar que Common Voice no se llama ni se incorpora mientras no tenga autorización propia.
- Se añadió diagnóstico agregado seguro al resumen del workflow para exponer estado de preparación, auditoría, manifiesto y lector sin imprimir sentencias.
- Run #47453785928 está en fase de type-check/regresiones; el paso de adquisición/entrenamiento aún no ha comenzado. Run posterior #47453913895 quedó en cola tras la corrección de YAML del resumen.
- No contar 29.574 registros como perfiles entrenados ni como comprensión semántica; confirmar el nuevo paso de entrenamiento antes de declarar éxito.

## 2026-12-05 — avance comprobado de RUNTIME-30: cruce morfosintáctico

**Implementación:** commit \`f2cdaf7ee1e5afbe2e72b51929f4550b900cc64a\`.

- La API documental ahora puede exponer \`grammaticalRelationProfiles\`, enlazando evidencia morfológica y dependencias sintácticas por offsets UTF-16 exactos.
- La reconciliación compara UPOS; conserva ambigüedades, señala conflictos y se abstiene cuando no existe evidencia aprobada. No equivale a análisis semántico ni a comprensión narrativa.
- CI #47458743871: **success**; Node.js 26 en Linux/macOS/Windows, build/typecheck, suite completa **2.129/2.129**, benchmark, auditoría de paquetes propios y muestras originales.
- CI #47458743855: **success**; regresiones sintéticas y guardas de política.
- Las siete nuevas pruebas específicas pasaron dentro de la suite completa (tests 748–754).
- **Límite vigente:** la aceptación lingüística humana independiente no queda certificada por estos resultados. La prueba end-to-end con dos paquetes verificados se ha añadido y espera validación CI del siguiente commit.
- **Próximo trabajo:** ejecutar ese recorrido E2E, y después ampliar concordancia/cláusulas y desambiguación contextual con evidencia revisada por idioma y variante.

## 2026-12-05 — RUNTIME-30: compatibilidad morfológica explícita y cierre de regresiones

- **Implementación funcional:** commit 18745ea3b61febbf9785c15b5d8b4e540ad196bb. Se amplió reconcileLanguageMorphosyntax para comparar rasgos UD FEATS explícitos en nsubj, amod y det, sin alterar las dependencias fuente.
- **Corrección semántica:** commit 6241c1c84690803a7eff88f0b0d6bc002c25bdf7. Un rasgo no marcado en un análisis morfológico existente queda not-applicable; unverified se reserva para evidencia morfológica ausente. Esto evita penalizar al inglés por determinantes sin marca de número y evita inferir concordancia cuando falta el análisis de un extremo.
- API: grammaticalRelationProfiles; runtime schema 1.4.0, engine 0.6.22; perfil cruzado schema 1.1.0, engine 0.2.0.
- Suite completa Área 1 #47461955295: 2.142/2.142 PASS, cero fallos; build/typecheck y benchmarks PASS; auditoría de paquetes propios de 30 idiomas y verificación de muestras originales PASS.
- Matriz Node.js 26 de #47461955295: Ubuntu, macOS y Windows 3/3 SUCCESS, incluidas las pruebas multilingües y Unicode.
- Regresiones de política/sintéticas #47461955347: 151/151 pruebas RUNTIME-30 y 16/16 verificaciones de política PASS.
- En el log de #47461955295 se confirma el caso end-to-end "verified morphology-syntax integration traverses all 30 base locales": PASS. Carga recursos morfológicos y sintácticos de prueba por los loaders verificados y procesa cada idioma mediante processLanguageDocument.
- Se corrigió el guard self-grep del workflow reference-only en el commit 42928eef3a64eee2602ee541c4b16a6f1e7c96a7. La nueva CI #47462197063 estaba en ejecución al registrar esta entrada.
- Ningún workflow de esta tanda adquirió ni entrenó con corpus externo; los pasos relacionados aparecen skipped conforme a OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03.
- La cobertura técnica no es aceptación gold: siguen pendientes revisión por hablantes competentes y conjuntos adjudicados para los 30 idiomas y variantes.

### Próxima implementación

- Preservar relaciones entre cláusulas y conectores desde las anotaciones sintácticas exactas.
- Ampliar diagnósticos de concordancia solo cuando existan rasgos explícitos comparables; mantener not-applicable, unverified, ambiguous y conflict separados.
- Avanzar interpretación contextual y pragmática como capas distintas; los tests sintéticos no se presentan como corpus humanos.

## 2026-12-05 — RUNTIME-30: preservación de relaciones entre cláusulas y CI integral

- **Entrega:** commits e73ef4b58bd3d4609dff2055132a863e1e449f98 y corrección de frontera 6331ccc7cbd627bd395b29f01b8ef6dc17326b28.
- Se añadió clauseEvidence al perfil de cada candidato sintáctico combinado: relación, construcción, lista de cláusulas con roles y texto, conector, spans UTF-16 absolutos y procedencia (referencia, evidencia de revisión, dos revisores, fecha y SHA-256).
- La validación re-comprueba cada span contra el texto original; admite spans anidados y rechaza spans cruzados, texto alterado, conectores incompletos y procedencia malformada. Las etiquetas temporales/causales se conservan como anotaciones del recurso; no se infiere causalidad.
- Runtime actualizado a schema 1.5.0 / engine 0.6.23; perfil morfosintáctico a schema 1.2.0 / engine 0.3.0.
- Área 1 #47462867490: **2.145/2.145 PASS**, 0 fallos; TypeScript/build, benchmarks, auditoría de paquetes propios y verificación de muestras originales PASS.
- Tests observados en log: 760 (conserva relación temporal, conector y procedencia), 761 (rechaza spans de fuente incorrectos), 769 (integración morfosintáctica 30/30 base) y 770 (preserva cláusula/conector a través de processLanguageDocument): PASS.
- Matriz Node.js 26: Ubuntu/macOS/Windows **3/3 SUCCESS**; Unicode, codificación y runtime multilingüe PASS.
- Política reference-only #47462867680: SUCCESS; el workflow no invoca adquisición de corpus externo. Los pasos de adquisición/entrenamiento quedaron omitidos.
- Cross-area #47462867501: builds independientes 1/2/3, auditoría paquetes propios 30/30, verificación muestras originales, ingesta local a Área 2 e interpretación de borradores sintéticos en 30 idiomas: PASS; la suite final de carpetas seguía en ejecución al actualizar esta entrada.
- La aceptación lingüística gold sigue separada: 0/30 bases y 0/97 variantes con validación humana independiente registrada.

## 2026-12-05 — alineación geométrica de cláusulas y dependencias; política externa en Área 3

- RUNTIME-30 amplió clauseEvidence con dependencyAlignment. Cada arco sintáctico se clasifica como within-same-clause, crosses-clause-boundary, root-attachment, partial-token-overlap u outside-annotated-clauses. Solo usa spans y arcos originales; no inventa dependencias ni significado causal.
- Si un token corta el límite de un span, se informa partial-token-overlap, se emite warning y el perfil del candidato queda parcial.
- Runtime schema 1.6.0 / engine 0.6.24; perfil cruzado schema 1.3.0 / engine 0.4.0.
- Área 1 #47464052607: **2.146/2.146 PASS**, 0 fallos; matrix Node.js 26 Ubuntu/macOS/Windows 3/3 SUCCESS; benchmark, auditoría de paquetes propios 30 idiomas y verificación de muestras originales PASS.
- Tests directos 760–762 y E2E 769–771 PASS; incluyen arco advcl que cruza de subordinada a principal y solapamiento parcial de tokens con span.
- Área 3 #47464355552: SUCCESS; los evaluadores externos LitBank/StorySparkQA quedan bloqueados antes de leer datos y los 29 registros históricos siguen en cuarentena.
- Área 2→3 #47464355519: SUCCESS; builds, suites, auditoría de escritos originales/duplicados e integración de consumidor aprobadas.
- No se adquirió ni procesó corpus externo. Cross-area contractual global #47464355540 seguía pendiente.

### 2026-12-05 — alineación de conector con tokens sintácticos

- Se añadió connectorTokenIds y connectorTokenAlignmentStatus al perfil de clauseEvidence.
- Estados: not-present, exact-token, multi-token-span, partial-token-overlap y outside-token-spans.
- Un conector multi-token se acepta solo cuando cubre por completo los tokens y coincide con sus límites externos. Un span que corta un token queda parcial y emite warning; no se corrige ni normaliza el texto.
- Runtime actualizado a schema 1.8.0 / engine 0.6.26; perfil de relaciones a schema 1.5.0 / engine 0.5.0.
- Se añadieron pruebas para conector de un token, conector multi-token y span parcial dentro de una palabra, además de la comprobación E2E del conector temporal.
- CI de esta actualización pendiente. No reutilizar el PASS previo de 2.146/2.146 como aceptación del cambio de alineación de tokens.


## Validación posterior a los cambios Unicode — 2026-12-05

- RUNTIME-30 matriz Node.js 26: Linux, macOS y Windows en `success` (typecheck/build, auditorías Unicode y pruebas de runtime multilingüe): [run 47476781143](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781143). El workflow completo terminó en `success`: suite completa de Área 1, benchmark y auditoría de los 30 paquetes de idioma propios también aprobados.
- Regresiones sintéticas y política de no adquisición: `success` [run 47476781080](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781080). Guardas de fuentes/licencias y fixtures propios: `success` [run 47476781059](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781059).
- Próximos pasos: esperar el cierre del job completo de RUNTIME-30; comprobar el contrato transversal en [run 47476781145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781145); mantener adquisición/importación/entrenamiento de corpus externos deshabilitados.


## 2026-12-05 — regresión Markdown con separadores Unicode

- Se añadió una prueba de integración sintética que combina encabezado, lista y párrafo Markdown separados por U+2028/U+2029; verifica tipos de bloque, numeración de líneas y reconstrucción exacta del texto original.
- La primera ejecución detectó un fixture con escape duplicado; se corrigió el literal y el workflow de regresión/política de fuentes terminó en `success`: [run 47477521194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477521194). La verificación de política reference-only también terminó en `success`: [run 47477521184](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477521184).
- La matriz completa de runtime y el contrato transversal seguían en ejecución al documentar este avance. Mantener la adquisición de corpus externo deshabilitada.


## 2026-12-05 — regresión de cercas Markdown con separadores Unicode

- Se amplió la cobertura sintética para comprobar que U+2028 dentro de una cerca de código y U+2029 como cierre de línea conservan el bloque de código, permiten reconocer el encabezado siguiente y reconstruyen exactamente el texto original.
- Se corrigió un escape duplicado en el fixture antes de la validación final; el test debe validarse en el workflow completo de RUNTIME-30, no solo en la comprobación de política reference-only.
- La suite previa de regresión/política y la verificación reference-only pasaron en [run 47478046972](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478046972) y [run 47478046999](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478046999); no incluyen el último fixture de cercas Unicode.
- Validación completa del fixture corregido: suite Área 1 y benchmark `success`; matriz Node.js 26 Linux/macOS/Windows `3/3 success`; typecheck/build y auditorías Unicode `success`; auditoría de los 30 paquetes de idioma propios `success`: [run 47478381141](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478381141). Política reference-only y regresiones sintéticas: `success` [run 47478381149](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478381149). Mantener adquisición externa deshabilitada.


## 2026-12-05 — plantillas de raíz explícitas para morfología no concatenativa

- Se añadió `radicalTemplate` al contrato de paradigmas revisados. Los marcadores `{1}`…`{5}` sustituyen clusters de grafema Unicode del lema, con orden inicial obligatorio, repetición explícita permitida y raíz de tamaño exacto.
- Pruebas sintéticas del árabe: raíz `كتب` → `كَتَبَ`; patrón con radical duplicado desde `درس` → `دَرَّسَ`. Una raíz cuadrilítera no recibe una regla trilítera; plantillas incompletas, desordenadas, identidad o mezcladas con sustitución irregular se rechazan.
- Archivos: `src/language-morphology-paradigms.ts`, `src/language-morphology.ts`, `tests/language-morphology.test.mjs`, `docs/LANGUAGE_MORPHOLOGY_RUNTIME.md`. Commit: `41c38598dca4b389221a0077ef6a8085fc23d040`.
- La prueba específica de RUNTIME-30 registró 151/151 regresiones sintéticas y 16/16 controles de política PASS; build de Área 1 y matriz Node.js 26 Ubuntu/Windows/macOS PASS. La suite completa detectó un único fallo documental: la aserción del índice exigía fechas/IDs antiguos. Resultado observado: 2.232/2.233; no declarar la suite completa aprobada hasta repetirla tras corregir el test.
- Política de corpus: los pasos de adquisición/importación/entrenamiento siguieron deshabilitados y omitidos.
- Esta capacidad es una herramienta explícita y acotada, no un extractor de raíces árabes ni un analizador semítico completo. Los ejemplos son sintéticos; aceptación humana sigue 0/30 idiomas y 0/97 variantes.


## 2026-12-05 — RUNTIME-30: regresión end-to-end de cinco capas en 30 idiomas

- **Cambio de código:** se añadió `tests/language-document-multilayer-30-integration.test.mjs`. La prueba carga, mediante los cinco loaders verificados, recursos sintéticos propios para morfología, sintaxis, significado contextual, marcos/roles semánticos y pragmática; después ejecuta los 30 idiomas base por la API pública `processLanguageDocument`.
- **Cobertura exigida por idioma:** perfiles morfológico, sintáctico, morfosintáctico, contextual, de roles semánticos y pragmático; coincidencia de la plantilla sintáctica, resolución contextual, mapeo explícito de rol y offsets UTF-16 de origen. La prueba no acepta una ejecución rechazada ni recursos sin pasar por los loaders de integridad/revisión.
- **Integración de CI:** `npm run verify:runtime-30` incluye ahora la nueva suite. El ejecutor global de pruebas la descubre automáticamente al ser un archivo `.test.mjs`.
- **Naturaleza de la evidencia:** son fixtures de contrato originales/sintéticos, no ejemplos adjudicados ni corpus humanos. Los revisores usados por los paquetes de test son identidades sintéticas de prueba; no representan revisión real de hablantes. Este caso demuestra cableado técnico y no eleva la aceptación lingüística de 0/30.
- **Documentación corregida:** `docs/EXTERNAL_CORPUS_TRAINING_POLICY.md` queda expresamente marcado como histórico/supersedido y alineado con `AGENTS.md` y `PROJECT_PERMISSIONS.md`. No se adquirió, importó ni procesó corpus externo.
- **Validación:** commit preparado; CI y ejecución local pendientes. Como el entorno de esta sesión no pudo clonar GitHub para ejecutar npm localmente, no se declara PASS hasta observar el workflow sobre este commit.
- **Siguiente paso:** corregir cualquier fallo que informe la suite; comprobar build/typecheck, workflow Área 1, matriz multiplataforma y prueba transversal; mantener revisión lingüística independiente y aprobación gold como gates separados.

 
## 2026-12-05 — RUNTIME-30, cinco capas en desarrollo simultáneo

**Ámbito de esta tanda:** exclusivamente `1/` RUNTIME-30. Las cinco áreas de desarrollo se trabajan en paralelo dentro del runtime.

1. **Morfología y sintaxis.** `language-morphosyntax-relations.ts` preserva en cada arista de dependencia los análisis morfológicos explícitos del predicado VERB/AUX (UPOS y FEATS presentes: Tense, Aspect, Mood, VerbForm, Voice, etc.). Estados conflictivos/ambiguos/no disponibles se conservan; no se rellenan rasgos ausentes.
2. **Significado contextual.** `language-semantic-context.ts` acepta `maxCueDistanceUtf16` opcional y validado (1–4096), busca la pista elegible más cercana y descarta contexto distante. La falta de evidencia mantiene abstención.
3. **Relaciones gramaticales y semánticas.** `language-semantic-relations.ts` conserva todos los análisis morfológicos del argumento en cada rol semántico (lema, UPOS, FEATS, referencias de entrada/recurso), incluidos homógrafos, ambigüedad y conflicto.
4. **Ambigüedad, idiomatismos, pragmática y matices culturales.** `language-pragmatics.ts` usa una ventana contextual opcional; conserva expresiones candidatas cuando falta evidencia, empates ambiguos, literal/figurado, registro y nota cultural ligada a la variante.
5. **Validación independiente.** `scripts/runtime-30-human-validation-intake.mjs` y sus tests establecen el formato para 30 idiomas × 5 dimensiones, dos revisores independientes, evidencia de competencia/variante y adjudicador distinto. Estado deliberadamente no certificado hasta autenticar externamente identidades y credenciales. Aceptaciones gold acreditadas: 0/30.

**Corpus real autorizado:** política `OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05`; lista cerrada en `data/external-corpus/authorized-literature-sources-v1.json` con 27 obras CC0 1.0 fijadas a commit, dos obras Project Gutenberg PD-US y un escaneo original indonesio PD de 1918. Tatoeba, Common Voice, UD y todas las fuentes genéricas no listadas siguen bloqueadas. OCR indonesio marcado como no revisado.

**Adquisición/entrenamiento:** `scripts/acquire-train-approved-literature-runtime30.mjs` verifica la lista/licencias/procedencia, descarga en memoria, ejecuta RUNTIME-30 sobre texto real, conserva solo perfil estadístico de n-gramas hasheados y reporte con hashes/métricas; texto bruto no se guarda ni se sube. El workflow privado está en `.github/workflows/area-1-runtime30-licensed-literature-training.yml`.

**Pruebas confirmadas en esta tanda:** TypeScript build y los guards/pruebas del permiso estrecho, extractores e intake humano pasaron en CI para la revisión más reciente. El workflow de adquisición real está en ejecución/reintentándose tras corregir errores de muestreo, ruta privada y validación de idioma; hasta su resultado final no se registra ningún idioma como adquirido/entrenado en 30/30. Los intentos anteriores fallidos se conservaron como fallos, no se presentaron como éxitos.

**Límites:** los tests propios/sintéticos verifican contratos; los textos descargados verifican ingestión y reconstrucción, no verdad lingüística. El perfil de caracteres no es un LLM ni demuestra comprensión morfológica, sintáctica, semántica, pragmática o cultural. Los paquetes de datos propios listados en `own-language-packs/registry.json` siguen `tracking-only` y con revisión pendiente; no se cargan como recursos aprobados.

**Próximos pasos paralelos:** terminar adquisición/entrenamiento real y revisar hashes/métricas; cruzar fragmentos reales con recursos aprobados cuando exista evidencia de revisión; ampliar pruebas de flexión, orden, argumentos, polisemia, modismos y pragmática por variante; generar casos Gold y obtener dos revisiones competentes y una adjudicación externa por idioma y dimensión.


## 2026-12-05 — corrección de muestreo exacto del entrenamiento literario autorizado

- La primera ejecución real del entrenador procesó las 30 fuentes allowlist y superó las 27 pruebas del entrenador, pero la creación final del perfil se detuvo en inglés: el muestreador repartía 3.993 puntos de contenido en ocho ventanas y añadía siete saltos de línea, devolviendo 3.999 puntos cuando el mínimo contractual era 4.000.
- Corregido el reparto del presupuesto: las ventanas distribuyen el resto y ahora producen exactamente el máximo solicitado (4.000 o 6.000 puntos de código Unicode) cuando la fuente tiene longitud suficiente.
- Se añadió una regresión que verifica ambos límites exactos.
- La ejecución anterior se cerró con fallo controlado y borrado exitoso de temporales; no se publicó perfil ni texto fuente.
- Commits: corrección `c68ec67a`; prueba `8a1dca8b`. La nueva ejecución de entrenamiento debe confirmar el resultado integral antes de declarar el perfil creado.


- Revisión adicional del muestreo: además del ajuste de 3.999→4.000 puntos, se corrigió la distribución de huecos para que las ocho ventanas sean disjuntas y no dupliquen caracteres cuando la fuente supera por poco el presupuesto. Se añadió una prueba de unicidad de los 3.993 puntos de contenido y cobertura de los extremos del texto.
- Commits adicionales: muestreo sin solapamiento `232ba14a`; regresión `cc647ac9`. Requiere nueva ejecución integral.


## 2026-12-05 — revalidación del entrenamiento tras corrección de compilación

- Las ejecuciones RUNTIME-30 de los commits anteriores `cef12ab8` fallaron antes de adquirir fuentes: el type-check de `language-document-runtime.ts` refería por error a `parsed.document.text`, propiedad inexistente en `ParsedRuntimeInput`.
- La rama actual usa el documento canónico ya construido (`document.text`) en los dos análisis de contexto de bloque; se verificó en el archivo de `main`.
- Se solicita una nueva ejecución de build, guardias de política y entrenamiento sobre la rama corregida. No se considera que las fuentes hayan sido adquiridas ni que el perfil haya sido creado hasta que el workflow termine con éxito.

### Especialista lingüístico — trazabilidad de brechas por capa

- El adaptador del especialista ahora devuelve una evidencia explícita `unavailable` para cada capa solicitada sin perfiles del runtime, en lugar de devolver una lista vacía que ocultaba qué subsistemas no tenían recursos.
- Las abstenciones conservan idioma, capa, versión y razón; las capas con análisis continúan preservando spans y procedencia.
- Añadida regresión para las siete capas especializadas (morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática y ambigüedad).
- Esta mejora es observabilidad/contrato, no una afirmación de que existan recursos lingüísticos profundos para los 30 idiomas.



### Integración de contexto y evaluación estadística — nueva iteración

- El motor neuronal incorpora `contextBefore` al contexto del fragmento y excluye `contextAfter` para evitar fuga futura. Se conserva el tamaño de ventana y se informa únicamente si se usó contexto previo, nunca el texto.
- El adaptador estadístico expone rango y log-likelihood del idioma base solicitado, incluso para tags regionales como `en-GB`, manteniendo el conjunto de candidatos y sin asignar idioma ni confianza.
- Añadidas regresiones para ranking estadístico por idioma y resolución regional, y para uso de contexto previo sin fuga de contexto futuro.
- Estos cambios están en main; sus gates de CI están ejecutándose. No se declaran aprobados hasta que finalicen las suites completas.


## 2026-12-06 — verificación de la iteración contextual y entrenamiento real en ejecución

- **RUNTIME-30 completo:** CI `47615458733` terminó en éxito: 2.343 pruebas de Área 1 aprobadas, 0 fallidas; build/type-check y conformidad Unicode en Linux, Windows y macOS. Incluye regresiones del contexto neuronal precedente sin fuga futura y el rango estadístico por idioma/tag regional.
- **COMPRENSIÓN-30:** CI `47615661154` terminó en éxito: 2.874 pruebas aprobadas, 0 fallidas. Se alineó el manifiesto del lote histórico de 29 documentos para que su cuarentena no se confunda con la autorización general de nuevas fuentes externas.
- **Entrenamiento real de las 30 obras:** workflow `47615458721` pasó compilación, verificación de allowlist y creación de almacenamiento temporal privado; está ejecutando adquisición de las 30 fuentes, entrenamiento estadístico/neural y verificación de runtime. No hay aún un reporte final ni se publican métricas de adquisición hasta que termine.
- La ejecución anterior `47613339752` quedó sin actualización durante un periodo prolongado; se aisló el grupo de concurrencia del entrenamiento actual para que la nueva ejecución no dependa de esa cola antigua. La ejecución vigente no sube texto bruto ni checkpoints al repositorio y elimina los archivos privados temporales al finalizar.
- **No declarar todavía entrenamiento real terminado:** el paso de adquisición/entrenamiento sigue activo; el 75/25 holdout es interno a cada obra, no gold independiente.

## 2026-12-06 — contexto neuronal con embeddings de posición relativa v0.3.0

- El motor neuronal propio evolucionó a `runtime30-position-aware-char-context-v3`: incorpora vectores aprendidos para cada distancia dentro de la ventana de cuatro puntos de código. El orden local ya no se pierde al promediar embeddings de caracteres sin posición.
- Entrenamiento, inferencia y evaluación holdout usan la misma codificación posicional; los gradientes actualizan embeddings de caracteres, idioma y posición. Se valida tamaño y finitud de los parámetros.
- Añadida regresión que comprueba que las cuatro posiciones tienen parámetros diferenciados. Actualizada la documentación del checkpoint y de la incompatibilidad con el esquema v2.
- **Límite:** sigue siendo predicción de siguiente punto de código, no un parser morfosintáctico ni un modelo semántico/pragmático. Las otras capas continúan en el motor especializado y la evaluación IA.
- **CI pendiente** para la versión v0.3.0; no declarar build/tests aprobados hasta que finalice la ejecución del commit actual.

## 2026-12-06 — adquisición y entrenamiento real de las 30 fuentes; reentrenamiento posicional v0.3

- **Ejecución real aprobada:** workflow `47615458721` terminó en éxito. Adquirió y validó las 30 fuentes exactas de la allowlist, 30/30 idiomas, con 180.000 puntos de código muestreados. El perfil estadístico consumió 150 registros y verificó que el runtime aceptara los 30 perfiles.
- El modelo neuronal v0.2 usado en esa ejecución entrenó 134.970 ejemplos y evaluó 44.970 ejemplos del 25% final reservado de las mismas obras; pérdida final 2.568418 y NLL holdout 2.861644. Checkpoint SHA-256 `cfc1f28bec6c38c5f18e65def43b9480ffd3bd8c3bb1080e95216fa034332d97`. El checkpoint y los textos permanecieron en temporal privado y se eliminaron al terminar; no hubo artefactos públicos ni validación gold independiente.
- **Nueva arquitectura v0.3:** el modelo ahora aprende embeddings relativos de posición en su ventana de cuatro caracteres; entrenamiento, inferencia y evaluación usan la misma representación. El bundle de prueba ejercitó estadístico, neuronal y especialista en los 30 idiomas.
- **CI integrado aprobado:** workflow `47617243826` terminó en éxito: Área 1 **2.344/2.344** pruebas; guard de política **9/9**; Área 2 **1.314/1.314**; Área 3 **2.874/2.874**; integración transversal **34/34**. Build de las tres áreas, auditoría 30/97 e ingestión de recursos propios también completados.
- **Reentrenamiento con v0.3 y validación real del bundle:** workflow `47617808857` iniciado con el grupo de concurrencia v3. Está ejecutando de nuevo la adquisición privada de las 30 fuentes; todavía no hay métricas finales de esta nueva versión.
- Límite: un libro por idioma y un holdout interno no demuestran generalización, competencia morfosintáctica/semántica ni gold independiente. El especialista debe abstenerse cuando no haya recursos lingüísticos revisados.
## 2026-12-06 — evaluación de corpus más representativa

- El pipeline de entrenamiento autorizado ahora usa holdout estratificado dentro de cada obra: 16 bloques contiguos, cada cuarto bloque reservado para evaluación; 75% entrenamiento / 25% holdout, distribuidos a lo largo del texto.
- Los textos brutos continúan transitorios y no se guardan en repositorio, logs ni artefactos públicos. Los perfiles y pesos derivados siguen siendo privados.
- El informe de entrenamiento pasa a schema 1.3.0 e incluye estrategia, proporciones y disjunción de muestras.
- Pruebas añadidas para comprobar cobertura del inicio, medio y final, ausencia de pérdida/duplicación y configuración inválida.
- Limitación conservada: el holdout es de la misma obra, por lo que no sustituye validación independiente por obras/autores ni evaluación humana.


## 2026-12-06 — integridad de locales en checkpoints neuronales

- **Implementación:** `1/src/runtime30-neural-engine.ts` ahora valida que cada etiqueta de idioma almacenada en un checkpoint sea una etiqueta canónica exacta del catálogo RUNTIME-30. Se rechazan etiquetas desconocidas o no canónicas al cargar/validar el checkpoint; ya no basta con que el campo sea una cadena no vacía.
- **Regresión añadida:** `1/tests/runtime30-neural-engine.test.mjs` modifica un checkpoint serializado para introducir `en-ZZ` y comprueba que el parser lo rechace por integridad.
- **Commits en main:** implementación `0367ab35d7883819c170b1158f7bef1bef932771`; prueba `154678b5770184b4a94fc25a06fe387b766b9c66`.
- **Estado de validación:** la modificación está subida a `main`; CI/build/typecheck y la suite específica deben confirmarse en los workflows disparados por estos commits. No se declara todavía PASS ni se atribuye este cambio a una mejora de calidad lingüística.


## 2026-12-06 — corrección de coherencia del estado público y repetición CI

- La primera ejecución de la regresión sintética/política terminó con **348/349 pruebas**. El fallo no estaba en TypeScript ni en el checkpoint: el test de consistencia exigía la línea explícita `Evaluación lingüística RUNTIME-30: pendiente de medición AI-evaluated`, ausente en el README raíz aunque la directiva ya explicaba que la medición estaba pendiente.
- Se corrigió el README raíz para mostrar ese estado explícitamente y se reforzó el test para comprobar la línea exacta.
- Commit de corrección documental: `7b540ab261e8855a1b6404b0d687550f57afe4e4`; regresión de coherencia: `c3842b8d8a0a0df0157c2bd41d0d7d38bbe0ba2a`.
- La repetición de CI debe ejecutarse sobre el commit posterior a estas correcciones. El fallo inicial queda conservado como fallo, no se transforma retroactivamente en PASS.


## 2026-12-06 — entrenamiento real v0.3, límites y corrección de fronteras del corpus

### Evidencia de entrenamiento ya completado

La ejecución [RUNTIME-30 training #47617808857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47617808857) terminó en **success** sobre el commit `0243509273d9c8a9f06cbef6475fd6fd3036cbc2`. El job adquirió temporalmente las 30 obras exactas de la allowlist, validó 30/30 idiomas, entrenó el perfil estadístico y el modelo neuronal propio, probó el bundle y eliminó los archivos privados en el paso de limpieza.

- Muestra: 6.000 puntos de código por idioma; 180.000 en total. División intercalada: 4.500 para entrenamiento y 1.500 para holdout por idioma.
- Motor estadístico: 30 perfiles lingüísticos, 150 registros n-gram y perfil privado de 6.898.255 bytes.
- Motor neuronal v0.3: 30 etiquetas de entrenamiento, 134.970 ejemplos de siguiente punto de código, 1 época, pérdida final 2,570987; holdout interno de 44.970 ejemplos, NLL 3,050505.
- Integración: perfil estadístico consumido en 30/30 idiomas; bundle de los tres motores ejecutado sin fallos en 30/30 idiomas.
- Checkpoint neuronal: 50.631 bytes, SHA-256 `54e9bed5d8460b46760145e2b117a452f75c7ceb021db0623801875a1571b3e9`. Se creó únicamente en almacenamiento temporal privado del runner y se eliminó al terminar el job. **No existe todavía retención persistente en un almacén privado duradero**; esa parte permanece pendiente.
- No hubo validación gold independiente. El holdout es del mismo texto de cada obra, no prueba generalización entre obras, dialectos o géneros.

### Límites que permanecen

El modelo neuronal es un predictor propio de siguiente punto de código con ventana de cuatro caracteres, embeddings de idioma y posición; no es un LLM ni un parser semántico/sintáctico. Se entrenó una etiqueta por idioma base/fuente, no las 97 variantes por separado. La evaluación lingüística AI-evaluated por idioma, variante y capa sigue pendiente de medición. El especialista continúa dependiendo de recursos lingüísticos exactos revisados y debe abstenerse cuando no existen; el bundle ejecutado no equivale a que todas las capas estén cubiertas.

### Mejoras incorporadas después de esa ejecución

- Checkpoint: la carga ahora rechaza etiquetas de idioma desconocidas o no canónicas; se añadió regresión para `en-ZZ`.
- Allowlist: se mantiene exactamente la lista cerrada de 30 fuentes; ahora registra explícitamente `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06`, creación privada de checkpoints permitida y publicación/commit público prohibidos.
- Integridad del corpus: el holdout intercalado conserva cada bloque contiguo como secuencia independiente. Los bloques de entrenamiento ya no se concatenan artificialmente entre huecos del holdout, evitando n-gramas y transiciones neuronales inventadas entre fragmentos no contiguos. Los chunks estadísticos se cortan por puntos de código Unicode, no por unidades UTF-16.
- Reporte de entrenamiento: schema `1.4.0`; expone métricas holdout estadístico, NLL neuronal, número de secuencias y política de fronteras.

### CI comprobada y CI pendiente

- [Regresión sintética/política #47626457831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47626457831): **349/349 pruebas, 0 fallos**.
- [Regresión sintética/política #47626514925](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47626514925): **349/349 pruebas, 0 fallos**, incluyendo la nueva metadata de autorización.
- En el commit `46fcf29601151ffd26a407ac7cef5fea7eb2b1ae`, build, normalización Unicode y matriz Node.js 26 en Ubuntu, Windows y macOS pasaron. La suite completa de Área 1 y la integración transversal se interrumpieron por commits posteriores; la validación del código más reciente `82204190ec0e7fbb58886e70795a8b37bfc3be1a` está pendiente.
- La repetición del entrenamiento con el registro y la segmentación corregidos está en cola detrás de una ejecución anterior; no se atribuyen sus resultados a la versión nueva hasta que termine.

Commits de la mejora de fronteras y métricas: `837ac2e472eec20579e8486dbe5504cb0aedf884`, `46fcf29601151ffd26a407ac7cef5fea7eb2b1ae`, `2743194c4e4537d02a44f19aad9b04dc9d0459f6`, `82204190ec0e7fbb58886e70795a8b37bfc3be1a`.


## 2026-12-06 — ejecución simultánea y estado verificable de RUNTIME-30

- Catálogo de adquisición: el registro vigente `1/data/external-corpus/authorized-literature-sources-v1.json` contiene **136 fuentes** y cubre los **30 idiomas base**. Su política declara entrenamiento estadístico y neuronal propio permitido; cada obra sigue sometida a validación individual de derechos, idioma, procedencia y hash. Este recuento describe la allowlist, no obras ya descargadas ni ejemplos ya entrenados.
- Motor estadístico, motor neuronal propio y preentrenamiento especialista: el workflow de adquisición/entrenamiento `#47649398007` continúa ejecutándose sobre un commit anterior (`0a78856`); su etapa de adquisición/entrenamiento no ha terminado y los logs/artifacts no están disponibles mediante la consulta actual. No se atribuyen sus resultados a `main` actual ni se afirma checkpoint persistente sin confirmación.
- Integración: workflow transversal `#47650511715` en ejecución sobre `c74eba7`; resultado pendiente.
- Calidad de código: workflow `#47650511680` finalizó SUCCESS con compilación/guardas y **352/352 pruebas** aprobadas. Esto valida regresiones del runtime, no comprensión lingüística completa ni entrenamiento con 136 fuentes.
- Nuevo entrenamiento para `c74eba7`: workflow `#47650511678` está en cola; aún no tiene jobs visibles. La ejecución anterior de entrenamiento y esta nueva ejecución no se cuentan como finalizadas.
- Los cuatro frentes continúan en paralelo: (1) adquisición y perfiles estadísticos; (2) entrenamiento neuronal propio; (3) señales lingüísticas especializadas; (4) orquestación y evaluación. La cobertura de catálogo no equivale a evaluación de las 97 variantes; las capacidades semánticas, pragmáticas y culturales requieren evaluación anotada adicional.
- Privacidad: no se publican textos de corpus, OCR, perfiles privados ni checkpoints en el repositorio o artefactos de CI.


## 2026-12-06 — eliminación de adquisición/entrenamiento automático duplicado

- Se detectaron dos workflows automáticos que adquirían y entrenaban los mismos corpus en paralelo: `.github/workflows/runtime30-authorized-literature-training.yml` y `.github/workflows/area-1-runtime30-licensed-literature-training.yml`. Esto duplicaba descargas/trabajo de CPU y hacía competir los ciclos de entrenamiento privado.
- Se dejó `runtime30-authorized-literature-training.yml` como ejecución manual de respaldo. El workflow canónico automático y programado queda siendo `area-1-runtime30-licensed-literature-training.yml`, que restaura/guarda el bundle privado cifrado cuando los tres secretos de almacenamiento están configurados y entrena estadística, red neuronal propia y especialista.
- Cambio de workflow: commit `d0df99b5a68166b65122b8bafe9afba6f0810e9f`.
- Esto evita nuevas ejecuciones automáticas duplicadas; no demuestra por sí mismo adquisición ni entrenamiento. Los ciclos cancelados anteriores no se cuentan como completados y el ciclo activo anterior sigue necesitando cierre, métricas y verificación de limpieza.
- No se amplió la allowlist en este cambio ni se alteró la política de derechos. La documentación de la allowlist (136 fuentes/30 idiomas) sigue siendo un inventario autorizado, no un recuento de obras efectivamente entrenadas.

---

## 2026-12-06 — continuidad del entrenamiento privado en main

- Auditoría de ejecución: las ejecuciones recientes del workflow de adquisición/entrenamiento RUNTIME-30 quedaron canceladas durante su paso principal. La causa operativa era `concurrency.cancel-in-progress: true`: cada nuevo commit coincidente con los filtros podía cancelar una adquisición/entrenamiento todavía activo.
- Corrección aplicada directamente en `main`: commit `747635f40ed8e9d72e788c3ba191495c1b98adb8`. El workflow `.github/workflows/area-1-runtime30-licensed-literature-training.yml` ahora usa `cancel-in-progress: false`; el límite de ejecución de 45 minutos sigue acotando cada ciclo. Así, los cambios posteriores no interrumpen el ciclo activo; el siguiente queda en cola.
- Verificación del cambio: el commit existe en GitHub y la versión de `main` contiene `cancel-in-progress: false`. La consulta inmediata de ejecuciones para ese commit todavía no devolvió un run; no se declara que la nueva adquisición/entrenamiento haya comenzado ni que haya pasado.
- No se añadieron ni ampliaron fuentes en esta tanda. La allowlist vigente se conserva sin cambios; el entrenamiento continúa limitado a cada obra que haya superado su verificación individual CC0 1.0/dominio público.
- Persistencia: el workflow solo restaura/guarda checkpoints si están configurados los tres secretos del almacén privado. Si no están configurados, entrena desde cero y elimina los artefactos temporales al final; no se debe describir ese modo como entrenamiento continuo persistente.
- Siguiente verificación: confirmar que el workflow nuevo se inicia, observar adquisición por obra, entrenamiento estadístico/neural/especialista, ejecución de los tres motores en 30 idiomas y limpieza; registrar el resultado y los hashes sin publicar corpus ni pesos.

---

## 2026-12-06 — reanudación de RUNTIME-30 con inventario ampliado y cuatro frentes en paralelo

### Inventario de fuentes autorizado

- Se comprobó directamente el registro `1/data/external-corpus/authorized-literature-sources-v1.json`: **136 entradas candidatas**, en los **30 idiomas base**, con esta composición: 102 archivos/obras de la colección de clásicos fijada a commit; 31 archivos sentence-collector de Common Voice declarados CC0; dos obras de Project Gutenberg; un escaneo indonesio de dominio público con OCR.
- Distribución observada: entre 2 y 15 entradas por idioma. No es una cobertura equilibrada. Las 136 entradas no equivalen a 136 obras ya descargadas ni entrenadas; la adquisición comprueba cada entrada individualmente antes de permitir que contribuya.
- El registro no se amplió en esta tanda y no se habilitaron fuentes por el mero nombre de una colección. Se mantienen las reglas de derechos por obra/recurso, pin de versión, procedencia, hash, privacidad y ausencia de código/modelos/pesos externos.
- Se corrigió el inventario obsoleto de `AGENTS.md` (91 entradas) para reflejar las 136 candidatas y su desglose, dejando explícito que no son todas adquisiciones ejecutadas.

### Correcciones operativas del entrenamiento

- Workflow `.github/workflows/area-1-runtime30-licensed-literature-training.yml`: `cancel-in-progress: false` para que los commits posteriores no cancelen una adquisición/entrenamiento activo; `timeout-minutes: 90` para permitir procesar el inventario ampliado; se quitó la entrada obsoleta `package-manager-cache` de `setup-node`.
- Commits: `747635f40ed8e9d72e788c3ba191495c1b98adb8` (no cancelar ejecuciones activas), `d43162f717ad705a4a337b9cc368e79ba2b9984c` (ventana de 90 minutos y limpieza de configuración) y `c29c2733825d0e7517c0d13d16134bec1eadda7b` (inventario de fuentes en instrucciones).
- La consulta de ejecuciones asociadas a los dos últimos commits no devolvió una ejecución nueva al momento de esta anotación. Por tanto, el entrenamiento del inventario actual de 136 entradas **no se declara iniciado ni completado** en esta tanda.

### Evidencia histórica que se mantiene separada

- El workflow exitoso `#47617808857` adquirió y entrenó históricamente 30 fuentes reales (una por idioma): 30 idiomas procesados, 150 registros estadísticos, 134.970 ejemplos neuronales, 1 época, pérdida final 2,570987 y NLL holdout 3,050505. El runtime verificó los 30 perfiles y el bundle de motores en 30/30 idiomas.
- Ese resultado prueba un ciclo real anterior con 30 fuentes; no prueba el entrenamiento de las 136 entradas actuales, ni las 97 variantes, ni persistencia de checkpoint entre ejecuciones. Los artefactos temporales fueron eliminados al terminar el runner.

### Trabajo simultáneo y límites actuales

1. **Estadístico:** el entrenador real consume muestras de fuentes verificadas y genera perfiles de n-gramas Unicode. Sigue siendo evidencia ortográfica/distribucional; no equivale a análisis sintáctico o semántico.
2. **Neuronal propio:** hay predictor autosupervisado de siguiente punto de código e inferencia; el ciclo histórico anterior lo entrenó realmente. El entrenamiento actualizado con las 136 candidatas y la persistencia privada incremental requieren nueva ejecución verificable.
3. **Especialista lingüístico:** nueve capas de preentrenamiento de perfiles están implementadas; las señales de corpus no son anotaciones gold y las capas sin recursos lingüísticos exactos deben abstenerse.
4. **Integración/evaluación IA:** el orquestador integra y valida contratos/evidencia de motores. La evaluación integral adversarial por cada una de las 97 variantes no queda demostrada por las pruebas de enrutamiento ni por el smoke test del corpus.

### Validación de esta tanda

- Verificado por lectura de GitHub: registro de 136 entradas / 30 idiomas; workflows y política actualizados; inventario corregido.
- No se ejecutó build ni suite local desde esta sesión; no hay una ejecución CI nueva visible para los commits recientes. No se declara PASS de compilación/pruebas ni entrenamiento de la revisión actual.
- Próxima evidencia requerida: nueva ejecución completa que registre adquisiciones aceptadas/rechazadas por fuente, totales por idioma, entrenamiento estadístico/neural/especialista, métricas holdout, inferencia integrada, auditoría de memorización, hashes y borrado de temporales; comprobar además si los tres secretos del almacén privado están configurados antes de afirmar retención de checkpoints.

### Reinicio solicitado del ciclo de adquisición/entrenamiento

- Se solicitó a GitHub Actions reintentar el job cancelado del workflow `#47652248635` (job original `146311608828`); la API confirmó `success: true`.
- La consulta posterior muestra el workflow `#47652248635` en estado `pending`, sin jobs todavía visibles. Es un reinicio sobre el commit original `ddbd42b1b7c7b4e018de0bea5fd46056aada5936`, no una ejecución sobre el último commit de `main`; por eso se considerará evidencia de ejecución del código de ese commit, no de cambios posteriores.
- No se declara que la adquisición haya empezado, que las 136 entradas hayan sido aceptadas ni que haya entrenamiento nuevo hasta observar steps/logs y un resultado final. Se evitarán nuevos commits que disparen ese workflow mientras el reintento esté pendiente.

### Actualización de ejecución — 2026-12-06

- El reintento `#47652248635` ya pasó la preparación del runner, checkout, Node.js, instalación de herramientas OCR e instalación de dependencias.
- El job `146313661379` se encuentra ejecutando el paso **“Compile and verify the owner allowlist and trainer”**. La adquisición/entrenamiento todavía está pendiente; no hay aún resultados de build/test de ese paso.
- Esta ejecución corresponde al commit `ddbd42b1b7c7b4e018de0bea5fd46056aada5936`. No atribuir sus resultados a los commits posteriores.

### Regresión exhaustiva de las etiquetas regionales — 2026-12-06

- Añadida prueba a `1/tests/language-catalog.test.mjs` para recorrer cada etiqueta base y cada variante explícita del catálogo.
- La prueba exige exactamente **97 etiquetas únicas**: 30 idiomas base + 67 variantes explícitas; verifica resolución canónica, idioma base y ausencia de duplicados sin distinguir mayúsculas.
- Commit: `044897c2c67267ac08c42ec5ad77604b0177e444`.
- La prueba está implementada, pero queda pendiente de ejecución CI; no se declara PASS hasta ver el resultado.
- El workflow de adquisición/entrenamiento iniciado sobre el commit anterior sigue separado de esta prueba y no incorpora el test nuevo en su checkout. Esta mejora cubre exhaustividad del catálogo, no demuestra que los motores comprendan las 97 variantes.

### Regresiones de cobertura multilingüe y disparo de entrenamiento — 2026-12-07

- La prueba del catálogo ahora recorre las 97 etiquetas base/variantes y valida resolución canónica y unicidad (commit `044897c2c67267ac08c42ec5ad77604b0177e444`).
- Se añadió una prueba de integración del motor neuronal que entrena un checkpoint de prueba con un documento por cada uno de los 30 idiomas base y exige evaluación con métricas para los 30. Son fixtures de CI, no se contabilizan como corpus externo ni como entrenamiento de producción (commit `8af00cb2f15adc956a8d297c29b3a55c388aeef7`).
- Se amplió el filtro de rutas del workflow de literatura autorizada para que cambios en estas pruebas, el especialista lingüístico y el orquestador vuelvan a ejecutar compilación, validación de allowlist y entrenamiento privado (commit `bf5cc5e0948530bd019ab0ae79fe7945bc7287ca`).
- Estado observado del ciclo de adquisición anterior: compilación y verificación de allowlist completadas; etapa de adquisición/entrenamiento todavía en ejecución en la última consulta. Aún no hay resultado final ni métricas nuevas verificadas.
- La prueba de 30 idiomas valida que el entrenador admite y evalúa un registro por idioma; no prueba competencia lingüística, comprensión semántica ni cobertura regional de las 67 variantes.
- Se mantienen los límites: solo fuentes de la allowlist con licencia y procedencia verificadas; no ampliar fuentes automáticamente; textos y checkpoints privados fuera del repositorio; no se atribuye revisión humana a resultados automáticos.

### Evaluación independiente y seguridad del especialista en 30 idiomas — 2026-12-07

- Endurecida la regresión neuronal multilingüe: ahora separa 30 documentos de entrenamiento de 30 documentos de evaluación con IDs distintos y exige `authorizedEvaluationSourceIds` + `requireDisjointSources: true`. El test comprueba que ninguna fuente de holdout figure en el checkpoint de entrenamiento (commit `995adb69e2d08d705b40cffcf4bc8fce4c41c872`).
- Añadida regresión del motor lingüístico especializado que recorre los 30 idiomas base y exige abstención explícita cuando no existen recursos lingüísticos revisados; no se fabrican análisis por idioma (commit `3d467700ee16cd6393746882c750cc0ee94df16f`).
- Estos dos tests usan fixtures sintéticos de CI. No constituyen corpus de entrenamiento, anotación lingüística humana ni evidencia de comprensión lingüística.
- El workflow de RUNTIME-30 incluye ya las rutas de estas pruebas; el resultado de CI de estos commits está pendiente de observar.
- La ejecución privada de adquisición iniciada en el ciclo anterior sigue sin finalizar en la última lectura disponible. No hay aún nuevos contadores de obras aceptadas, muestras procesadas ni métricas de entrenamiento que permitan certificar un ciclo completo.

### Recuperación del ciclo privado bloqueado — 2026-12-07

- Se detectó que la ejecución reactivada anteriormente permanece en el paso de adquisición/entrenamiento sin completar; la API de GitHub no entregó logs de ese job (BlobNotFound), por lo que no se atribuye una causa interna no demostrada.
- Para impedir que ese grupo de concurrencia antiguo bloquee futuros ciclos, el workflow canónico pasó del grupo `runtime30-approved-literature-training-v5` al grupo aislado `...-v6`, conservando `cancel-in-progress: false` y elevando el límite del job a 120 minutos (commit `384aee31c7ca60b831c5dd2fe5657eb8e7ab5368`).
- Este cambio debe iniciar un ciclo nuevo con el código actual y las pruebas reforzadas. No se cuenta como adquisición ni entrenamiento hasta que el job complete y emita sus métricas.

### Rendimiento de adquisición y verificación — 2026-12-07

- La adquisición de obras autorizadas ahora utiliza por defecto cuatro trabajadores concurrentes (antes tres), dentro del límite validado de 1–4. No cambia la allowlist ni relaja comprobaciones de licencia, procedencia, host HTTPS, integridad o tamaño.
- La prueba de adquisición se actualizó para medir el límite predeterminado real y exigir cuatro descargas simultáneas en el escenario controlado.
- El objetivo es reducir el tiempo de adquisición de las 136 entradas candidatas sin paralelismo ilimitado ni exposición del texto bruto.
- El cambio de código y su regresión están guardados en los commits `4438ee5bed9e96cd7ec4b32eba2ca19a27e8ef6a` y `3fb4079e86cdd3b52f29f23612d4612c19d967ef`. La validación CI de estos commits aún debe completarse.

### Aislamiento de un runner de entrenamiento sin progreso — 2026-12-07

- La ejecución `#47723337057` seguía en `in_progress` sin avanzar desde la adquisición; el siguiente ciclo estaba `pending` por el grupo de concurrencia compartido.
- Para no cancelar ni alterar la ejecución anterior, el workflow pasó del grupo `v6` al grupo `v7`. Esto permite que un nuevo ciclo, con la adquisición limitada a cuatro trabajadores y las pruebas de holdout reforzadas, pueda iniciar de forma independiente.
- El cambio no acredita adquisición ni entrenamiento; se esperará el estado y los pasos del nuevo job antes de reportar métricas.

### Resiliencia de descarga de corpus autorizados — 2026-12-07

- El descargador de obras aprobadas ahora reintenta hasta tres veces los fallos de red y respuestas HTTP transitorias (408, 425, 429 y 5xx), con espera incremental acotada de 250/500 ms.
- Errores permanentes (por ejemplo 404), URL fuera de los hosts permitidos, hashes incorrectos, metadatos/licencias no coincidentes y archivos fuera del límite siguen fallando inmediatamente; los reintentos no relajan la política de autorización.
- Se agregaron pruebas para recuperación ante 503, rechazo inmediato de 404 y agotamiento de tres intentos por fallo de red.
- Commits: `eaaa7458d3f81dc83fe833c5d0b2c19408b1b578` (descargador) y `f3927a6ddef8754734d7e9dde56c91e52a52d9fa` (pruebas). Aún falta confirmación CI.

### Cobertura de variantes y diagnóstico de adquisición — 2026-12-07

- Se añadió una regresión que recorre los 30 idiomas base y sus 67 variantes catalogadas (97 etiquetas en total), solicitando las nueve capas especialistas y exigiendo abstención explícita cuando no existe recurso lingüístico revisado para la etiqueta concreta. Esta prueba valida el comportamiento seguro del runtime, no comprensión lingüística de las 97 variantes.
- La ejecución de entrenamiento `#47723672297`, con checkout `95ea8db`, adquirió y validó fuentes en nueve idiomas antes de terminar con `fetch failed`. No completó los 30 idiomas y no generó métricas de entrenamiento final.
- La corrección de reintentos está en `eaaa745`; sus pruebas están en `f3927a6`. El nuevo entrenamiento `#47723769826` usa el checkout `f3927a6` y ya superó instalación; la compilación/validación del entrenador está en curso y la adquisición todavía no ha comenzado en ese ciclo.
- La regresión sintética asociada a `f3927a6` fue cancelada por una ejecución posterior; la nueva prueba de 97 etiquetas se añadió en `6e09911` y queda pendiente de confirmación CI.

### Corrección de regresión de variantes lingüísticas — 2026-12-07

- La primera ejecución de la nueva prueba para 97 etiquetas falló correctamente al detectar una expectativa excesiva: el motor devuelve evidencia provisional `candidate` en algunas capas por reglas genéricas existentes, aunque no exista evidencia suficiente para declararla `supported`.
- Se corrigió la prueba para exigir evidencia explícita en las nueve capas y prohibir que se convierta en `supported` sin recursos validados; se permiten estados provisionales `candidate`, `unavailable` o `abstained`. Esto evita etiquetar incorrectamente toda evidencia del motor como ausencia total de análisis.
- La corrección está en el commit `85d86b4`; la ejecución de regresiones del commit está en curso. La ejecución de entrenamiento `#47723769826` continúa en su paso privado de adquisición/entrenamiento, sin logs descargables ni resultado final disponible al momento de esta actualización.

### Regresiones confirmadas en commit 85d86b4 — 2026-12-07

- Suite completa de Área 1: **2.422 pruebas aprobadas, 0 fallidas** en el workflow de regresiones.
- La prueba del especialista recorre las 97 etiquetas y las nueve capas sin exigir falsamente que toda evidencia sea `unavailable`; la suite terminó en verde.
- El workflow de QA de 30 idiomas y preflight también terminó correctamente; los jobs Node.js 26 de Ubuntu, macOS y Windows finalizaron correctamente.
- Los checks de QA usan muestras originales del proyecto y benchmarks sintéticos donde se indica expresamente; no son entrenamiento con corpus externo.
- El workflow dedicado de corpus/entrenamiento sigue en adquisición y entrenamiento privado. Su paso de adquisición aún no ha finalizado y no hay nuevas métricas publicables; los logs del job no están disponibles en la API en esta consulta.

### Integridad del preentrenamiento especialista — 2026-12-07

- Se corrigió la identidad de documento del preentrenador de nueve capas: ahora cada documento se identifica por el par exacto `sourceId + languageTag`.
- Antes se añadía un contador incremental a esa identidad, por lo que la comprobación de duplicados no podía detectar dos documentos repetidos de la misma fuente e idioma. La nueva validación rechaza esa duplicación en lugar de ponderarla silenciosamente dos veces.
- Se añadió una regresión específica para la duplicación de fuente/idioma. La corrección está en los commits `b51a02a` y `b3a0964`; pendiente la ejecución de CI para confirmar compilación y suite completa.
- Esta corrección protege la integridad de las señales de preentrenamiento; no equivale a una mejora demostrada de comprensión lingüística.

### Ajuste de identidad de segmentos del corpus — 2026-12-07

- La primera corrección de duplicados resultó demasiado estricta: una misma obra autorizada se divide legítimamente en varios segmentos de entrenamiento, todos con el mismo `sourceId` y etiqueta de idioma.
- Los logs de CI identificaron dos regresiones derivadas de ello en la prueba de entrenamiento multiobra y en la protección contra sobrescritura de perfiles.
- Se ajustó la identidad del documento a `sourceId + languageTag + SHA-256(texto normalizado)`. Así se aceptan segmentos diferentes de una misma obra y se rechaza la repetición exacta del mismo segmento.
- Se actualizó la prueba para comprobar duplicación exacta. Código `9b35d77`; prueba `db6f160`.
- La corrección está pendiente de CI. No se ha declarado todavía exitoso el entrenamiento de corpus con este cambio.


## 2026-12-07 — segmentación léxica ICU para los 30 idiomas

- Motor lingüístico especialista: se eliminó la restricción que solo permitía usar `Intl.Segmenter` para chino, japonés, tailandés y vietnamita. Ahora intenta segmentación de palabras ICU con la etiqueta locale de cada uno de los 30 idiomas; si el runtime no ofrece segmentador, conserva fallback Unicode explícito y registra qué estrategia se usó.
- La estrategia de tokenización informada por idioma ahora refleja la disponibilidad real del runtime, en vez de declarar regex para idiomas que sí pueden usar ICU.
- Se añadieron regresiones para árabe, hindi, bengalí, urdu, tamil y ruso, además de la comprobación de estrategia en los 30 idiomas.
- Commits: `dcd8edfeba549b30d5821ccd8ec61f60cfcd5b34` (motor) y `7edab1131829960f1f759466367d76992c7f599c` (pruebas).
- Esta mejora es de segmentación de palabras, no de comprensión semántica ni de interpretación gramatical validada. Requiere build y CI exitosos antes de declararse verificada.


## 2026-12-07 — CI de segmentación ICU y estado de adquisición

- La validación CI del commit `6ede13a8e6cdcd6f12896a05e61b9e2ed3dfe363` terminó correctamente en el run `47725139908`: typecheck/build, parseo de entrypoints, política de fuentes licenciadas y regresiones sintéticas RUNTIME-30 completados con éxito.
- La mejora de segmentación ICU está validada por esa ejecución; no demuestra comprensión semántica ni entrenamiento con corpus reales.
- El entrenamiento/adquisición más reciente visible sigue en cola (`47725121966`). La ejecución activa `47723769826` usa el commit anterior `f3927a6ddef8754734d7e9dde56c91e52a52d9fa`, por lo que no acredita las correcciones de tokenización posteriores. Su paso de adquisición y entrenamiento continúa activo; los logs del job no están disponibles para verificar métricas en este momento.
- El registro contiene 136 fuentes candidatas en los 30 idiomas y los validadores aceptan múltiples obras por idioma. El número de candidatas no equivale a obras adquiridas: solo se contabilizarán como entrenadas las que superen la adquisición y validación individual.


## 2026-12-07 — corrección de normalización canónica en preentrenamiento especialista

- La matriz multiplataforma de RUNTIME-30 detectó que la deduplicación del preentrenador llamaba a `String.normalize("NFC")`, lo que incumple la política de normalización Unicode propia e independiente del host. TypeScript y build pasaban, pero la auditoría Unicode fallaba en macOS, Windows y Linux.
- Se sustituyó esa llamada por `normalizeUnicodeCanonical`, la implementación propia basada en datos Unicode 18.0.0 del proyecto.
- Se añadió una regresión que comprueba que dos textos canónicamente equivalentes (NFC/NFD) del mismo origen e idioma se detectan como duplicados.
- Commits: `959f03e0e893a906a96b2fd52bf2c496739f434c` (corrección) y `f7e4f0dff738d3d1b8fb8d29636d5098fd38f17f` (prueba).
- La matriz que reveló el fallo corresponde al commit anterior; la corrección necesita nueva CI multiplataforma. No se declara resuelta hasta que esa auditoría pase.


## 2026-12-06 — adquisición/entrenamiento y reintento de red

- El job de adquisición real #47725528385 falló en la etapa de adquisición, no en typecheck/build: sus logs registran 23 idiomas con fuentes adquiridas y validadas antes de agotar los tres intentos de red de una fuente indonesia. Por tanto, no se contabiliza como 30/30 ni como entrenamiento completo.
- En main se endureció getBytes a cinco intentos transitorios acotados (250/500/1000/2000 ms) y se actualizó la regresión de agotamiento. Commits de implementación/prueba: 760ae693 y 9f8cb7ad.
- Se reintentó el job fallido; el reintento #47725528385 / job 146349304412 estaba en ejecución en el último chequeo, todavía en la instalación de OCR. La ejecución de reintento no incorpora por sí misma los commits nuevos de reintentos; el workflow disparado por los commits nuevos debe validarlos por separado.
- La integración transversal anterior #47725548007 terminó SUCCESS. Esto valida contratos/build/tests entre áreas, no el entrenamiento real del nuevo inventario.
- Próximo gate: CI del commit documental/código actual, después adquisición completa de las fuentes allowlisted, y solo entonces métricas de los tres motores más evaluación holdout. Sin checkpoint privado disponible, el workflow inicia desde cero y no se declara entrenamiento incremental persistente.


## 2026-12-07 — integridad de reproducibilidad neuronal y estado de ejecución

- Se detectó que el entrenador neuronal aplicaba operaciones bitwise al valor de `seed` sin validar antes que fuera un entero seguro. Valores como `NaN`, infinitos, decimales o enteros fuera del rango seguro podían producir inicializaciones no reproducibles o un checkpoint que luego no superaría su propia validación.
- Se añadió validación temprana de `Number.isSafeInteger(seed)` y una regresión para los cuatro tipos de entrada inválida.
- Commits: `5bf89f5` (motor neuronal) y `0dee7d5` (prueba). La validación CI del nuevo cambio queda pendiente de la ejecución posterior a estos commits.
- El ciclo de adquisición/entrenamiento #47733994670 continúa registrado como `in_progress`, con el paso de adquisición y entrenamiento privado activo. El ciclo usa el commit `9f8cb7ad`, por lo que **no incorpora** esta corrección neuronal más reciente. Los logs del job no están disponibles para comprobar avance interno ni métricas; no se atribuye ningún resultado adicional.
- La matriz de TypeScript/QA y los jobs Node.js 26 de Ubuntu, macOS y Windows del commit `9f8cb7ad` finalizaron correctamente. Los pasos de preflight y adquisición externa dentro de esa matriz estuvieron omitidos; esos éxitos no prueban entrenamiento con corpus.
- La suite sintética/de política y la integración entre áreas en el commit `b47420ab` finalizaron correctamente.

**Alcance simultáneo:** se mantienen activos los cuatro frentes: adquisición y perfiles estadísticos; entrenamiento neuronal propio; recursos y análisis lingüístico especializado; integración, ledger y evaluación. Esta corrección mejora la reproducibilidad del motor neuronal, pero no constituye por sí sola un avance de comprensión lingüística ni cambia las métricas de corpus.

## 2026-12-07 — primer ciclo completo de adquisición y entrenamiento RUNTIME-30

**Evidencia:** GitHub Actions run [47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866), job \`146413155345\`, terminó \`success\`. La adquisición/entrenamiento ejecutó el commit de su workflow y completó la limpieza de temporales.

### Adquisición y motor estadístico
- Se adquirieron y validaron individualmente las **141 entradas** de la allowlist vigente; los registros de adquisición alcanzaron los 30 idiomas base. La cifra 141 corresponde a fuentes/segmentos autorizados que efectivamente contribuyeron a este ciclo, no solo a candidatas.
- El perfil estadístico se reconstruyó desde cero con **141 fuentes** y perfiles para **30 idiomas base**.
- La validación de caracteres reportó cobertura de puntos de código por idioma; esa métrica mide cobertura ortográfica del inventario observado, no comprensión ni calidad gramatical.
- Las variantes aparecen en la procedencia de algunas fuentes, pero el propio informe indica \`variantTrainingStatus: not-trained-separately\`; no se declara entrenamiento independiente de 97 variantes.

### Motor neuronal propio
- Entrenamiento inicial real completado: arquitectura \`runtime30-position-aware-char-context-v4\`, versión \`0.4.0\`, 30 embeddings de idioma base.
- **1.430.846 ejemplos** de entrenamiento, **1 época**, ventana contextual de 8 puntos de código y vocabulario de 6.295 unidades.
- Pérdida final de entrenamiento: \`3.629294390629845\`; evaluación holdout: **3.057.068 ejemplos**, NLL media \`3.408183061272604\`.
- Checkpoint neuronal temporal: SHA-256 \`74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9\`, 2.213.216 bytes.
- Este resultado acredita entrenamiento e inferencia ortográfica de siguiente punto de código; no acredita análisis neuronal morfosintáctico, semántico ni pragmático.

### Motor lingüístico especializado
- Preentrenamiento de corpus completado con **1.692 documentos** en 30 idiomas base.
- Nueve capas entrenadas: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, idiomatismos y ambigüedad.
- Checkpoint temporal: SHA-256 \`206d6e729c7ba53ce1658b1125826bedea65c7e3d47a2605ea5e3da85c52263e\`, 13.150.186 bytes.
- Estas señales son perfiles distribucionales de preentrenamiento, no parses gold ni comprensión profunda demostrada.

### Privacidad, persistencia y limitaciones
- El informe de ejecución confirma \`rawTextPersisted: false\` y \`rawTextUploaded: false\`; el paso final de limpieza terminó correctamente.
- **La persistencia privada remota NO quedó configurada:** las variables \`RUNTIME30_CHECKPOINT_STORE_URL\`, \`RUNTIME30_CHECKPOINT_STORE_TOKEN\` y \`RUNTIME30_CHECKPOINT_ENCRYPTION_KEY\` estaban vacías. El workflow entrenó desde cero, eliminó los artefactos temporales y no afirma entrenamiento incremental persistente. Los hashes anteriores son trazabilidad de esa ejecución, no una ubicación de recuperación.
- Los cuatro frentes siguen abiertos. No se ha evaluado ni aceptado internamente ninguna de las 97 etiquetas por el mero hecho de entrenar los 30 idiomas base.
- El entrenamiento y holdout ortográficos no sustituyen las evaluaciones IA por seis dimensiones y cinco escenarios del ledger.

### Siguiente tanda simultánea
1. Configurar almacenamiento privado cifrado con secretos válidos y probar restauración/reanudación real antes de afirmar persistencia.
2. Ampliar el presupuesto de entrenamiento con evaluación por idioma y controles de desequilibrio; investigar inventarios de caracteres no cubiertos (especialmente japonés, chino, coreano, persa y urdu).
3. Convertir los perfiles especialistas en señales utilizables por capas de runtime con abstención explícita y recursos de idioma/variante exactos.
4. Ejecutar la matriz IA 97 tags × 6 dimensiones × 5 escenarios, registrar evidencia por celda y corregir regresiones.
5. Mantener build, suite de regresión y matriz Node.js 26 en Ubuntu/macOS/Windows como gates obligatorios.

### Cambios del ledger de evaluación — 2026-12-07
- Se optimizó \`createRuntime30AIEvaluationReport\`: los casos ahora se indexan una vez por tag exacto en lugar de filtrar la lista completa para cada uno de los 97 tags.
- Se añadió una prueba de carga con 20.000 casos que comprueba que los duplicados de una misma celda no inflan cobertura ni aceptación.
- Commits: \`aee2ab0c620be8db0f2ce0fd6074e25b59b1ba87\` (optimización) y \`e598c1be6fe4794d6c196fd22902515b5c3f8cd7\` (prueba).
- La suite completa de Área 1, typecheck/build y regresiones (incluida la prueba de carga de 20.000 casos) terminó `success` en [run 47758975583](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47758975583). La matriz Node.js 26 de Ubuntu, macOS y Windows y la suite completa de Área 1 también terminó `success` en [run 47758975585](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47758975585). La integración transversal entre áreas seguía en ejecución al último chequeo.

### Segunda tanda de desarrollo simultáneo — 2026-12-07

- **Motor neuronal:** se eliminó el valor fijo de una época en el pipeline. El entrenamiento siguiente usa **2 épocas por defecto**, con override controlado por \`RUNTIME30_NEURAL_EPOCHS\` entre 1 y 20; cualquier valor inválido se rechaza antes de entrenar. Se añadió prueba unitaria para valores predeterminados, límites y entradas inválidas.
- **Evaluación IA:** permanece la optimización del ledger por tag exacto y la prueba de carga de 20.000 casos; la suite dedicada de Área 1 pasó en CI #47758975583.
- **Integración transversal:** CI #47758975903 confirmó compilación independiente de las áreas 1, 2 y 3, auditoría de 30 paquetes lingüísticos, verificación de muestras base y ejecución de interpretación sintética de 30 idiomas; en la última consulta seguían corriendo las suites unitarias de las áreas 2 y 3 y la integración cruzada.
- **Estado de la nueva configuración:** commits \`ffaf581fbcc6e9c3d3b3d4a444f8fb1bebfc5a74\` (pipeline multi-época), \`cc61e566c9ac754fc8964c3753381cfbef4bde2a\` (prueba), y \`2781181b358e60288fad90f9dd43673798446e60\` (autorización/documentación). CI asociada a la prueba: #47759372840 y #47759372675, en cola al último chequeo.
- **No se ha ejecutado aún un nuevo ciclo de corpus con el valor de dos épocas.** El entrenamiento real verificado sigue siendo el de CI #47754018866, con una época. La nueva configuración se promoverá solo después de CI y de observar métricas holdout por idioma en una nueva ejecución.

### Verificación posterior de la segunda tanda — 2026-12-07

- La suite de regresión y guardas de política de la nueva configuración terminó **SUCCESS** en CI #47759372840.
- La matriz Node.js 26 en **Ubuntu, macOS y Windows** terminó **SUCCESS** en CI #47759399888, incluyendo build, normalización Unicode, tablas de normalización/case-fold y pruebas multilingües.
- La auditoría de políticas de corpus y los fixtures sintéticos de RUNTIME-30 terminaron **SUCCESS** en CI #47759418805.
- La integración transversal #47759418803 seguía ejecutándose: las áreas 1 y 2, auditoría de paquetes de 30 idiomas, muestras originales e ingestión de recursos ya habían pasado; el build y las pruebas restantes de Área 3 e integración seguían pendientes.
- El ciclo de adquisición y entrenamiento #47759372765 permanecía en estado pending sin job asignado al último chequeo. Por ello **no** se afirma que el entrenamiento de dos épocas haya ocurrido. El último entrenamiento real demostrado continúa siendo el ciclo de una época #47754018866.
- El evaluador neuronal ya genera métricas de holdout por idioma en el reporte; la próxima lectura del ciclo nuevo debe revisar esas métricas, no solo el promedio global.


### Entrenamiento real paralelo — activación desde la rama de trabajo (2026-12-07)

- Se activó el workflow canónico de adquisición y entrenamiento privado RUNTIME-30 también para la rama de trabajo `area2/data184-common-voice-exact-tag-training-guard-20261207`, sin modificar ni escribir sobre `main`.
- El workflow ahora hace checkout del ref que originó el evento. Conserva la allowlist versionada de 141 fuentes individuales, sus verificaciones por obra y el pipeline de entrenamiento de los tres motores propios.
- La ejecución disparada por el commit `892d07be5d487820a3a5bcbab98b79abd80cb971` es [run 47805365436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47805365436). En la primera consulta estaba `in_progress`; no se declara adquisición ni entrenamiento completado hasta revisar el reporte final.
- El proceso usa almacenamiento temporal privado del runner y elimina textos/OCR/perfiles temporales al finalizar. La persistencia incremental depende de los tres secretos de almacenamiento cifrado; la última auditoría disponible mostró que estaban vacíos, por lo que no se afirma persistencia remota.
- El ciclo entrenará los datos autorizados que pasen los guards por obra; el registro de 141 entradas no equivale a 141 adquisiciones exitosas en esta ejecución. El resultado debe confirmar fuentes adquiridas, idiomas, registros, métricas por idioma, cobertura neuronal y limitaciones del motor especialista.
- Esta activación es independiente de la nueva CI de contratos de DATA-30/RUNTIME-30 y no altera el PR draft ni fusiona cambios a `main`.


### RUNTIME-30 — corrección del contrato de evidencia y reintento de corpus externo (2026-12-07)

- La suite completa de Área 1 encontró un fallo en `runtime30-engine-bundle.test.mjs`: el adaptador de perfil especialista emitía `sourceKind=authorized-statistical-profile`, mientras el contrato de inferencia de la prueba espera `runtime-observation` para las observaciones calculadas durante la petición. La prueba comprobaba 3 evidencias y recibió 0.
- Se restauró `sourceKind=runtime-observation` exclusivamente para la evidencia inferida en tiempo de ejecución; la procedencia del checkpoint sigue enlazada por SHA-256 y los perfiles preentrenados permanecen candidatos distributivos, no parses revisados.
- El reintento del workflow de adquisición/entrenamiento de fuentes autorizadas está activo: [47806045461](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47806045461). Compilación y validación de la allowlist en curso; no se contabilizan todavía descargas ni entrenamiento externo.
- La ejecución anterior [47805365436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47805365436) fue cancelada al iniciar el nuevo reintento; sus fuentes/entrenamiento no se cuentan como completados.
- La matriz de Node 26 en Windows y Ubuntu pasó. La suite integrada del job de preflight falló únicamente en la prueba indicada; el macOS quedó pendiente en la última consulta. La corrección se encuentra en el commit `acaf99a03616ddf84791a51899a16968865b9acd` y requiere nueva validación.
- Próximos pasos: confirmar suites completas tras la corrección; dejar terminar adquisición, entrenamiento y limpieza; publicar solo reportes agregados privados y verificar 30 idiomas/97 variantes sin afirmar cobertura de datos no adquiridos.


## RUNTIME-30 — inventario verificable de adquisición y ciclo externo (2026-12-07)

- El registro dedicado contiene **141 entradas** distribuidas en 30 idiomas base: 102 obras Markdown del repositorio CC0 con declaración de dominio público de EE. UU.; 31 sentence collectors Common Voice CC0; 7 obras Project Gutenberg con dominio público de EE. UU.; y 1 escaneo histórico con dominio público declarado en Indonesia.
- La allowlist y el trainer compilaron y pasaron su verificación en workflow [47806045461](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47806045461). En la última consulta, la etapa de adquisición/entrenamiento privado seguía ejecutándose; no hay aún reporte final verificable de obras adquiridas, idiomas procesados ni métricas.
- La función de adquisición procesa texto transitorio, valida SHA/host/licencia y ejecuta los tres motores. El reporte funcional separado no equivale por sí solo a entrenamiento; el ciclo de entrenamiento es el paso posterior del workflow.
- Limitación de alcance: las 102 obras del repositorio y las 7 de Gutenberg declaran dominio público de EE. UU., no universal; el escaneo indonesio se limita a su jurisdicción indicada. No se deben describir como dominio público mundial ni redistribuir. Common Voice se limita al archivo CC0 sentence-collector exacto; no se adquiere audio ni datos de hablantes.
- Próximo paso: obtener el resultado final del workflow y revisar `worksAcquired`, `languagesRuntimeValidated`, `statisticalNewSourceCount`, `neuralNewSourceCount`, métricas holdout y estados de capas; si falla o no concluye, informar el bloqueo sin atribuir entrenamiento completado.


### Corrección de regresión del contrato de evidencia — 2026-12-07

- La integración transversal [47807499209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47807499209) detectó tres aserciones obsoletas en `runtime30-language-specialist-engine.test.mjs`: los tests filtraban `sourceKind=authorized-statistical-profile`, pero el contrato vigente etiqueta observaciones calculadas en inferencia como `runtime-observation` y conserva la procedencia de preentrenamiento en `provenance`.
- Se actualizaron las cuatro comprobaciones del test para exigir simultáneamente `runtime-observation` y la marca de procedencia `authorized-CC0-or-public-domain-corpus-pretraining`; no se cambió ni se debilitó el contrato de producción.
- La nueva revisión de tests está en el commit `3a36d9904ec97dc8a75d62820d0b24b7f8b76998`; CI del nuevo HEAD pendiente.
- La integración anterior pasó builds de las tres áreas, 1.316 pruebas de Área 2, 2.945 de Área 3 e integración real entre áreas; falló únicamente la suite de Área 1 con 3 asserts obsoletos (2.442 pass). No declarar integración completa hasta revalidar Área 1.
