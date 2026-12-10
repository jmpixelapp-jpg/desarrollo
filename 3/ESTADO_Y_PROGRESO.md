## 2026-12-10 — conexión del feed anotado DATA-195 con entrenamiento neuronal

- Hallazgo: el pipeline de fragmentos externos anterior generaba las ocho etiquetas mediante reglas léxicas débiles. El texto externo era auténtico y con derechos revisados, pero las etiquetas no expresaban adjudicación narrativa independiente; por tanto, ese flujo no basta para demostrar comprensión.
- Se añade `3/scripts/narrative-neural-feed-adapter.mjs` para consumir directamente envelopes DATA-195 producidos por DATA-30: valida esquema, evidencia literal UTF-16, licencia/procedencia de anotación, rights manifest por capa, continuidad por obra y separación train/calibration/test.
- El adaptador solo acepta las ocho tareas y las clases binarias que entiende la RNN actual (`signal-present` / `signal-absent`); no convierte etiquetas arbitrarias ni automatizadas en source-annotation. Rechaza anotaciones `source-annotation` con referencia de revisor IA/automatizada y preserva la diferencia `source-annotation` vs `weak`.
- `3/scripts/train-narrative-neural-multitask.mjs` prioriza `COMPRENSION30_NEURAL_FEED_JSONL_PATH` (privado, fuera del repo) si se proporciona; el paquete anterior de fragmentos queda como fallback weak-label. El reporte ahora distingue el modo del feed y cuenta anotaciones source-annotation y weak por separado.
- El workflow privado `.github/workflows/comprension30-private-external-training.yml` acepta el secreto opcional `COMPRENSION30_AREA2_NEURAL_FEED_JSONL_PATH`; si existe, no regenera etiquetas desde texto y exige que al menos una anotación source-annotation llegue al entrenamiento. Si no existe, conserva el camino previo de fragmentos rights-reviewed y etiquetas débiles.
- Se agregan siete pruebas del adaptador para evidencia exacta, source-annotation, weak, rechazo de anotación IA presentada como fuente, fuga por obra, clases admitidas y JSONL.
- Este cambio no modifica Área 2 ni sus contratos. La alimentación real source-annotation depende de que DATA-30 publique el paquete DATA-195 privado y configure el secreto/ruta en el runner protegido.
- CI Área 3 del HEAD `b5cf6663adf035efdecc2860ef0c026e28410425`: type-check/build y **3.070/3.070 pruebas aprobadas**. Entrenamiento DATA-77 baseline #48465073735 completado con éxito: 1.940 documentos, 3.686 train, 1.496 calibración, 10.368 test y 0 ejemplos externos. Las métricas siguen siendo weak-label y no validan el feed DATA-195; el flujo privado source-annotation no se ha ejecutado desde esta sesión. La integración Área 2→3 y la matriz transversal continúan en curso al registrar esta nota.
- La ejecución privada externa sigue siendo manual (`workflow_dispatch`) y requiere `run_external_training=true`, variable `COMPRENSION30_PRIVATE_TRAINING_ENABLED=true`, runner `comprension30-private`, almacenamiento privado y manifiestos DATA-30 válidos. No se afirma que se haya ejecutado desde esta sesión.
- No se declara mejora de recall ni comprensión hasta que el feed anotado se entrene, se evalúe sobre obras externas no vistas y se obtenga evaluación gold humana independiente por idioma/variante.

## 2026-12-10 — entrenamiento DATA-77 reproducible de la arquitectura v0.8.0

