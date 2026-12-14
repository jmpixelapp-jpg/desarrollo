## 2026-12-13 — clipping del gradiente retrieval→RNN independiente del tamaño de lote

- Revisión de `trainNarrativeMemoryEncoderFromRetrieval` y `applyTrainingStateGradients`: la función objetivo promedia pérdidas por consulta, pero el clipping se calculaba sobre la suma de gradientes antes de dividir por el número de consultas. Con clipping activo, duplicar consultas idénticas reducía la actualización por consulta.
- Corrección en la rama `research/comprension30-joint-bptt-batch-invariant-20261213`: calcular la norma L2 del gradiente medio del lote y aplicar clipping global a esa media. Se mantiene acumulación conjunta de input weights, recurrent weights, bias y carry gates.
- Regresión de software compara una consulta frente a ocho copias idénticas con clipping activo; verifica norma y parámetros actualizados invariantes. Solo fixtures sintéticos de software, sin corpus ni evaluación narrativa.
- PR #774 apilada sobre PR #769. CI de Área 3 completado: TypeScript correcto, 3.106 pruebas aprobadas, 0 fallidas y 4 omitidas. Integraciones 1–2–3 y 2–3 pendientes al registrar esta entrada.
- No se ejecutó entrenamiento de producción ni se declara mejora de comprensión. Siguiente paso: confirmar integraciones del stack y, tras incorporar el cambio, medir en consultas originales adjudicadas si el encoder ajustado reduce pérdida retrieval y mejora recuperación por distancia/idioma sin regresiones en las ocho cabezas.

## 2026-12-12 — RNN v0.10.0: BPTT real entre spans, con horizonte limitado

