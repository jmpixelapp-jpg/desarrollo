# COMPRENSIÓN-30 — conservación de contexto entre capítulos en entrenamiento

**Fecha:** 2026-12-11  
**Área:** 3 — COMPRENSIÓN-30  
**Estado inicial:** defecto confirmado por inspección estática; corrección implementada en rama experimental; CI y reentrenamiento comparativo pendientes.

## Hallazgo

La función sampleNarrativeContextTokens construía el contexto como capítulos previos más capítulo actual. Sin embargo, si el capítulo actual tenía tantos tokens como la ventana o más, devolvía únicamente una muestra uniforme del capítulo actual. La rama de contexto previo solo se utilizaba cuando el capítulo actual cabía entero en la ventana.

Esto anulaba silenciosamente la continuidad entre capítulos precisamente en los ejemplos largos: el informe podía contar grupos de continuidad, pero el vector de entrenamiento no recibía ninguna señal del capítulo anterior para esos ejemplos.

## Corrección

- Se reserva hasta un tercio de la ventana para el tramo más reciente del contexto anterior.
- El resto se asigna al capítulo actual mediante muestreo ordenado y uniforme, preservando sus extremos y el orden relativo.
- Si el capítulo actual es corto, su presupuesto no utilizado se reasigna al final del contexto previo.
- Si no existe contexto previo, se conserva el comportamiento anterior de muestreo del capítulo actual.
- El límite total de tokens no cambia; tampoco se altera calibration/test ni la procedencia de los ejemplos.

## Regresiones añadidas

1. Capítulo actual mayor que la ventana: el contexto anterior sigue presente y se conserva el último tramo histórico.
2. Sin contexto previo: salida idéntica al muestreo anterior.
3. Capítulo actual corto: el presupuesto restante recupera más historial.
4. Ventana mínima de dos tokens: evita divisiones por cero y mantiene un token de historia y uno actual.

El nuevo test tests/narrative-neural-context-preservation.test.mjs se ejecuta mediante el recolector automático de scripts/run-project-tests.mjs.

## Hipótesis experimental

Al devolver al entrenamiento las señales previas que se descartaban, deberían mejorar las tareas que dependen de continuidad: memoria, identidad de personajes, cambios de estado, cronología, causalidad y coherencia. No se presupone que la mejora ocurra: la selección debe compararse contra el baseline con el mismo corpus, particiones, semilla y presupuesto.

## Criterio de aceptación

- CI de Área 3: type-check, build y suite completa, incluida la nueva regresión.
- Ejecutar el entrenador real con datos autorizados, guardar el identificador de run y asociar el checkpoint al SHA y a los hashes de las particiones.
- Comparar baseline y candidato en exactamente el mismo test, informando precisión, recall, F1, F2, falsos positivos y falsos negativos por las ocho tareas y por idioma/variante.
- Rechazar el cambio si alguna capacidad sufre una regresión material o si solo mejora la métrica agregada.

**Límite:** los tests nuevos demuestran que el historial llega al muestreador; no prueban por sí solos que el RNN aprenda dependencias de largo alcance ni que mejore la comprensión. No se incorporan datos externos nuevos ni se altera ninguna partición.


## Evidencia CI y baseline actual (2026-12-11)

- Área 3 CI #8464 (run 48784275212): type-check/build PASS; 3.064/3.064 tests PASS.
- Entrenamiento DATA-77 #2281 (run 48784275288), SHA 266456992edf3e94de9b5020ccec3504f2883f40: SUCCESS. 1.940 documentos; 3.686 train; 1.496 calibration; 10.368 test; 30 idiomas/97 tags; RNN v0.5.0. Artifact agregado 16522855017; checkpoint privado eliminado.
- Este run fue DATA-77-only (externalExamples=0) y no contiene ejemplos con continuidad entre capítulos. No es una prueba del efecto de este cambio.
- Weak-label test P/R/F1/F2 por tarea: character 62,5/8,8/15,4/10,6; memory 0/0/0/0; event 11,6/41,8/18,2/27,5; dialogue 13,0/45,2/20,1/30,2; reference 45,2/60,7/51,8/56,8; temporal 16,2/56,8/25,2/37,8; causal 9,5/6,7/7,8/7,1; coherence 13,4/41,8/20,3/29,4. Memory no recupera positivos; causalidad y precisión de varias cabezas siguen siendo débiles.
- Se habilitó el workflow de entrenamiento externo para pull requests relevantes. La ejecución #482 debe confirmar la admisión del paquete train-only con continuidad y permitir la comparación del candidato. Hasta entonces, la hipótesis no está validada.
