# DATA-30 — identidad de evaluación nativa y corrección de regresión

Fecha: 2026-12-16  
Rama: `data30-native-paired-evaluation-identity`  
PR: #910 — DATA-30: add paired held-out identity to native BPE receipts

## Cambio funcional

El entrenador nativo de subpalabras de Área 2 genera una identidad reproducible del conjunto de evaluación reservado del corpus original del proyecto. La huella SHA-256 se calcula sobre los IDs ordenados de documentos, las etiquetas exactas de idioma/variante y los hashes SHA-256 del texto normalizado NFC. Se exige un mínimo de 97 documentos y se rechazan IDs duplicados o metadatos incompletos.

El recibo incorpora esta identidad y mantiene la evaluación aislada de las fuentes externas: Wikisource, Tatoeba CC0 e IndicCorpV2 se declaran como entradas de entrenamiento; no se permite que alimenten el conjunto reservado de prueba. Se exponen métricas nativas del Transformer y desgloses por idioma y variante para comparación pareada.

## Regresión detectada y corrección

La ejecución de integración narrativa #16848 detectó una única aserción obsoleta en `2/tests/train-data30-native-wikisource-subword.test.mjs`. El test todavía esperaba la implementación anterior (`sha256(JSON.stringify(ownedTest.map(...)))`), mientras que el código ya delegaba el cálculo en `createData30NativeEvaluationIdentity(ownedTest)`.

Se corrigió el test para verificar tanto la llamada al helper como la inclusión de `evaluationIdentity` en el recibo. No se debilitó la validación de identidad ni se alteró el conjunto de evaluación.

Commit de corrección: `7b35b8ce7e64154a77f12c147ddb86cec85efd6b`.

## Validación observada

En el SHA anterior de la rama:
- Compilación independiente de Área 2: correcta.
- Auditoría de unión de corpus de 30 idiomas: correcta.
- Preparación del espacio privado de adquisición: correcta.
- Auditoría de disponibilidad/integridad de intake: correcta.
- Auditoría de calidad del corpus original y casi-duplicados: correcta.
- Auditoría del corpus QA original 30 idiomas / 97 variantes: correcta.
- Suite de pruebas de Área 3 e integración real Área 2 → Área 3: correctas.
- Suite de pruebas de Área 2: falló exclusivamente en la aserción obsoleta indicada.

La corrección está registrada, pero aún no hay una ejecución de CI confirmada para el nuevo commit. No se declara validada hasta que las Actions vuelvan a ejecutar y pasar la suite completa.

## Endurecimiento adicional del comparador

Se añadieron pruebas de regresión en `2/tests/compare-data30-neural-runs.test.mjs` para garantizar que el comparador rechaza: (1) informes con la misma huella pero distinto número de documentos reservados; (2) recibos externos cuyos totales de documentos no cuadran con la suma por fuente; y (3) fuentes externas marcadas indebidamente como usadas en evaluación. Commit: `9e0e3191327394af6b6edaa2c28e9756b183a059`. Estas son pruebas añadidas al repositorio; su ejecución queda pendiente de CI. El comparador `2/scripts/compare-data30-neural-runs.mjs` también exige ahora totales externos enteros positivos e IDs de fuente únicos tanto en la política como en los recibos. Se añadieron dos pruebas para rechazar IDs de fuente duplicados y cantidades fraccionarias. Commits: `5b49aab0103f9e60928b23bb6d908e85caf34246` (validador) y `1c8fdaeb185bc4d08bdfbb56c66fd5cbba12dd53` (tests).

## Límites y estado real

Este cambio aporta trazabilidad y comparación experimental reproducible; no demuestra por sí solo adquisición efectiva de corpus externos, entrenamiento con corpus públicos, comprensión lingüística, cobertura efectiva de 97 variantes ni aptitud de producción. No se publican textos de corpus ni checkpoints privados. El entrenamiento real y sus recibos deben ejecutarse y verificarse por separado.

## Siguiente paso

Reejecutar y revisar las Actions sobre el commit de corrección; si todas las verificaciones obligatorias pasan, revisar la comparación pareada baseline/candidato antes de integrar la PR.

## Canonicalización Unicode de la identidad de evaluación

Se añadió una regresión que construye dos conjuntos held-out con contenido Unicode canónicamente equivalente (caracteres precompuestos frente a secuencias descompuestas) y exige la misma huella. Esto protege la identidad del split ante diferencias de representación Unicode sin borrar la distinción entre idiomas, variantes, IDs ni cambios reales de texto. La huella continúa calculándose sobre el texto normalizado NFC; la prueba forma parte de la suite nativa de Área 2 y queda sometida a la nueva ejecución de CI.

Estado de esta ampliación: cambio de test y documentación enviado a la rama; no se declara aprobado hasta que Actions confirme el nuevo HEAD.


## Actualización operativa tras integrar PR #910 — 2026-12-16

