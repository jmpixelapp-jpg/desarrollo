# COMPRENSIÓN-30 — entrenamiento con contexto narrativo completo y BPTT truncado

**Fecha:** 2026-12-12  
**Estado:** candidata en PR #745 (borrador); CI de Área 3 aprobado en HEAD `bdf48e3e` (TypeScript/build y 3.073/3.073 pruebas); integraciones Área 2–3 y transversal SUCCESS en el mismo HEAD; entrenamiento comparativo no ejecutado.
**Alcance:** motor RNN secuencial de ocho tareas, exclusivamente dentro de Área 3.

## Problema observado

El entrenador construía cada secuencia con una ventana limitada por `maxTokens` mediante muestreo. En cambio, `advanceMemory` y la evaluación procesaban el texto completo en bloques recurrentes y conservaban el estado entre bloques. La red, por tanto, recibía durante el ajuste una representación truncada distinta de la secuencia usada para inferir y puntuar documentos largos.

Además, al continuar una obra mediante varias llamadas de capítulo, la inferencia volvía a insertar los marcadores de idioma y variante en cada llamada. El entrenamiento y la evaluación sobre una secuencia concatenada solo los insertaban al principio. La señal artificial repetida podía alterar el estado recurrente.

## Hipótesis

Procesar en entrenamiento todos los tokens del contexto previo disponible y del fragmento actual, en el mismo orden que la inferencia, debería reducir la discrepancia entre ambos caminos y permitir que el estado recurrente comprima el historial antes de clasificar el fragmento objetivo.

Para mantener acotada la memoria de gradientes, se aplica BPTT truncado: el prefijo completo se recorre hacia delante con los pesos actuales; solo los últimos `maxTokens` pasos forman parte de la retropropagación. El prefijo influye en la predicción a través del estado inicial, pero no recibe gradiente directo de ese ejemplo.

Los marcadores de idioma y variante se inyectan una sola vez, al iniciar una continuidad; las llamadas posteriores que reciben estado previo añaden solo el texto del nuevo capítulo.

## Cambio implementado

- Se cambia el modelo a versión `0.6.0` y arquitectura `streamed-context-truncated-bptt-v3`; los checkpoints anteriores no son compatibles y deben rechazarse.
- Se elimina el muestreo de tokens del camino de entrenamiento neuronal. La función auxiliar pública de muestreo se conserva para sus consumidores y pruebas, pero ya no define las secuencias que aprende el RNN.
- Cada ejemplo recibe los tokens de idioma/variante, el contexto previo disponible de su misma obra y el texto actual, tokenizados como un único flujo.
- Se mantiene el límite total de 1.500.000.000 operaciones estimadas; el cómputo se contabiliza por secuencia y el entrenador aborta antes de acumular secuencias que excedan el presupuesto.
- El límite de documento y de contexto acumulado en entrenamiento, calibración, evaluación e inferencia es 1.048.576 unidades UTF-16. El presupuesto de operaciones limita el coste real y rechaza secuencias que lo exceden.
- El informe del checkpoint registra tokens totales, ejemplos afectados por BPTT truncado, horizonte de gradiente y estimación de operaciones. `sampledExamples` debe ser cero y la cobertura de tokens uno.
- La inferencia entre capítulos añade los marcadores lingüísticos solo al inicio del estado recurrente; los estados con checkpoints anteriores se invalidan por el cambio de versión.
- Cada estado persistente incorpora `memoryStateVersion: 2` y un `continuityId` estable de obra/sesión. Reanudar memoria exige pasar el mismo identificador; los estados antiguos sin ese contrato, IDs distintos o ausentes al continuar se rechazan. El adaptador documental usa `projectId/documentId` como identidad por defecto en análisis de documento único y requiere `continuityId` explícito cuando recibe un estado anterior.
- El constructor de contexto exige que una continuidad conserve idioma, variante, fuente, obra, release y licencia. Si hay varios spans distintos de un mismo capítulo, cada uno requiere `sequenceOffset` único para ordenar la secuencia; no se infiere orden a partir del orden de llegada. Los spans sin offset se conservan por ID de ejemplo, no por texto: dos spans textualmente idénticos no se colapsan y el capítulo ambiguo se rechaza.

## Pruebas incorporadas