- PR #753: `research/comprension30-cross-span-truncated-bptt-20261212`, apilado sobre #752. No modifica `main`; continúa abierto como borrador.
- `src/narrative-neural-sequence-engine.ts`: añade `bpttTokens` (8–2.048; valor por defecto `min(512, 2 × maxTokens)`). Las pérdidas de finales de capítulo dentro de la misma ventana comparten una actualización y pueden retropropagar a tokens de spans previos. El estado forward cruza límites de ventana, pero el gradiente no.
- Versión del checkpoint 0.10.0 / arquitectura v7; los checkpoints anteriores se rechazan porque no representan el mismo contrato de entrenamiento.
- Informe: horizonte, ventanas supervisadas, token steps backward, pasos que atraviesan spans y operaciones estimadas. El trainer suma los costes de candidatos y bloquea la selección si excede el presupuesto de 1.500.000.000 operaciones.
- Regresión a nivel de pesos: al permutar solo las etiquetas de capítulos posteriores, un bucket de entrada exclusivo del primer capítulo permanece igual con ventana corta y cambia con la ventana que incluye los tres capítulos. La prueba conserva ambas clases por tarea. Es un fixture sintético de software, no corpus ni gold.
- CI Área 3, run #48983216683, SHA `97adac97c2fa48f40e284acd292298963c389906`: TypeScript/build SUCCESS; **3.082/3.082 pruebas PASS, 0 FAIL**, incluida la regresión de pesos entre capítulos.
- En el HEAD documental final `3989f827a9f4a2cda20b23e7c28ef452f8abafa2), Área 2–3 #48983534906 y transversal 1–2–3 #48983534867 terminaron SUCCESS. La transversal completó compilación, auditorías, suites de las tres áreas y pruebas reales de integración cruzada.
- **No se adquirió corpus, no se entrenaron pesos de producto ni se publicó checkpoint.** Esta mejora verifica el algoritmo de gradiente; no demuestra recuerdo de hechos/personajes ni comprensión narrativa real. La evaluación comparativa con obras multi-capítulo admisibles sigue pendiente.
- Contrato y limitaciones: [NARRATIVE_NEURAL_SEQUENCE_CROSS_SPAN_BPTT.md](docs/NARRATIVE_NEURAL_SEQUENCE_CROSS_SPAN_BPTT.md).

---
## 2026-12-11 — baseline reproducible tras la corrección de contexto; candidato aún no validado

- CI Área 3: workflow 48784275212 (#8464) SUCCESS; TypeScript, build y 3.064/3.064 pruebas aprobadas, incluidas las cuatro regresiones nuevas y la expectativa heredada corregida.
- Entrenamiento real DATA-77: workflow 48784275288 (#2281), SHA 266456992edf3e94de9b5020ccec3504f2883f40, SUCCESS. RNN v0.5.0; 1.940 documentos, 3.686 ejemplos train (3.656 originales + 30 ventanas), 1.496 calibration, 10.368 test; 30 idiomas/97 tags. Informe agregado artifact 16522855017 (SHA-256 del ZIP: e2308f910a4dc088e456537377f3ec01da8456ef07271162ec29d718d8425c66). El checkpoint privado se eliminó al finalizar.
- Importante: este run DATA-77-only tuvo externalExamples=0 y no aporta ejemplos con continuidad entre capítulos. Es un baseline reproducible y confirma que el entrenador corre; **no valida el efecto de la corrección de contexto**.
- Weak-label test por tarea (P/R/F1/F2; FP/FN): character 62,5/8,8/15,4/10,6 (3/52); memory 0/0/0/0 (0/73); event 11,6/41,8/18,2/27,5 (426/78); dialogue 13,0/45,2/20,1/30,2 (504/91); reference 45,2/60,7/51,8/56,8 (355/190); temporal 16,2/56,8/25,2/37,8 (627/92); causal 9,5/6,7/7,8/7,1 (67/98); coherence 13,4/41,8/20,3/29,4 (382/82). Los falsos positivos siguen siendo muy altos en event, dialogue, temporal y coherence; memory no recupera ningún positivo; causal es muy débil.
- Los resultados son concordancia con etiquetas débiles, no gold humano. El informe conserva goldEvaluation=false y productionEligible=false. La cobertura 30/97 no equivale a rendimiento por variante.
- Se añadió pull_request al workflow de entrenamiento externo para poder ejecutar el mismo gate de derechos y el entrenamiento train-only antes de integrar. Run externo #482 (48784275196) pendiente; deberá aportar continuidad y comparar sobre el mismo test DATA-77 antes de atribuir efecto al cambio.
- Integración Área 2–3 (#13577) y contrato transversal (#18712) siguen en ejecución/cola; no se integra el PR hasta resolver los checks.

## 2026-12-11 — regresión heredada alineada con el contrato de memoria

- La primera CI de la rama confirmó type-check PASS, pero la suite detectó una prueba antigua que exigía descartar el contexto previo cuando el capítulo actual excedía la ventana. Esa expectativa codificaba exactamente el defecto corregido.
- Se actualizó esa prueba para exigir el nuevo comportamiento: preservar el historial disponible y muestrear el capítulo actual dentro del mismo presupuesto.
- El workflow neuronal detuvo correctamente el entrenamiento al fallar la suite; no se entrenó ningún checkpoint en ese run.
- Commit de alineación de prueba: 8b9860e197b1094cbdcfeb4af3faa287b0e1c922. Reejecución CI pendiente.

## 2026-12-11 — corrección experimental de pérdida de contexto previo en ventanas largas

- Diagnóstico de código: sampleNarrativeContextTokens descartaba por completo los capítulos anteriores cuando el capítulo actual llenaba o superaba la ventana de entrenamiento. En esos ejemplos, los grupos de continuidad estaban contabilizados pero la secuencia neuronal no recibía el contexto histórico.
- Corrección en src/narrative-neural-sequence-engine.ts: reservar hasta un tercio de la ventana para el tramo histórico más reciente y muestrear el capítulo actual con el presupuesto restante; reasignar al historial el espacio no usado por capítulos cortos.
- Nueva regresión tests/narrative-neural-context-preservation.test.mjs: capítulo actual largo, ausencia de historial, reasignación de presupuesto y ventana mínima.
- Es un cambio funcional justificado que repara una ruta de aprendizaje de memoria entre capítulos. CI y reentrenamiento comparativo aún pendientes; no se declara mejora neuronal medida.
- Baseline de entrenamiento verificable más reciente inspeccionado: run 48248767687, commit 886fe180bacf03f2de078045fe63187a84294bb9; entrenó DATA-77 sin ejemplos externos (externalExamples=0), publicó informe agregado y eliminó el checkpoint privado al terminar. No se reutiliza ese run como evidencia del cambio actual.
- Documento experimental: docs/EXPERIMENTO_PRESERVACION_CONTEXTO_ENTRE_CAPITULOS_2026-12-11.md.
- Rama de trabajo: comprehension-30/context-memory-preservation-20261211.

## 2026-12-08 — primera ejecución RNN con corpus externo autorizado

- El run `48072353859` validó y adquirió en staging privado 29 páginas de Wikisource, 27 obras y 27 idiomas. Las obras subyacentes se verificaron como PD/CC0 en Brasil; las transcripciones son CC BY-SA 3.0/4.0, con atribución y share-alike registrados. La revisión es de evidencia asistida por IA, no una certificación legal o gold humana.
- El RNN multitarea propio terminó entrenamiento con 3.664 ejemplos externos train-only (458 por tarea), 7.393 ejemplos totales de entrenamiento, 1.496 de calibración y 10.368 de evaluación DATA-77. El corpus externo no se usó en calibration ni test.
- Recall/precisión weak-label test: character 10,5%/33,3%; memory 0%/0%; event 17,2%/13,0%; dialogue 47,6%/13,6%; reference 68,5%/38,3%; temporal 14,6%/19,3%; causal 12,5%/8,8%; coherence 0%/0%. Event, temporal y causal recuperan más positivos que en el baseline, pero la precisión y el recall siguen insuficientes para declarar comprensión.
- El modelo auxiliar autoregresivo de caracteres no entrenó por un import incorrecto de `rebalanceArea2OriginalWritingSplits`; el import se corrigió en Area2. El workflow ahora publicará el informe RNN aunque falle el auxiliar y ejecutará la limpieza privada siempre.

## 2026-12-08 — ventanas locales de evidencia débil solo en train

- Se integró `augmentTrainingExamplesWithWeakEvidenceWindows` al entrenamiento propio. Añade como máximo dos ventanas de 480 caracteres por ejemplo positivo de DATA-77 que tenga evidencia léxica local; mantiene el texto original, IDs derivados, workId y procedencia. No genera texto sintético.
- El aumento solo afecta train; calibration y test siguen siendo ejemplos documentales completos e intactos. El informe distingue `trainingExamplesOriginal`, `trainingExamples`, `weakEvidenceWindowsAdded` y el conteo por tarea.
- El presupuesto de operaciones se recalcula con el número aumentado de ejemplos, y la suite incluye pruebas de límites, determinismo, Unicode NFC y aislamiento de particiones.
- Esta técnica puede mejorar la exposición del RNN a evidencia local, pero las etiquetas siguen siendo weak-label; no reemplaza narraciones completas ni anotación humana.

## 2026-12-08 — cierre del diagnóstico F2 y discriminación

- El run `48068754240` pasó suite completa, entrenamiento DATA-77, verificación de procedencia, publicación del reporte agregado y limpieza privada.
- Lift de precisión positiva en test frente a la prevalencia base: character +0,5 pp; memory −0,2 pp; event ≈0 pp; dialogue 0 pp; reference +6,4 pp; temporal 0 pp; causal 0 pp; coherence +1,8 pp. La mayoría de cabezas no separan positivos de negativos; reference es la única con lift claro.
- En calibration, precision lift: character +2,1 pp; memory +0,1 pp; event +0,4 pp; dialogue 0 pp; reference +5,4 pp; temporal 0 pp; causal 0 pp; coherence +1,2 pp. F2 produce recall alto al precio de casi clasificar todo como positivo. El informe ahora muestra recall, precision, prevalencia y lift por tarea para que no se confunda recall con comprensión.
- Estado: 8 cabezas entrenadas desde cero e integradas en el flujo de evaluación; **ninguna certificada para producción**. No existe gold humano independiente suficiente, no hay corpus narrativo externo admitido en esta ejecución y la cobertura 30/97 sigue siendo solo presencia de ejemplos.

## 2026-12-08 — diagnóstico de discriminación después de F2 primario

- El run DATA-77 `48067948388` pasó la suite completa y completó entrenamiento, calibración, evaluación, verificación de procedencia, publicación del informe agregado y limpieza del checkpoint privado.
- F2 primario elevó el macro-recall positivo de test a 94,7%, pero el macro-precision positivo quedó en 14,0%. Los resultados por tarea: character 100%/4,9%; memory 79,4%/4,6%; event 95,5%/10,3%; dialogue 100%/12,8%; reference 84,5%/43,7%; temporal 100%/16,4%; causal 100%/6,8%; coherence 97,9%/12,6% (recall/precision). Esto es sobrepredicción, no comprensión.
- La precisión apenas supera la prevalencia positiva de test en la mayoría de tareas; reference es la única con lift claramente mayor. La calibración también predice casi todo como positivo en memory, dialogue, temporal y causal. El F2 aislado no es criterio suficiente de despliegue.
- Se añadió al informe diagnóstico por tarea de prevalencia, precisión, recall, F2 y lift de precisión, tanto en calibración como en test. El workflow muestra la tabla para impedir que el recall alto oculte falsos positivos.
- El corpus de entrenamiento sigue siendo DATA-77 interno: 1.940 documentos, cero ejemplos externos. Solo 104 ejemplos de entrenamiento necesitaron muestreo de 96 tokens y la cobertura media de tokens fue 99,3%; el cuello de botella principal es la escasez/diversidad de positivos y la longitud narrativa, no el truncamiento de la mayoría de ejemplos.
- **Conclusión técnica:** no hay discriminación positiva suficiente para declarar competencia. Se necesitan narraciones más largas y anotaciones positivas diversas, especialmente memoria (16 train positives) y causalidad (5). El test weak-label no sustituye gold humano.

## 2026-12-08 — F2 como objetivo primario y soporte positivo por tarea

- El run DATA-77 `48067154376` pasó type-check, suite completa, entrenamiento, verificación de procedencia, publicación del informe agregado y limpieza del checkpoint privado. Seleccionó peso de clase 1,25.
- La evaluación weak-label de test sigue insuficiente: recall positivo character 24,6%, memory 0%, event 8,2%, dialogue 100%, reference 84,5%, temporal 100%, causal 0%, coherence 97,9%; macro-precision positiva 13,2%. La recuperación aparente en dialogue/temporal/coherence viene con demasiados falsos positivos.
- Soporte positivo train/calibration/test por tarea: character 50/36/57; memory 16/2/63; event 40/14/134; dialogue 164/109/166; reference 142/50/483; temporal 75/21/213; causal 5/4/88; coherence 34/15/141. Memory y causal no tienen ejemplos positivos de entrenamiento suficientes para generalizar; la calibración pequeña además muestra cambio de distribución frente a test.
- La calibración por umbral ahora maximiza F2 positivo directamente; recall, exactitud balanceada y macro-F1 solo rompen empates. El score de selección y el informe exponen F2/recall por tarea, además de los soportes positivos de cada partición.
- La nueva evaluación confirma que ajustar umbrales no sustituye la falta de ejemplos positivos diversos. No se declaran comprensión ni competencia; se requiere supervisión humana independiente y más evidencia real por tarea.

## 2026-12-08 — selección de checkpoints con F2 positivo y baseline real

- La ejecución DATA-77 del run `48066489828` completó entrenamiento, calibración y test con 1.940 documentos de proyecto, 3.656 ejemplos train, 1.496 calibration, 10.368 test y cero ejemplos externos. La cobertura del conjunto de evaluación fue 30/30 idiomas y 97/97 tags; esto es cobertura, no competencia.
- Recall positivo de test (etiquetas débiles): character 10,5%; memory 0%; event 17,2%; dialogue 100% (precisión 12,8%); reference 86,7% (precisión 42,5%); temporal 100% (precisión 16,4%); causal 0%; coherence 92,2% (precisión 13,1%). Macro-recall positivo 50,8%; macro-precision positivo 19,8%. Hay colapso de clases en varias cabezas y sobrepredicción en otras; no se considera mejora suficiente.
- Se corrigió la selección de hiperparámetros: ahora compara F2 positivo macro por tarea y recall positivo antes de F1 balanceado/accuracy. El barrido conserva tres candidatos y el presupuesto de cómputo, con exponentes 0,75 / 1,25 / 1,75 para probar recuperación de minorías y vigilar precisión.
- Se corrigió la verificación del workflow: el informe usa `documentsRead`, no un campo inexistente `documents`. El run anterior entrenó con éxito pero falló la verificación por ese nombre; el checkpoint privado se eliminó al finalizar.
- Las métricas son weak-label, no gold humano; no hubo datos externos en este run ni se afirma comprensión completa.

## 2026-12-08 — cierre efectivo de rutas LitBank excluidas

- Se añadieron bloqueos de ejecución al preparador y al evaluador LitBank: ambos fallan antes de leer texto, anotaciones o crear paquetes. Las pruebas ahora verifican el bloqueo temprano.
- Se actualizaron las regresiones de admisión para esperar el rechazo genérico de fuentes excluidas. El validador de paquetes también bloquea LitBank, además de Common Voice/Mozilla y StorySparkQA.
- Esto evita que una invocación manual o un test legado reactive la fuente CC BY 4.0 excluida por issue #405.

## 2026-12-08 — gold humano: acuerdo independiente por variante exacta

- El evaluador ya no exige que las mismas dos personas anoten una tarea en los 30 idiomas/97 variantes. Exige un par estable dentro de cada combinación tarea/idioma/variante, que es la unidad correcta para revisión nativa.
- Añade `agreementByTaskLanguageVariant` con kappa de Cohen por combinación exacta. Cuando una tarea agrega varios pares de revisores, el agregado informa acuerdo observado y número de pares, pero deja esperado/kappa en `null`; no calcula un kappa estadísticamente inválido mezclando poblaciones de anotadores.
- Prueba nueva con dos idiomas y pares independientes distintos: kappa por variante = 1 en el fixture controlado; el agregado de tarea no finge un kappa conjunto. Se mantiene la regresión que rechaza pares mezclados dentro de una misma variante.
- Esto corrige el protocolo de evaluación; no aporta anotaciones humanas reales, no autentica identidades y no cambia el estado 0 de gold humano acreditado.

## 2026-12-08 — corrección de compilación del gate de fuente

- El primer CI posterior al endurecimiento de derechos detectó que el runtime TypeScript del proyecto no declara el tipo global `URL`. El detector de host Wikisource se cambió por extracción de host sobre la URL HTTPS ya validada, sin introducir dependencias ni ampliar APIs.
- El run `48064559628` terminó SUCCESS con LitBank CC BY 4.0 antes de retirar esa fuente del workflow. **Ese run y su informe no se aceptan como entrenamiento autorizado ni como evidencia de avance** por la exclusión vigente del issue #405. No se reutilizan sus métricas ni su checkpoint. El workflow actual ya no prepara ni entrena LitBank.
- El run `48064559403` terminó SUCCESS, pero el gate CC0/PD bloqueó la adquisición: todos los candidatos de su manifiesto usan transcripciones CC BY-SA. No descargó ni entrenó textos de Wikisource.

## 2026-12-08 — calibración F2, control de licencias y entrenamiento DATA-77

- El motor secuencial selecciona umbrales por tarea con F2 de la clase positiva, macro-F1 y exactitud balanceada; F2=2 prioriza recuperación positiva. La calibración sigue aislada del test y el umbral queda serializado en el checkpoint.
- CI Área 3 en commit `4fb2d6b`: type-check y suite completa aprobados. La regresión verifica positivos minoritarios, calibración monoclase y entradas inválidas. La suite completa de ese run pasó; la evaluación de esta regla usa puntuaciones sintéticas.
- La admisión externa identifica Wikisource por proveedor, sourceId y host; exige CC0 1.0 o dominio público en las capas de texto y transcripción. El workflow aplica la misma restricción antes de cualquier acceso de red. Las transcripciones CC BY-SA del manifiesto actual quedan bloqueadas para este ciclo.
- LitBank permanece excluido por la decisión específica del issue #405; se retiró del workflow automático. El entrenamiento de regresión se ejecuta únicamente sobre DATA-77 del proyecto, con checkpoint y reporte en directorio privado efímero; solo se publica el informe agregado.
- Tatoeba CC0 es fraseológico y auxiliar (20/30 idiomas, 20/97 tags); no se usa para fabricar ejemplos narrativos ni para afirmar comprensión. PleIAs sigue bloqueado en adquisición full-text por el límite de row-group. No hay paquete narrativo externo CC0/PD admitido en esta ejecución.
- **Límite:** etiquetas DATA-77 débiles, no gold; no existe todavía evaluación humana independiente completa ni evidencia de competencia 30/97. El entrenamiento DATA-77 no equivale a entrenamiento externo.

## 2026-12-08 — integración técnica transversal ejecutada

- Área 2→3 workflow #48002527507: builds/type-checks de ambas áreas, auditoría de intake, suite de Área 2, auditoría QA 30/97, suite de Área 3 y pruebas reales de integración finalizaron SUCCESS en sus pasos. El workflow quedó globalmente CANCELLED; no se registra como SUCCESS global.
- Cross-area workflow #48002527547: builds/type-checks de Áreas 1, 2 y 3, verificación de paquetes de 30 idiomas, ingesta de recursos originales, interpretación de borradores sintéticos, las tres suites y las pruebas reales de integración finalizaron SUCCESS en sus pasos. El workflow quedó globalmente CANCELLED; no se registra como SUCCESS global.
- Estas ejecuciones verifican contratos, compilación, pruebas e integración técnica. No prueban entrenamiento con corpus externo, validación gold humana ni comprensión narrativa 30/97. DATA-101, DATA-110 y DATA-149 quedaron omitidos en la ejecución Área 2→3.

## 2026-12-08 — bloqueo de admisión externa antes de entrenar

- El workflow #48002481753 falló al consultar metadatos de la primera página Wikisource: MediaWiki devolvió HTTP 301 de normalización del título y el cliente con `redirect: "error"` lo rechazó. El intento no llegó a adquirir texto; los pasos de paquete y entrenamiento quedaron omitidos y la limpieza de staging privado terminó correctamente.
- No se debe corregir el redirect para reintentar este manifiesto: las cinco transcripciones están marcadas CC BY-SA 4.0 y la revisión de derechos es asistida por IA. El issue #413 limita el ciclo actual a CC0 1.0 o dominio público verificable y exige la revisión correspondiente; #405 excluye expresamente LitBank CC BY 4.0.
- Se documentó el bloqueo y el handoff a Área 2 en el comentario #7508606094 del issue #413. No se procesaron ni entrenaron esos textos; no se publicó corpus, checkpoint ni métricas externas.
- Candidato siguiente: multilingual-classics-markdown, solo como pista CC0. El contraste registrado encontró 35/97 tags exactos en 27/30 idiomas base; faltan `id`, `ro` y `da`, y el archivo `es-MX` *Tomóchic* está marcado como ruidoso. Sigue pendiente verificación por obra/edición/traducción, jurisdicción (incluido Brasil), privacidad, calidad y checksum por Área 2.
- El motor RNN propio y su adaptador privado están disponibles para consumir un paquete admisible. La ausencia de paquete autorizado sigue siendo bloqueo de adquisición, no evidencia de entrenamiento completado. Señales débiles no son gold; cobertura de tags no es competencia.

## 2026-12-08 — corrección de ponderación de clases en inferencia relacional

- Se corrigió `NarrativeNeuralRelationPairEngine.predict`: el entrenamiento ya multiplicaba la pérdida por el peso de clase, pero la inferencia restaba `log(classWeight)` a cada logit y cancelaba parte de la corrección, penalizando precisamente a las clases minoritarias.
- La inferencia ahora utiliza los logits aprendidos sin deshacer la ponderación de la pérdida.
- Añadida regresión de entrenamiento desbalanceado (40 ejemplos de clase mayoritaria frente a 4 de clase minoritaria) para verificar que la clase minoritaria no vuelva a perderse en la predicción.
- Commits en `main`: `2dd61e5` (motor) y `f8eb5cf` (regresión).
- **Validación CI Área 3 aprobada**: workflow #48002527529 terminó SUCCESS; type-check, build y suite completa **3.019/3.019 PASS, 0 fallos, 0 omitidas**. La regresión nueva se ejecutó dentro de esa suite. Esto valida el código y el fixture desbalanceado, no demuestra recuperación de positivos en corpus real ni comprensión narrativa.
- Alcance: corrige una ruta específica de relaciones causales/temporales/coherencia por pares. No convierte el codificador actual en comprensión de historias completas, no acredita mejora multilingüe y no sustituye el motor secuencial de ocho tareas ni la evaluación gold independiente.
- Corpus: no se descargó ni procesó texto externo en este incremento. LitBank CC BY 4.0 está expresamente excluido por el issue #405 y no debe procesarse ni entrenarse en este ciclo. El manifiesto Wikisource actual tampoco es admisible: sus transcripciones son CC BY-SA 4.0 y las revisiones son asistidas por IA, mientras el issue #413 exige CC0 1.0 o dominio público verificable con la revisión requerida. No se descargó ni entrenó ningún corpus externo en este incremento. No se modificó la cuarentena histórica.

## 2026-12-07 — integridad de contexto en referencias pronominales

- El escáner `scanMultilingualPronounReferenceCandidates` ahora valida la segmentación ortográfica reutilizada contra el snapshot exacto: versión, proyecto/documento/revisión/idioma, ordinales, IDs de unidad, offsets UTF-16, extractos literales, límites de segmento y contadores.
- Antes solo comparaba metadatos identificadores; una segmentación alterada podía conservar los mismos IDs y asociar el pronombre a un contexto falso. Ahora se rechazan spans manipulados, unidades desordenadas, pares sustitutos Unicode divididos y contadores inconsistentes.
- Regresiones añadidas para evidencia falsificada, orden alterado y contadores de límites incorrectos.
- CI Área 3 run `47815566217`: TypeScript PASS y suite **2.965/2.965**, 0 fallos.
- Commits: `e15717f` validación y `44c299d` pruebas.
- Esta mejora refuerza integridad de evidencia para la tarea de referencias; no se presenta como mejora de precisión lingüística ni como evaluación gold.
- Los corpus externos reales siguen pendientes de DATA-148; la shortlist de 12 obras de Galdós es solo candidata hasta que Área 2 entregue pins API y revisión por obra/capa. Ningún texto externo fue entrenado en esta tanda.

## 2026-12-07 — CI aprobada: cronología de memoria entre capítulos

- Run Área 3 `47815097824` sobre commit `3d236be`: TypeScript PASS y suite completa **2.963/2.963**, 0 fallos.
- La corrección de `sourceEventId` compara el orden editorial de los documentos antes de comparar el orden cronológico interno; evita falsos rechazos entre capítulos y evita aceptar orígenes situados en capítulos posteriores.
- La suite cubre ambos sentidos interdocumentales y mantiene la regresión previa del mismo documento.
- Los runs de integración 2→3 y transversal asociados a commits cercanos fueron cancelados por ejecuciones concurrentes; esta aprobación corresponde a Área 3, no a una nueva integración completa.
- El entrenamiento externo real sigue pendiente del paquete privado DATA-148 revisado de Área 2. No se ha atribuido esta CI a adquisición ni entrenamiento de corpus externo.

## 2026-12-07 — corrección de cronología de memoria entre capítulos

- En `narrative-character-knowledge-evolution.ts`, la validación de `sourceEventId` ahora compara primero el orden editorial explícito de los documentos y, solo dentro del mismo documento, compara `chronologyOrder`. Antes comparaba los números de cronología entre capítulos, lo que podía rechazar erróneamente una fuente del capítulo anterior.
- Añadidas regresiones: fuente en capítulo anterior con número de orden interno mayor (aceptada) y fuente en capítulo posterior con número interno menor (rechazada). Se conserva el control previo de eventos del mismo capítulo.
- El compositor de proyecto `narrative-project-character-knowledge-context.ts` hereda esta validación porque usa el constructor de evolución existente.
- Commits: `d7b8f45` implementación y `3d236be` pruebas.
- CI de estos commits aún no disponible; no declarar la corrección validada hasta repetir build y suite de Área 3.
- Se descartó una implementación paralela redundante y se mantuvieron los contratos longitudinales existentes.
- Entrenamiento externo real pendiente: falta el paquete privado DATA-148 revisado de Área 2; no se ha consumido ni entrenado ningún corpus externo en esta sesión.


## 2026-12-07 — integración funcional Área 2→3 verificada

- Run `47813819535` completó con cancelación del workflow después de los pasos de validación: typecheck/build de Áreas 2 y 3 PASS; preparación del espacio privado y auditoría de disponibilidad/integridad PASS; auditoría de calidad del corpus original PASS; suite de Área 2 PASS; auditoría de QA asistido PASS; suite de Área 3 PASS; pruebas reales de integración Área 2→3 PASS.
- DATA-101, DATA-110 y DATA-149 quedaron SKIPPED; por tanto, esta ejecución valida contratos, builds, pruebas e intake, **no** adquisición ni entrenamiento externo.
- La siguiente ejecución `47814048267` volvió a superar el build de Área 2 y estaba ejecutando build de Área 3 al consultar el estado.

## 2026-12-07 — CI del pipeline externo de Área 3

- Run Área 3 `47813819510` sobre commit `fd30b2c`: TypeScript PASS y suite completa **2.961/2.961**, 0 fallos. La primera ejecución del validador (`47813163179` y `47813576166`) falló por una expresión regular de fecha sobreescapada; se corrigió y la ejecución posterior pasó.
- La prueba del adaptador ahora comprueba explícitamente que texto/transcripción incluyen el pin exacto de licencia y revisión de Wikisource, que la anotación incluye titularidad del proyecto y que la obra subyacente tiene revisión humana.
- Run posterior de integración Área 2→3 `47813819535`: build/typecheck de Área 2 y Área 3 PASS; preparación del espacio privado y auditoría de disponibilidad/integridad PASS; DATA-101 y DATA-110 SKIPPED; DATA-149 SKIPPED; auditoría de calidad del corpus original PASS. La suite de Área 2 estaba en curso al consultar el estado.
- El commit de la prueba explícita es `cd9934c`; la CI específica de Área 3 de ese último commit todavía no se ha observado. No atribuirle la aprobación del run anterior.
- Continúa sin existir evidencia de paquete DATA-148 narrativo listo ni entrenamiento externo real de COMPRENSIÓN-30.

## 2026-12-07 — pipeline privado Area 2→COMPRENSIÓN-30 integrado en Área 3

- Añadidos a `main/3` los scripts `prepare-narrative-neural-external-package.mjs` y `train-narrative-neural-sequence-from-external-package.mjs`, junto con pruebas de adaptador y entrenamiento.
- El adaptador consume el paquete privado Wikisource de Área 2 y un manifiesto humano por obra con secuencia, partición y revisión de privacidad. Verifica SHA-256, pin exacto de página/revisión/licencia, derechos de obra y transcripción, atribución, variante regional, privacidad y datos identificables; genera etiquetas débiles para las ocho tareas sin presentarlas como gold.
- El validador por capas ahora reconoce tres evidencias distintas: revisión humana de derechos de obra, pin exacto de metadatos de licencia de plataforma para texto/transcripción y titularidad del código de anotación generado por COMPRENSIÓN-30. Se mantienen permisos de entrenamiento/comerciales, bloqueo NC/ND, atribución CC BY y obligación ShareAlike.
- El entrenador externo exige ocho tareas, continuidad de capítulos, ocho o más obras en train, al menos dos obras por tarea y dos obras independientes por clase; calibration y holdout deben cubrir todas las clases entrenadas y no compartir obras con otras particiones. Checkpoint e informes se guardan fuera del repositorio y no contienen texto fuente.
- Corregido además el chequeo de licencias CC BY/CC BY-SA para normalizar IDs antes de aplicar atribución y ShareAlike.
- Commits principales: `0643802` (evidencias por capa), `d0c807b` (adaptador), `1bdf494` (entrenador), `8b9138a` / `8e7b0ec` (pruebas), `65f1415` / `c455dde` (cobertura y diversidad por clase), `10c774f` (reglas de atribución), `d0053d5` (normalización de licencias).
- PR #493: https://github.com/jmpixelapp-jpg/desarrollo/pull/493, abierto como borrador para ejecutar validación CI del adaptador. En la última consulta no había runs/checks asociados a los commits creados por el conector; no se declara compilación ni suite aprobada para estos cambios.
- **Entrenamiento externo real aún no ejecutado**: no se descargó ni procesó corpus. Sigue siendo necesario el paquete DATA-148 revisado de Área 2, con manifiesto de secuencia/privacidad, y el runner privado `comprension30-private`. El baseline DATA-77 no se contabiliza como corpus externo.

## 2026-12-07 — resultado de ponderación por clase y suite ampliada

- La ponderación por clase está integrada y pasó CI: run `47811512056` (TypeScript y suite completa success); run de entrenamiento `47811512134` success. La nueva prueba de propagación del locale por memoria también pasó en `47811641671`: **2.950/2.950**, 0 fallos.
- La nueva evaluación DATA-77 sigue registrando `externalExamples=0`; acuerdo global con weak labels 85,995%. La ponderación recuperó parte de positivos en `character` (recall 10,5%) y `dialogue` (30,1%), pero `memory`, `event`, `reference`, `temporal`, `causal` y `coherence` aún no recuperan la clase positiva en ese holdout. `reference` continúa con 62,73% accuracy y 0,50 balanced accuracy.
- Conclusión: el reequilibrio ayuda parcialmente, pero no resuelve la debilidad de etiquetas heurísticas ni sustituye anotaciones narrativas externas revisadas. No declarar comprensión validada.
- Run de entrenamiento con clase ponderada `47811512134`; segundo run DATA-77 `47811641662` success. El nuevo run 2→3 `47811641661` y transversal `47811641625` aún están en curso.
- El flujo 2→3 continúa sin paquete narrativo privado: en el run previo `47811076076`, DATA-101/DATA-110 y DATA-149 se omitieron. El paquete DATA-148 y el runner privado siguen siendo condición para entrenamiento externo real.

## 2026-12-07 — ponderación de clases minoritarias en las ocho cabezas

- El entrenamiento DATA-77 más reciente reveló colapso a la clase mayoritaria en varias tareas: en evaluación `reference` alcanzó 62,73% de accuracy pero 0,50 de balanced accuracy; `character`, `memory` y `event` tampoco predijeron positivos en ese holdout. Es una limitación real del weak-label baseline.
- Se añadió ponderación por clase con raíz cuadrada inversa de frecuencia, normalizada a media 1 dentro de cada tarea; se combina con el balance de tareas existente y se registra `classLossWeights` en el informe.
- Añadida prueba que comprueba que las clases minoritarias reciben mayor peso sin cambiar la escala media de cada tarea.
- Commits: `ddbddce` (algoritmo), `46c775b` (regresión).
- CI/entrenamiento de repetición disparados sobre `46c775b`: Area 3 run `47811512056`, COMPRENSIÓN-30 training run `47811512134`, integración 2→3 `47811511930`, transversal `47811511955`. Pendientes en la última consulta.
- No se ha usado el weak-label baseline para afirmar comprensión experta; se comparará macro-F1/balanced accuracy tras la repetición.

## 2026-12-07 — validación de segmentación Unicode y estado de integración

- CI de Área 3 sobre el código actualizado: TypeScript PASS y suite completa **2.949/2.949** en runs `47811076175` (main) y `47811098272` (PR #488).
- La primera ejecución de PR #488 detectó la omisión accidental de `sampleNarrativeContextTokens`; se restauró con locale exacto y la siguiente suite completa pasó. No ocultar el intento fallido.
- PR #488: https://github.com/jmpixelapp-jpg/desarrollo/pull/488, mergeable, draft; CI de Área 3 aprobado.
- Integración Área 2→3 del main, run `47811076076`: builds de Folder 2 y 3 aprobados, preparación/auditoría del espacio privado aprobadas; DATA-101 y DATA-110 **SKIPPED**, DATA-149 **SKIPPED**. Suite Folder 2 aún en curso en la última consulta. No se adquirió corpus narrativo externo.
- Entrenamiento COMPRENSIÓN-30 DATA-77 run `47811076134`: suite 2.949/2.949 aprobada; paso de entrenamiento baseline todavía en curso. Este flujo es DATA-77 original y no sustituye el entrenamiento externo.
- Integración transversal run `47811076143` y las integraciones sobre PR #488 `47811098217` / `47811098240` aún no concluidas en la última consulta.

## 2026-12-07 — segmentación Unicode por locale en el RNN

- El tokenizer del motor secuencial usa `Intl.Segmenter` con locale exacto BCP-47 (`variant`) y fallback determinista cuando el runtime no soporta el locale.
- El cambio se aplica al contexto de entrenamiento, memoria narrativa/inferencia y muestreo de secuencias. El conteo de cobertura ahora usa los mismos límites de palabra y descuenta los dos tokens reservados de idioma/variante.
- Se versiona la semántica del checkpoint a arquitectura `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, versión `0.4.0`.
- Regresiones añadidas para chino, japonés, tailandés y birmano, y cobertura real de tokens tras reservar los tokens de condición.
- Commits: `a48f2fa` (tokenizer), `e15d133` (métrica), `8f200bc` (pruebas).
- No hay ejecución CI visible para el último commit en el momento de registrar este avance; no se declara build/typecheck/suite aprobados. No se descargó ni procesó corpus externo con este cambio.

