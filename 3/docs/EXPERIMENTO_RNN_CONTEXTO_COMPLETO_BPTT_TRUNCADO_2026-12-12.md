# COMPRENSIÓN-30 — entrenamiento con contexto narrativo completo y BPTT truncado

**Fecha:** 2026-12-12  
**Estado:** candidata en PR #745 (borrador); CI de Área 3 aprobado en HEAD `e64d78a` (TypeScript/build y 3.067/3.067 pruebas); suite de Área 2 PASS en integración #48958271678; pruebas cruzadas finales aún en ejecución; entrenamiento comparativo no ejecutado.  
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

## Pruebas incorporadas

1. Construye secuencias de varias partes para las ocho tareas y comprueba que los tokens de capítulos anteriores se contabilizan completos, que no hay muestreo y que solo se trunca el horizonte de gradiente.
2. Comprueba que continuar una narración capítulo a capítulo produce exactamente el mismo estado oculto que procesar el mismo texto concatenado en una sola llamada; las diferencias de contador de capítulos se conservan.
3. Verifica que el checkpoint resultante puede serializarse y recargarse con el nuevo contrato.
4. Rechaza reanudar un estado con otro `continuityId`, omitirlo al continuar o cargar estados persistentes sin versión de esquema; conserva el aislamiento de sesiones con el mismo checkpoint e idioma.

Estas pruebas usan fixtures sintéticos propios únicamente como pruebas deterministas de código. No se añaden al corpus, no se usan para calibración/test de comprensión y no cuentan como gold.

## Costes y riesgos

- El prefijo anterior no recibe gradiente directo; el efecto de su contenido depende de lo que el RNN pueda conservar en su vector oculto.
- BPTT sigue limitado a `maxTokens`; aumentar el horizonte incrementa el costo de gradiente.
- El procesamiento completo puede agotar el presupuesto con obras largas o muchos ejemplos repetidos; el entrenador debe fallar de forma explícita, no muestrear silenciosamente para pasar el gate.
- Esta corrección no convierte las ocho cabezas binarias `signal-present/signal-absent` en extracción de hechos, identidad de personajes o causalidad dirigida.
- La equivalencia de flujo es una propiedad técnica; no demuestra recuperación factual, comprensión humana, calibración ni generalización multilingüe.
- El `continuityId` evita mezcla accidental de estados entre obras, pero la identidad estable debe proporcionarla la capa llamante; el motor no deduce por sí solo que dos documentos pertenecen a la misma obra.

## Salvaguarda de datos heredados

- El script legado `scripts/train-narrative-neural-multitask.mjs` consumía DATA-77 como corpus base para train/calibration/test, incluso cuando añadía un paquete externo train-only.
- El proyecto ha registrado que DATA-77 es material asistido por IA y no elegible para entrenamiento/evaluación operativa. El script ahora aborta explícitamente antes de enumerar o leer cualquier shard de DATA-77.
- Se añadió una prueba que comprueba que el bloqueo precede a la lectura del directorio del corpus.
- El workflow baseline #48956052201 ejecutó TypeScript/build y 3.067 pruebas; el paso de entrenamiento falló en el guard explícito antes de leer DATA-77. El run antiguo #48955711116 quedó cancelado en cola sin jobs. El run externo antiguo #48955711106 falló en compilación; sus pasos de gate/adquisición/entrenamiento quedaron omitidos.
- El run externo #48956052376 pasó build y gate de derechos; el pin de Tatoeba falló por verificación de snapshot y la adquisición Wikisource seguía en curso al registrar este estado. El paso del modelo autoregresivo depende del éxito de Tatoeba; el paso RNN, si se alcanza tras preparar el paquete train-only, invoca el entrenador bloqueado antes de cualquier lectura de DATA-77. La limpieza privada está configurada con `always()`.
- No se observó lectura, entrenamiento, calibración ni evaluación de DATA-77 en estas ejecuciones. El conector no ofrece una acción de cancelación de Actions; no se afirma haber cancelado manualmente ningún run.