1. Construye secuencias de varias partes para las ocho tareas y comprueba que los tokens de capítulos anteriores se contabilizan completos, que no hay muestreo y que solo se trunca el horizonte de gradiente.
2. Comprueba que continuar una narración capítulo a capítulo produce exactamente el mismo estado oculto que procesar el mismo texto concatenado en una sola llamada; las diferencias de contador de capítulos se conservan.
3. Verifica que el checkpoint resultante puede serializarse y recargarse con el nuevo contrato.
4. Rechaza reanudar un estado con otro `continuityId`, omitirlo al continuar o cargar estados persistentes sin versión de esquema; conserva el aislamiento de sesiones con el mismo checkpoint e idioma.
5. Rechaza mezclar fuentes/releases/licencias/idiomas/variantes dentro de una continuidad y rechaza varios spans del mismo capítulo sin offsets explícitos o con offsets duplicados.
6. El evaluador gold humano emite cobertura estructural de continuidad: grupos, registros con/sin continuidad, multi-capítulo, inicio en capítulo cero, huecos internos, cobertura incompleta y prefijos ausentes. La lista de huecos tiene un presupuesto global de 10.000 índices para todo el informe y declara truncamiento por grupo; evita crecimiento cuadrático. Las pruebas distinguen un grupo `[0,2]` de otro que solo comienza en `[2]`, comprueban saltos de secuencia muy grandes en varios grupos y rechazan mezclar fuente/release/licencia/variante.

Estas pruebas usan fixtures sintéticos propios únicamente como pruebas deterministas de código. No se añaden al corpus, no se usan para calibración/test de comprensión y no cuentan como gold.

## Costes y riesgos

- El prefijo anterior no recibe gradiente directo; el efecto de su contenido depende de lo que el RNN pueda conservar en su vector oculto.
- BPTT sigue limitado a `maxTokens`; aumentar el horizonte incrementa el costo de gradiente.
- El procesamiento completo puede agotar el presupuesto con obras largas o muchos ejemplos repetidos; el entrenador debe fallar de forma explícita, no muestrear silenciosamente para pasar el gate.
- Esta corrección no convierte las ocho cabezas binarias `signal-present/signal-absent` en extracción de hechos, identidad de personajes o causalidad dirigida.
- La equivalencia de flujo es una propiedad técnica; no demuestra recuperación factual, comprensión humana, calibración ni generalización multilingüe.
- El `continuityId` evita mezcla accidental de estados entre obras, pero la identidad estable debe proporcionarla la capa llamante; el motor no deduce por sí solo que dos documentos pertenecen a la misma obra.
- Un capítulo con spans sin `sequenceOffset` explícito se rechaza, incluso si dos textos son idénticos; de lo contrario, la deduplicación por texto podría borrar repeticiones auténticas.
- El informe gold limita la vista previa global de huecos a 10.000 índices; cuando se supera, los resultados por grupo conservan el flag `missingSequenceIndexesTruncated` y no implican enumeración exhaustiva.
- La cobertura gold describe únicamente los capítulos/índices suministrados; `continuousFromStart` no demuestra que se hayan anotado todos los capítulos reales de la obra. `missingSequenceIndexes` es una vista previa acotada y `missingSequenceIndexesTruncated` indica cuando no enumera todos los huecos.

## Salvaguarda de datos heredados

- DATA-77 es material asistido por IA y no elegible para entrenamiento, calibración, evaluación ni gold según la decisión vigente del proyecto.
- El script legado `scripts/train-narrative-neural-multitask.mjs` aborta incondicionalmente antes de enumerar/leer shards DATA-77. Una prueba estática verifica que el guard está por delante de la primera operación de corpus.
- El workflow `.github/workflows/comprension30-neural-training.yml` se convirtió en un gate de build/pruebas y elegibilidad; ya no invoca el entrenador DATA-77. La política se aplica a futuros runs mediante concurrencia cancel-in-progress.
- El smoke autoregresivo de DATA-30 también es solo build/eligibility; no abre el corpus ni entrena.
- El workflow externo conserva su gate por obra, adquisición privada y cleanup, pero ya no invoca el modelo autoregresivo ni el RNN con DATA-77. El paquete Wikisource train-only no puede completar calibration/test.
- El smoke heredado #48957820981 se canceló mientras su paso de entrenamiento estaba en curso; cleanup privado PASS y sin artefactos publicados. No se puede descartar lectura/cálculo parcial antes de la cancelación; ese run no se reutiliza como evidencia.
- La adquisición externa actual no produjo un paquete utilizable para entrenamiento: Tatoeba no superó el snapshot fijado; aunque Wikisource se adquirió en staging privado tras el gate, los pasos de verificación/manifiesto/paquete se omitieron y cleanup terminó correctamente.
- No existe actualmente un paquete gold humano admitido; los prompts de elicitación no equivalen a respuestas humanas anotadas.

