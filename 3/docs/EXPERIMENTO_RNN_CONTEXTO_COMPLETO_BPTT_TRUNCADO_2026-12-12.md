# COMPRENSIÓN-30 — entrenamiento con contexto narrativo completo y BPTT truncado

**Fecha:** 2026-12-12  
**Estado:** candidata en PR #745 (borrador); CI de Área 3 aprobado en HEAD `a2348dd9` (TypeScript/build y 3.073/3.073 pruebas); guard DATA-30 aprobado; integraciones cruzadas del HEAD documental inmediatamente anterior completadas; la nueva integración del HEAD actual aún en ejecución; entrenamiento comparativo no ejecutado.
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

- El script legado `scripts/train-narrative-neural-multitask.mjs` consumía DATA-77 como corpus base para train/calibration/test, incluso cuando añadía un paquete externo train-only.
- El proyecto ha registrado que DATA-77 es material asistido por IA y no elegible para entrenamiento/evaluación operativa. El script ahora aborta explícitamente antes de enumerar o leer cualquier shard de DATA-77.
- Se añadió una prueba que comprueba que el bloqueo precede a la lectura del directorio del corpus.
- El workflow baseline #48956052201 ejecutó TypeScript/build y 3.067 pruebas; el paso de entrenamiento falló en el guard explícito antes de leer DATA-77. El run antiguo #48955711116 quedó cancelado en cola sin jobs. El run externo antiguo #48955711106 falló en compilación; sus pasos de gate/adquisición/entrenamiento quedaron omitidos.
- El run externo #48956052376 pasó build y gate de derechos; el pin de Tatoeba falló por verificación de snapshot y la adquisición Wikisource seguía en curso al registrar este estado. El paso del modelo autoregresivo depende del éxito de Tatoeba; el paso RNN, si se alcanza tras preparar el paquete train-only, invoca el entrenador bloqueado antes de cualquier lectura de DATA-77. La limpieza privada está configurada con `always()`.
- No se observó lectura, entrenamiento, calibración ni evaluación de DATA-77 en estas ejecuciones. El conector no ofrece una acción de cancelación de Actions; no se afirma haber cancelado manualmente ningún run.

## Evidencia y decisión

- **Problema:** discrepancia entre el muestreo de entrenamiento y el flujo completo de inferencia; marcadores lingüísticos repetidos; estado recurrente sin identidad de obra; ensamblado de spans sin validar orden/procedencia completa.
- **Hipótesis:** alinear el flujo de tokens, preservar el prefijo recurrente e impedir mezcla de obras/spans ambiguos reduce errores de continuidad; un evaluador gold con cobertura explícita permitirá comprobar después si la muestra humana contiene capítulos suficientes.
- **Cambio:** implementado en el motor, adaptador documental, evaluador gold y pruebas. No se modifican corpus, particiones ni etiquetas operativas.
- **Datos:** no se incorporó ningún corpus. DATA-77 permanece fuera de entrenamiento/calibración/evaluación. El inventario de prompts e intake no contiene respuestas humanas admitidas; no existe gold humano acreditado.
- **Pruebas:** Área 3 #48960990732 SUCCESS en HEAD `a2348dd9`: TypeScript/build y 3.073/3.073 pruebas. Incluye continuidad gold, huecos grandes con presupuesto global y rechazo de spans idénticos sin offsets. Gate DATA-30 #48960990720 SUCCESS sin abrir corpus.
- **Baseline:** #48960990749 pasó 3.073/3.073 pruebas; el paso de entrenamiento se detuvo por el guard antes de leer DATA-77; limpieza privada SUCCESS, sin checkpoint.
- **Integración:** Área 2–3 y contrato transversal del HEAD actual están en cola/en ejecución. Los HEAD anteriores ya habían pasado ambas integraciones; no se atribuye ese resultado al nuevo HEAD hasta que termine su tanda.
- **Workflow externo:** #48960990844: build y gate por obra PASS; Tatoeba snapshot FAIL; Wikisource sigue en staging privado. Verificación/manifest/package aún pendientes; pasos de entrenamiento autoregresivo/RNN siguen diferidos y limpieza siempre habilitada.
- **Ejecución heredada:** el smoke antiguo #48957820981 se canceló durante el paso de entrenamiento; cleanup privado PASS, sin artefacto publicado. No se puede descartar actividad/cálculo parcial previo a la cancelación; no reutilizar como evidencia.
- **Entrenamiento candidato:** no ejecutado; no hay checkpoint RNN v0.6.0.
- **Métricas anteriores/posteriores:** no disponibles; no existe test/calibration independiente admisible ni gold humano. No se afirma mejora neuronal.
- **Limitaciones de continuidad:** los índices reportados son los suministrados, no certifican que todos los capítulos reales existan en el paquete. Los offsets ordenan spans; no prueban por sí mismos que la fuente sea cronológicamente completa.
- **Decisión:** conservar como candidato experimental por las correcciones funcionales y CI; no promover ni declarar mejora hasta comparar v0.5.x/v0.6.0 en datos autorizados y particiones independientes por obra.

## Siguiente paso obligatorio

Ejecutar type-check, build y toda la suite de Área 3. Después, cuando exista un paquete de narraciones auténticas con derechos revisados y particiones train/calibration/test separadas por obra, comparar la versión previa y `0.6.0` con idénticas semillas, particiones, presupuesto, umbrales y condiciones. Informar por tarea, idioma y variante P/R/F1/F2, FP/FN, soporte y calibración. Rechazar la hipótesis si aumenta el coste sin mejorar las tareas de## Siguiente paso obligatorio

Obtener un paquete de narraciones auténticas con derechos revisados y train/calibration/test disjuntos por obra. El paquete Wikisource actual es train-only; no se puede usar DATA-77 para completar calibration/test. Cuando exista el paquete completo, comparar v0.5.x y v0.6.0 con idénticas semillas, particiones, presupuesto, umbrales y condiciones. Informar las ocho tareas por idioma/variante, soporte, precisión, recall, F1/F2, FP/FN y calibración. Revisar además `continuityCoverage` gold para comprobar profundidad/cobertura real de capítulos. Rechazar la hipótesis si aumenta el coste sin mejorar continuidad o introduce regresiones.