- PR #910 se fusionó en `main` mediante merge commit `75544ae86b9de2e24665d270434c77fa218cea9a`.
- La integración aporta la identidad SHA-256 del holdout propio, las métricas del Transformer por 30 idiomas/97 variantes y comprobaciones estrictas de conciliación de fuentes externas. No incorpora por sí misma textos ni ejecuta entrenamiento.
- Los workflows post-merge de `main` quedaron iniciados:
  - [Area 2-3 narrative integration #49875743743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875743743): en curso al realizar esta actualización; la suite de Área 2 estaba ejecutándose.
  - [Cross-area contract integration #49875744096](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875744096): en curso; estaba ejecutándose la suite de Área 1.
- Se disparó también [DATA-30 fresh Tatoeba CC0 neural training #49875744240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875744240). La descarga y preparación del export Tatoeba CC0 terminó correctamente; la adquisición Wikisource seguía en curso. **No se contabiliza todavía como entrenamiento DATA-30 BPE.**
- Auditoría del workflow: `.github/workflows/area2-external-corpus-intake.yml` todavía ejecuta `2/scripts/train-neural-character-language-model.mjs` con variables `COMPRENSION30_*`. Ese paso corresponde al entrenador de caracteres vinculado a otra ruta, no a `npm run train:wikisource-native` ni a los optimizadores BPE MLP/Transformer de DATA-30. Por tanto, incluso si ese workflow termina con éxito, su resultado no prueba consumo multifuente por el motor BPE nativo.
- La rama colaborativa PR #907 no se fusionó: el compare con `main` informa divergencia (22 commits exclusivos de la rama y 148 exclusivos de main), y GitHub la marca `mergeable=false / dirty`. Aunque varias piezas coinciden con `main`, hay diferencias en el runner y pruebas. No se fuerza la integración ni se sobrescribe esa rama.

## Puerta siguiente de máximo impacto

1. Esperar y registrar los resultados de los workflows post-merge; separar los fallos de integración general de la evidencia DATA-30.
2. Corregir el despacho de entrenamiento nativo solo dentro del alcance permitido `2/`; no cambiar workflows de raíz porque están fuera del alcance autorizado.
3. Ejecutar `npm --prefix 2 run train:wikisource-native` en un runner Node 22 con feeds oficiales preparados en almacenamiento privado fuera del repositorio.
4. Exigir en el recibo muestras positivas por fuente en MLP y Transformer, fingerprint held-out idéntico, checkpoints recuperables y métricas 30/97.
5. Comparar el recibo candidato con el baseline mediante `npm --prefix 2 run compare:data30-neural-runs -- BASELINE_REPORT CANDIDATE_REPORT`.

**Estado actualizado:** identidad de evaluación integrada en main; descarga Tatoeba CC0 iniciada por workflow, pero la ejecución activa usa el entrenador legacy de caracteres. Entrenamiento público real del optimizador BPE DATA-30 y comparación pareada siguen sin acreditarse.


### Hallazgo adicional: workflow de adquisición aún usa rutas antiguas

La inspección del workflow `.github/workflows/area2-external-corpus-intake.yml` revela una segunda incompatibilidad posterior al aislamiento privado:
- El workflow crea `2/.private-training-corpus` y después espera leer el JSONL preparado desde esa ruta.
- El código integrado en #910 cambió el valor predeterminado de `DEFAULT_PRIVATE_ROOT` a `~/.data30-wikisource-private`, fuera del repositorio.
- El paso de adquisición del workflow no pasa explícitamente `outputRoot` y el paso de conversión continúa leyendo la ruta antigua dentro de `2/`. Por tanto, el workflow no está alineado con el nuevo contrato de almacenamiento privado y puede fallar al convertir la adquisición.
- Además, aunque se corrigiera esa ruta, el paso de entrenamiento sigue invocando el entrenador de caracteres `train-neural-character-language-model.mjs`, no el runner BPE nativo `train:wikisource-native`.

En la ejecución #49875744240, Tatoeba CC0 se descargó y preparó correctamente; Wikisource seguía en el paso de adquisición al último sondeo. No hay aún resultado de entrenamiento ni recibo final. Este workflow no se contabiliza como entrenamiento DATA-30 nativo. La corrección del workflow requeriría modificar un archivo de raíz `.github/workflows/`, expresamente fuera del alcance autorizado de esta tarea; no se alteró.


### Reconciliación CI posterior — 2026-12-16

Se completó la validación post-merge de la identidad de evaluación:
- [Area 2-3 narrative integration #49875743743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875743743): **success**. Pasaron build/type-check de Área 2, auditoría de unión externa 30 idiomas, preparación y auditoría del intake privado, calidad del corpus propio, suite de Área 2, auditoría QA 30/97, suite de Área 3 e integración real Área 2 → Área 3.
- [Cross-area contract integration #49875744096](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875744096): **success**. Pasaron las compilaciones y suites de Áreas 1, 2 y 3, la auditoría QA 30/97 y las pruebas reales de contratos entre áreas.
- [Area 2-3 narrative integration #49876168602](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49876168602), sobre el commit documental `3600247f36b802040892081a05d1c8f622cf389a`: **success**, con los mismos controles de Área 2/3, auditorías de corpus y suite de integración.

La validación nueva [Cross-area contract integration #49876168730](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49876168730) seguía en curso en el último sondeo: build/type-check de las tres áreas, ingesta local original y verificaciones iniciales ya habían pasado; la suite de pruebas de Área 2 estaba ejecutándose. No se anticipa su resultado.

La ejecución [DATA-30 fresh Tatoeba CC0 neural training #49875744240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875744240) seguía en el paso de adquisición Wikisource. Tatoeba CC0 descargado/preparado y pruebas de política/importación pasaron; los pasos de conversión, optimización, verificación de consumo, checkpoints y recibo final aún no habían comenzado. Además, ese workflow permanece enlazado al entrenador legacy de caracteres descrito arriba; por tanto, no es evidencia del entrenamiento BPE nativo aunque complete sus pasos.

**Conclusión de esta tanda:** CI general post-merge validado en las dos integraciones originales y en la integración narrativa posterior. Build, suites y contratos de Área 2/3 pasan en esos runs. La adquisición Wikisource de esta ejecución sigue activa; el entrenamiento BPE MLP/Transformer con fuentes externas, sus checkpoints y una comparación pareada todavía no están acreditados. No se atribuye mejora de capacidad neuronal ni comprensión lingüística a los resultados de CI.
## Nueva puerta de consumo efectivo 30/97 en ambos optimizadores — 2026-12-16

Se abrió la PR #911 para cerrar una brecha de validación en el entrenador BPE nativo:
- Antes de este cambio, el recibo ya distinguía fuentes consumidas por MLP y Transformer, y la evaluación held-out podía cubrir 30 idiomas/97 variantes; sin embargo, el entrenador no exigía que las muestras realmente seleccionadas por cada optimizador cubrieran cada locale del catálogo.
- La nueva función `assertData30NativeOptimizerCoverage` compara `samplesByLanguage` y `samplesByLocale` producidos por las muestras que entraron al optimizador contra las 30 lenguas y 97 etiquetas exactas del registro oficial. Exige conteos positivos, rechaza idiomas/variantes ausentes y rechaza etiquetas fuera del catálogo.
- El recibo de cada optimizador expone `samplesByLocale` y un resumen `coverage` con los totales consumidos y esperados. La misma puerta se aplica independientemente al MLP y al Transformer antes de la evaluación y publicación del informe.
- Se añadieron pruebas unitarias para cobertura completa, variante ausente y variante inesperada; la prueba de integración offline Tatoeba/BPE comprueba 30/30 y 97/97 en ambos optimizadores.

PR: [#911](https://github.com/jmpixelapp-jpg/desarrollo/pull/911). Rama: `data30-native-optimizer-97-locale-consumption`. Los cambios están exclusivamente en `2/`. En el momento de esta actualización, CI de la PR estaba pendiente/en ejecución; no se considera aprobado ni se fusiona hasta ver los resultados del HEAD final.

Esta puerta no convierte etiquetas presentes en corpus en evidencia de aprendizaje: solo se satisface si el selector del optimizador produce muestras positivas de cada locale. Si falta alguna variante, la ejecución falla explícitamente y obliga a corregir la cobertura de entrenamiento. Tampoco demuestra comprensión humana, calidad de generación ni aptitud de producción.

## Resultado posterior de CI y diagnóstico de la ejecución externa — 2026-12-16

- PR #911, HEAD `e84a099bdb33df7f08e86b380547c44cd2b47d97`: la integración narrativa Área 2–3 [#49878081293](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49878081293) terminó en **success**. Pasaron build independiente de Área 2, auditoría de unión externa de 30 idiomas, preparación/auditoría del intake privado, auditoría de calidad del corpus original, suite completa de Área 2, auditoría QA 30/97, suite de Área 3 e integración real Área 2 → Área 3.
- La integración contractual [#49878081326](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49878081326) seguía ejecutándose en el último sondeo. Ya había pasado build de Áreas 1 y 2, auditoría de los 30 paquetes originales, verificación de muestras de los 30 idiomas e ingesta de recursos originales locales; build de Área 3 y suites restantes aún estaban pendientes/en curso.
- La ejecución de adquisición [#49875744240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49875744240) terminó en **failure**, no por una licencia no válida ni por falta de datos: la adquisición Wikisource y su preparación terminaron correctamente, pero el paso siguiente invocó `2/scripts/build-wikisource-neural-training-package.mjs`, el adaptador DATA-30 → COMPRENSIÓN-30 que está expresamente deshabilitado por la política de Área 3. El log termina con el mensaje: “La transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitada por la política operativa vigente.” Por eso se omitieron entrenamiento, verificación de consumo, checkpoints e informe agregado.
- Esta falla confirma que el workflow de raíz todavía despacha el puente legacy bloqueado y no el entrenador neuronal propio de DATA-30. No se modificó `.github/workflows/` porque está fuera del alcance autorizado `2/`; tampoco se relajó ni se sorteó la política de aislamiento.
- La ruta nativa correcta ya está implementada dentro de Área 2: `npm --prefix 2 run train:wikisource-native` (o `node 2/scripts/train-wikisource-native-multisource.mjs`), con los feeds privados configurados fuera del repositorio. Esta ruta llama a `train-data30-native-wikisource-subword.mjs`, no al adaptador bloqueado. Debe ejecutarse en un runner Node 22 con acceso a las fuentes aprobadas y con los recibos privados preservados.
- Hasta que esa ruta nativa produzca recibos válidos para MLP y Transformer, con fuentes externas consumidas, 30 idiomas/97 variantes en muestras reales del optimizador, huella held-out, métricas y checkpoints recuperables, **no se declara entrenamiento multifuente DATA-30 acreditado**. La preparación de corpus y el éxito de CI no equivalen a aprendizaje ni a comprensión.

**Acción técnica pendiente:** alinear el despacho del workflow con el comando nativo dentro de los límites de permisos del repositorio. Si la modificación del workflow raíz no está autorizada, ejecutar el comando nativo desde un runner/dispatch permitido que solo escriba artefactos privados fuera del repositorio y registre un recibo verificable.


## Integración de la puerta de consumo 30/97 y CI final — 2026-12-16

- La PR [#911](https://github.com/jmpixelapp-jpg/desarrollo/pull/911) se fusionó mediante squash en `main`. Commit de merge: `e7d63fc5a24e517649584feff8e36262853ef345`. HEAD validado de la PR: `b1c623ed0c4df9d3d35a40b84ffaae668d52a0e9`.
- La ejecución [Cross-area contract integration #49879029054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49879029054) terminó en **success**: builds independientes de Áreas 1, 2 y 3; auditoría de paquetes originales; verificación de los 30 idiomas; ingesta de recursos originales; interpretación de borradores sintéticos; suites unitarias de las tres áreas; auditoría QA 30/97 y pruebas reales de integración entre áreas.
- La ejecución [Area 2-3 narrative integration #49879029148](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49879029148) también terminó en **success**, incluida la validación de productores de Área 2 y consumidores de Área 3.
- La nueva puerta del entrenador BPE nativo ya está en `main`: tanto MLP como Transformer deben mostrar conteos positivos de muestras realmente seleccionadas para cada idioma y cada locale exacto del catálogo (30/30 y 97/97); los recibos guardan el desglose por locale. Si falta cobertura o aparece una etiqueta inesperada, el entrenamiento falla antes de emitir el informe final.

**Alcance de la evidencia:** los dos éxitos anteriores acreditan compilación, pruebas, contratos y regresiones deterministas. No son una ejecución de entrenamiento externo ni demuestran que el optimizador haya consumido las 97 variantes con corpus público real. La ejecución antigua #49875744240 continúa siendo un fallo del adaptador DATA-30 → COMPRENSIÓN-30 deshabilitado. El entrenamiento multifuente BPE nativo, sus checkpoints y métricas pareadas siguen pendientes de una ejecución en runner Node 22 con feeds autorizados y almacenamiento privado fuera del repositorio. No se modifica el workflow raíz ni se elude la política de aislamiento; el alcance autorizado sigue siendo exclusivamente `2/`.


## Preflight de entrada exacta 30/97 — PR #912 — 2026-12-16

- La PR [#912](https://github.com/jmpixelapp-jpg/desarrollo/pull/912) se fusionó en `main` mediante squash. Commit: `f48c8e76d266871dd096434dcab34ddf8a2a8f5a`; HEAD validado: `275e68d6e8463fdac170886cfa68e4510d52da21`.
- Se añadió `assertData30NativeTrainingInputCoverage(rows, targets)` en `2/scripts/train-data30-native-wikisource-subword.mjs`. Se ejecuta sobre la unión de filas `train` antes de construir el tokenizador. Exige texto no vacío, partición `train`, y cobertura exacta de todos los locales del catálogo; rechaza locales ausentes o inesperados.
- El recibo agrega `trainingInputCoverage`, con cantidad de idiomas presentes, locales presentes/esperados y documentos por locale. Se añadieron pruebas para cobertura completa, locale ausente, locale inesperado y fila fuera de `train`.
- [Area 2-3 narrative integration #49880678733](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49880678733): **success**, incluyendo build de Áreas 2/3, auditorías de intake/corpus, suite de Área 2, suite de Área 3 e integración real.
- [Cross-area contract integration #49880678738](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49880678738): **success**, incluyendo builds y suites de las tres áreas y contratos de integración.
- El workflow [COMPRENSIÓN-30 neural multitask training #49880678736](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49880678736) terminó **cancelled**; no se contabiliza como entrenamiento DATA-30 ni como validación neuronal.

**Distinción obligatoria:** el preflight confirma la presencia de documentos de entrada en los 97 locales; no prueba consumo por el optimizador. La puerta posterior #911 sigue exigiendo muestras positivas por locale para MLP y Transformer. Tampoco hay todavía recibo de entrenamiento multifuente BPE nativo, checkpoints o comparación pareada acreditados. El despacho del workflow raíz sigue fuera del alcance permitido y no se ha modificado; cualquier ejecución real debe usar el runner nativo y feeds autorizados con almacenamiento privado.


## Puerta independiente del corpus original propio 30/97 — PR #913 — 2026-12-16

- PR [#913](https://github.com/jmpixelapp-jpg/desarrollo/pull/913), rama `data30-owned-corpus-97-locale-gate`.
- El runner nativo ahora valida `ownedTrain` de forma independiente antes de unirlo con IndicCorpV2, Tatoeba o Wikisource. Por tanto, los feeds externos pueden enriquecer el corpus, pero no encubrir un locale ausente del corpus original del proyecto.
- El informe de ejecución incorpora `ownedTrainingInputCoverage` además de la cobertura del conjunto combinado.
- Prueba añadida para verificar que la puerta del corpus propio ocurre antes de construir la unión externa.
- Commit de código/prueba inicial: `36f33b342c4db7a651754bcebbb3f6d31bf72445`. La validación CI de PR #913 está en curso; no se declara aprobada ni integrada todavía.
- Esta puerta valida presencia de documentos originales por locale; no acredita su calidad humana, consumo por el optimizador, comprensión ni capacidad de producción.

- Extensión de la PR #913: también se valida el split propio `test` antes de generar la identidad SHA-256. `assertData30NativeEvaluationCoverage` exige cobertura exacta de los 97 locales, rechaza filas fuera de `test` y registra documentos por locale en `ownedCorpus.heldOutEvaluationCoverage`. Así, la evaluación no puede parecer completa por tener simplemente 97 documentos concentrados en unos pocos idiomas.
- Prueba adicional: cobertura held-out completa, locale ausente, locale inesperado y partición incorrecta. Commits de esta extensión: `720564de18829aa59d9ff16315218dfa2e7b31b7` (runner) y `19b50b40ca241835a2ddf56a35997bf104dbf7f0` (tests).
- Regresión de integración añadida: verifica que la puerta held-out se ejecuta antes de calcular la huella de evaluación y que su recibo queda incluido en el informe agregado. Commit: `d8564b57dc8952a38dfd59f2b0720716c35b4a5a`.
- Regresión de integración del almacenamiento: la prueba confirma que la entrada nativa pasa el directorio privado estable al proceso entrenador, que el runner lo consume, que los artefactos quedan fuera del repositorio y que se exige modo privado `0700`. Esto protege la persistencia de checkpoints entre reejecuciones y evita publicar pesos en el repositorio. Commit: `abd7e5264b19718663425cc743999b120985a49d`.

## Integridad cruzada del recibo de consumo del optimizador — PR #914 — 2026-12-16

Tras integrar PR #913 (squash `54ef723951d77ad971b057a6ef5db7a1a4e78f79`), se añade una comprobación al runner BPE nativo: los desgloses `samplesBySource`, `samplesByLocale` y `samplesByLocaleAndSource` deben conciliar exactamente entre sí y con el total de muestras del optimizador. El validador también rechaza fuentes no presentes en las entradas, fuentes esperadas sin consumo y pares locale/fuente que no existían en el feed.

La comprobación se aplica independientemente al MLP y al Transformer y el informe guarda el recibo de integridad de cada uno. Las pruebas cubren conciliación correcta, totales alterados, pares no presentes en el feed y fuentes esperadas sin consumo.

Este control valida coherencia interna del recibo; no sustituye la ejecución del entrenamiento, ni acredita por sí mismo calidad lingüística, comprensión o generalización. Los artefactos de entrenamiento siguen siendo privados y el workflow raíz no se modifica.

Nota de estado: PR #913 quedó integrada en `main`; las secciones históricas anteriores que describen su validación pendiente deben leerse como registros del momento en que fueron escritas, no como estado actual.
## Integración de la conciliación de recibos del optimizador — 2026-12-16

- La PR [#914](https://github.com/jmpixelapp-jpg/desarrollo/pull/914) se fusionó mediante squash en `main`. Commit: `934913bc0a4e1cccba9122d315eca38564b99e19`; HEAD validado: `ab0c82cadd3aed657300c4ce056991898d629c3f`.
- En el HEAD de la PR, [Cross-area contract integration #49884761768](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49884761768) y [Area 2-3 narrative integration #49884761781](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49884761781) terminaron en **success**. El workflow [COMPRENSIÓN-30 DATA-77 #49884761788](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49884761788) también terminó en success, pero corresponde a DATA-77 y no se contabiliza como entrenamiento DATA-30.
- El validador comprueba los desgloses que el entrenador BPE genera realmente (`samplesBySource`, `samplesByLocale` y `samplesByLocaleAndSource`) y concilia sus sumas con `training.samples`. La selección de muestras usa el identificador `sourceId` del documento y locale `language/variant`; el control compara las mismas claves. Se aplica por separado a MLP y Transformer.
- Tras el merge se iniciaron las integraciones post-merge [Cross-area contract integration #49887554048](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49887554048) y [Area 2-3 narrative integration #49887553850](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49887553850); ambas estaban en curso al redactar esta nota. No se anticipan sus resultados.

**Límite de evidencia:** la PR y sus dos suites de integración pasaron; esto valida código, pruebas y coherencia de recibos simulados/estructurales. No se ha ejecutado aún el runner BPE nativo con un feed público descargado y pesos producidos en esta tanda. No se declara consumo real externo, mejora de loss, comprensión, generalización ni aptitud de producción.
## Prueba de integración del recibo con salida real del optimizador BPE — PR #915 — 2026-12-16

Se añadió una prueba offline que construye un pequeño corpus de prueba con dos idiomas, dos locales y dos fuentes, entrena el MLP BPE real (`trainNeuralSubwordLanguageModel`) y pasa el objeto de modelo producido directamente al validador `assertData30NativeOptimizerReceiptIntegrity`. La prueba exige que el recibo real concilie total de muestras, muestras por fuente y por locale, y que ambas fuentes estén presentes en el muestreo.

Esto cierra la brecha entre la prueba previa con recibos construidos manualmente y el esquema que realmente emite el optimizador. La prueba no descarga ni incorpora corpus público y no acredita entrenamiento DATA-30 de producción; su objetivo es verificar la integración de código entre muestreador, optimizador y validador.

PR: [#915](https://github.com/jmpixelapp-jpg/desarrollo/pull/915). Cambios limitados a `2/`. Pendiente de CI antes de integrar.

## Prueba de recibo del Transformer con salida real del optimizador — 2026-12-16

Se amplió la cobertura de integración del recibo en la rama de PR #915: además del MLP, ahora se entrena el Transformer BPE real con un fixture determinista offline de dos idiomas/locales y dos fuentes. El modelo resultante se entrega directamente a `assertData30NativeOptimizerReceiptIntegrity`; la prueba concilia el total de muestras con los desgloses por fuente, locale y par locale-fuente, y exige consumo positivo de ambas fuentes.

Esta prueba valida la ruta de instrumentación del Transformer, no la calidad lingüística ni el aprendizaje con corpus público real. El fixture es sintético y pequeño; no equivale a una ejecución DATA-30 completa. PR #915 debe volver a superar CI en el nuevo SHA antes de integrarse. Cambios exclusivamente dentro de `2/`.


## Corrección detectada por CI en el recibo Transformer — 2026-12-16

La primera ejecución de CI del test con salida real del optimizador Transformer detectó que el fixture etiquetaba el corpus propio con `sourceId: "owned"`. El clasificador de familias exige que los identificadores propios comiencen por `AREA2-`; de lo contrario, rechaza correctamente la procedencia desconocida en vez de promoverla a corpus propio. Se corrigió el fixture para usar `AREA2-original-written-corpus`, manteniendo `tatoeba-cc0` como fuente externa admitida. No se relajó la política de admisión ni la validación del recibo.

- Fallo observado en CI: test «receipt integrity validates counters emitted by a real BPE Transformer optimizer run»; error «sourceId externo sin admisión explícita para entrenamiento: owned».
- Corrección enviada a la misma rama de PR #915: `5fc28f6bcccb03bc7aa4bd3ac7e048c9852390a1`.
- La corrección queda pendiente de nueva ejecución CI sobre el HEAD actualizado. No se declara aprobada ni se fusiona hasta verificarla.


## Integridad de recibos de familia de fuente BPE — 2026-12-16

Se amplió la comprobación del recibo de consumo para validar también los contadores que emite el Transformer cuando se activa el balanceo por familias de procedencia. Antes se conciliaban las muestras totales, por fuente, por locale y por pareja locale/fuente; ahora, si el modelo incluye los campos de familia, se exige que estén ambos y que sus sumas coincidan con las fuentes y parejas reales, clasificadas mediante la misma política de procedencia del motor.

- Nuevos controles: `samplesBySourceFamily` y `samplesByLocaleAndSourceFamily`.
- Rechaza recibos incompletos y totales manipulados o incongruentes.
- Añadidas pruebas negativas sobre el resultado real del optimizador Transformer BPE.
- Cambios enviados a la rama de PR #915: script `bfad0c0e6267661d74fd60865f4254f9ee5b0ba1`; pruebas `a2a89c1905413919b65902d3b029c46a5cb4886b`.
- Pendiente de CI sobre el HEAD actualizado. Esto fortalece la trazabilidad de lo consumido; no demuestra por sí solo aprendizaje lingüístico ni comprensión.


## Recibo de familia obligatorio para el Transformer BPE — 2026-12-16

Se detectó una brecha en la puerta de integridad: el validador conciliaba los contadores de familia cuando existían, pero permitía que un recibo Transformer omitiera ambos mapas de familia. El runner nativo entrena el Transformer con `balanceSourceFamilies: true`, por lo que la ausencia completa de esos contadores debe bloquear la evaluación, igual que un recibo incompleto o incongruente.

- `assertData30NativeOptimizerReceiptIntegrity` acepta ahora `requireSourceFamilyReceipt`; el runner lo activa obligatoriamente para el Transformer y lo deja opcional para MLP.
- Se añadió una regresión que elimina ambos mapas de familia y comprueba que el Transformer no puede pasar la puerta. Se conserva también la prueba de recibo parcialmente ausente.
- Commits de código y prueba: `8f2440badbebdb8e80d3b833e4210024f6309e3f` y `3bee42ded43f38710ce288de74f5d20f4076a4cc`.
- Pendiente de CI en el HEAD actualizado de PR #915. No se afirma entrenamiento público, mejora lingüística ni comprensión.


## Rechazo de recibos de cobertura con contadores inválidos — 2026-12-16

Se encontró que `assertData30NativeOptimizerCoverage` filtraba los contadores inválidos antes de comparar las claves. Esto hacía que entradas extra con valor cero o negativo desaparecieran del análisis en lugar de invalidar el recibo. Ahora ambos mapas (`samplesByLanguage` y `samplesByLocale`) deben ser objetos válidos y cada clave debe tener un entero seguro estrictamente positivo; no se descartan silenciosamente valores inválidos. Se añadieron regresiones para locale extra con cero, idioma con cero y mapa de locales de tipo incorrecto.

Este endurecimiento no cambia los datos de entrenamiento ni afirma mejor calidad lingüística; impide que un recibo malformado sea aceptado como cobertura válida. Pendiente de CI sobre el HEAD actualizado de PR #915. Cambios exclusivamente dentro de `2/`.


## Conciliación aritmética idioma/variante del recibo BPE — 2026-12-16

Se endureció `assertData30NativeOptimizerCoverage`: además de exigir presencia exacta de los 30 idiomas y 97 locales con conteos positivos, ahora suma los documentos consumidos por variante y exige que el resultado coincida exactamente con `samplesByLanguage`. También exige que la suma de `samplesByLocale` coincida con `training.samples`. Esto evita aceptar recibos cuyos mapas tienen todas las claves esperadas, pero declaran cantidades contradictorias entre niveles.

Se añadieron pruebas negativas para totales por idioma alterados y total general que no coincide con los locales. La validación se aplica a MLP y Transformer en la ejecución nativa antes de evaluar y guardar el informe. Pendiente de CI del HEAD actualizado; no se afirma todavía entrenamiento público real ni comprensión.


## Ajuste de fixtures a la conciliación de totales — 2026-12-16

Al revisar los fixtures existentes después de añadir la conciliación aritmética, se detectó que los casos válidos y el caso de locale inesperado no incluían (o no reconciliaban) el campo `training.samples` y los totales por idioma. Se ajustaron los datos de prueba para que cada escenario alcance la condición que pretende probar: los casos válidos y de locale faltante concilian a seis muestras; el caso de locale inesperado concilia a siete y conserva la variante adicional para que el rechazo sea por catálogo, no por una inconsistencia anterior. Este cambio corrige fixtures, no los datos de producción. CI debe validar el nuevo HEAD antes de integrar.


## Integración explícita y comprobable del fallback IndicCorpV2 — 2026-12-16

Se extrajo la política de fallo opcional de IndicCorpV2 a `prepareOptionalData30IndicCorpFeed`. La fuente fijada sigue siendo la primera adquisición externa de este runner; si su descarga, manifiesto o validación falla, solo se permite continuar cuando se haya configurado otra fuente externa admitida (Tatoeba o Wikisource). Sin alternativa, el error original sigue siendo fatal. La función devuelve un resultado explícito con documentos, informe y advertencia; no convierte una fuente fallida en datos sintéticos ni en una adquisición exitosa.

Se añadieron pruebas ejecutables para cuatro situaciones: fallo con alternativa (se conserva la advertencia y se continúa sin documentos de IndicCorp), fallo sin alternativa (se propaga el mismo error), adquisición correcta y respuesta incompleta inválida. La salida de advertencia conserva salto de línea. Estos cambios mejoran la resiliencia de adquisición, pero todavía no acreditan que la descarga IndicCorp haya ocurrido ni que se haya ejecutado un entrenamiento real.

PR #915 quedó fusionada en `main` tras éxito de las dos verificaciones requeridas para el HEAD exacto `20c3472d7740ce08ccfd11c1e5b454f188af8e4d`: Cross-area contract integration y Area 2-3 narrative integration. Merge commit: `b29c3126c774a33c2e6859e3086c4023d56c962d`.

Commits de esta tanda de fallback: `c9db7c8f848af00d71fdc5408fde956b5bac6c70`, `273d4730700c43516f1182f19ebed42e1362f4d2` y `6857b64049ae42a90c6ee22fef3adba635e60817`. Pendiente: revisión de CI de esta nueva tanda y validación de la ruta completa de entrenamiento con feeds externos reales.


## Trazabilidad del resultado de adquisición IndicCorpV2 — 2026-12-16

Se corrigió una pérdida de trazabilidad: aunque el fallback opcional emitía una advertencia por stderr, el recibo final no conservaba el resultado de esa adquisición. El informe agregado ahora incluye `sourceAcquisition.indicCorpV2` con estado explícito (`admitted-and-used-for-training` o `skipped-after-warning`), cantidad de documentos preparados y advertencia asociada. Esto evita que una ejecución con fuente omitida parezca equivalente a una ejecución que realmente la incorporó. La función de fallback ya tiene pruebas para fallo con alternativa, fallo sin alternativa, respuesta válida y respuesta incompleta; las comprobaciones de CI para esta nueva revisión aún deben ejecutarse.


## Validación unitaria del recibo de adquisición de fuentes — 2026-12-16

Se aisló la construcción del estado de adquisición en `createData30SourceAcquisitionReceipt`. La función impide dos estados ambiguos: declarar admitida una fuente sin documentos o marcarla como omitida mientras conserva documentos como si fueran consumidos. También exige advertencia no vacía para omisiones y devuelve un recibo inmutable con estado, cantidad y advertencia. Se añadieron pruebas positivas para admisión y omisión, y negativas para documentos faltantes, documentos inesperados y advertencia ausente. El runner usa ahora esta función al formar el informe final. El cambio permite verificar por separado la política de fallback; no sustituye una ejecución de entrenamiento con datos descargados.


## Corrección derivada de CI: fallback no debe ocultar respuestas malformadas — 2026-12-16

La primera ejecución de CI de la PR #916 detectó dos pruebas fallidas en la suite de Folder 2. La prueba de fallback mostró que una respuesta malformada de IndicCorpV2 (sin documentos ni informe) se estaba tratando como si fuera una indisponibilidad recuperable cuando existía otra fuente. Se corrigió el límite de captura: ahora solo un rechazo de la operación de adquisición activa el fallback; la validación del resultado ocurre fuera del `catch` y los manifiestos/respuestas malformados detienen la ejecución. También se actualizó una prueba estática que esperaba la antigua estructura de control en vez del contrato actual del helper. Las 3.078 pruebas de Folder 2 habían mostrado 3.076 éxitos y 2 fallos; la integración narrativa había pasado sus 19 pruebas, aunque el job completo falló por la suite de Folder 2. La revisión corregida aún requiere nueva CI.


La prueba negativa se reforzó para comprobar además que una respuesta malformada no llama al callback de advertencia: no debe transformarse en un fallback silencioso. La indisponibilidad de la operación de adquisición sí puede activar fallback cuando hay otra fuente admitida; la corrupción o inconsistencia del resultado no.


## Separación de indisponibilidad de transporte y rechazo de integridad — 2026-12-16

Se endureció el fallback opcional de IndicCorpV2. Antes, cualquier excepción lanzada durante la preparación podía tratarse como indisponibilidad si existía otra fuente; eso podía ocultar un hash incorrecto, un manifiesto inválido o un fallo de calidad. Ahora el fallback solo acepta el tipo explícito `Data30OptionalSourceUnavailableError`, creado alrededor de errores de transporte de la petición y respuestas HTTP no satisfactorias. Los errores de integridad, decodificación UTF-8, licencia, metadatos, manifiesto o calidad permanecen fatales y no generan advertencia de omisión. Se añadieron pruebas que diferencian HTTP/indisponibilidad de una discrepancia SHA-256 y comprueban que esta última no active el fallback. El cambio está en la rama `data30-fallback-transport-integrity-boundary`; todavía requiere CI y revisión antes de integrarse. No acredita una nueva descarga ni un entrenamiento.


### Ajuste tras CI de PR #917

La primera ejecución de CI de la PR #917 encontró una aserción de prueba obsoleta: el caso de indisponibilidad simulaba el mensaje `pinned source unavailable`, pero el fixture nuevo usa un fallo HTTP explícito (`HTTP 503 from pinned source`). La lógica de fallback y las pruebas de rechazo de integridad se ejecutaron; el fallo fue la expectativa textual de esa prueba. Se actualizó la aserción para comprobar el mensaje HTTP real. El job DATA-77 de COMPRENSIÓN-30 terminó correctamente, pero no constituye entrenamiento DATA-30. Los flujos de integración fallaron por la misma prueba DATA-30 incluida en la suite de carpeta 2. La corrección del test está en el commit `09e2f630aed21bfe556a6c2d2841ce8b9701730e`; a la hora de documentar, GitHub todavía no había asociado nuevas ejecuciones de CI a ese head. PR #917 permanece sin fusionar.