## Evidencia y decisión

- **Problema:** discrepancia entre el muestreo de entrenamiento y el flujo completo de inferencia; marcadores lingüísticos repetidos; estado recurrente sin identidad de obra; ensamblado de spans sin validar orden y procedencia completas.
- **Hipótesis:** alinear el flujo de tokens, preservar el prefijo recurrente e impedir mezcla de obras/spans ambiguos reduce errores de continuidad; un evaluador gold con cobertura explícita permite comprobar después si la muestra humana contiene capítulos suficientes.
- **Cambio:** implementado en motor, adaptador documental, evaluador gold, workflows y pruebas. No se modifican corpus, particiones ni etiquetas operativas.
- **Área 3:** workflow #48961213964 SUCCESS en HEAD `bdf48e3e`: TypeScript/build y 3.073/3.073 pruebas. Los cambios posteriores en workflow/documentación se están revalidando.
- **Área 2–3:** workflow #48961214018 SUCCESS en el mismo HEAD: builds de ambas áreas, auditorías de procedencia/integridad, suites Área 2 y 3 e integración real 2→3 PASS.
- **Contrato transversal:** workflow #48961213994 SUCCESS: builds y suites de Áreas 1/2/3, auditorías lingüísticas y contratos cruzados PASS.
- **Baseline RNN:** #48961214028 pasó 3.073/3.073 pruebas y se detuvo por el guard antes de leer DATA-77; verificación/publicación omitidas y limpieza privada SUCCESS. No se creó checkpoint.
- **Gate DATA-30:** #48961213958 SUCCESS; builds de Áreas 2/3 y exclusión registrada sin abrir corpus ni entrenar.
- **Workflow externo:** #48961213995: build y gate por obra PASS; Tatoeba snapshot FAIL; Wikisource se adquirió en staging privado, pero verificación, manifiesto y paquete quedaron omitidos; entrenamientos diferidos y limpieza privada SUCCESS.
- **Entrenamiento candidato:** no ejecutado; no hay checkpoint RNN v0.6.0.
- **Métricas anteriores/posteriores:** no disponibles; no existe test/calibration independiente admisible ni gold humano. No se afirma mejora neuronal.
- **Cobertura de continuidad:** informa los índices suministrados, no certifica que todos los capítulos reales de la obra estén presentes. Los offsets ordenan spans, pero no prueban que la fuente sea cronológicamente completa. Las vistas previas de huecos tienen un límite global de 10.000 índices y marcan truncamiento.
- **Decisión:** conservar como candidato experimental por las correcciones funcionales y CI; no promover ni declarar mejora hasta comparar v0.5.x/v0.6.0 con datos autorizados y particiones independientes por obra.

## Siguiente paso obligatorio

Obtener un paquete de narraciones auténticas con derechos revisados y particiones train/calibration/test disjuntas por obra. El paquete Wikisource actual es train-only; no puede usarse DATA-77 para completar calibración o prueba.

Cuando exista el paquete completo, comparar v0.5.x y v0.6.0 con idénticas semillas, particiones, presupuesto, umbrales y condiciones. Informar las ocho tareas por idioma/variante, soporte, precisión, recall, F1/F2, FP/FN y calibración. Revisar además `continuityCoverage` gold para comprobar profundidad y cobertura real de capítulos.

Rechazar la hipótesis si aumenta el coste sin mejorar las tareas de continuidad o introduce regresiones importantes.


## Actualización experimental — 2026-12-12: admisión por capa y validez de particiones

La verificación de la política operativa DATA-413 mostró que el manifiesto Wikisource fijado (35 fragmentos/33 obras) no es admisible para este ciclo: las transcripciones se declaran CC-BY-SA 3.0/4.0. El workflow había permitido ese tipo de transcripción en su preflight y el validador. Se corrigieron ambas capas y los adaptadores para admitir solo CC0/1.0 o dominio público verificable en la obra y en cada representación textual. Una revisión exacta de metadatos, atribución o ShareAlike no amplía la allowlist del ciclo.