## Evidencia y decisión

- **Problema:** discrepancia demostrable entre el muestreo de entrenamiento y el flujo completo de inferencia; marcadores de idioma repetidos al continuar capítulos.
- **Hipótesis:** alineación de los flujos de tokens y del estado recurrente reduce el desajuste train/inference.
- **Cambio:** implementado en esta rama; no se modifican corpus, particiones, licencias ni etiquetas.
- **Datos:** ninguno incorporado ni procesado para este cambio. DATA-77 permanece fuera de entrenamiento/aceptación por su origen asistido por IA y la entrada Wikisource actual no ofrece todavía un test/calibración independiente apto para medir generalización.
- **Pruebas:** Área 3 #48958271497 SUCCESS en HEAD `e64d78a`: TypeScript/build y 3.067/3.067 pruebas. Área 2–3 #48958271678: suite de Área 2 PASS después de hacer explícita la procedencia de los fixtures (`AREA2-test-fixture`) y corregir la aserción de balanceo; la suite Área 3 e integración real 2→3 aún no habían concluido al registrar. Transversal #48958271483: builds 1/2/3 PASS y Área 1 suite PASS; Área 2 suite en curso.
- **Integración:** véanse runs actuales #48958271678 y #48958271483 descritos arriba; al registrar, aún faltaban integración 2→3, suite completa de Área 3 dentro del workflow cruzado y pruebas de contrato transversal. Workflow externo #48958271387 mantuvo entrenamiento aplazado; Tatoeba snapshot fallido y Wikisource aún en adquisición.
- **Área 2–3:** run #48958271678: builds independientes, auditorías de procedencia/integridad y suite de Área 2 PASS; suite de Área 3 e integración real 2→3 aún en ejecución.
- **Transversal:** run #48958271483: builds de las tres áreas, paquetes de 30 idiomas, muestras originales e ingest local PASS; Área 1 suite PASS y Área 2 suite en curso.
- **Datos:** el smoke DATA-30 #48958271651 solo compila y registra el gate, sin corpus read ni training. El baseline RNN #48958271652 pasa 3.067 pruebas y se detiene en el guard antes de leer DATA-77. El workflow externo #48958271387 supera gate por obra, falla el snapshot Tatoeba y mantiene adquisición Wikisource; sus pasos de entrenamiento están reemplazados por aplazamientos explícitos y cleanup always().
- **Ejecución heredada:** el smoke antiguo #48957820981 se canceló durante el paso de entrenamiento; cleanup privado PASS, sin artefacto publicado. No se puede descartar actividad parcial antes de la cancelación; run no reutilizable como evidencia.
- **Entrenamiento:** no ejecutado.
- **Métricas anteriores/posteriores:** no disponibles; no se afirma mejora neuronal.
- **Regresiones:** la suite de Área 3 y la suite de Área 2 han pasado por separado; la integración real 2→3 y la suite cruzada final siguen en ejecución. No hay comparación por las ocho tareas/idiomas/variantes debido a la falta de un paquete admitido con train/calibration/test independientes.
- **Decisión provisional:** conservar como candidato experimental si la suite completa pasa; no promover checkpoint ni declarar mejora demostrada hasta un entrenamiento con datos admitidos y un holdout independiente idéntico para baseline/candidato.

## Siguiente paso obligatorio

Ejecutar type-check, build y toda la suite de Área 3. Después, cuando exista un paquete de narraciones auténticas con derechos revisados y particiones train/calibration/test separadas por obra, comparar la versión previa y `0.6.0` con idénticas semillas, particiones, presupuesto, umbrales y condiciones. Informar por tarea, idioma y variante P/R/F1/F2, FP/FN, soporte y calibración. Rechazar la hipótesis si aumenta el coste sin mejorar las tareas de continuidad o introduce regresiones importantes.
