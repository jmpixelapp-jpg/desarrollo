# COMPRENSIÓN-30 — aislamiento de memoria por proyecto

Fecha: 2026-12-12

## Problema
El adaptador de inferencia documental continuaba el estado recurrente entre capítulos, pero no exigía que la identidad de continuidad fuese explícita ni la delimitaba al proyecto. Reutilizar un identificador de obra entre proyectos podía intentar reutilizar estado ajeno.

## Hipótesis
Construir una clave de continuidad mediante la tupla JSON `[projectId, continuityId]` hace inequívoca la identidad y evita colisiones por separadores. Exigir `continuityId` al reanudar un estado impide continuaciones implícitas.

## Cambio implementado
- `3/src/narrative-neural-sequence-evidence-adapter.ts`: añade `scopeNarrativeContinuityToProject`, valida los identificadores, expone `continuityId` en el adaptador y pasa la clave delimitada al motor.
- `3/tests/narrative-neural-sequence-document-inference.test.mjs`: cubre colisiones, entradas vacías, continuidad de la misma obra y rechazo al reanudar el estado desde otro proyecto.
- Se preserva la API para inferencia de un único documento: si no hay estado previo ni continuidad explícita, se usa un identificador local del documento.

## Datos y condiciones
No se leen ni adquieren corpus. No se crean narraciones de entrenamiento/evaluación. Los fixtures sintéticos existentes se usan únicamente en pruebas de software. No se entrena, calibra ni modifica ningún peso/checkpoint. Semillas y particiones de datos no aplican.

## Verificación
Los cambios están guardados en una rama nueva creada desde el `main` vigente para evitar importar la rama experimental divergida. Las pruebas aún requieren ejecución de CI sobre el commit de esta rama.

## Limitaciones y decisión
La corrección protege la identidad y el aislamiento del estado recurrente; no aumenta capacidad aprendida ni demuestra retención semántica de personajes, hechos o relaciones. Conservar provisionalmente hasta que CI pase. No integrar a producción ni declarar mejora neuronal por esta corrección de contrato.


## Control de datos y workflow
La revisión de procedencia confirmó que DATA-77 contiene escritos originales asistidos por IA; no son narraciones humanas auténticas ni gold. Conforme al protocolo vigente, no se admite para entrenar ni calibrar la comprensión narrativa. Se deshabilitó el job histórico de entrenamiento DATA-77 en `.github/workflows/comprension30-neural-training.yml`; sus fixtures solo pueden usarse en pruebas técnicas, y la suite debe pasar antes de cualquier otro paso. No se ejecutó entrenamiento DATA-77 en esta sesión: el job anterior quedó omitido al fallar la suite, y la nueva revisión deshabilita el job explícitamente.


## Incidencia de política de datos detectada durante CI
Una ejecución automática previa a la desactivación del job DATA-77 completó entrenamiento/calibración/evaluación sobre los 1.940 escritos asistidos por IA de DATA-77 (run `48972271589`, head `7cb3c74c91760caef2d94d79caf6634bfb02c1fa`). La procedencia del corpus confirma que es contenido asistido por IA, no escritura humana ni gold. Su uso para entrenamiento contradice el protocolo vigente que excluye datos sintéticos; por tanto, ese run se considera **no admisible como experimento de comprensión** y sus métricas/checkpoint no deben usarse como evidencia ni reutilizarse. La etapa de limpieza privada terminó SUCCESS y eliminó el checkpoint/informe de trabajo del runner. Sin embargo, el workflow publicó un artefacto agregado `comprension30-data77-neural-training-report` (artifact ID `16615472543`, retención hasta 2026-12-26); no hay una acción de eliminación de artefactos disponible en esta sesión. Debe eliminarse manualmente desde la página del run si se requiere retirada inmediata; mientras tanto no se incorpora a resultados del proyecto.

**Contención:** el job DATA-77 se deshabilitó explícitamente en el workflow para evitar nuevas ejecuciones. La ejecución posterior del workflow confirmó el job como `skipped`. Ningún checkpoint de esa ejecución se conserva o reutiliza.


**Contención ampliada:** también se deshabilitaron los dos pasos de entrenamiento del workflow externo que mezclaban DATA-77 con material externo (`.github/workflows/comprension30-external-narrative-training.yml`). Un entrenador externo-only debe implementarse y validarse por separado antes de volver a habilitar cualquier entrenamiento.