## 2026-12-07 — macro-F1 sin ocultar clases predichas fuera del gold

- `macroF1` ahora promedia la unión de clases gold y predichas; `balancedAccuracy` promedia recall solo sobre clases gold. Evita omitir falsos positivos en clases que no aparecen como etiqueta real del holdout.
- Añadida regresión para una clase de evaluación no observada en entrenamiento.
- Commits: `1520eaa` (métrica), `08dc200` (prueba).
- CI de estos commits aún no observada.

## 2026-12-07 — obligaciones ShareAlike y versión del RNN

- La admisión por capas ahora exige `shareAlikeRequired: true` en cada capa CC BY-SA, para no perder la obligación al preparar informes/derivados. Se conserva el rechazo de NC/ND.
- Regresiones añadidas para CC BY-SA con obligación explícita y rechazo cuando falta; el test del motor también declara la obligación para su fixture CC BY-SA.
- Commits: `b0f0f5b` (validador), `f7b17e6` (regresión), `36486d9` (fixture del motor).
- Versión del motor secuencial actualizada a `0.3.1` para marcar el cambio de contrato de evaluación/memoria: `bd07a9a`.
- Estos commits son posteriores a la última CI observada; no se afirma que estén validados por CI.

## 2026-12-07 — corrección de regresión de admisión CC BY

- La primera CI del cambio de admisión confirmó **TypeScript PASS**, pero detectó una única prueba histórica que todavía exigía rechazar CC BY/CC BY-SA.
- Se actualizó esa prueba: CC0, dominio público, CC BY 4.0 y CC BY-SA 4.0 con permisos/revisión por capa deben pasar; CC BY-NC, CC BY-ND, sus combinaciones, Mozilla/Common Voice y fuentes excluidas deben seguir bloqueados. MIT se prueba como licencia independiente de anotaciones con atribución.
- Commit correctivo: `bfd3e9f`.
- La suite completa de la CI anterior fue 2.943/2.944; la repetición sobre el commit correctivo aún no tiene resultado visible. No declarar suite aprobada.
- Las integraciones 2→3 y transversal siguen sus propios estados; una ejecución transversal fue cancelada y no se cuenta como éxito.

## 2026-12-07 — desbloqueo de licencias narrativas por capa

- `narrative-neural-external-package.ts` deja de imponer CC0/dominio público como filtro global. Admite licencias revisadas individualmente cuando cada capa acredita descarga, almacenamiento, procesamiento, entrenamiento, evaluación, uso comercial, jurisdicción, privacidad y atribución.
- Mantiene bloqueos explícitos para NC/ND, unknown/unverified, fuentes Common Voice/Mozilla, LitBank y StorySparkQA; la declaración del manifiesto no puede sobreescribir una restricción expresa de licencia.
- La comprobación de jurisdicción brasileña se aplica cuando se invoca dominio público; no se usa como requisito universal para licencias que conceden los derechos necesarios.
- Se incorporan pruebas para CC BY 4.0, CC BY 3.0 US, MIT en anotaciones, y rechazo de NC/ND y fuentes excluidas.
- Commits: `9fc53b1` (validador), `2053bf9` (regresiones).
- CI no disponible para los commits nuevos en esta sesión; no se declara typecheck/build/suite aprobados.
- Esto elimina un bloqueo de código, no aprueba obras concretas ni significa que se haya adquirido o entrenado material externo. El paquete narrativo real continúa dependiendo del intake privado de Área 2 y de sus manifiestos por obra/capa.

## 2026-12-07 — integridad de relaciones en evolución de personajes

- `narrative-character-arc-synthesis.ts` rechaza autoenlaces de una anotación a sí misma y referencias duplicadas; antes podían convertirse en relaciones aparentemente `linked` o deduplicarse silenciosamente.
- Se añadieron dos regresiones para autoenlaces y duplicados.
- Commits: `2144555` (código), `6f8fd10` (pruebas).
- CI no disponible para estos commits en esta sesión; no se declara suite aprobada. La validación sigue siendo estructural y no infiere causalidad ni motivaciones.

## 2026-12-07 — métricas equilibradas para evaluación multitarea del RNN

- `narrative-neural-sequence-engine.ts` ahora calcula por cada tarea `macroF1`, `balancedAccuracy` y métricas por clase (`support`, `predicted`, `truePositive`, precision, recall y F1), además de conservar accuracy y conteos agregados.
- `narrative-neural-sequence-multitask-training.ts` expone esos campos tipados en `holdoutByTask`.
- Se añadió regresión para comprobar límites, claves y consistencia de los contadores por clase.
- Commits en `main/3`: `c9544ff` (implementación), `96d06ee` (prueba), `8c2fc62` (contrato tipado).
- **CI no disponible para estos commits en esta sesión**; no se declara typecheck, build ni suite aprobados. Las métricas siguen siendo evaluación del modelo frente a las etiquetas suministradas; no equivalen a gold humano ni a comprensión validada.
- La adquisición primaria sigue en Área 2. El PR #479 contiene la ruta de entrenamiento narrativo privado, pero requiere el paquete DATA-148 revisado y el runner `comprension30-private`; no se afirma que haya entrado corpus externo a COMPRENSIÓN-30 en esta sesión.

## 2026-12-05 — integridad de identidad en referencias indirectas y continuidad global

- La síntesis de continuidad ahora contrasta el `scopedCharacterId` del extremo relacionado con el índice de evolución de personajes: `reviewed-continuity` exige pertenencia y grupo exactos; `unlinked` no puede coexistir con una pertenencia indexada; `identity-conflict` sigue siendo una señal de revisión, no una resolución.
- Se rechazan listas de miembros scoped mal formadas, IDs vacíos y duplicados dentro del mismo grupo o entre grupos.
- Se añadieron tres regresiones sintéticas para discrepancia de grupo, estado `unlinked` incompatible y duplicación de ID scoped.
- Documentación: `docs/SINTESIS_CONTINUIDAD_IDENTIDAD_REFERENCIAS.md`.
- Commits: validación de claims `a7de9743`; regresiones de grupo `4de695bb`; rechazo de IDs scoped duplicados `aea32535`; regresión de duplicados `8fc2801b`; documentación `a715df7d`.
- **Validación pendiente:** el acceso disponible no ejecuta Node/TypeScript en el entorno del repositorio; aún no se declara build, typecheck, suite o CI aprobados.
- Se mantiene la frontera: los resultados son consistencia estructural entre informes; no demuestran resolución de identidad, comprensión narrativa ni aceptación lingüística.

## 2026-12-05 — evaluación aislada de las 97 variantes lingüísticas

- Se incorpora `src/multilingual-variant-interpretation-evaluation.ts`, que ejecuta el evaluador de interpretación por cada etiqueta exacta del catálogo de 97 variantes, sin mezclar registros de variantes hermanas.
- Cada variante sin documentos o sin gold adjudicado queda explícitamente `not-evaluated`; la cobertura del idioma base no se transfiere a sus variantes.
- Se publican pruebas sintéticas para inventario 30/97, aislamiento de variantes, rechazo de etiquetas incompatibles y duplicación de documentos entre ámbitos.
- Se exporta la nueva API desde `src/index.ts` y se documenta el contrato en `docs/EVALUACION_INDEPENDIENTE_97_VARIANTES.md`.
- Commits: implementación `31c26701`, pruebas `0c914d21` y regresión adicional no inglesa `eae8ce54`, documentación `fa7c5701`, exportación `0b60bdaf`, corrección de estado por variante `517ba228`.
- **Validación pendiente:** no hay ejecución CI asociada al HEAD ni resultados locales disponibles en esta sesión; no se declara type-check, build ni suite aprobados.
- El cambio no incorpora corpus externo ni modifica las carpetas `1/` o `2/`. Las pruebas sintéticas no constituyen gold humano ni aceptación lingüística.
 