- CI Área 3 #48464178233: type-check/build y 3.063/3.063 pruebas aprobadas.
- Entrenamiento real v0.8.0 #48464178109: completó entrenamiento/calibración/evaluación de ocho cabezas; 1.940 documentos, 3.686 ejemplos train, 1.496 calibration, 10.368 test; 0 corpus externos; 457 hashes de obra en entrenamiento; 30/30 idiomas y 97/97 tags presentes en los datos de train. El reporte agregado se publicó; checkpoint privado y reporte detallado se eliminaron.
- Minería v2 activa: 3.686 ejemplos reponderados; peso mínimo 0,875, máximo 1,25, media 0,998; el muestreo conserva contexto previo y el 99,52% de tokens contabilizados. Estado recurrente residual 20%.
- Resultados test v0.8.0 (etiquetas débiles; precisión/recall positivos): character 66,7%/10,5%; memory 6,3%/45,2%; event 11,6%/47,0%; dialogue 14,2%/44,6%; reference 42,2%/43,9%; temporal 14,4%/40,4%; causal 10,1%/6,7%; coherence 10,6%/22,7%.
- Frente a la ejecución intermedia v0.6.0, la normalización por clase redujo el recall de memoria de 74,0% a 45,2% y su precisión de 7,4% a 6,3%; coherencia recuperó recall de 0% a 22,7%, pero precisión 10,6%; referencia mejoró precisión de 40,2% a 42,2%; temporalidad y causalidad siguen débiles. No hay mejora global demostrada. Esto confirma que el cuello de botella principal es la calidad/representatividad de las etiquetas débiles y la ausencia de positivos fiables, no el umbral solamente.
- Aunque el split DATA-77 declara cobertura 30 idiomas/97 variantes, es cobertura de datos, no validación independiente de competencia narrativa por variante. El test sigue usando weak labels, no gold humano.
- La nueva RNN v0.8.0 todavía no ha sido entrenada con corpus externos. La última ejecución Wikisource de 3.664 ejemplos train-only pertenece a una arquitectura anterior. El workflow privado manual es necesario para repetir el paquete rights-reviewed de DATA-30 con esta versión.

## 2026-12-10 — resultados reproducibles de la RNN con minería inicial (v0.6.0)

- CI Área 3 #48463612129: type-check/build y 3.063/3.063 pruebas aprobadas; la prueba de memoria entre capítulos pasó tras añadir el residual del estado.
- Entrenamiento DATA-77 #48463612112 completado: 1.940 documentos, 3.686 ejemplos train (3.656 originales + 30 ventanas train-only), 1.496 calibración, 10.368 evaluación; 0 ejemplos externos; goldEvaluation=false. Checkpoint y reporte detallado se eliminaron al terminar; solo se publicó un reporte agregado.
- Comparación de test weak-label frente a la ejecución previa v0.5/v3: character recall 8,8→10,5% (precisión 62,5→66,7%); memory 0→74,0% (precisión 0→7,4%); event 41,8→41,8% (precisión 11,6→14,0%); dialogue 45,2→44,0% (precisión 13,0→14,4%); reference 60,7→43,7% (precisión 45,2→40,2%); temporal 56,8→51,2% (precisión 16,2→15,3%); causal 6,7→6,7% (precisión 9,5→11,9%); coherence 41,8→0% (precisión 13,4→0%).
- Conclusión: la minería inicial elevó el recall de memoria pero a costa de una explosión de falsos positivos; además, referencia, temporalidad y coherencia empeoraron. **No es una mejora global y no se acepta como resultado final.**
- Corrección en progreso: normalizar dificultad por tarea Y clase, no solo por tarea, para que el peso de ejemplos difíciles no vuelva a distorsionar la proporción positivo/negativo encima de los pesos de clase. Estrategia `bounded-per-task-class-loss-ema-v2`; todos los ejemplos permanecen en todas las épocas.
- Nueva versión prevista 0.8.0 / arquitectura v6. El entrenamiento DATA-77 debe repetirse con esta corrección; todavía no hay métricas para v0.8.0.
- Las métricas son concordancia con etiquetas débiles lexicales/estructurales, no comprensión gold. DATA-77 ofrece cobertura declarada de 30 idiomas y 97 tags en los splits, pero la cobertura de idioma/variante no demuestra generalización narrativa independiente.
- La ejecución externa anterior #48072353859 (3.664 ejemplos train-only, 27 obras/idiomas declarados) usó la arquitectura anterior y no puede atribuirse a v0.8.0. El workflow privado manual y el runner protegido son necesarios para repetir el entrenamiento externo con el nuevo código.

## 2026-12-10 — minería de ejemplos difíciles y retención de memoria recurrente