## Endurecimiento de la API directa del motor
La segunda revisión extendió el requisito de identidad a todas las rutas públicas que reanudan estado: `advanceMemory`, `predictWithMemory`, `predictAllForDocument` y `predictForDocument`. Si se proporciona `previousState`, debe proporcionarse también `continuityId`; el motor valida que coincida con el guardado en el estado. La prueba del motor ahora cubre continuidad válida, rechazo de identidad distinta y rechazo de reanudación sin identidad. CI Área 3 en HEAD `2c7b9f491e2adac40ed50db0955f8459f6b91ea4`: typecheck/build y 3.065/3.065 pruebas PASS.


## Aislamiento de continuidad de entrenamiento por edición e idioma/variante
**Problema observado:** `buildContinuityContexts` agrupaba ejemplos exclusivamente por `continuityId`. Como ese identificador coincide con `workId`, dos cadenas de evidencia con el mismo ID pero de distinta edición/fuente o de distintas variantes podían compartir contexto recurrente durante BPTT. En narraciones multilingües esto podía introducir capítulos de otra variante dentro del contexto del ejemplo, una contaminación silenciosa del aprendizaje.

**Hipótesis:** limitar cada cadena recurrente a la combinación exacta `sourceId + release + workId + language + variant + continuityId` impide mezclar evidencia entre ediciones y variantes, sin romper continuidad entre capítulos de una misma edición y variante.

**Cambio:** `3/src/narrative-neural-sequence-engine.ts` crea una clave compuesta estable para agrupar capítulos y recuperar contexto previo. Se añadió regresión en `3/tests/narrative-neural-sequence-engine.test.mjs` con el mismo workId y continuityId en `es-ES` y `es-MX`; deben producir dos grupos separados y profundidad máxima 8, no una cadena mezclada.

**Datos:** únicamente fixtures internos sintéticos de prueba, no entrenamiento de un checkpoint de producto ni evaluación de comprensión. No se accedió a la carpeta de cuarentena ni se adquirió corpus externo.

**Resultado de CI:** en el commit `b1ea3e7d330bd99d33ea3aef6b5bed2811b2b14a`, TypeScript/build SUCCESS y suite Área 3 **3.066/3.066 PASS**, incluido el nuevo caso de aislamiento regional (test 2394); run `48973298569`. El resultado demuestra aislamiento correcto del contexto entre variantes, no mejora de comprensión narrativa ni efecto de entrenamiento. La validación de integración interáreas sigue pendiente en el HEAD más reciente.


## Contrato explícito de identidad para iniciar memoria recurrente
**Defecto observado:** `createInitialMemoryState` y `advanceMemory` permitían iniciar una secuencia con identidad implícita `default`. Aunque la reanudación de un estado anterior ya exigía `continuityId`, los consumidores podían crear muchas memorias sin un ID de obra/continuidad real y después continuar usando el mismo valor genérico.

**Cambio:** `createInitialMemoryState` ahora exige un `continuityId` explícito, canónico y no vacío. `advanceMemory` también lo exige al iniciar una memoria nueva, no solo al reanudarla; el valor implícito `default` desaparece. Las APIs predictivas con memoria heredan esta validación cuando producen estado. Se ampliaron pruebas para el inicio sin identidad, identidad vacía y llamadas válidas con IDs de secuencia declarados.

**Alcance:** endurecimiento del aislamiento de estado; no aumenta la capacidad de retención del RNN por sí solo. Validación pendiente de CI en el commit de código correspondiente.

## Bloqueo adicional de una ruta de entrenamiento que mezclaba DATA-77
La revisión del flujo privado `.github/workflows/comprension30-private-external-training.yml` encontró que invocaba `3/scripts/train-narrative-neural-multitask.mjs`, cuyo código lee obligatoriamente los 15 shards y los 1.940 documentos de `2/data/original-written-corpus-30` antes de concatenar el paquete externo. El README de ese directorio declara que DATA-77 son textos originales asistidos por IA, no escritura humana ni gold. Por tanto, activar el workflow privado con su variable de habilitación habría mezclado DATA-77 con los ejemplos externos, a pesar de su nombre external-only.