**Cambios funcionales y archivos modificados en esta corrección:**
- `3/src/narrative-neural-external-package.ts`: el validador estricto rechaza cualquier capa fuera de CC0/PD/PDM, también para Wikisource.
- `3/scripts/prepare-narrative-neural-external-package.mjs` y `3/scripts/create-wikisource-sequence-manifest.mjs`: admisión CC0/PD por capa y por obra.
- `.github/workflows/comprension30-external-narrative-training.yml`: preflight CC0/PD antes de red; Tatoeba queda como auxiliar opcional y no se intenta cuando el gate narrativo bloquea.
- `3/scripts/train-narrative-neural-sequence-from-external-package.mjs`: cada clase de cada tarea debe estar presente en al menos dos obras independientes en train, calibration y test.
- Pruebas: `narrative-neural-external-package.test.mjs`, `create-wikisource-sequence-manifest.test.mjs`, `narrative-neural-external-sequence-training.test.mjs` y `narrative-neural-sequence-engine.test.mjs` alineadas con la política y con las nuevas restricciones de diversidad por obra.

**Validación observada:** Área 3 #48963036794 SUCCESS con 3.075/3.075 pruebas. Área 2–3 #48963036853 SUCCESS. Workflow externo #48963036809 SUCCESS, pero su resultado es un gate de derechos: `blocked-before-download`; ninguna página Wikisource del manifiesto fue adquirida en ese run, no se creó paquete y no hubo entrenamiento. La adquisición auxiliar Tatoeba falló por snapshot histórico no reconstruible y no se utilizó; el job finalizó SUCCESS por ser una ruta opcional. Los gates #48963036786 y #48963036873 verificaron la exclusión de DATA-77 y no entrenaron. La integración transversal #48963036831 seguía en ejecución en la última consulta y no se atribuye PASS.

**Resultado neuronal:** no se ejecutó entrenamiento v0.6.0, no se creó checkpoint y no hay métricas pre/post comparables ni gold humano independiente. La equivalencia entre inferencia capítulo a capítulo y texto concatenado, la cobertura de contexto y el PASS de software son validación funcional, no prueba de mejor comprensión narrativa.

**Siguiente experimento admisible:** recibir desde Área 2 varias obras completas CC0/PD verificadas para la jurisdicción relevante, con capítulos ordenados; preparar train/calibration/test disjuntos por obra; asegurar dos obras distintas por clase en cada split para las ocho tareas; ejecutar el entrenador de paquete externo y comparar v0.5.x con v0.6.0 bajo semillas, datos, umbrales y presupuesto idénticos. Si una tarea/variante no tiene soporte, informar la brecha; no inventar negativos ni completar particiones con fuentes no admitidas.


## Revalidación posterior — 2026-12-12

El commit `fbfa4631` condiciona el fetch auxiliar de Tatoeba al éxito del preflight narrativo. En el run #48963482662, Tatoeba se omitió; el preflight volvió a bloquear las 35 páginas Wikisource antes del staging, se omitieron adquisición y paquete y la limpieza privada terminó SUCCESS.

Área 3 en el HEAD documental `9428b565`: #48963482667 SUCCESS, TypeScript/build y 3.075/3.075 pruebas. Gates de baseline RNN #48963482671 y LM autoregresivo #48963482663 SUCCESS sin entrenar ni leer DATA-77. Integración 2→3 y contrato transversal #48963482666/#48963482697 estaban pendientes/en ejecución; no se atribuye PASS.

Este cierre confirma controles de software y de derechos, no capacidad neuronal. No se creó paquete externo, checkpoint v0.6.0 ni métricas comparativas.


## Actualización experimental — 2026-12-12: continuidad contigua y candidato MCM

Se endureció el entrenador de paquetes externos: además de exigir dos o más índices de capítulo por obra y split, ahora exige que los índices suministrados sean contiguos. Esto reduce el riesgo de entrenar como continuidad narrativa una secuencia que salta capítulos internos. La regresión prueba el rechazo de un hueco independiente en train, calibration y test. Esta validación no demuestra que se haya suministrado el primer capítulo real de la obra ni que el paquete sea completo; eso sigue dependiendo del manifiesto de origen.