> **OBJETIVO FUNCIONAL OBLIGATORIO — COMPRENSIÓN-30 (2026-12-05):** desarrollar comprensión real de escritos completos y capítulos en siete capacidades: (1) personajes y su evolución; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente a través de obras y capítulos; (7) demostración mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo. Este mandato dirige prioridades, código, pruebas y aceptación. Los detectores aislados, validadores, índices, tests sintéticos y pipelines que solo conectan módulos son medios, no prueba de comprensión integral. Desarrollar las siete líneas de forma funcional y en paralelo; registrar evidencia, incertidumbre y límites. La definición operativa y criterios de terminado están en [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No declarar terminado por CI verde o cobertura sintética.

## 2026-12-05 — diagnósticos simultáneos de ambigüedad y fuente

- Se corrigió el recuento para que un mismo hallazgo pueda contribuir tanto a `ambiguousEvidence` como a `sourceMismatches` cuando ambas condiciones están presentes.
- Los contadores dejan de ocultar un conflicto de fuente solo porque la evidencia también sea ambigua. El estado principal del hallazgo conserva su precedencia y el contador legado `ambiguous` mantiene su compatibilidad.
- Se añadieron pruebas sintéticas para el caso combinado.
- Próximo paso: validar el cambio y extender la comprobación de diagnósticos solapados a cronologías y múltiples adquisiciones.

## 2026-12-05 — compatibilidad de contador agregado de ambigüedad

- Se reforzaron las pruebas del desglose de alineación para comprobar que `ambiguous` mantiene su semántica histórica agregada y sigue incluyendo conflictos de cronología y fuente, mientras los contadores nuevos los separan.
- Esto evita que un consumidor antiguo reciba un descenso aparente de incidencias al actualizar a la versión con diagnósticos desglosados.
- Próximo paso: mantener una prueba de contrato transversal que valide tanto los campos aditivos como el contador agregado en consumidores de informes.

## 2026-12-05 — diagnóstico desglosado de alineación diálogo-conocimiento

- El informe ahora separa `ambiguousEvidence`, `timelineMismatches` y `sourceMismatches`, manteniendo el contador histórico `ambiguous` para compatibilidad.
- Motivo: una evidencia epistemológicamente ambigua no es el mismo problema que una adquisición anotada en otra cronología o atribuida a otra fuente. Los diagnósticos deben permitir distinguirlos sin inferir causalidad.
- Se añadieron pruebas sintéticas para los tres contadores y su aislamiento mutuo.
- Próximos pasos: integrar estos contadores en los informes narrativos agregados; comprobar que los consumidores existentes toleran los campos aditivos; mantener la causalidad y comprensión fuera de las conclusiones automáticas.

## 2026-12-05 — corrección de aislamiento de cronologías en alineación diálogo-conocimiento

- La primera validación CI detectó un defecto residual en la corrección: el filtro de cronología se aplicaba a la lista ordenada para la evidencia, pero tres condiciones seguían consultando la lista global. Una adquisición alternativa podía alterar la clasificación temporal o propagar ambigüedad.
- Corregido: orden, evaluación de ambigüedad y validación de fuente usan exclusivamente las adquisiciones de la misma línea temporal. La regresión ahora también marca como ambigua la adquisición alternativa para comprobar que no contamina la clasificación.

- Se corrigió un caso de contaminación entre líneas temporales: adquisiciones del mismo destinatario e ID de información, pero pertenecientes a cronologías alternativas, podían convertir una alineación válida en «múltiples candidatos».
- La alineación ahora filtra primero las adquisiciones por la línea temporal explícita de la intervención. Si no existe ninguna en esa línea, informa `timeline-mismatch`; si existe, solo esas adquisiciones participan en la evaluación temporal.
- Se agregó una regresión con una adquisición compatible en la línea principal y otra en una línea alternativa. La alternativa no debe contaminar el resultado ni aparecer como evidencia de esa alineación.
- Se conserva la abstención en empates, múltiples adquisiciones dentro de la misma línea y evidencia ambigua. La coincidencia temporal no demuestra causalidad ni comprensión.
- CI pendiente.

import test from "node:test";
import assert from "node:assert/strict";
import { alignNarrativeDialogueWithKnowledge } from "../dist/index.js";

const snapshot={projectId:"dialogue-knowledge-project",documentId:"chapter-1",revision:4,language:"es",sourceFormat:"txt",text:"Ana reveló la clave. Bruno comprendió la pista."};
const evidence=(excerpt)=>{
 const start=snapshot.text.indexOf(excerpt);
 return {projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end:start+excerpt.length,excerpt};
};
const dialogue={utteranceId:"reveal-1",speakerId:"ana",recipientId:"bruno",timelineId:"main",chronologyOrder:10,status:"supported",eventKind:"disclosure",informationId:"clave-secreta",evidence:evidence("Ana reveló la clave.")};
const acquired={eventId:"knowledge-1",characterId:"bruno",knowledgeId:"clave-secreta",timelineId:"main",chronologyOrder:20,status:"supported",eventKind:"acquired",epistemicKind:"fact",sourceId:"ana",evidence:evidence("Bruno comprendió la pista.")};

test("aligns explicit disclosure and later acquisition without asserting causality",()=>{
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired]});
 assert.equal(report.counts.compatibleTemporalAlignments,1);
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.match(report.findings[0].explanation,/no demuestra causalidad/u);
});

test("flags prior acquisition, timeline mismatch and source mismatch",()=>{
 const prior=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,chronologyOrder:5}]});
 assert.equal(prior.findings[0].status,"acquisition-before-utterance");
 const timeline=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,timelineId:"alternate"}]});
 assert.equal(timeline.findings[0].status,"timeline-mismatch");
 const source=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[{...acquired,sourceId:"carla"}]});
 assert.equal(source.findings[0].status,"source-mismatch");
});

test("keeps missing and multiple acquisition candidates unresolved",()=>{
 const missing=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[]});
 assert.equal(missing.findings[0].status,"no-matching-acquisition");
 const multiple=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[acquired,{...acquired,eventId:"knowledge-2",chronologyOrder:30}]});
 assert.equal(multiple.findings[0].status,"multiple-acquisition-candidates");
});

test("rejects evidence not matching the exact snapshot",()=>{
 assert.throws(()=>alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[{...dialogue,evidence:{...dialogue.evidence,revision:3}}],knowledgeEvents:[acquired]}),/snapshot exacto/u);
});


test("reports eligible answer/disclosure turns that lack an explicit information ID",()=>{
 const unlinked={...dialogue,utteranceId:"reveal-unlinked",informationId:undefined};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue,unlinked],knowledgeEvents:[acquired]});
 assert.equal(report.counts.eligibleUtterances,2);
 assert.equal(report.counts.candidateUtterances,1);
 assert.equal(report.counts.unlinkedUtterances,1);
 assert.deepEqual(report.unlinkedUtteranceIds,["reveal-unlinked"]);
});


test("isolates matching timeline acquisitions from same-information events in alternate timelines",()=>{
 const alternate={...acquired,eventId:"knowledge-alternate",timelineId:"alternate",chronologyOrder:1};
 const report=alignNarrativeDialogueWithKnowledge({projectId:snapshot.projectId,snapshots:[snapshot],dialogueEvents:[dialogue],knowledgeEvents:[alternate,acquired]});
 assert.equal(report.findings[0].status,"compatible-acquisition-after-utterance");
 assert.deepEqual(report.findings[0].acquisitionEventIds,["knowledge-1"]);
});


## Validación de diagnóstico diálogo-conocimiento — 2026-12-05

- La suite independiente de calidad literaria pasó con los nuevos contadores desglosados: [run 47476702658](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476702658).
- La integración Área 2 → Área 3 pasó con builds independientes, suites unitarias y pruebas reales de integración: [run 47476702538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476702538).
- Próximos pasos: propagar los contadores desglosados a informes narrativos agregados y verificar que los consumidores distingan ambigüedad epistemológica, conflicto de cronología y conflicto de fuente; revisar el contrato transversal en [run 47476781145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781145).


## 2026-12-05 — trazas temporales y causales explícitas entre acontecimientos

- `traceNarrativeReferenceRelationsAcrossEvents` ahora expone `temporalTraces` y `causalTraces` además de los contextos de entidades y ciclos.
- Cada arista conserva ID, extremos dirigidos, relación, evidencia y estado upstream (`candidate`/`ambiguous` para temporal; `supported`/`ambiguous` para causal). No se reinterpreta una anotación candidata como hecho ni se infiere causalidad adicional.
- Se añadieron pruebas sintéticas de dirección/estado y de rechazo de extremos de evento inexistentes.
- Commits: implementación `a1149a79`; regresiones `c44cd6f4`. Validación de Área 3 e integración Área 2→3 pendientes al documentar; los workflows completos deben comprobarse antes de aceptar el cambio.
- Próximo paso: propagar estas trazas a consumidores narrativos y probar coherencia con la evolución de conocimiento de personajes, manteniendo separados orden temporal, transmisión de información e impacto causal.


## 2026-12-05 — integración de aristas dirigidas con observaciones de conocimiento

- `integrateNarrativeEventEpistemicBridge` ahora incorpora, para cada observación de conocimiento enlazada por evidencia exacta a un evento, las aristas temporales y causales adyacentes con dirección (`incoming`/`outgoing`), extremos, relación, estado y evidencia upstream.
- Se mantienen los IDs previos para compatibilidad. La presencia de una arista junto a una observación no se interpreta como causa de adquisición ni como prueba de transmisión o comprensión.
- Prueba añadida: verifica que una arista temporal `candidate` y una causal `ambiguous` conservan dirección, tipo y estado en ambos extremos.
- Commits: `9e222787` implementación; `8d49ce58` regresión. Suite Área 3 terminó en `success` en [run 47478167141](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478167141). La ejecución previa detectó fixtures sin arrays de aristas; se corrigieron los fixtures y la suite posterior pasó.
- Próximo paso: contrastar estas aristas con anotaciones explícitas de transmisión de conocimiento y sus adquisiciones previas, manteniendo el requisito de evidencia exacta y líneas temporales compatibles.


## 2026-12-05 — orden editorial global explícito de documentos

- Se añadió `src/narrative-work-document-order.ts` y se exportó desde `src/index.ts`.
- El constructor valida el inventario de documentos, las revisiones exactas, IDs canónicos y posiciones editoriales únicas; rechaza documentos ajenos, revisiones obsoletas y asignaciones duplicadas.
- Distingue salida `complete` de `partial`; enumera documentos sin orden y nunca los acomoda por título, ID, nombre de archivo, fecha ni posición de entrada.
- La posición editorial queda separada de la cronología diegética, por lo que no convierte el orden de capítulos en orden de acontecimientos.
- Prueba añadida: `tests/narrative-work-document-order.test.mjs`, con casos completos, parciales, lista vacía, duplicados, documentos ajenos, revisiones obsoletas, entradas malformadas e inmutabilidad.
- Documentación: `docs/ORDEN_EDITORIAL_GLOBAL_DOCUMENTOS.md`.
- Commits: implementación `6f55fd7b31d229255134a0b99cfd18f8b643a895`; pruebas `ba1cc88452a38346a36dd214ef4bec5fd3d39c1d`; documentación `8f53596cc2006e272518ab27d95c91470446e3f6`; exportación `a772b626ec33220d0778e2f5d7a83d9dc6b6fc06`.
- **Validación pendiente:** no se ejecutó TypeScript/build/tests localmente; debe observarse CI del HEAD posterior antes de declarar el módulo aprobado.
- No se añadieron dependencias, corpus externos ni cambios fuera de `3/`.


## 2026-12-05 — auditoría temporal explícita entre documentos

- Se añadió `src/narrative-cross-document-temporal-audit.ts` y su exportación pública.
- Permite registrar enlaces temporales candidate/ambiguous entre eventos de documentos distintos, con evidencia validada exactamente contra snapshot y revisión.
- Admite before/after/during/contains/overlaps/starts/finishes/equals; normaliza únicamente before/after como precedencia estricta y detecta ciclos contradictorios.
- No deduce cronología desde el orden editorial, no confirma candidatos y no convierte relaciones temporales en causalidad.
- Pruebas: admisión, ciclos, relaciones de intervalo, endpoints inválidos, IDs duplicados, evidencia incorrecta e inmutabilidad.
- Documentación: `docs/AUDITORIA_TEMPORAL_ENTRE_DOCUMENTOS.md`.
- Commits: código `87ec51175ee951c243735dda247ae816e180e14d`; pruebas `7abb1827974830ff118e5d259e3bcb871d54ba77`; documentación `02cd5eefcfe3965f207dbd47c546568bb48b1122`; exportación `a12964ebee085b6731523644236d3f7a3925b457`.
- **CI/typecheck/build pendientes de confirmación**; no se declaran pruebas aprobadas.


## 2026-12-05 — síntesis cronológica global entre capítulos

- Nuevo `src/narrative-work-chronology-synthesis.ts`: consolida relaciones temporales intradocumentales e interdocumentales en un único grafo de consulta.
- Valida proyecto, IDs, extremos, correspondencia evento-documento y revisión documental vigente.
- Construye índices entrantes/salientes por acontecimiento y detecta ciclos de precedencia estricta que atraviesan capítulos.
- Mantiene estados candidate/ambiguous y separa relaciones de intervalo de precedencia; no usa orden editorial para inferir cronología.
- Pruebas y documentación publicadas; CI/typecheck/build aún no confirmados.
- Commits: código `0e1314711e77d88b828d7b83487cf6e76efc01d6`; pruebas `82169c72a03b802b9b52ce7a035d9451899c3a1e`; documentación `ad518df889f16649421072d6d5059b851b9f5e75`; exportación `5a1a32ae0e83c46d1322e4da58a4a0c060c76b15`.


## 2026-12-05 — conexión de orden editorial con conocimiento de personajes

- Nuevo `src/narrative-knowledge-editorial-order-adapter.ts`: adapta el informe editorial validado al contrato de orden que consume la evolución longitudinal de conocimiento y memoria.
- Rechaza proyectos distintos, órdenes parciales, inventarios incompletos, IDs duplicados y revisiones obsoletas.
- Evita que cronología de personajes y orden editorial se introduzcan manualmente con contratos potencialmente divergentes.
- Pruebas y documentación publicadas; CI/typecheck/build pendientes de ejecución confirmada.
- Commits: código `50f52e87d0a71b20855c1b9040b9b8cbfe88aa66`; pruebas `ac3ea00f250ea71847c022f9ea0ed93fb5ca863f`; documentación `1e201d65bd537a106011419485d7e76ce3d47cc7`; exportación `f5e11c342a79f65b16eaa3bb80fe61f2e2970941`.