**Contención:** el job `train-private-external` queda explícitamente deshabilitado (`if: false`). No se ejecutó ni produjo checkpoint. No basta con pasar un paquete de derechos revisados: el entrenador actual sigue incorporando DATA-77 de forma implícita.

**Segundo bloqueo comprobado:** `3/scripts/create-wikisource-sequence-manifest.mjs` asigna actualmente los 35 fragmentos/33 obras a `train` y cero a `calibration`/ `test`. El adaptador soporta esas particiones y el entrenador privado exige ejemplos externos de train y test; por tanto, incluso un entrenador external-only necesitará una partición determinista por obra (sin que una obra aparezca en más de una partición), y cobertura real de clases por tarea en train/calibration/test, antes de poder entrenar y evaluar.

**Siguiente implementación:** separar explícitamente la carga de ejemplos externos de DATA-77 en un entrenador dedicado o un modo external-only verificable; construir manifests de train/calibration/test por obra; validar etiquetas y soporte por tarea/partición antes de entrenar; no habilitar el runner privado mientras cualquiera de esas condiciones falle.


## Entrenador externo-only y protección de los artefactos privados
**Defecto operativo encontrado:** el script histórico `3/scripts/train-narrative-neural-multitask.mjs` cargaba incondicionalmente los 15 shards/1.940 documentos DATA-77 y después concatenaba el paquete externo. La etiqueta del workflow privado no garantizaba aislamiento real.

**Cambio:** el script ahora tiene un modo explícito `COMPRENSION30_EXTERNAL_ONLY=true`. En ese modo:
- exige `COMPRENSION30_EXTERNAL_PACKAGE` antes de continuar;
- no enumera ni lee `2/data/original-written-corpus-30` (contador `documentsRead=0`);
- admite únicamente el paquete validado por `validateNarrativeNeuralRightsReviewedExternalPackage`;
- divide las obras completas con `partitionNarrativeNeuralExternalExamplesByWork` (`3/scripts/narrative-neural-external-work-split.mjs`), usando SHA-256 estable del `workId`, en proporción por obra 70/15/15;
- no utiliza ni el texto ni las etiquetas para asignar particiones;
- exige un mínimo de diez obras, y para cada una de las ocho tareas requiere exactamente las clases `signal-present` y `signal-absent` en train/calibration/test; en modo externo exige además dos obras independientes por clase en train y una obra por clase en calibration y test;
- no usa la prevalencia DATA-77 para calibrar umbrales cuando no hay ejemplos `project-original`;
- informa explícitamente `trainingMode=external-only-no-DATA-77`, particiones y cobertura exacta; no extrapola a 30/97 ni considera las etiquetas gold.

**Regresiones:** `3/tests/narrative-neural-external-work-split.test.mjs` comprueba determinismo, aislamiento de obras, independencia respecto a texto/etiquetas, rechazo de paquetes pequeños, sintaxis del entrenador y que external-only se detiene por falta de paquete antes de intentar leer DATA-77. Las pruebas utilizan fixtures únicamente como pruebas de software; no se entrenó ningún checkpoint con ellas.

**Custodia:** cada entrenamiento externo escribe modelo e informe en un directorio privado único `run-GITHUB_RUN_ID-GITHUB_RUN_ATTEMPT`. Una ejecución no sobrescribe checkpoints de ejecuciones anteriores. El workflow privado exige dos controles independientes: dispatch manual `run_external_training=true` y variable de repositorio `COMPRENSION30_PRIVATE_TRAINING_ENABLED=true`. Verifica que el checkpoint existe, y publica solo métricas agregadas en el resumen privado del job; no sube pesos ni texto como artefactos.

**Estado:** código implementado; el workflow privado queda sujeto a sus dos controles y no se ha ejecutado en esta sesión. No se ha adquirido ni entrenado un checkpoint externo en este ciclo. DATA-77 continúa omitido y los pasos antiguos que mezclaban DATA-77 con fuentes externas siguen deshabilitados.

**CI Área 3:** run `48974904034`, commit `b05145fdf6e404d81c758885432d42f3053f803f`: TypeScript/build SUCCESS, **3.073/3.073 pruebas PASS**, 0 fallos. Esta ejecución valida software, el particionador y las regresiones; no valida la capacidad de comprensión del modelo.