**Archivos y validación:** se modificaron `3/scripts/train-narrative-neural-sequence-from-external-package.mjs` y `3/tests/narrative-neural-external-sequence-training.test.mjs`. Área 3 #48963817776 SUCCESS con TypeScript/build y 3.076/3.076 pruebas; integración Área 2→3 #48963817736 SUCCESS. Contrato transversal #48963817735 pendiente/queued en la última observación. El workflow de fuente #48963817743 no entrenó: preflight bloqueó las 35 páginas CC-BY-SA antes de staging y la limpieza terminó SUCCESS.

**Investigación de datos (metadatos únicamente):** se fijó el commit MCM `9b46e42725b2a7409d057eed93498682a3801099`. Su manifest identifica obras multicapítulo que merecen revisión individual, como *Don Quijote*, *A Escrava Isaura*, *Memórias Póstumas*, *Anne of Green Gables*, *The Story of an African Farm* y *Markens grøde*. La colección declara CC0 para sus rendiciones y dominio público estadounidense por ficha; esto no certifica el dominio público brasileño ni resuelve automáticamente licencias de las fuentes upstream. MCM también declara uso de IA en conversión/OCR/curación y ausencia general de revisión final nativa, por lo que sus weak labels seguirían siendo débiles y no gold. No se leyó ni adquirió texto de libros.

**Bloqueo y siguiente paso:** Área 2 debe completar expediente por obra/capa y Brasil, retirar excepciones CC-BY/CC-BY-SA, obras con capas modernas inciertas y registros de mala calidad, y entregar staging privado. Después deberá demostrar continuidad sin huecos, particiones disjuntas por obra y soporte suficiente para las ocho tareas. No se generó paquete, checkpoint ni entrenamiento v0.6.0; no hay mejora neuronal demostrada.


## Actualización — 2026-12-12: aislamiento criptográfico de obras

La inspección del RNN secuencial encontró una diferencia con el motor relacional: `trainingWorkHashes` seguía usando FNV-32. Como esas huellas impiden que una obra de train aparezca en calibration/test, se cambió a SHA-256 con separación de dominio, sin guardar el `workId` original. El checkpoint ahora exige 64 caracteres hexadecimales y la versión sube de 0.6.0 a **0.6.1** para rechazar artefactos antiguos. Se agregó una prueba de que un hash heredado de 8 caracteres no puede cargarse.

**Archivos modificados:** `3/src/narrative-neural-sequence-engine.ts` y `3/tests/narrative-neural-sequence-engine.test.mjs`.

**Verificación:** Área 3 #48964367589 SUCCESS, TypeScript/build y 3.076/3.076 pruebas. Gate baseline #48964367511 SUCCESS, build y 3.076/3.076 pruebas; DATA-77 permanece bloqueado antes de lectura/entrenamiento. Workflow externo #48964367551 SUCCESS, preflight `blocked-before-download` sobre las 35 páginas Wikisource; no se creó staging ni paquete y cleanup SUCCESS. Integraciones #48964367550 (1→2→3) y #48964367627 (2→3) aún no habían terminado cuando se registró este resultado.

Este cambio solo mejora la integridad del aislamiento por obra. No ejecuta entrenamiento, no modifica pesos aprendidos y no demuestra comprensión narrativa.


## Addendum — 2026-12-12: inventario de capítulos revisado por fuente

La primera versión del control de continuidad rechazaba huecos entre índices, pero eso no prueba integridad de la obra y asumir el índice cero era incompatible con capítulos romanos que el productor convierte a números naturales. Se sustituyó ese heurístico por un inventario exacto de capítulos procedente de la tabla de contenido revisada de la fuente.

El contrato externo ahora adjunta por obra continuity.sequenceScope (sequenceIndexes, evidenceUrl, reviewerReference, reviewedAt, method). El adaptador privado schema 1.1.0 y el productor/adapter Wikisource propagan el alcance revisado. Los validadores exigen igualdad exacta entre los índices declarados y los recibidos; un inicio o final ausente se rechaza. Se admiten secuencias no iniciadas en cero o con índices no consecutivos únicamente cuando así consta en el inventario de la fuente. Las revisiones de estos metadatos son asistidas por IA y no equivalen a revisión humana o certificación legal.