## 2026-12-05 — puente cronología/conocimiento

- Nuevo `src/narrative-knowledge-chronology-bridge.ts`: vincula entradas de conocimiento con el índice cronológico únicamente mediante `sourceEventId` explícito.
- Comprueba proyecto, documento de evento y extremos de relaciones temporales; expone relaciones entrantes/salientes y alertas de ciclos de precedencia.
- Las entradas sin vínculo quedan enumeradas; no se infiere adquisición, comprensión o recuerdo por proximidad temporal. Memoria permanece separada de conocimiento.
- Pruebas y documentación publicadas. CI/typecheck/build aún no confirmados.
- Commits: código `c599eca6fe1ac8c3fc34cdbf09c62830c1c61b62`; pruebas `4ba4b23a6eb3611b22248498031acfd6c958039d`; documentación `f3d406bff26af1c293a8bea2921ee80d2bff5b05`; exportación `e8a8a5a294ba632008bc8ef197cdca675400b813`.


## 2026-12-05 — puente estados de personajes/cronología

- Nuevo `src/narrative-character-state-chronology-bridge.ts`: adjunta a facetas de evolución de personajes las relaciones temporales entrantes/salientes del `eventId` explícito.
- Valida proyecto, documento, revisión, checkpoint, evidencia y unicidad de relaciones; informa eventos sin correspondencia y marca participación en ciclos de precedencia.
- No infiere eventos por proximidad ni interpreta el tiempo como causa de cambio psicológico.
- Pruebas y documentación publicadas; typecheck/build/CI aún sin confirmar.
- Commits: código `cd2d9fa6` y limpieza `8fdb9c15`; pruebas `469bdb62` y corrección `9c717ea8`; documentación `d97145ea`; exportación `700cb378`.


## 2026-12-05 — síntesis integrada de continuidad narrativa del proyecto

- Nuevo `src/narrative-project-continuity-synthesis.ts`: reúne cronología global, puente de conocimiento/eventos, puente de estados de personajes/eventos y coherencia epistemológica global.
- Comprueba proyecto común, IDs de eventos/relaciones y correspondencia de documento entre evidencia, evento y checkpoint.
- Produce métricas conjuntas y cola de revisión para ciclos, entradas sin evento, facetas sin correspondencia y señales epistemológicas comparables/no comparables.
- No infiere vínculos ni causalidad. Pruebas y documentación añadidas; compilación/typecheck/CI aún sin confirmar.
- Commits: implementación `76ad154e`, validaciones `09e6f755`, pruebas `9b61aa8d`, documentación `c17b91c4`, exportación `9470a312`.


## 2026-12-05 — puente causalidad/cronología interdocumental

- Nuevo `src/narrative-causal-chronology-bridge.ts`: contrasta vínculos causales interdocumentales explícitos con precedencias temporales directas en ambas direcciones.
- Distingue anotación temporal compatible, conflicto que requiere revisión, orden no resuelto y correlación no causal. No calcula precedencia transitiva ni infiere causalidad desde el tiempo.
- Integrado opcionalmente en `narrative-project-continuity-synthesis.ts`; sus conflictos pasan a la cola de revisión del proyecto.
- Pruebas y documentación añadidas; typecheck/build/CI aún no confirmados.
- Commits: puente `155bd3e2`, optimización `238dcdfd`, pruebas `eb1e349b`, documentación `0a273f2a`, exportación `4d5c2062`, integración `c4d86f58`, limpieza `1a11bf05`, prueba de integración `bd5ac151`.


## 2026-12-05 — integración de coherencia global de referencias

- Se amplió `src/narrative-project-continuity-synthesis.ts` para aceptar opcionalmente `NarrativeGlobalReferenceCoherenceReport`.
- La síntesis valida versión/proyecto, unicidad de señales y su clasificación de revisión; agrega contadores de señales y afirmaciones y genera una cola `global-reference-review` sin presentar variaciones o ciclos como contradicciones demostradas.
- Pruebas añadidas para integración y discrepancia de proyecto. Typecheck/build/CI aún no confirmados.
- Commits: integración `969836ed`; pruebas `cbb5ab37`.


## 2026-12-05 — integración de contexto de cadenas de referencia

- `narrative-global-reference-coherence.ts` acepta ahora opcionalmente `NarrativeReferenceChainContextReport` y agrega cada contexto con vínculos indirectos como señal de revisión global.
- La señal conserva `findingId`, `candidateEntityId`, claim IDs, documentos relacionados y estado de ambigüedad/conflicto. La resolución permanece `not-confirmed`; no se declara correferencia ni identidad probada.
- Se agregaron pruebas de integración, conteo de contextos ambiguos/conflictivos y rechazo de proyecto distinto.
- Commits: integración `899bab59`; contrato `ff500219`; pruebas `72753871`. CI/build/typecheck todavía no confirmados.


## 2026-12-05 — consecuencias de personajes integradas en continuidad global

- La síntesis del proyecto acepta opcionalmente `NarrativeEventConsequenceBridgeReport`.
- Verifica proyecto, evento/documento contra la cronología, unicidad de eventos e IDs de impacto.
- Conserva impactos y crea `character-consequence-review`; calcula eventos con impactos, impactos totales y ambiguos.
- Pruebas añadidas para integración y rechazo de documento discordante. CI/build/typecheck aún no confirmados.
- Commits: implementación `f5408cb9`, normalización `7e868393`, pruebas `1c284d64`.


Ajuste posterior de validación: el agregador ahora comprueba estructura de eventos/impactos y estado `supported|ambiguous`, y añade efectivamente los IDs a `character-consequence-review`. Se agregó prueba de rechazo de `impactId` duplicado. Commits: `784f3c1ebe83abe33393f707f6f23a62f3e63cac` y `7f240e44de0722cc9ea3a947daf9d0ba50506375`. CI/build/typecheck continúan sin confirmación.

## 2026-12-05 — evolución de identidad integrada en continuidad global

- La síntesis acepta opcionalmente `NarrativeCrossDocumentCharacterEvolutionReport`.
- Contrasta facetas con el puente de estados mediante grupo, timeline, evento, tipo, IDs, documento y revisión exactos.
- Rechaza eventos/documentos ausentes y facetas con timeline sin correspondencia exacta.
- Expone contadores de grupos, facetas, correspondencias y estados ambiguos/pendientes. Añade pruebas positivas y de rechazo.
- Commits: `7ef625eb`, `80c8ffe1`, `9f96679d`. CI/build/typecheck no confirmados.


Corrección de verificación 2026-12-05: el primer flujo de calidad terminó con type-check correcto y 9 fallos de pruebas, todos originados en la fixture base de conocimiento sin `documentId`; se alineó con `d1`. Además, la integración de evolución de identidad ahora exige evidencia con documento/revisión concordantes, documentos únicos por grupo, IDs de faceta no vacíos y estados permitidos; las facetas ambiguas también entran en revisión. Nuevas pruebas para revisión documental obsoleta. Commits: `62c979da`, `873805a6`, `e3339f30`. La ejecución del nuevo commit está en curso; no se declara aprobada todavía.


Integración adicional 2026-12-05: la síntesis global ahora puede recibir `NarrativeReferenceChainContextReport` y contrastar afirmaciones indirectas con grupos de evolución de personajes usando únicamente igualdad exacta de `relatedEndpoint.scopedCharacterId` y `memberScopedCharacterIds`. Conserva `entityId` como espacio de identificadores distinto, exige `resolutionStatus: not-confirmed` y evidencia emparejada, contabiliza coincidencias/conflictos/sin grupo y envía las afirmaciones a revisión humana. Implementación `b4cd19e8`, pruebas `161bdd16`, documentación `6c6047aa`. Validación de área 3: el workflow de implementación terminó con éxito; la suite del commit con las pruebas nuevas está en curso en GitHub Actions. La integración 2–3 continúa pendiente; no se declara validada todavía.


## 2026-12-05 — integración directa del envelope de participantes de diálogo Área 2 → Área 3

- Se añadió `narrative-dialogue-participant-wire-adapter.ts` en Área 3 para consumir el envelope serializado `narrative-dialogue-participant-resolution` contrato `1.0.0`, sin importar código fuente de Área 2.
- `understandMultilingualProject` acepta opcionalmente el envelope y transfiere las referencias pronominales `unresolved` al análisis del snapshot exacto. Las referencias permanecen sin candidatos, `candidateStatus: unresolved` y `resolutionStatus: not-confirmed`.
- Se validan proyecto, documento, revisión, offsets UTF-16, fragmento literal, fuente de asignación y duplicados. Se agregan contadores de asignaciones y referencias importadas.
- Pruebas nuevas: importación válida y rechazo de evidencia de revisión obsoleta.
- Commits: `7b74938b` (adaptador), `e6bbeb89` (integración), `a2ba5e6f` (exportación), `19e60a5a` (pruebas). Type-check/build de Área 2 y Área 3 independientes ya habían pasado en el workflow 47496733024; suite con este cambio en ejecución 47497087440. Integración Área 2→3 en espera 47497087378. No se declara aprobada hasta el cierre de ambos flujos.


Endurecimiento adicional del wire de participantes: el adaptador conserva `status` y `processedInterventions` de cada documento. Cualquier `limit-reached` propaga `status: partial` al informe agregado, evitando ocultar truncamientos. Se añadió una prueba de regresión para el estado parcial. Commit: `91475e26`; prueba: `566eabb5`. El workflow 2→3 `47497151862` ya completó builds/type-check independientes de ambas carpetas y continúa ejecutando la suite de Área 2 antes de la integración real.


## 2026-12-05 — importación de candidatos pronominales de Área 2 en comprensión de proyecto

- Se conectó `discoverPronounAntecedentCandidates` de Área 2 con `understandMultilingualProject` de Área 3 a través de `adaptNarrativePronounAntecedents`, sin importaciones de código fuente entre paquetes.
- La entrada `pronounAntecedentDiscoveries` exige snapshots idénticos en proyecto, documento, revisión, idioma, formato y texto; conserva informes vacíos y rechaza duplicados por documento. Las referencias se agregan al contexto de diálogo del análisis documental y permanecen `not-confirmed`.
- Se añadió una prueba de integración real que invoca el extractor de Área 2 y consume su informe en Área 3, más casos de informe vacío y revisión discordante.
- Commits: `99657490`, `87cdb825`, `b3bf3aa4`. La CI de Área 3 y las integraciones cruzadas se están ejecutando sobre el nuevo commit; no se declaran aprobadas hasta completar las pruebas.


## 2026-12-05 — orquestación de la comprensión candidata dentro del análisis de proyecto

- `understandMultilingualProject` acepta `comprehensionDrafts` por documento y ejecuta la tubería candidata de cuatro familias cuando hay borradores suministrados.
- La tubería puede recibir `baseUnderstanding` y valida proyecto, documento, revisión e idioma; el orquestador reutiliza el análisis documental ya producido, sin duplicar ese pase.
- El informe conserva asociación documento/revisión, estado no productivo y cola de revisión humana; agrega contadores de documentos, módulos ejecutados y tareas.
- Pruebas nuevas cubren la orquestación de proyecto y el rechazo de un informe base de revisión discordante.
- Commits: `2d4fb88c` (reutilización base), `d68a447c` (orquestación), `348ef503` y `84822862` (pruebas). CI de Área 3 y flujos cruzados pendientes de resultado final.


### Reutilización segura del análisis base — 2026-12-05

Se reforzó la validación de `baseUnderstanding` en la tubería candidata: además de proyecto/documento/revisión/idioma, exige `sourceFormat` y longitud UTF-16 exacta del snapshot. Se añadió una regresión para formato discordante y longitud de texto distinta. Commits `6435d022` y `b01bbd93`. CI posterior a este cambio pendiente.


### Cola unificada de revisión de comprensión — 2026-12-05

Se añadió `comprehensionHumanReviewQueue` al informe del proyecto. Cada tarea mantiene `documentId`, `revision`, módulo de origen y la tarea tipada original. Prueba de integración de orquestación ampliada para verificar cantidad y procedencia. Commits `00fc2e5f` y `6b4abcd8`; CI pendiente.


## 2026-12-05 — endurecimiento de procedencia en referencias indirectas

- La síntesis de continuidad valida que `matchedEndpoint` y `matchedDocumentId` correspondan a la evidencia del extremo seleccionado, y que el extremo relacionado corresponda al otro documento de evidencia.
- Comprueba además la revisión del extremo relacionado y la consistencia de `evidenceDocumentRelation` con los documentos reales.
- Rechaza identificadores/endpoints incompletos antes de contabilizar o propagar claims a la cola de revisión.
- Se añadieron regresiones sintéticas para evidencia documental discordante y se actualizaron los fixtures de identidad para declarar endpoints completos.
- Commits: `ee30cede` (implementación), `5b8b92fd` (pruebas), `bda65884` (documentación). La validación CI de estos cambios está pendiente; no se declara aprobada todavía.


## 2026-12-05 — integridad global de la evaluación por variante

- La evaluación de 30 idiomas/97 variantes ahora valida procedencia de todas las anotaciones, predicciones y unidades antes de particionar los datos.
- Rechaza elementos huérfanos, idioma discordante, IDs gold o de predicción duplicados globalmente y unidades repetidas entre variantes.
- Se añadieron regresiones sintéticas para anotaciones gold huérfanas, predicciones huérfanas, idioma de unidad discordante e ID gold duplicado entre variantes.
- Se mantuvo el criterio: una variante sin gold humano adjudicado sigue sin poder declararse medida; fixtures sintéticos no son aceptación lingüística.
- Commits de implementación/pruebas/documentación: c26e2acb, e9aff01d, 105c326c, ea4a6039. La validación CI de la serie sigue pendiente.


## 2026-12-05 — corrección de convergencia/divergencia epistemológica longitudinal