**Criterio de parada:** si un paquete externo real no aporta soporte por tarea/clase/obra suficiente en los tres splits, el entrenador termina sin emitir checkpoint. No se relajarán los requisitos ni se completará cobertura con datos sintéticos. Las métricas weak-label, aun si el job concluye, no son gold ni demuestran comprensión narrativa.


## Fuente potencial de evaluación narrativa: revisión de licencias (2026-12-12)
Esta revisión consulta solo las páginas públicas de documentación/licencias; **no descarga ni procesa corpus ni anotaciones**. No cambia la allowlist ni crea un paquete de entrenamiento.

| Recurso | Cobertura útil | Licencia/limitación visible | Decisión actual |
|---|---|---|---|
| [KoCoNovel](https://github.com/storidient/koconovel) | 50 novelas coreanas; coreferencia de personajes y asignación de hablantes de citas directas. | El repositorio declara CC BY-SA 4.0 y afirma que los textos proceden de Wikisource en dominio público. La corrección ortográfica/modernización y los 50 derechos subyacentes deben auditarse por obra, release y jurisdicción brasileña; también debe mantenerse atribución/share-alike. | **Candidato para evaluación de coreferencia y hablantes en coreano; no adquirido ni admitido.** Antes: lista cerrada de obras, autor/fecha de fallecimiento, edición/transcripción, revisión de dominio público en Brasil, hash, obligaciones por capa y partición por obra. |
| [GOLEMcoref](https://github.com/GOLEM-lab/GOLEMcoref/) | Benchmark humano de coreferencia de ficción, 7 idiomas, obras completas y splits train/dev/test. | El repositorio declara CC BY-NC 4.0 y sus relatos proceden de plataformas de fanfiction. La cláusula NC excluye su uso dentro del alcance comercial previsto; los permisos de las historias fuente tampoco se acreditan automáticamente por la licencia de anotaciones. | **Bloqueado para uso de datos** bajo el alcance comercial actual. Se conserva solo como referencia metodológica pública. |
| [ChronoQA](https://huggingface.co/datasets/zy113/ChronoQA) | 1.028 pares pregunta-respuesta sobre 18 relatos; ocho facetas de razonamiento, incluidos causalidad, personajes y cronología, con offsets de evidencia. | Las anotaciones declaran CC BY-NC-SA 4.0. La tarjeta indica que las historias son dominio público en EE. UU., lo que no demuestra dominio público en Brasil. | **Bloqueado para uso de datos** por NC-SA; además, no se admite un reclamo de dominio público basado solo en EE. UU. |

**Implicación técnica:** no se ha encontrado en esta revisión un benchmark externo que cubra, con una sola licencia claramente admisible, las ocho capacidades y los 30 idiomas/97 variantes. KoCoNovel es un candidato estrecho para coreferencia/diálogo de una sola lengua, no un sustituto del benchmark global. El diseño de evaluación debe conservar tests por fenómeno y variante y separar las obras completas entre train/calibration/test.

**Fuentes examinadas:**
- KoCoNovel README/licencia: 50 novelas, anotación de coreferencia y hablantes, fuente Wikisource y CC BY-SA 4.0: https://github.com/storidient/koconovel
- GOLEMcoref README/licencia y esquema de idiomas/anotación humana: https://github.com/GOLEM-lab/GOLEMcoref/
- GOLEMcoref, ACL Anthology 2026: https://aclanthology.org/2026.acl-short.39/
- ChronoQA dataset card y licencia de anotaciones/origen territorial de los relatos: https://huggingface.co/datasets/zy113/ChronoQA

Ningún recurso anterior se incorporó, descargó, almacenó, procesó, utilizó para entrenamiento o se contabiliza como evaluación ejecutada.


## Cierre de evidencia de soporte por tarea y diagnóstico de adquisición (12-12-2026)
**Puerta de soporte de etiquetas:** se extrajo a `assertNarrativeNeuralExternalTaskSupport` la verificación de evidencia para el modo external-only. La función exige las ocho tareas, las dos clases exactas (`signal-present` y `signal-absent`) y obras distintas por clase en cada partición: al menos dos obras por clase en train y una por clase en calibration/test. El informe devuelve conteos por tarea/partición/clase; el gate no afirma que las etiquetas débiles sean correctas ni gold.

**Pruebas:** `3/tests/narrative-neural-external-work-split.test.mjs` ahora cubre:
- particionado determinista 70/15/15 por obra, sin usar texto ni etiquetas;
- no cruza una obra entre train/calibration/test;
- soporte completo de las ocho tareas y sus dos clases con obras independientes;
- rechazo de clase ausente y de una clase que aparenta soporte repitiendo una sola obra;
- fallo cerrado si external-only no recibe paquete, antes de tocar DATA-77.

**CI Área 3:** en HEAD `fbfc44232473c1692a237409082b9ab320c172e3`, run `48975470525`: TypeScript/build SUCCESS, **3.076/3.076 pruebas PASS**, 0 fallos. Este resultado valida el contrato y sus tests; no representa un entrenamiento ni una métrica de comprensión.

**Diagnóstico del gate público de adquisición (run `48975031673`, HEAD `60ff260b58d936d0fac3af02a752a31d173046a9`):**
- La adquisición histórica de Tatoeba CC0 falló porque el snapshot declarado no pudo reconstruirse con el export oficial actual: esperado 41.873.598 bytes / SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`; observado 41.873.449 bytes / SHA-256 `85a64e75fca7faf28a28d45d8846c029650d3b5d6950b27808626d3aa832e1ba`. No se acepta una sustitución silenciosa de versión ni se usa el export divergente como si fuera el snapshot fijado.
- El paso de descarga de páginas Wikisource terminó SUCCESS, pero la verificación posterior, la creación del manifiesto/paquete y todos los pasos de entrenamiento estuvieron SKIPPED por el fallo anterior. La limpieza privada eliminó los textos y temporales del runner (SUCCESS). No se generó checkpoint con esa adquisición.
- Los pasos que mezclaban DATA-77 siguen deshabilitados y la ejecución DATA-77 más reciente sigue SKIPPED.

**Conclusión de datos:** no existe todavía un paquete externo de narraciones con particiones y cobertura por tarea/clase/obra que haya superado la admisión y se haya usado para entrenar/evaluar COMPRENSIÓN-30. El entrenador external-only está preparado para rechazar paquetes insuficientes; no se ha ejecutado en esta sesión.



## Reentrenamiento secuencial con estado persistente (arquitectura 0.7.0)
**Hallazgo arquitectónico:** la versión anterior del entrenamiento construía una ventana textual de contexto, barajaba ejemplos individuales y reiniciaba el estado oculto a cero para cada ejemplo. El runtime sí conservaba el vector de estado entre llamadas/capítulos, pero la actualización del modelo no aprendía una corriente recurrente por obra. Era una asimetría entre entrenamiento e inferencia.

**Hipótesis/cambio:** la versión `0.7.0` / `locale-conditioned-leaky-stateful-work-stream-elman-rnn-truncated-bptt-multitask-v4`:
- agrupa spans por identidad exacta de fuente, release, obra, idioma, variante y continuidad;
- combina las etiquetas de las ocho cabezas asociadas al mismo span en un único estado compartido;
- procesa todos los tokens de un span en orden, sin muestreo ni descarte de texto;
- baraja solo obras completas entre épocas y conserva el orden de capítulos/spans dentro de cada obra;
- mantiene estado forward entre spans y bloques de hasta `maxTokens`;
- aplica BPTT truncado al último bloque supervisado de cada span, con estado anterior desacoplado en los límites de bloque/span;
- exige offsets de origen explícitos para cada ejemplo de corpus externo;
- incluye el camino directo del estado persistente en la derivada recurrente.

**Primera hipótesis de persistencia (v0.7.0):** se probó una tasa fija 0,9 por token. La prueba pasó continuidad de dos capítulos cortos, pero la retención se degrada como (0.9^n); para 1.000 tokens el factor es aproximadamente (1.75\times10^{-46}). Por ello, esa tasa fija no es adecuada para textos largos. No se consideró capacidad de memoria demostrada.

**Métricas de protocolo añadidas:** `statefulContinuitySequences`, `statefulContinuityChunks`, `statefulTokensPerEpoch`, `truncatedBpttSegmentsPerEpoch`, `stateCarryRate`. `sampledExamples` pasa a cero y `averageTokenCoverage` informa 1.0 porque el forward recorre todos los tokens de los spans incluidos; esto no significa que todos reciban gradiente completo: solo el último bloque de cada span supervisado participa en BPTT.

**Compatibilidad:** la versión/arquitectura cambió a 0.7.0/v4. Checkpoints 0.5/0.6 anteriores se rechazan; no deben cargarse ni evaluarse como si fueran esta arquitectura.

**Validación pendiente:** el primer CI detectó dos regresiones (estado oculto del test de continuidad no distinguía capítulo reanudado frente a estado independiente; fixture de texto con espacio final). Se corrigió la dinámica con persistencia explícita y se normalizó el fixture. Debe consultarse el CI del HEAD actual antes de declarar la arquitectura aprobada. Aun con CI verde, no se declara mejora de comprensión hasta ejecutar un experimento comparativo controlado sobre datos reales admisibles.


## Compuerta recurrente aprendible por dimensión (arquitectura 0.8.0 / v5)
**Problema cuantificado:** una tasa fija 0,9 aplicada por token conserva solo (0.9^n) del estado previo a través de n tokens: después de 100 tokens el factor es ≈0,0000266; después de 1.000 tokens es ≈1,75×10⁻⁴⁶. Una prueba de continuidad de dos capítulos cortos no bastaba para justificarla para narraciones largas.

**Cambio:** el estado ahora utiliza una compuerta logística aprendible distinta por dimensión oculta:
[
g_h=\sigma(a_h),\qquad
h_{t,h}=g_hh_{t-1,h}+(1-g_h)\tanh(W_xx_t+W_hh_{t-1}+b)_h
]
Los sesgos (a_h) se inicializan con logit(0,9), pero se actualizan mediante gradiente junto con el resto de parámetros. BPTT incluye tanto el gradiente de la rama candidata como la derivada de la compuerta:
[
\frac{\partial h_{t,h}}{\partial a_h}
=(h_{t-1,h}-\tilde h_{t,h})g_h(1-g_h)
]
La misma compuerta entrenada se aplica en entrenamiento, `advanceMemory`, `predict` y `predictFromMemoryState`. El artefacto guarda `recurrentCarryBias`, el constructor verifica su dimensión/rango y la identidad de memoria incluye el vector; los checkpoints v0.5/v0.6/v0.7 son incompatibles.

**Informe:** sustituye la tasa fija por `stateCarryRateInitialization`, `stateCarryRateMean`, `stateCarryRateMin` y `stateCarryRateMax`, calculadas a partir de las compuertas realmente aprendidas.

**Hipótesis, no conclusión:** algunas dimensiones podrían retener información útil por más tiempo, mientras otras se actualizan más rápidamente. Las compuertas por dimensión no son todavía una memoria semántica selectiva, y una compuerta alta puede arrastrar ruido. Se requieren pruebas de retención/olvido ante capítulos largos, interferencia entre hechos y recuperación de hechos relevantes. No se declara mejora neuronal hasta una comparación controlada con datos admisibles.


**CI de la compuerta aprendible:** commit `481ef4a37c8537511fee6b069e76e701a4218acb`, run Área 3 `48977137572`: TypeScript y build SUCCESS; **3.077/3.077 pruebas PASS**, 0 fallos. El caso stateful verifica continuidad entre capítulos, los parámetros de persistencia se serializan/validan, y una regresión exige que al menos una compuerta cambie por gradiente en el entrenamiento. Esta evidencia valida el comportamiento matemático/programático de la compuerta en fixtures internos; no mide recuerdo de narraciones reales ni acredita mejora de comprensión.


## Desacoplamiento de adquisición Tatoeba y Wikisource
**Defecto del workflow:** el job ejecutaba primero la adquisición de frases Tatoeba. Al fallar la verificación de su snapshot fijado (bytes/SHA distintos), GitHub Actions omitía los pasos posteriores de verificación y empaquetado Wikisource por la condición implícita `success()`, aunque la adquisición independiente de las páginas Wikisource hubiese terminado correctamente.

**Cambio:** Tatoeba queda como una fuente opcional no bloqueante para esta ruta narrativa: su fallo queda registrado explícitamente como no admisión y advertencia, sin cambiar su pin ni aceptar el export divergente. Los pasos Wikisource de verificación, manifiesto y paquete ejecutan con `always()` y dependen únicamente del éxito del paso previo de Wikisource. Los dos pasos legacy de entrenamiento que mezclaban datos siguen `if: false`; esta ruta solo adquiere/verifica y no entrena DATA-77 ni crea checkpoint.

**CI del commit** `7ad2c20fd85d21f00f352f675507a139b5238265`, run 2→3 `48977625668`: suite Área 2 **1.499/1.499 PASS**, suite Área 3 **3.077/3.077 PASS**, integración 2→3 **19/19 PASS**. La ejecución de adquisición actual inició la adquisición de Wikisource de forma independiente; falta observar que terminen verificación, manifiesto y paquete en esa ejecución.

**Criterio de admisión:** una adquisición Wikisource exitosa no basta. Solo un paquete que supere verificación exacta de release, capas/licencias, privacidad y manifiesto, y luego el gate externo por obra/tarea/clase en train/calibration/test, puede llegar al modo external-only. No se reutiliza la fuente Tatoeba divergente.


**CI transversal 1–2–3:** run `48977625599` sobre el mismo commit `7ad2c20fd85d21f00f352f675507a139b5238265` terminó SUCCESS. Ejecutó y aprobó Folder 1 **2.445/2.445**, contratos **9/9**, Folder 2 **1.499/1.499**, Folder 3 **3.077/3.077** y pruebas transversales **34/34**, sin fallos. La integración 2→3 del mismo commit también cerró **19/19 PASS** (run `48977625668`). La posterior actualización documental no modifica código; sus checks de HEAD propio siguen siendo necesarios antes de integrar.


## Primer paquete narrativo externo de Wikisource (run `48977625636`)
El workflow independiente, después de registrar Tatoeba como no admitido, completó verificación de adquisición, manifiesto secuencial y adaptación de paquete. Evidencia agregada del runner:
- 35 fragmentos de página, **33 obras**, **30 idiomas base** (no 97 variantes).
- Capas de transcripción: 34 entradas CC BY-SA 4.0 y 1 CC BY-SA 3.0; el manifiesto de fuente declara las obras subyacentes PD/CC0 y conserva obligaciones de atribución/share-alike.
- Estado de adquisición: `prepared-external-candidates-not-independent-rights-certification`; no describir como certificación legal independiente.
- Pantalla de privacidad: 35 registros; 0 identificadores directos detectados; 9 coincidencias de patrones telefónicos en 1 registro, contabilizadas como redacciones.
- Manifiesto: 35 registros/33 obras; inicialmente todo asignado a `train`, sin calibration/test. El modo external-only las debe volver a particionar por obra antes del entrenamiento.
- Paquete: 51.344 ejemplos candidatos reducidos de forma determinista a **2.472** weak-label examples. Conteos positivos/negativos: character 91/255; memory 46/138; event 34/102; dialogue 229/315; reference 160/270; temporal 52/156; causal 100/300; coherence 56/168.
- Etiquetas: `project-generated-weak-labels-not-human-gold`; no son anotación independiente ni gold.
- Los textos fuente, el manifiesto y el paquete temporal (3.210.790 bytes de texto bruto) se eliminaron al finalizar; la limpieza del runner terminó SUCCESS. No quedó checkpoint.
- Los pasos de entrenamiento generativo y RNN legacy (mezcla DATA-77 + externo) constan como SKIPPED.

**Interpretación:** existe por primera vez evidencia de que el pipeline puede producir un paquete narrativo real de 33 obras en 30 idiomas con licencia y privacidad registradas. No es todavía un set de evaluación de comprensión. La partición externa 70/15/15 y el gate de soporte de dos clases por tarea/obra deben ejecutarse contra los 33 `workId`; si el gate falla, no entrenar con un split debilitado. La prevalidación de soporte se añadió al workflow posterior para calcularlo dentro del staging privado y publicar solo conteos.

## Puerta de soporte por tarea, idioma y variante (2026-12-12)

**Problema observado:** el checkpoint registraba que un par idioma/variante había aparecido en cualquier ejemplo, pero la cabeza global de una tarea podía no haber recibido todas sus clases en ese par. Aun así, la inferencia podía emitir una etiqueta usando evidencia aprendida en otras variantes. La presencia de un locale no equivale a soporte de sus ocho tareas.

**Hipótesis:** conservar, por cada combinación exacta tarea × idioma × variante, el número de obras distintas que aportaron cada etiqueta; exigir al menos una obra para cada etiqueta de la cabeza antes de predecir. Cuando falte una clase, la cabeza concreta se abstiene, sin impedir que otras tareas con soporte suficiente sigan respondiendo. Los checkpoints antiguos que no contengan esta evidencia fallan de forma conservadora y se abstienen.

**Cambio:** el motor secuencial registra el soporte por workId sin conservar identificadores de obra en el informe, valida el mapa al cargar checkpoints, lo incluye en la identidad del modelo y hace que predictFromMemoryState se abstenga cuando falte alguna clase en el par exacto. La regresión combina el conjunto de fixtures de software existente con un solo ejemplo técnico pt-BR para memoria; comprueba que la cabeza de memoria en portugués se abstiene mientras la cabeza de eventos con ambas clases en es-ES puede predecir, que la regla sobrevive a fromArtifact, y que un checkpoint sin el mapa también se abstiene.

**Datos y experimento:** no se adquirieron ni procesaron corpus, no se modificaron etiquetas ni pesos, y no se entrenó un checkpoint de producto. El test usa exclusivamente los fixtures synthetic-test ya existentes y allowSyntheticTestData=true dentro de pruebas de software. La implementación cuenta clases/obras presentes; no afirma que sus etiquetas sean correctas ni que una obra baste para generalizar.

**Validación y decisión:** la suite CI de esta rama debe pasar antes de conservar la modificación. La puerta mínima de una obra por clase evita predicciones sin soporte, pero no demuestra diversidad suficiente ni comprensión multilingüe. La aceptación de generalización requiere holdouts independientes por obra, tarea y locale, además de métricas gold cuando estén disponibles.


**Extensión de la puerta a las rutas restantes:** la calibración rechaza filas cuya cabeza no tiene todas las clases soportadas en el locale exacto. El método heredado predict(), que no recibe idioma ni variante, solo delega a la ruta locale-aware cuando el checkpoint contiene un único par; ante varios locales, se abstiene en vez de adivinar cuál corresponde. Así la protección no queda limitada a predictForDocument/predictAllForDocument.

## Métricas de abstención en evaluación (2026-12-12)

**Problema observado:** cuando la puerta de cobertura se abstenía, el evaluador la registraba como una etiqueta vacía en la matriz de confusión. Eso mezclaba falta de evidencia con una clase predicha y podía distorsionar macro-F1, además de ocultar cuántos ejemplos fueron rechazados.

**Cambio e hipótesis:** las métricas globales y por tarea/idioma/variante informan ahora un contador separado de abstenciones. La abstención sigue contando como no acierto en accuracy y como falso negativo en recall de la clase gold, pero no se incorpora como clase ficticia a la matriz de confusión ni a macro-F1. Así quedan visibles, por separado, la cobertura de predicción y los errores entre clases efectivamente predichas.

**Prueba:** se evalúa una obra de test pt-BR con una etiqueta ausente del entrenamiento de memoria en ese locale. Se exige una abstención, accuracy cero, recall cero de la etiqueta gold y ausencia de una clase vacía en byLabel. Es una prueba de protocolo del evaluador con fixtures software, no una evaluación narrativa humana.


## Prefijo de idioma/variante único por continuidad narrativa (2026-12-12)

**Problema observado:** el entrenamiento antepone los marcadores de idioma y variante una vez al inicio de la secuencia completa, pero la inferencia incremental los volvía a insertar en cada capítulo. Con ello, el mismo texto procesado como una sola obra o como capítulos sucesivos producía flujos de tokens distintos y estados recurrentes no equivalentes.

**Cambio:** `advanceMemory` antepone los marcadores únicamente al comenzar una continuidad (`previousState` ausente o con `chaptersSeen === 0)); los capítulos siguientes conservan el estado y añaden solo sus propios tokens. La identidad explícita `continuityId` y el aislamiento de proyecto/obra de #747 permanecen intactos.

**Prueba:** para un mismo texto concatenado y dividido en dos capítulos, el estado oculto final debe ser idéntico bajo una sola pasada y bajo inferencia incremental con el mismo `continuityId`. Es una prueba determinista de equivalencia del flujo de entrada, no evidencia por sí misma de una mejora de comprensión humana.