Las pruebas de fuga se ajustaron para mover obras enteras entre splits. En HEAD a77a0c489666a8e11d711969cf4082f7bdad965e, Área 3 #48966403405 pasó 3.079/3.079 y la integración Area2→Area3 #48966403434 terminó SUCCESS. Los gates de entrenamiento DATA-77 #48966403437 y DATA-30 #48966403468 siguen desactivados y pasaron. El gate de derechos #48966403523 bloqueó las 35 páginas Wikisource CC-BY-SA antes de descargar textos; no hubo paquete ni checkpoint. La integración 1→2→3 #48966403463 seguía pendiente.

Esta validación solo verifica código y fixtures. No se ejecutó entrenamiento v0.6.1 con datos narrativos admisibles, no hay checkpoint nuevo, ni métricas comparativas, ni gold humano adjudicado; por tanto no se afirma una mejora de comprensión.


## Addendum — elegibilidad real de las fuentes de entrenamiento

Se hizo una revisión metadata-only del corpus original propio DATA-30 y sus suplementos. Sus registros declaran autoría asistida por IA, no humana, thirdPartyContentUsed=false y goldStatus=not-gold. No se utilizarán para entrenar el componente narrativo porque la misión vigente excluye datos sintéticos; no se abrieron los shards JSONL de texto.

El catálogo DATA-163 contiene cinco candidatas GitHub y una externa para pruebas técnicas privadas. Su documento de autorización prohíbe expresamente el uso para entrenamiento, ajuste, destilación, runtime/producto y gold. Estas obras no son una fuente alternativa de entrenamiento ni pueden servir para completar splits.

Por consiguiente, los datos actualmente localizados no proporcionan un corpus narrativo autorizado para entrenamiento: DATA-77 continúa excluido, el corpus propio no es humano y las obras DATA-163 solo pueden probar herramientas técnicas privadas. No se debe relajar ninguna restricción para obtener un checkpoint. El siguiente desbloqueo requiere narraciones auténticas con autorización de entrenamiento explícita y evidencia de derechos/capas, privacidad, inventario de obra y particiones disjuntas. Esta evaluación no leyó contenido de los corpus; fue metadata-only.


## Corrección adicional — aislamiento de obras de calibración y prueba (2026-12-12)

La API del motor persistía hashes de obras de entrenamiento, pero no las obras utilizadas para calibrar los umbrales. El entrenador de paquete verificaba la separación de particiones, aunque una llamada directa a `evaluate(..., "test")` podía volver a utilizar una obra de calibración y presentar el resultado como evaluación independiente.

- El checkpoint v0.6.2 conserva también los hashes SHA-256 de las obras de calibración; no expone sus identificadores originales.
- La carga del checkpoint valida formato, orden, unicidad y ausencia de solapamiento entre entrenamiento y calibración.
- La evaluación `test` rechaza cualquier obra presente en calibración. La evaluación explícita `calibration` permanece disponible para diagnóstico.
- La identidad de memoria del modelo incluye los hashes de calibración para no reutilizar estados persistentes entre artefactos con procedencia distinta.
- Se añadió una regresión que comprueba la persistencia, el rechazo del solapamiento antes y después de recargar el checkpoint y la aceptación del holdout disjunto.

**Alcance de la corrección:** mejora la integridad de la comparación experimental; no cambia pesos ni arquitectura neuronal y no demuestra una mejora de comprensión. No se ejecutó entrenamiento porque aún falta un paquete narrativo autorizado con train/calibration/test disjuntos por obra.


## Endurecimiento adicional — calibraciones sucesivas (2026-12-12)

La revisión de la API pública detectó un caso límite: si un consumidor llamaba varias veces a `calibrateDecisionThresholds` sobre el mismo artefacto, la última llamada sustituía la lista de hashes anterior. En un flujo de calibración por tareas o etapas, una obra utilizada antes podía dejar de estar excluida del test.

Ahora el artefacto acumula la unión ordenada de las obras utilizadas en todas las calibraciones sucesivas. La regresión calibra dos lotes disjuntos y comprueba que ambos siguen bloqueados en test después de la segunda calibración, mientras un holdout ajeno sigue siendo evaluable.

La lista acumulada es deliberadamente conservadora: puede excluir una obra usada en una calibración anterior aunque sus umbrales hayan sido posteriormente sustituidos. Esto prioriza la no contaminación experimental. No modifica los pesos ni demuestra mejora neuronal.