- La clasificación final de una pareja de trayectorias usa el último checkpoint comparable, no la posición relativa de la primera coincidencia y la primera diferencia.
- Corrige falsos diagnósticos en historias no monotónicas: divergencia intermedia que vuelve a acuerdo, y acuerdo previo que termina en divergencia.
- Se agregaron dos regresiones sintéticas de tres documentos y se documentó el criterio en `docs/TRAYECTORIAS_EPISTEMICAS_0.1.0_2026-12-02.md`.
- Commits: implementación `f081f4a0`, pruebas `64d4d062`, documentación `5864bad2`. La validación CI de esta serie queda pendiente hasta completar la ejecución del commit actual.
- **Nota histórica (2026-12-05):** en ese momento la documentación registraba una limitación reference-only para COMPRENSIÓN-30. Esa restricción fue corregida por la reafirmación del propietario del 2026-12-06. La autorización vigente y sus condiciones están en `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y en `PROJECT_PERMISSIONS.md`.


## 2026-12-05 — integridad de identificadores en auditoría causal

- Los IDs de eventos y vínculos causales se comprueban ahora en toda la entrada antes de excluir elementos ambiguos; una aparición ambigua no puede ocultar una colisión con otra supported.
- Se agregaron dos regresiones sintéticas: ID de evento repetido entre ocurrencia ambigua y supported, e ID de vínculo repetido entre ocurrencia ambigua y supported.
- Documentación: `docs/AUDITORIA_CAUSALIDAD_NARRATIVA.md`.
- Commits: implementación `8e2505ae`, limpieza `45257d25`, pruebas `398f0b97`, documentación `503bffd2`. Validación CI pendiente.
- La causalidad sigue dependiendo de anotaciones explícitas y evidencia; correlación no se convierte en causa ni se infiere causalidad del texto automáticamente.


## 2026-12-05 — integridad de trazas interdocumentales de acontecimientos

- La integración de trazas ahora rechaza autorrelaciones temporales y causales y listas de entidades coocurrentes con IDs repetidos, evitando producir salidas estructuralmente inválidas o corregir silenciosamente la entrada.
- Se añadieron tres regresiones sintéticas y se documentó el contrato en `docs/TRAZABILIDAD_REFERENCIAS_EN_EVENTOS_0.1.0_2026-12-02.md`.
- Commits: implementación `1f04ce40`, pruebas `8257baff`, documentación registrada en este commit.
- CI pendiente; la validación del commit de trabajo más reciente debe confirmar type-check, build y suite.


## Validación CI — trazas de eventos y trayectorias epistemológicas — 2026-12-05

- Área 3 TypeScript build y suite automatizada terminaron en `success` para el commit funcional `1e4a9abe0f0f38a0ffd7bc30dec1ff2397df61d0`: [GitHub Actions 47501539417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47501539417).
- El type-check, build y suite de Área 3 pasaron después de corregir los fixtures de continuidad y alinear una prueba de índice de entidades con el nuevo rechazo de duplicados.
- Esta validación corresponde al commit indicado; no certifica las integraciones interárea aún pendientes ni la aceptación lingüística 30/97.


## 2026-12-05 — integridad de procedencia en evolución de conocimiento y memoria

- Se endureció `narrative-character-knowledge-evolution`: `sourceChain` ahora requiere una ruta no vacía de hasta 64 fuentes, IDs canónicos, ausencia de ciclos/duplicados y raíz igual a `sourceId`; solo se admite con relación `transmitted`.
- Se añadieron regresiones sintéticas para raíz discordante, ciclos, fuentes repetidas e IDs malformados.
- Commits: implementación `b00d6f32`; pruebas `9ce34f7d`; documentación registrada en este commit.
- La validación CI de esta revisión queda pendiente. El control es estructural: no autentica fuentes ni convierte transmisión declarada en hecho verificado.


## 2026-12-05 — integridad del puente entre estados de personaje y cronología

- Se validan las referencias entrantes/salientes del índice de eventos contra el conjunto real de aristas temporales.
- Los ciclos deben ser cerrados y sus IDs de relación deben formar exactamente el camino declarado, sin duplicados ni aristas ausentes.
- Se añadieron regresiones sintéticas para ciclos abiertos, relaciones duplicadas, relaciones que no siguen el camino y listas del índice inconsistentes.
- Commits: implementación `f887dfd3`; pruebas `ef3ba397` y ajuste del ciclo válido `b9121ba9`; documentación en este commit.
- CI pendiente para esta serie. La presencia de un ciclo es una señal de revisión temporal, no prueba causalidad ni cambio psicológico.


## 2026-12-05 — determinismo de evolución de personajes

- Implementado: desempates de eventos y orden de transiciones mediante comparación ordinal UTF-16 independiente del locale del host.
- Regresión añadida para IDs con mayúsculas, minúsculas y caracteres acentuados.
- Evidencia: `3/tests/character-development-audit.test.mjs`; especificación: `3/docs/ORDEN_DETERMINISTA_EVOLUCION_PERSONAJES.md`.
- Pendiente: typecheck, build y suite del nuevo HEAD en CI. No se declara PASS hasta observar el resultado.
- No cambia la cobertura lingüística ni el estado de aceptación independiente 30/97.


## 2026-12-05 — orden reproducible del puente causal-cronológico

- Se sustituyó `localeCompare` en la ordenación de vínculos interdocumentales por comparación ordinal UTF-16 explícita.
- La salida del puente causal-cronológico ya no depende de la configuración regional del host al ordenar `linkId`.
- Regresión sintética añadida para `Z`, `a` y `ä`.
- Validación CI del nuevo HEAD pendiente; no se declara PASS hasta consultar el workflow asociado.
- Alcance: reproducibilidad del informe; no altera inferencias causales, temporales ni el estado de aceptación 30/97.


## 2026-12-05 — determinismo de coherencia epistemológica y referencial global

- Se sustituyó `localeCompare` en los ordenadores de señales epistemológicas y referenciales globales por comparación ordinal UTF-16 explícita.
- Los informes globales mantienen un orden serializado reproducible entre hosts con locales distintos.
- Regresiones sintéticas añadidas para IDs `Z`, `a` y `ä` en ambos integradores.
- Validación de typecheck/build/suite pendiente de CI del nuevo HEAD.
- No cambia el estado de aceptación lingüística 30/97 ni convierte señales de anotación en hechos semánticos.


## 2026-12-05 — orden determinista de la cola de revisión global

- Se eliminó la última ordenación dependiente del locale en la síntesis de continuidad del proyecto.
- La cola unificada de revisión se ordena ahora mediante comparación ordinal UTF-16, igual que los demás informes globales.
- Se añadió una regresión que reúne señales causales, epistemológicas, referenciales, temporales, de conocimiento y de estados de personaje en una sola cola.
- CI del nuevo HEAD pendiente; este cambio no eleva la aceptación lingüística 30/97.


## 2026-12-05 — alineación diálogo-conocimiento determinista

- Se sustituyeron los tres desempates dependientes de locale en la alineación de intervenciones y adquisiciones por comparación ordinal UTF-16.
- La salida conserva el orden estable cuando documentos, utterances o eventos tienen IDs Unicode y órdenes cronológicos empatados.
- Regresión sintética nueva con IDs `Z`, `a` y `ä`; no se ingirieron corpus externos.
- Validación CI del nuevo HEAD pendiente.


## 2026-12-05 — indexación de adquisiciones para alineación de diálogo

- La alineación diálogo-conocimiento construía candidatos recorriendo todos los eventos de conocimiento por cada intervención: hasta 100 millones de comparaciones en los límites admitidos.
- Se añadió un índice por pareja exacta `recipientId + informationId`, construido una sola vez y consultado por intervención.
- Se conserva el filtro de adquisiciones explícitas, la separación de cronologías y todas las salvaguardas epistémicas.
- Prueba sintética con 400 intervenciones y 400 adquisiciones independientes, verificando las 400 correspondencias.
- No se incorporaron corpus externos; validación CI pendiente.


## 2026-12-05 — orden determinista de auditoría de memoria

- Se eliminaron los desempates dependientes de configuración regional al ordenar eventos de memoria y elementos de revisión.
- La salida usa comparación ordinal UTF-16 para eventId, characterId, memoryId y reason.
- Nueva regresión sintética con identificadores de personajes `Z`, `a` y `ä`.
- No se incorporaron corpus externos; CI pendiente.


## 2026-12-05 — determinismo de evolución de conocimiento y memoria

- La consolidación entre documentos desempata entradas y tracks con comparación ordinal UTF-16, independiente del locale.
- Se añadió prueba de permutación de eventos con IDs Unicode; compara la secuencia de tracks y entradas.
- No se incorporaron corpus externos; validación CI pendiente.


## 2026-12-05 — integridad de relaciones en puente conocimiento-cronología

- El puente ahora rechaza IDs de relación temporal vacíos o duplicados y ciclos que referencian relaciones inexistentes.
- La ordenación de entradas vinculadas y no vinculadas usa comparación ordinal UTF-16, sin dependencia de locale.
- Se añadieron regresiones sintéticas para IDs duplicados, ciclos colgantes y orden Unicode.
- Validación CI del HEAD pendiente; no equivale a aceptación lingüística 30/97.


## 2026-12-05 — correcciones de regresiones del Área 3

- El CI del commit anterior ejecutó 2.870 pruebas: 2.867 pasaron y detectó 3 fallos en fixtures/expectativas preexistentes de ordenación y evidencia.
- Se corrigió el fixture de memoria para mantener constante la posición de evidencia al probar desempates por ID.
- Se corrigió el fixture de diálogo para que la evidencia corresponda a cada snapshot y se ajustó la expectativa al orden ordinal de IDs (`knowledge-10` precede a `knowledge-2`).
- Las correcciones están publicadas; el CI del nuevo HEAD queda pendiente de ejecución.


## 2026-12-05 — validación de IDs de conocimiento no vinculados

- La síntesis global de continuidad ahora rechaza IDs de entradas de conocimiento no vinculadas vacíos o repetidos, además de impedir que una misma entrada figure simultáneamente vinculada y no vinculada.
- Se añadieron pruebas de regresión para ambos casos.
- La validación CI de estos cambios está pendiente; no se declara aceptación lingüística 30/97.


## 2026-12-05 — integridad de evidencia diálogo-conocimiento y orden cronológico Unicode

- Se corrigió una regresión del fixture de alineación diálogo-conocimiento: cada adquisición de la prueba de ordenación ahora usa evidencia del documento/snapshot que le corresponde.
- En la síntesis cronológica se reemplazó `localeCompare` por comparación ordinal UTF-16 para ordenar relaciones y el índice de eventos.
- Se añadió una regresión sintética con IDs Unicode `Z`, `a` y `ä` para ambas salidas.
- Commits: fixture `a7755520`; implementación `b1002fca`; prueba `316c4254`.
- CI del nuevo HEAD en ejecución; no se declara PASS hasta revisar los tres workflows.
- No se ingirieron corpus externos ni se usaron como datos de entrenamiento; la aceptación lingüística independiente 30/97 sigue sin acreditarse.


## 2026-12-06 — reconciliación de autorización de corpus externos

- Se corrigió una contradicción documental: la enmienda del propietario del 2026-12-02 permitía utilizar datos textuales externos para entrenamiento, calibración y evaluación, pero documentos posteriores la habían marcado como sustituida o reference-only.
- El propietario reafirmó el 2026-12-06 que la autorización de COMPRENSIÓN-30 incluye el uso de corpus externos como datos, sujeto a derechos y términos de cada fuente.
- Política operativa central: docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md; también se actualizó el apartado específico de Área 3 en PROJECT_PERMISSIONS.md.
- Se mantienen las restricciones de desarrollo propio: no incorporar código, software, modelos, pesos, APIs o servicios funcionales de terceros.
- Área 2 conserva la adquisición primaria; Área 3 define requisitos y consume paquetes con manifiesto y revisión de derechos.
- Los 29 archivos históricos en cuarentena no se liberan automáticamente.
- Este cambio corrige documentación; no acredita descargas, corpus aprobados, entrenamiento ejecutado ni evaluación completada.


## 2026-12-06 — autorización de nuevos corpus externos y cuarentena histórica separadas

- Alineado `3/corpus/human/manifest.json` con la política vigente `OWNER-CORPUS-USE-COMPRENSION-30-2026-12-06`: COMPRENSIÓN-30 puede utilizar nuevas fuentes externas para desarrollo, entrenamiento, calibración y evaluación tras revisión individual de derechos, privacidad, procedencia y finalidad.
- Los 29 registros del lote histórico de `3/corpus/human/` permanecen en cuarentena: cero utilizables, cero elegibles para producto y sin autorización para procesamiento, testing, evaluación o entrenamiento. No se abrieron ni reutilizaron textos ni métricas derivados.
- Actualizadas las pruebas de política para distinguir el permiso general de nuevas fuentes de la decisión específica de cuarentena del lote histórico. Se conserva el bloqueo de evaluadores heredados LitBank/StorySparkQA hasta una admisión independiente.
- CI Área 3 `47615661154`: **2.874 pruebas aprobadas, 0 fallidas**; type-check/build y política documental aprobados.
- La adquisición primaria de nuevas fuentes y los paquetes de datos continúan siendo responsabilidad de Área 2. Área 3 consume paquetes con derechos/procedencia revisados mediante los contratos de integración.

## 2026-12-06 — CI de COMPRENSIÓN-30 y política de nuevas fuentes

- CI independiente Área 3 `47617128240`: **2.874/2.874** pruebas aprobadas.
- Integración Área 2→3 `47617154261`: **19/19** pruebas de integración aprobadas; Área 2 y Área 3 también aprobaron sus suites respectivas.
- Integración transversal `47617243826`: **34/34** pruebas de integración aprobadas y build de las tres áreas aprobado.
- La autorización de nuevas fuentes externas para desarrollo/entrenamiento/evaluación está separada de la cuarentena histórica. Los 29 registros históricos siguen con 0 utilizables; no fueron procesados ni reutilizados.
- La adquisición de nuevas fuentes narrativas para Área 3 todavía no se declara completada; la integración y las pruebas verdes no equivalen a un corpus externo narrativo adquirido ni a comprensión universal.

## 2026-12-06 — motor neuronal narrativo 0.2.0

- Actualizado `src/narrative-neural-engine.ts` a `unicode-ordered-ngram-mlp-multitask-v2`: bigramas/trigramas y ocho buckets posicionales aportan señales locales de orden.
- Los checkpoints guardan hashes de `workId` de entrenamiento; `evaluate()` rechaza obras repetidas entre entrenamiento y holdout.
- Checkpoints 0.1.0 incompatibles con 0.2.0: requieren reentrenamiento explícito.
- Añadidas regresiones para fuga por obra.
- **Estado:** implementación publicada pendiente de CI; no se ha ejecutado un nuevo entrenamiento con corpus externos ni se atribuyen métricas nuevas. El MLP sigue sin memoria secuencial de largo alcance.

## 2026-12-06 — entrenamiento 0.2.0 verificado

- GitHub Actions `47651741310`: entrenamiento multitarea y subida del artefacto completados con `success`.
- Datos ejecutados: 1.940 escritos DATA-77 asistidos por IA; 5.152 ejemplos de entrenamiento y 10.368 de evaluación; ocho tareas; 30 idiomas y 97 tags presentes en el reporte.
- Resultados débiles: pérdida 0,283792; exactitud train 86,0443%; concordancia holdout 92,1296%. En inglés 64,50% y `en-US` 59,03%.
- Los datos son originales asistidos por IA con etiquetas heurísticas, no corpus externo ni gold humano; el checkpoint sigue `productionEligible=false`.
- Artefacto privado `15987829030`; no se publicaron corpus ni pesos en Git.
- CI Área 3 `47651741315`: type-check y suite completados con `success`.
- Pendiente: incorporar paquetes narrativos externos admitidos de Área 2 y repetir evaluación independiente por obra/fuente; construir memoria secuencial de largo alcance y medir errores semánticos reales.

## 2026-12-06 — RNN secuencial 0.1.0 entrenada

- Implementada RNN Elman con BPTT, embeddings Unicode propios y ocho cabezas multitarea; añadido adaptador de spans de evidencia y validador de paquetes externos de Área 2.
- CI Área 3 final `47652786960`: type-check/build y 2.899/2.899 pruebas `success`.
- Entrenamiento `47652319162`: `success`; artefacto privado `15989081073`; 1.940 escritos DATA-77, 5.152 train, 10.368 holdout, 30 idiomas y 97 tags observados.
- RNN con muestreo uniforme: pérdida 0,319388; train 85,7531%; holdout 89,8148% frente a etiquetas débiles; cobertura media 99,6687%. `reference` 67,90%, inglés 62,67%, `en-US` 56,94%.
- La corrección de muestreo reduce la cobertura perdida: 80/5.152 ejemplos requieren muestreo uniforme; el promedio de cobertura es 99,6687%. No hay memoria entre capítulos.
- MLP ordenado 0.2.0: holdout 92,13%; la RNN no lo supera todavía. Ninguno es gold ni producción.
- Validador de paquete externo exige procedencia/licencia del texto y de las anotaciones por separado; el script admite `COMPRENSION30_EXTERNAL_NARRATIVE_EXAMPLES_JSONL`. En la ejecución actual se usaron 0 ejemplos externos.
- Integración Área 2→3 y transversal del último HEAD seguían pendientes al registrar este corte.

## Estado final de esta tanda — 2026-12-06

- Motor RNN propio entrenado con BPTT y muestreo uniforme de documento completo: holdout débil 89,8148%; cobertura media de tokens 99,6687%.
- CI Área 3: 2.899/2.899 pruebas aprobadas. Entrenamiento y checkpoint privados disponibles en run `47652658755`, artefacto `15988724139`.
- MLP ordenado v0.2.0 mantiene 92,13% de concordancia débil; la RNN no lo supera todavía.
- Contrato externo reforzado con revisión por obra, release, checksum, licencias separadas, permisos comerciales, privacidad y revisión de variante. No se adquirió ni entrenó corpus externo en esta ejecución.


## 2026-12-07 — validación estructural de acontecimientos para relaciones temporales

- `identifyNarrativeTemporalRelationCandidates` ahora rechaza candidatos de acontecimiento cuyo tipo/estado no pertenece al contrato o cuyas seis colecciones de señales no son arrays válidos, antes de consultar negación/modalidad o construir relaciones.
- Esto evita que informes parciales o manipulados provoquen excepciones no controladas o que un estado desconocido se trate implícitamente como candidato afirmativo.
- Añadidas regresiones para `negationSignals` ausente y estado no admitido. El cambio es validación de contrato, no una mejora medida de precisión narrativa.
- La ejecución CI de esta tanda queda pendiente; no se declara suite aprobada hasta observar el workflow correspondiente.
- No se usó corpus externo: el paquete DATA-148 revisado de Área 2 sigue sin estar disponible y no se ha ejecutado entrenamiento externo real.


## 2026-12-07 — vínculo de señales internas con el acontecimiento fuente

- `identifyNarrativeTemporalRelationCandidates` ahora comprueba que las seis colecciones de señales de cada acontecimiento coincidan exactamente, por ID y orden, con las señales de su oración fuente y con la clasificación esperada (predicados, temporales, negación, modalidad, pronombres y diálogo).
- Esto impide que un informe alterado traslade un predicado o una señal de otra oración a un acontecimiento y contamine la relación temporal.
- Se añadió una regresión que inyecta en el primer acontecimiento un predicado de la segunda oración.
- Validación CI de estos commits pendiente; no se declara aprobado hasta finalizar el workflow.
- Sin corpus externo ni entrenamiento externo en esta tanda: DATA-148 revisado sigue siendo el insumo requerido de Área 2.


## 2026-12-07 — normalización canónica de referencias pronominales

- El detector de formas pronominales ahora compara en NFD para reconocer equivalentes Unicode compuestos y descompuestos, manteniendo un mapa de offsets UTF-16 hacia el texto original.
- La evidencia, el lexema y el contexto continúan extrayéndose literalmente del snapshot; no se normaliza ni altera el manuscrito.
- Añadida regresión en español con Él descompuesto y emoji previo para comprobar offsets y extractos.
- Es una mejora de robustez Unicode, no una afirmación de resolución de correferencia ni de precisión gold.
- CI de esta modificación pendiente. No se usó corpus externo ni se ejecutó entrenamiento externo: sigue faltando el paquete privado DATA-148 aprobado de Área 2.


## 2026-12-07 — integridad de candidatos en fusión pronominal

- El compositor de contexto pronominal ahora exige que los candidatos declarados por continuidad y diálogo sean subconjuntos de los candidatos de la referencia fuente.
- Antes, IDs adicionales en esas entradas podían quedar ignorados o contaminar la procedencia del contexto sin que el adaptador rechazara el informe.
- Añadida regresión para candidatos huérfanos en continuidad y diálogo. Se conserva la condición de no confirmar correferencia automáticamente.
- Cambio de integridad estructural; no implica mejora medida de precisión lingüística.
- Entrenamiento externo real sigue pendiente del paquete DATA-148 revisado de Área 2.


## 2026-12-07 — validación profunda de coherencia global de referencias

- El integrador global ahora valida IDs canónicos y únicos en parejas de entidades, claims, documentos, ciclos y patrones recíprocos; también comprueba que las señales requeridas no estén vacías.
- Los contextos de cadenas indirectas validan finding/entity IDs, estado, claims enlazados y coherencia entre el estado sin claims y su lista vacía.
- Añadidas pruebas de regresión para IDs vacíos, duplicados, ciclos incompletos y estados de cadena contradictorios.
- La integración sigue tratando estas estructuras como señales pendientes; no las transforma en contradicciones ni confirma correferencias.
- Este cambio es de integridad de datos/procedencia, no una mejora de precisión lingüística medida. DATA-148 y el entrenamiento externo siguen pendientes de entrega/revisión de Área 2.


## Actualización de integración con corpus externo — 2026-12-08

- RUNTIME-30 completó en `main` la adquisición y validación de 141 fuentes y entrenó perfiles estadísticos, predictor neuronal de siguiente código y nueve capas especialistas en los 30 idiomas base (run [#47960493717](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47960493717)). El checkpoint se generó en almacenamiento temporal y fue eliminado al finalizar: todavía no hay un artefacto durable consumible por COMPRENSIÓN-30.
- COMPRENSIÓN-30 mantiene una separación estricta: el run [#47963465091](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47963465091) aprobó 2.985 pruebas y entrenó con weak labels, pero declara `externalExamples=0`. Sus métricas no se atribuyen a corpus externo.
- La ruta de entrenamiento externo real ya está implementada en `.github/workflows/comprension30-private-external-training.yml`: requiere el handoff privado DATA-30 revisado, manifiesto de secuencias con particiones por obra, revisiones de privacidad, runner privado y configuración explícita `COMPRENSION30_PRIVATE_TRAINING_ENABLED=true`. El adaptador rechaza fragmentos sin derechos, checksum, procedencia, idioma/variante exactos o revisión requerida.
- No se ejecuta ese workflow sin paquete DATA-30 revisado. La custodia de `2/` sigue pendiente; no se extraen ni alteran datos privados de esa área.
- Próximo paso bloqueante: recibir el handoff DATA-148/DATA-30 privado y comprobar que contiene obras separadas entre train/calibration/test, privacidad por obra, derechos por capa, checksums, idioma explícito y revisión regional cuando corresponda. Después activar el workflow privado y exigir ejemplos externos reales en train y test de al menos dos obras distintas.
- La cobertura declarada de 30 idiomas y 97 variantes en catálogos/pruebas no implica entrenamiento independiente de cada variante ni validación gold humana.


## 2026-12-13 — clipping de gradientes medio en reentrenamiento multitarea

- Se detectó el mismo defecto de escala que en el ajuste BPTT: cada cabeza acumulaba gradientes por tarea, aplicaba clipping a la suma y después dividía la actualización por el número de ejemplos.
- Se corrigió para calcular la norma del gradiente medio de cada tarea antes del clipping global de esa cabeza.
- Regresión: compara el reentrenamiento de las ocho cabezas con el lote original y una duplicación semánticamente idéntica, forzando clipping activo; exige parámetros idénticos dentro de tolerancia.
- Los duplicados usan fixtures sintéticos únicamente para probar el contrato del optimizador; no constituyen datos de entrenamiento ni evaluación narrativa.
- Se mantienen los gates de human-adjudicated para datos reales, partición train, separación de obras y recalibración independiente.
- No se ha ejecutado entrenamiento de producción ni se afirma mejora neuronal. CI del nuevo HEAD pendiente.
- Siguiente paso: verificar el CI de Área 3 y la integración transversal; después auditar la generación de gradientes retrieval→estado y su horizonte BPTT con secuencias reales admisibles.


## 2026-12-13 — ajuste de la regresión de clipping multitarea

- La primera ejecución de CI del cambio de clipping completó type-check, pero falló una aserción de la nueva prueba: el fixture balanceado no activó el clipping mínimo de 0,01. No se aceptó esa ejecución como validación.
- Se sustituyó por un fixture de software desbalanceado 15:1 por tarea y exponente de ponderación 2 para forzar gradientes medios suficientemente grandes; el lote duplicado conserva exactamente la distribución y la señal.
- La prueba exige ahora clipping activo en el lote base, igual número de actualizaciones recortadas y parámetros idénticos en las ocho cabezas.
- Esto sigue siendo una prueba matemática del optimizador con fixtures sintéticos, no entrenamiento ni evaluación narrativa.
- CI del nuevo HEAD pendiente.


## 2026-12-13 — ampliación explícita del horizonte BPTT retrieval→RNN

- Se añadió un override explícito `bpttTokens` a las actualizaciones de gradiente retrieval→RNN. El valor predeterminado conserva el horizonte del checkpoint; solo permite ampliarlo hasta 2.048 tokens.
- La secuencia completa sigue recorriendo una única cinta de activaciones y un backward completo. No se introdujo truncamiento por segmentos ni detach de estados.
- El horizonte efectivo se persiste en el artefacto, en el informe de entrenamiento y por tanto en la identidad `encoderModelVersion`, forzando recodificación de todos los vectores.
- Se mantienen el presupuesto total de operaciones, validación `split=train`, adjudicación humana, huella de secuencia y aislamiento por continuidad.
- Se añadió regresión software para rechazo sin override, rechazo por encima de 2.048 y aceptación/persistencia de un flujo de más de 64 tokens con horizonte explícito de 128. El fixture sintético no se usa como entrenamiento ni evaluación.
- No se ha ejecutado entrenamiento de producción ni se afirma mejora de comprensión. CI pendiente.
- Siguiente paso: validar el nuevo contrato en Área 3 y las integraciones; luego verificar si el adaptador retrieval puede formar secuencias largas completas sin fragmentación semántica ni contaminación entre obras.

- El orquestador de entrenamiento conjunto expone y transmite el override `bpttTokens`; la prueba de integración comprueba que el horizonte ampliado queda persistido en el encoder devuelto.

- La primera ejecución de Área 3 detectó que la regresión de horizonte había pasado por error los grupos de recuperación al constructor del encoder, en lugar de ejemplos multitarea con IDs/procedencia canónicos. La prueba falló antes de ejercitar BPTT; se corrigió el fixture para construir ejemplos válidos de las ocho tareas. CI del commit corregido pendiente.


## 2026-12-13 — integridad de fronteras en muestreo de secuencias

- El muestreador uniforme podía perder marcadores `<narrative-span-boundary>` al reducir obras serializadas; el recorte del contexto previo podía perder los marcadores de spans anteriores.
- Se cambió la asignación del presupuesto para reservar todas las fronteras antes de seleccionar contenido. El contenido actual se muestrea de forma uniforme; el contexto previo conserva el sufijo más reciente. Los límites imposibles fallan explícitamente.
- Añadidas pruebas de conservación de fronteras múltiples, rechazo de presupuesto insuficiente y preservación simultánea en contexto previo/actual.
- No se modificaron pesos, checkpoints ni datos. Las pruebas son fixtures sintéticos de contrato, no evidencia de comprensión.
- CI de esta rama pendiente. La mejora confirmada por ahora es de fidelidad de representación bajo muestreo, no de capacidad neuronal demostrada.


- Auditoría adicional: el helper de contexto combinaba el texto previo y el actual sin un marcador entre ambos. Se añadió la frontera al punto de unión cuando no estaba serializada, y se actualizaron las expectativas para verificar el flujo segmentado.


- Primera CI de la rama: typecheck aprobado; suite 3.119 tests, 3.111 PASS, 4 FAIL, 4 omitidas. Los cuatro fallos se aislaron a tres expectativas de contexto anteriores al marcador y una expectativa de capitalización incompatible con la normalización del tokenizador. Se actualizaron las pruebas para exigir frontera explícita y rechazo de ventana insuficiente; no se debilitó el código.


## 2026-12-13 — integridad del orden de spans de continuidad

- La ordenación basada en `sequenceOffset` caía al orden de entrada cuando algún span carecía de offset. Para múltiples spans de un mismo capítulo, ese orden no demuestra cronología.
- El motor ahora exige offsets para todos los spans de un capítulo si hay más de uno; rechaza mezclas de metadatos y conserva el caso de un span único sin offset.
- La misma regla se aplica a reconstrucción de contextos y entrenamiento recurrente.
- Pruebas sintéticas de contrato añadidas; no se usan para entrenamiento ni evaluación narrativa. CI pendiente; sin afirmación de mejora de comprensión.


- Primera CI del guard de offsets: typecheck aprobado; un test histórico de varios spans del mismo capítulo falló porque carecía de `sequenceOffset`. El rechazo era el comportamiento buscado. Se actualizaron los metadatos del fixture con offsets explícitos y la profundidad esperada; nueva CI pendiente.


- Validación final del guard de offsets en HEAD `40d3d693a6e240923e6173481841b5c6ac56fe07`: Área 3 3.121 pruebas (3.117 PASS, 0 FAIL, 4 omitidas), integración Área 2–3 SUCCESS e integración transversal SUCCESS. El gate de secuencia ambigua queda validado como software; la memoria longitudinal sigue sin evaluación humana admisible.


## 2026-12-13 — clipping BPTT normalizado por gradiente medio

- Auditoría del optimizador secuencial: la pérdida de cada ventana se promedia por `windowLabels`, pero el clipping se aplicaba a la norma del gradiente sumado antes de esa división. El umbral efectivo variaba con la cantidad de etiquetas, aun cuando el gradiente medio fuera idéntico.
- Se cambió la norma usada por el clipping a `sqrt(sum(g²)) / windowLabels`; la actualización conserva `learningRate / windowLabels`. El clipping global mantiene en un solo vector encoder recurrente, carry gate y las ocho cabezas.
- El checkpoint informa `gradientClippingNormalization: "mean-per-supervised-example-v1"`; las normas media/máxima ahora describen el gradiente medio previo al clipping.
- Nueva regresión: mismo span de origen con dos etiquetas por tarea frente a duplicación exacta de todas las etiquetas dentro del mismo span; con semilla/configuración iguales exige igualdad de parámetros en encoder y ocho cabezas a tolerancia 1e-12, además de clipping activo.
- Configuración de software: seed 20261213, tokenSize 24, hiddenSize 8, maxTokens 16, bpttTokens 64, epochs 3, learningRate 0.025, gradientClipNorm 0.01. Fixtures sintéticos solo para prueba del optimizador; no son datos narrativos de entrenamiento/calibración/test.
- No se usaron corpus externos ni los 29 archivos históricos en cuarentena. No se ejecutó entrenamiento ni se modificó checkpoint de producción.
- CI de Área 3 e integraciones transversales pendiente. No se afirma mejora de comprensión neuronal.
- Limitación: la invariancia probada es para duplicados idénticos agrupados en la misma ventana; no cubre otras unidades de ponderación o ventanas diferentes.
- Siguiente paso: validar CI y revisar la normalización del gradiente en la ruta retrieval→RNN para mantener semántica coherente por unidad supervisada; luego comparar con secuencias humanas/licenciadas admisibles.


- Primera CI de Área 3 del cambio de clipping: TypeScript aprobado; 3.117 pruebas PASS y una regresión nueva falló porque el fixture balanceado no activó el umbral 0,01. No se consideró validación satisfactoria.
- Ajuste del fixture de software: ahora usa distribución 15:1 por tarea y `classLossWeightExponent=2`, manteniendo cada ejemplo/duplicado en el mismo span fuente. Esto debe activar clipping sin alterar el hecho de que se compara exactamente el mismo gradiente medio. No cambia los datos ni los parámetros de entrenamiento de producción.
- Nueva ejecución CI pendiente; no se declara la propiedad demostrada hasta que pase la regresión y el workflow completo.


## 2026-12-13 — compuerta selectiva de retención condicionada por token y estado

- Problema arquitectónico: el encoder 0.15.0 tenía una tasa logística por dimensión oculta que dependía solo de un sesgo entrenable; la misma dimensión retenía igual proporción para cualquier token/contexto.
- Se implementó encoder 0.16.0 con (r_t = sigmoid(c + W_g x_t + U_g h_{t-1})), y (h_t = r_t \odot h_{t-1} + (1-r_t) \odot candidate_t). Las dos proyecciones se inicializan a cero para preservar el prior 0,9 al inicio y aprender selectividad mediante BPTT.
- La compuerta condicionada se conectó a entrenamiento de ocho cabezas, inferencia incremental, reconstrucción de estados para reentrenamiento y gradientes retrieval→RNN. BPTT deriva ambas proyecciones y propaga el gradiente recurrente de la compuerta al estado anterior.
- Ambas matrices forman parte de la identidad del encoder/memoria, la validación del checkpoint y la norma global de clipping. Los presupuestos de coste se ajustaron para contar las dos proyecciones.
- Checkpoints 0.15.0 incompatibles con 0.16.0; requieren reentrenamiento/reconstrucción y calibración. No hay migración silenciosa.
- Pruebas nuevas: dimensiones inválidas, aprendizaje de ambas proyecciones, invariancia de clipping al duplicar consultas incluyendo ambas matrices y comparación por diferencias finitas para los gradientes de entrada y recurrentes de la compuerta.
- Datos: solo fixtures sintéticos para pruebas matemáticas de software. No se usó corpus, DATA-77, cuarentena histórica, calibración/test narrativo ni datos privados. No se entrenó checkpoint de producto.
- CI pendiente. No se declara mejora de comprensión; la hipótesis de retención selectiva requiere comparación 0.15.0 vs 0.16.0 con secuencias admisibles y test por obra reservado.
- Siguiente paso: completar CI; después medir distribución de (r_t) por tarea, idioma/variante, token y distancia narrativa y comparar recuperación de hechos antiguos/continuidad sin regresiones en las otras seis áreas.

- Primera CI de la compuerta selectiva: TypeScript aprobado; 3.116 PASS y 3 FAIL por expectativas obsoletas de versión 0.15.0 y coste de inferencia anterior a la nueva proyección. La nueva prueba de diferencias finitas para las dos proyecciones pasó. Se corrigieron las expectativas; CI de la revisión actual sigue pendiente.
- Se corrigió también el informe tras el ajuste retrieval→RNN para recalcular las medias/rangos de sesgo y las normas L2 de ambas proyecciones; se añadió una aserción de consistencia del informe.
- Segunda CI de la compuerta selectiva: 3.118 PASS y 1 FAIL; el caso largo de estimación de coste superaba correctamente el presupuesto tras duplicar las proyecciones. Se redujo el fixture de 30.000 a 20.000 tokens para probar un caso largo admisible sin elevar el límite. Nueva CI pendiente.

- Validación final de la compuerta selectiva en HEAD previo al registro de cierre: Área 3 SUCCESS — 3.123 tests, 3.119 PASS, 0 FAIL, 4 omitidas; Área 2→3 SUCCESS — Área 2 1.489/1.489, Área 3 3.119/3.119, integración 19/19; transversal SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.119/3.119, integración compartida 34/34.
- La nueva prueba de diferencias finitas para W_g y U_g pasó en CI; también pasaron los controles de checkpoint, entrenamiento multitarea, inferencia y ajuste retrieval→RNN.
- No hay entrenamiento de comprensión con esta arquitectura todavía: el workflow DATA-77 está deshabilitado explícitamente por clasificar los escritos como sintéticos; el paquete narrativo admisible DATA-148 sigue pendiente en issue #405. No se usaron corpus ni los 29 archivos históricos en cuarentena y no se generó checkpoint.
- PR #784 permanece draft y apilada sobre #783/#781. No integrar aislada ni declarar mejora de comprensión hasta tener entrenamiento con datos narrativos admisibles y comparación independiente por obra.


## 2026-12-13 — presupuesto de operaciones completo para compuerta selectiva

- Auditoría posterior a encoder 0.16.0 encontró tres fórmulas de coste que aún contaban una sola pareja de proyecciones recurrentes: preflight de secuencias de memoria, reconstrucción de estados para reentrenar cabezas e inferencia incremental por capítulo.
- Se centralizó el coste por token en `recurrentGateAndCandidateOperations`, que cuenta las proyecciones de entrada y recurrentes tanto del candidato como de la compuerta. El helper se usa en preflight, entrenamiento BPTT, ajuste retrieval→RNN, reentrenamiento de cabezas e inferencia incremental.
- La regresión del preflight ahora exige el factor de coste completo y una prueba nueva comprueba que una secuencia larga se rechaza antes del forward tanto por el estimador como por `advanceMemory`.
- Solo fixtures sintéticos autorizados para pruebas de software; no corpus, no entrenamiento de producto, no checkpoint nuevo y no métrica de comprensión.
- La admisión CC0/PD y el handoff MCM siguen siendo privados/manuales; la restricción del ciclo en #413 continúa prevaleciendo. No se consumió texto fuente.
- CI pendiente. PR nueva apilada sobre #784; no integrar aislada de las bases.
- Validación final PR #785 en HEAD anterior al registro de cierre: Área 3 SUCCESS — 3.124 tests, 3.120 PASS, 0 FAIL, 4 omitidas; Área 2→3 SUCCESS — Área 2 1.489/1.489, Área 3 3.120/3.120, integración 19/19; transversal SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.120/3.120, contratos compartidos 34/34.

## 2026-12-13 — observabilidad de la tasa real de retención selectiva

- La compuerta 0.16.0 ya aprendía tasas condicionadas por token/estado, pero el informe solo mostraba el prior del sesgo y las normas de las proyecciones; eso no permitía detectar saturación o retención casi constante.
- La pasada final post-update sobre las obras train ahora agrega la tasa sigmoid real sin repetir el forward: distribución global, por tarea supervisada y por par exacto idioma/variante.
- Cada distribución informa tokenSteps, hiddenValues, media, mínimo, máximo e histograma de diez intervalos. No se guardan tokens, texto, IDs de obra ni citas.
- El alcance se marca explícitamente `train-only-post-update`; los spans multi-etiqueta se cuentan en cada tarea correspondiente, pero una sola vez en el total global. No se consulta calibration/test.
- El bloque es opcional para conservar carga de checkpoints 0.16.0 anteriores; cuando existe, el validador verifica el esquema, límites, conteos e histogramas. Pruebas positivas y de corrupción añadidas.
- Solo fixtures sintéticos para pruebas de software. Sin corpus, entrenamiento de producto ni checkpoint. CI pendiente; PR apilada sobre #785.
- Auditoría adicional de frescura: el ajuste retrieval→RNN cambia las matrices de compuerta; por ello ahora elimina los diagnósticos train-only asociados al encoder anterior. Se añadió una prueba para impedir que el checkpoint conserve histogramas obsoletos tras modificar pesos.
- Validación final PR #787: Área 3 SUCCESS — 3.125 tests, 3.121 PASS, 0 FAIL, 4 omitidas; Área 2→3 SUCCESS — Área 2 1.489/1.489, Área 3 3.121/3.121, integración 19/19; transversal SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.121/3.121, contratos compartidos 34/34.
- La prueba confirma que el total global de gate rates concilia con todos los token steps train; histogramas, tareas y locale exacto concilian; el validador rechaza histogramas alterados y retrieval→RNN invalida métricas obsoletas.


## 2026-12-14 — case-folding por locale en el RNN secuencial 0.16.1

- **Problema observado:** el tokenizador principal de la RNN secuencial 0.16.0 segmentaba con la variante exacta, pero normalizaba cada fragmento mediante `toLocaleLowerCase("und")`. La ruta recurrente podía perder distinciones ortográficas antes de construir embeddings, incluso cuando `Intl.Segmenter` recibía `tr-TR`.
- **Hipótesis:** canonicalizar el tag BCP-47 y aplicar el casing del locale real antes de segmentar preserva las formas léxicas que el encoder convierte en tokens y evita colisiones innecesarias en la representación Unicode hasheada.
- **Cambio funcional:** `tokenizeComplete` ahora usa `Intl.getCanonicalLocales`, `toLocaleLowerCase(canonicalLocale)` y caché de segmentadores por locale canonicalizado. Si el locale no es válido, conserva fallback `und`; si falla el segmentador nativo, aplica el fallback Unicode a la cadena ya plegada con el locale válido.
- **Alcance:** la misma ruta sirve al entrenamiento, muestreo de contexto previo, memoria recurrente incremental, BPTT e inferencia. No se cambian dimensiones, parámetros, pérdidas ni arquitectura matemática.
- **Compatibilidad:** versión del checkpoint incrementada de 0.16.0 a 0.16.1; los artefactos previos se rechazan para evitar reutilizar pesos aprendidos sobre otra normalización de entrada.
- **Pruebas añadidas:** `IĞDIR İZMİR` → `ığdır izmir` para `tr-TR` y tag equivalente `TR-tr`; se conserva prueba de fallback determinista con locale inválido y escrituras árabe/china.
- **Datos y experimento:** solo fixtures de software; no se usó corpus, no se entrenó checkpoint ni se ejecutó evaluación narrativa. La prueba demuestra normalización/tokenización correcta, no mejora de comprensión.
- **Estado de validación:** cambios publicados en rama experimental apilada sobre PR #795; CI aún no disponible para el nuevo HEAD. Mantener draft hasta que pasen type-check, suite Área 3 e integraciones aplicables.
- **Siguiente paso:** validar CI; luego, cuando exista evaluación independiente admisible para turco y otros locales con casing especial, comparar mismo checkpoint/datos/semilla antes y después, además de comprobar ausencia de regresiones en los 30 idiomas y 97 variantes.


### Incidencia de CI y corrección de expectativas de versión — 2026-12-14

- La primera ejecución del nuevo HEAD completó type-check correctamente, pero falló la suite en cuatro aserciones heredadas que fijaban literalmente `0.16.0` (tres pruebas del motor y una prueba de identidad encoder/memoria). Las cuatro fallas correspondían a la actualización intencional del contrato a `0.16.1`, no a errores de BPTT ni a la nueva tokenización.
- Se actualizaron las aserciones para importar y comparar contra `NARRATIVE_NEURAL_SEQUENCE_VERSION`, conservando las verificaciones de SHA-256 de 64 dígitos y de invalidación de identidad por cambio de pesos.
- La ejecución inicial reportó 3.154 pruebas: 3.146 aprobadas, 4 fallidas y 4 omitidas. El type-check fue SUCCESS. La repetición de la suite completa y las integraciones del HEAD corregido están pendientes; no declarar CI verde hasta observarlas.


### Validación de Área 3 — 2026-12-14

- Reejecución del código y pruebas corregidas: workflow Área 3 49210026312 (run 9374) terminó **SUCCESS**. Type-check: SUCCESS. Suite: **3.150 aprobadas, 0 fallidas, 4 omitidas** de 3.154.
- La suite confirma el contrato de versión 0.16.1, las pruebas BPTT/identidad de memoria existentes y las regresiones nuevas de casing turco, canonicalización de tag y fallback sin `Intl.Segmenter`.
- Se amplió además la cobertura unitaria a las reglas turcas compartidas con azerí (`az-Latn`); el nuevo commit debe completar su propia CI.
- Las integraciones Área 2→3 y transversal del mismo intento se cancelaron por concurrencia; no se cuentan como PASS. PR #816 sigue draft y no se integra hasta disponer de gates aplicables concluidos.
- No se entrenó checkpoint ni se ejecutó evaluación narrativa: la validación es de software/representación de entrada.


### Revalidación tras ampliar locales — 2026-12-14

- HEAD de pruebas c7d4ad1250f3e06e5eb7e738e85ad0daf633d760: workflow Área 3 49210192727 (run 9376) **SUCCESS**; type-check SUCCESS; suite **3.151 aprobadas, 0 fallidas, 4 omitidas** de 3.155.
- La prueba adicional de azerí `az-Latn` pasó junto con los casos turcos, fallback inválido y fallback sin `Intl.Segmenter`.
- Los workflows de integración 2→3 y transversal de este intento volvieron a quedar cancelados por concurrencia; no se registran como aprobados.
- El código y la suite de Área 3 están validados. PR #816 permanece draft/apilado; no se integra mientras los gates de integración aplicables no tengan resultado válido.


### Cobertura adicional de casing lituano — 2026-12-14

- Se añadió una regresión para la regla lituana de punto sobre i al minúsculizar una I mayúscula acentuada: `I\u0301` → `i\u0307\u0301` bajo `lt-LT`.
- Área 3 workflow 49210360022 (run 9384) **SUCCESS**: type-check SUCCESS; suite **3.152 aprobadas, 0 fallidas, 4 omitidas** de 3.156.
- Integraciones Área 2→3 (49210360092) y transversal (49210360019) están pendientes/en cola en la última consulta; no se declaran aprobadas hasta completarse.