- Se añadió aprendizaje adaptativo de ejemplos difíciles al entrenamiento de las ocho cabezas. Cada ejemplo sigue presente en cada época; la pérdida cruzada individual no ponderada alimenta una EMA por ejemplo, normalizada por tarea, con factor limitado a [0,75; 1,5]. Esto limita la amplificación de ruido en las etiquetas débiles.
- El reporte de entrenamiento incorpora estrategia, número de ejemplos reponderados, peso mínimo, máximo y medio. Se agregó prueba específica de límites y activación.
- La evaluación de regresión detectó que el estado recurrente anterior podía converger al mismo atractor tras procesar el siguiente fragmento, haciendo que el test de continuidad de capítulos fallara. Se añadió una conexión residual acotada del 20% del estado previo al cierre de cada fragmento durante la inferencia, para evitar borrar completamente la información anterior.
- Arquitectura/checkpoint versionados provisionalmente a 0.8.0 / `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v6-class-balanced-hard-example-memory-carry`.
- Los cambios están en PR #670. Type-check aprobó en la ejecución anterior, pero el primer CI completo falló en la regresión de memoria entre capítulos; la corrección de estado residual está en una ejecución posterior y debe validarse antes de darla por aprobada.
- La suite de integración Área 2→3 también mostró fallos independientes en dos pruebas generativas de DATA-30 (Área 2). No se modifica Área 2 desde esta rama; la compilación de ambas áreas y las pruebas de integración reales Área 2→3 sí completaron.
- El entrenamiento externo Wikisource anterior (run #48072353859) preparó 3.664 ejemplos train-only y entrenó la RNN anterior con éxito; falló únicamente el entrenamiento generativo de caracteres. Ese checkpoint no valida la nueva v0.7.0.
- La repetición externa v0.7.0 depende del workflow privado manual `.github/workflows/comprension30-private-external-training.yml`, del runner `comprension30-private` y de los archivos privados DATA-30/manifest configurados en secretos. No se publican ni se accede a corpus en cuarentena. La integración de corpus se mantiene condicionada a las evidencias por obra y capa.
- No se declara mejora de recall ni comprensión hasta que el nuevo entrenamiento externo, evaluación independiente y desglose 30 idiomas/97 variantes estén completados.

## 2026-12-09 — contexto longitudinal preservado y nueva ejecución reproducible de la RNN

- Auditoría del entrenamiento detectó que `sampleNarrativeContextTokens` descartaba por completo `priorContext` si el fragmento actual alcanzaba el máximo de tokens. Esto anulaba el contexto entre capítulos/escenas en los ejemplos largos.
- Corrección en `narrative-neural-sequence-engine.ts`: cuando el pasaje actual excede la ventana, reserva hasta el 25% para los tokens previos más recientes y usa el resto para muestreo ordenado del pasaje actual. Si el pasaje cabe, se conserva íntegro y el contexto previo solo ocupa el espacio sobrante. Las ventanas pequeñas no producen presupuestos inválidos.
- Se versionó el checkpoint a RNN 0.6.0 / arquitectura v3 para no reutilizar silenciosamente pesos entrenados con el muestreo anterior.
- PR #670: https://github.com/jmpixelapp-jpg/desarrollo/pull/670. Commit de código y pruebas: `3a3e01d30aceefd186ea87b8c8f478d2c91ba567`.
- CI Área 3 #48462842728: type-check, build y **3.062/3.062 pruebas aprobadas**.
- Entrenamiento real de regresión #48462842661: completó build, suite, entrenamiento de las ocho cabezas, calibración, evaluación, verificación de procedencia, publicación del reporte agregado y limpieza del checkpoint privado. Usó 1.940 escritos DATA-77, 3.686 ejemplos train (3.656 originales + 30 ventanas train-only), 1.496 calibración y 10.368 evaluación. El run declara explícitamente `externalExamples=0`; no se atribuyen estos resultados a corpus externos.
- Resultados de test contra etiquetas débiles (recall/precisión positiva): character 8,8%/62,5%; memory 0%/0%; event 41,8%/11,6%; dialogue 45,2%/13,0%; reference 60,7%/45,2%; temporal 56,8%/16,2%; causal 6,7%/9,5%; coherence 41,8%/13,4%.
- Soporte positivo original de entrenamiento por tarea: character 49, memory 10, event 34, dialogue 174, reference 134, temporal 62, causal 6 y coherence 31. Las ventanas añadieron positivos solo a event, dialogue, reference, temporal y coherence. Memoria y causalidad continúan severamente subrepresentadas.
- La ejecución externa anterior #48072353859 sí registró 3.664 ejemplos Wikisource train-only, 29 páginas, 27 obras y 27 idiomas; esa ejecución usó la versión previa del modelo y no tuvo ejemplos externos en calibración/test. **La nueva v0.6.0 aún no se ha reentrenado con ese paquete externo.**
- DATA-77 no aporta continuidad explícita entre capítulos; la ruta Wikisource usa un manifiesto secuencial con continuidad por obra. Por ello, la corrección del contexto queda cubierta por regresiones unitarias, pero su efecto en recall de memoria/coherencia de historias completas todavía debe medirse en una nueva ejecución externa y en evaluación independiente. Ninguna métrica weak-label demuestra comprensión ni habilita producción.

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


## 2026-12-10 — balanceo de gradiente por idioma y variante (v0.9.0)

- Diagnóstico: la RNN v0.8.0 ya ponderaba tarea, clase y dificultad, pero no corregía la dominación por pares idioma/variante de alta frecuencia dentro de la misma tarea/clase.
- Implementación en `src/narrative-neural-sequence-engine.ts`: ponderación de raíz inversa por grupo tarea/clase/idioma/variante, normalización a media ponderada 1 y límite 8:1; el peso entra directamente en el gradiente. Se versiona como v0.9.0 / arquitectura v7.
- El checkpoint informa pesos y diagnóstico de balanceo. No se generan ejemplos para pares ausentes ni se atribuye cobertura por mera presencia de etiquetas.
- Se añade prueba determinista de desbalance 8:1 español/inglés para las ocho tareas y ambas clases.
- Evidencia de la prueba: fixture sintético propio; no equivale a gold, no demuestra recall ni comprensión. Entrenamiento privado DATA-195 y comparación v0.8.0/v0.9.0 aún pendientes.
- Cambios exclusivamente dentro de `3/`. Typecheck/build/suite completa pendientes de CI.
- Diseño detallado: `docs/MEJORA_BALANCEO_IDIOMA_VARIANTE_2026-12-10.md`.


### Validación CI de la candidata v0.9.0 — 2026-12-10

- Área 3 CI #48502306146: typecheck/build y **3.071/3.071 pruebas aprobadas**.
- Área 2→3 #48502306099: suite Área 3 **3.071/3.071** e integración **19/19** aprobadas. El workflow global queda en failure por una única prueba de Área 2: `2/tests/neural-subword-language-model.test.mjs`, aserción `generated.length > "The author".length` (test 764).
- Integración transversal #48502306101: suite Área 3 **3.071/3.071** e integración **34/34** aprobadas; workflow global también queda en failure por la misma prueba de Área 2. No se modificó Área 2.
- Entrenamiento DATA-195 privado y comparación de métricas v0.8.0/v0.9.0 no ejecutados; no se declara mejora de modelo.


## 2026-12-10 — ampliación de supervisión débil y entrenamiento externo

- Se amplió `narrative-neural-corpus-supervision.ts` para detectar señales de memoria y causalidad en neerlandés, polaco, sueco, rumano, danés, noruego y urdu; se añadieron pruebas directas para los siete idiomas.
- CI de Área 3: **3.071/3.071 pruebas aprobadas**, 0 fallos, 0 omitidas.
- Entrenamiento DATA-77 v0.8.0 completado con 3.686 ejemplos train, 1.496 calibration y 10.368 test; el artefacto de informe confirma 30 idiomas/97 tags presentes, pero recall positivo sigue bajo y es supervisión débil.
- Informe externo de referencia v0.8.0: 2.465 ejemplos externos, 33 obras, train-only; recall memoria 0%, causalidad 3,81%, coherencia 0%. No es gold.
- La adquisición autorizada de Tatoeba CC0 y Wikisource con revisión por obra ya superó las puertas de derechos, secuenciación, privacidad y preparación del paquete; la ejecución de entrenamiento RNN externo continúa en Actions.
- La candidata v0.9.0 de balanceo por tarea/clase/idioma/variante se integra ahora en esta rama para que la próxima ejecución mida su efecto con los mismos controles de partición.
- No se declara mejora de comprensión ni elegibilidad de producción. Los corpus externos y etiquetas débiles se mantienen diferenciados de gold humano.


## 2026-12-10 — resultado v0.9.0 y pipeline v0.9.1

- Entrenamiento externo real v0.9.0 completado y validado: 2.536 ejemplos externos, 33 obras, todos train-only; 6.222 ejemplos train combinados, 1.496 calibration y 10.368 test. Seed 3012026, maxTokens 94, 2 épocas.
- Frente a v0.8.0 con el mismo paquete y particiones: recall positivo macro 19,04%→29,30%; precisión positiva macro 11,54%→24,74%; F1 macro 47,44%→49,72%; balanced accuracy macro 47,91%→51,30%. Todas las cifras son weak-label, no gold.
- Recall aún bajo en character 10,53%, causal 6,50%, coherence 12,06%; no se declara comprensión completa.
- Externos: 30 idiomas base, 30/97 variantes exactas (30,93%); DATA-77 contribuye a la cobertura combinada 30/97.
- Corrección siguiente: v0.9.1 añade ventanas locales a positivos externos solo si su paquete trae derechos de entrenamiento verificados, checksum, anotación weak y continuidad por obra/offset. Calibration/test y source-annotation no se modifican. Se añade auditoría de pesos de tarea/idioma/variante al informe.


## 2026-12-10 — corrección v0.9.2

La ejecución v0.9.1 falló correctamente al detectar que una ventana derivada podía compartir el offset inicial del párrafo original con texto distinto. Se implementó un índice de offsets por obra/capítulo y se omiten ventanas que colisionan con otra evidencia textual. Se añadió prueba del caso de offset cero. No se promueve el checkpoint fallido; se reejecutará el entrenamiento con v0.9.2.


## 2026-12-10 — v0.9.2 medido; v0.9.3 selectivo

v0.9.2 entrenó con 2.536 ejemplos externos y añadió 234 ventanas externas más 30 originales. Recall positivo macro subió 29,30%→43,83%, pero precisión macro cayó 24,74%→19,22%, F1 macro 49,72%→46,28%; el contexto bajó de 94 a 90 tokens. Se mantiene v0.9.0 como mejor F1 general y v0.9.2 como candidato recall. v0.9.3 limita ventanas externas a character/memory/event/causal/coherence para proteger dialogue/reference/temporal y recuperar contexto.


## 2026-12-10 — v0.9.3 completado

- Entrenamiento externo v0.9.3 completado con 2.536 ejemplos externos/33 obras train-only; 6.336 train combinados, 1.496 calibration, 10.368 test; seed 3012026, 92 tokens, 2 épocas.
- 144 ventanas locales: 30 project-original + 114 external, solo en character/memory/event/causal/coherence para preservar diálogo/referencia/temporalidad.
- Métricas macro v0.9.3: recall 44,53%, precisión 22,99%, F1 47,40%, balanced accuracy 54,25%. Domina v0.9.2; frente a v0.9.0 gana recall y balanced accuracy, pero v0.9.0 mantiene el F1 macro más alto.
- Se conservan v0.9.0 y v0.9.3 como candidatos con objetivos distintos; ninguno se promueve a producción ni se declara comprensión humana.
- Cobertura externa exacta 30/97 (30,93%); DATA-77 contribuye a la cobertura combinada 30/97.
- CI Área 3 3.074/3.074; integración Área 2→3 1.442/1.442 + 3.074/3.074 + 19/19; integración transversal 34/34, todo aprobado.


## 2026-12-10 — puente de memoria neuronal persistente por personaje (PR #673)

- Se integra en la rama apilada sobre PR #670 `narrative-neural-character-memory-bridge.ts`: estado recurrente aislado por personaje canónico y locale, tracks explícitos de conocimiento/memoria, evidencia vinculada a snapshot/revisión/offset y orden documental monotónico.
- Solo actualiza memoria con entradas `supported` y `ordered`; los casos ambiguos o con empates cronológicos quedan en cuarentena. La persistencia usa SHA-256, fingerprints idempotentes y control CAS de generación; no almacena texto fuente ni extractos.
- El módulo se exporta desde `src/index.ts`. Se añaden cinco pruebas de contrato para memoria entre documentos, persistencia/checksum/idempotencia/CAS, rechazo de evidencia/locale/orden incompatibles y estabilidad de fingerprints cuando cambia el estado agregado del track.
- PR #673: https://github.com/jmpixelapp-jpg/desarrollo/pull/673. Una regresión adicional detectó y corrigió que el fingerprint de una entrada dependía del estado agregado mutable del track; ahora depende solo de la evidencia y metadatos estables de esa entrada. CI del nuevo HEAD pendiente; hasta su ejecución no se declara validación de integración ni mejora de métricas narrativas.
- Límite explícito: la identidad, continuidad, orden editorial y anotaciones de conocimiento/memoria siguen siendo datos estructurados de entrada; el puente no infiere personajes ni coreferencia a partir del texto.


## 2026-12-10 — validación y entrenamiento reproducible del HEAD con memoria por personaje

- HEAD evaluado: `c2b0613b03129c838837e197f82f49cbf7c80d22`.
- CI Área 3 #48512650265 (run 8173): type-check, build y **3.079/3.079 pruebas aprobadas**, 0 fallos. Incluye la nueva regresión de estabilidad del fingerprint.
- Integración DATA-30/COMPRENSIÓN-30 #48512650324 (run 13005): **1.442/1.442** pruebas de Área 2, **3.079/3.079** de Área 3 y **19/19** pruebas reales de integración, todas aprobadas.
- Entrenamiento DATA-77 #48512650332 (run 1783): **1.940 documentos**, **3.686 train** (3.656 ejemplos originales + 30 ventanas de evidencia), **1.496 calibration**, **10.368 test**, **0 ejemplos externos** en esta ejecución; seed 3012026, 2 épocas y contexto de 96 tokens. El modelo consumió los 3.686 ejemplos de entrenamiento.
- La evaluación DATA-77 declara 30/30 idiomas y 97/97 tags presentes en los splits originales. Esto es cobertura de ejemplos del proyecto, no validación independiente de competencia en las 97 variantes.
- Test por tarea con etiquetas débiles (precisión/recall de la clase positiva): character 66,7%/10,5%; memory 14,1%/43,3%; event 14,0%/27,6%; dialogue 12,9%/32,5%; reference 42,0%/37,3%; temporal 14,1%/36,2%; causal 11,2%/49,6%; coherence 20,2%/32,6%. Media macro: precisión 24,38%, recall 33,70%; exactitud agregada 69,64%.
- Diagnóstico: causalidad y memoria recuperan más positivos que character/event/dialogue, pero la precisión de varias cabezas continúa baja. La exactitud agregada está dominada por la clase negativa y no debe presentarse como comprensión. `goldEvaluation=false`, `productionEligible=false`; los resultados son concordancia con weak labels, no gold humano.
- Los resultados del entrenamiento externo v0.9.3 rights-reviewed descritos en el PR #670 son una ejecución distinta y se mantienen separados de esta línea base DATA-77 sin ejemplos externos.
- CI transversal 1→2→3 #48512650304 seguía ejecutándose al registrar esta nota; no se considera aprobado hasta que finalice.


## 2026-12-10 — memoria neuronal conectada a la integración de evolución de personajes

- `integrateNarrativeCharacterEvolution` ahora admite el bloque opcional `neuralCharacterMemory`: modelo, snapshots exactos, locale por documento, snapshot previo y generación esperada. Cuando se proporciona, ejecuta `advanceNarrativeNeuralCharacterMemory` y devuelve el estado persistente y sus diagnósticos junto a continuidad, cronología y evolución. Exige `knowledgeEvolution` explícito y comprueba la pertenencia al mismo proyecto.
- Se agregan dos regresiones de integración: ejecución real del puente desde la integración narrativa y rechazo cuando falta el informe explícito de conocimiento/memoria.
- HEAD: `95d827e294bb5620c41b5d8a65e98729a5960802`.
- CI Área 3 #48513552522 (run 8175): **3.081/3.081 pruebas**, 0 fallos; type-check/build aprobados.
- Integración Área 2→3 #48513552692 (run 13007): **1.442/1.442** Área 2, **3.081/3.081** Área 3 y **19/19** integración, sin fallos.
- Integración transversal 1→2→3 #48513552824 (run 18142): **2.445/2.445** Área 1, **1.442/1.442** Área 2, **3.081/3.081** Área 3 y **34/34** contratos cruzados, sin fallos.
- Entrenamiento DATA-77 #48513552443 (run 1785): completado correctamente. Esta ejecución usa 0 ejemplos externos; se conserva separada del entrenamiento externo rights-reviewed v0.9.3 registrado en PR #670. Métricas de DATA-77 continúan siendo weak-label, no gold humano; `goldEvaluation=false` y `productionEligible=false`.
- El workflow de nueva adquisición/entrenamiento Wikisource #48513544345 permanecía pendiente sin jobs iniciados al cierre de esta actualización; no se cuenta como entrenamiento ejecutado.


## 2026-12-10 — corrección de prior por locale, minería online y contexto narrativo de largo alcance

- Se detectó que el entrenamiento ponderaba cada clase por idioma/variante, pero la inferencia y la calibración solo deshacían el peso de clase. Ahora `correctClassWeightedProbabilities` revierte ambos factores cuando conoce el par exacto idioma/variante; se añadieron regresiones para el prior locale. Esto evita que el balanceo de locales se interprete como evidencia semántica.
- Se sustituyó la reponderación EMA de dificultad por una opción de minería online controlable: cada actualización usa `1 + strength × (1 − confianza objetivo corregida por prior)`, strength 0–4; no duplica ejemplos ni toca calibration/test. El entrenamiento compara strength 0 frente a 0,25 con igual presupuesto y selección solo por calibration. En DATA-77 #48515834700 se seleccionó strength=0; por tanto, esta ejecución no acredita que la minería mejore la calidad y el siguiente paso es analizar la candidata 0,25 antes de fijar fuerza positiva.
- Se endureció la continuidad: varios spans distintos de un mismo capítulo requieren offsets de origen completos; entradas con orden ausente/mixto se rechazan para impedir que el orden accidental del JSONL cree fuga temporal. Se añadieron pruebas para offsets ausentes y mixtos.
- Se amplió el muestreo del contexto de entrenamiento: al comprimir historial previo largo, conserva muestras ordenadas del inicio, zona media y final, además del fragmento actual, en vez de quedarse solo con el final del historial. La última modificación y su nueva prueba se añadieron después del último workflow verde; **CI de ese HEAD exacto aún pendiente**.
- HEAD de la rama al registrar esta nota: `6ad3dbbc8e670547b44a152ea5583e8d1230cfa0`.
- Validación CI del HEAD anterior `740d22e6443a940a941a14dfa9248434db78a044`: Área 3 **3.083/3.083**; Área 2→3 **1.442/1.442** Área 2, **3.083/3.083** Área 3 y **19/19** integración; transversal 1→2→3 **2.445/2.445** Área 1, **1.442/1.442** Área 2, **3.083/3.083** Área 3 y **34/34** integración. Todo ese HEAD pasó sin fallos.
- Entrenamiento DATA-77 del mismo HEAD: 1.940 documentos; 3.656 ejemplos train originales + 30 ventanas = 3.686 consumidos; 1.496 calibration; 10.368 test; 0 externos en esa ejecución; seed 3012026, dos épocas, contexto 96. Modelo seleccionado con `hardExampleMiningStrength=0`.
- Métricas de test weak-label de ese run: macro recall positivo 54,58%, macro precisión positiva 12,57%, macro-F1 positivo 17,60%, macro-F2 positivo 26,92%, exactitud agregada 46,48%. Por tarea, recall/precisión positiva: character 94,7/5,1%; memory 38,1/17,9%; event 74,6/8,7%; dialogue 92,2/13,6%; reference 38,3/22,0%; temporal 90,1/16,9%; causal 0/0%; coherence 8,5/16,4%. El aumento de recall viene acompañado de fuerte caída de precisión y de cabezas sin recuperación; **no se declara mejora global**.
- La evaluación es contra etiquetas débiles DATA-77, no gold humano. El run no consumió corpus externo narrativo. Entrenamiento externo CC0/PD ya ejecutado en DATA-30/Área 2 para el modelo autoregresivo de caracteres: 95 documentos de clásicos CC0 en 27 idiomas/35 tags y 90 documentos RoDraCor CC0 en rumano; 642 documentos totales incluyendo 457 originales del proyecto; 5.000 muestras retenidas, perplexity 52,71 y exactitud de siguiente carácter 19,58%. Es un LM autoregresivo experimental, no evidencia de comprensión semántica. La RNN narrativa necesita el paquete privado DATA-30/DATA-195 para entrenamiento externo semántico real.
