# Experimento COMPRENSIÓN-30 — compuerta selectiva de retención condicionada por token y contexto

**Fecha:** 2026-12-13  
**Área:** 3 — encoder neuronal secuencial propio  
**Rama:** `research/comprension30-selective-carry-gate-20261213`  
**Base:** PR #783 (clipping BPTT normalizado por gradiente medio), sobre PR #781 y las mejoras de frontera/horizonte.  
**Estado:** implementación y pruebas añadidas; CI de Área 3, Área 2–3 y transversal aprobadas. Sin entrenamiento narrativo real ni checkpoint de producto.

## Problema observado

El encoder secuencial 0.15.0 usaba una tasa de retención por dimensión oculta:
`r_h = sigmoid(c_h)`.
Aunque el sesgo `c_h` era entrenable, la tasa no dependía del token actual ni del estado previo. Cada dimensión retenía la misma proporción de memoria para nombres propios, conectores, negaciones, cambios de escena y tokens poco informativos. El motor podía aprender una retención global, pero no decidir qué contenido merece conservarse en cada paso.

## Hipótesis

Una compuerta logística condicionada por el embedding actual `x_t` y el estado previo `h_(t-1)` permite aprender retención selectiva:
`r_t = sigmoid(c + W_g x_t + U_g h_(t-1))`  
`h_t = r_t ⊙ h_(t-1) + (1-r_t) ⊙ tanh(b + W x_t + U h_(t-1))`.

Esto permite que las ocho cabezas y la pérdida de recuperación enseñen al mismo encoder cuándo conservar o actualizar cada dimensión, en vez de usar un factor fijo por dimensión. Las proyecciones `W_g` y `U_g` se inicializan en cero para preservar exactamente el prior de retención 0,9 al comenzar; luego aprenden por BPTT. No se añade ningún modelo ni dependencia de terceros.

## Cambio funcional

- Versión del checkpoint: `0.16.0`; arquitectura identificada como `input-conditioned-retention-gate` v14. Los checkpoints 0.15.0 no son compatibles con esta arquitectura y deben reentrenarse; no se reinterpretan silenciosamente.
- Añade `recurrentCarryInputWeights` (hidden × token) y `recurrentCarryRecurrentWeights` (hidden × hidden).
- Forward de entrenamiento, inferencia incremental, reconstrucción de estados para reentrenar cabezas y ajuste retrieval→RNN usan la misma compuerta condicionada.
- BPTT deriva los gradientes de ambas proyecciones y propaga `U_gᵀ dgate` al estado anterior. Los dos bloques se incluyen en la norma global y en clipping, tanto en el entrenamiento multitarea como en el ajuste por recuperación.
- La identidad del encoder y del estado de memoria incluye ambas matrices: una actualización de compuerta invalida correctamente vectores/estados anteriores.
- La validación del checkpoint comprueba dimensiones, finitud y límites de ambas matrices.
- El informe registra normas L2 de las proyecciones aprendidas. `stateCarryRateMean` conserva el nombre histórico, pero ahora se documenta expresamente como el prior sigmoid del sesgo, no como media observada de la tasa condicionada.
- Se actualizan los presupuestos de operaciones para contar las dos proyecciones del forward y sus gradientes en BPTT.

## Archivos modificados

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/tests/narrative-neural-memory-retrieval.test.mjs`
- `3/docs/EXPERIMENTO_COMPUERTA_SELECTIVA_RETENCION_2026-12-13.md`
- `3/ESTADO_Y_PROGRESO.md`

## Pruebas añadidas

- Entrenamiento exige que ambas proyecciones condicionadas reciban gradiente y que sus normas reportadas sean positivas.
- El validador rechaza matrices de compuerta con dimensiones inválidas.
- La prueba de invariancia del clipping por duplicación incluye ahora ambas matrices nuevas.
- Una prueba de diferencias finitas compara la derivada analítica BPTT con la derivada numérica de la salida recurrente respecto de un peso de entrada de compuerta y un peso recurrente de compuerta. Usa únicamente un fixture sintético explícitamente autorizado para prueba de software, no como corpus ni evaluación narrativa.

## Datos y condiciones

No se usaron corpus externos, DATA-77, los 29 archivos históricos en cuarentena, datos privados, calibración, test ni etiquetas de weak-label para afirmar rendimiento. El workflow de entrenamiento DATA-77 está deshabilitado explícitamente porque esos escritos se clasifican como sintéticos; no se deben usar para entrenar el modelo de comprensión. El handoff narrativo admisible DATA-148 sigue pendiente en el issue #405. No se ejecutó entrenamiento de producto ni se produjo un checkpoint. Los fixtures sintéticos se limitan a pruebas matemáticas/estructurales.

## Resultados y límites

- Primera CI Área 3: type-check aprobado; 3.116 pruebas PASS y 3 FAIL por expectativas antiguas del test (versión 0.15.0 y coste estimado previo a la segunda proyección). La nueva prueba de diferencias finitas de ambas proyecciones pasó. Se actualizaron las tres expectativas; segunda CI: 3.118 PASS y 1 FAIL en el fixture de presupuesto, porque el caso largo excedía correctamente el coste ampliado. Se redujo la longitud del fixture para permanecer dentro del mismo límite de operaciones. Tercera CI: SUCCESS — 3.119 PASS, 0 FAIL, 4 omitidas.
- Integración Área 2–3: SUCCESS — Área 2 1.489/1.489, Área 3 3.119/3.119, integración 19/19. Integración transversal: SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.119/3.119, contratos 34/34. Los tres workflows obligatorios están verdes.
- No hay comparación de comprensión humana ni por idioma/variante. No se declara mejora neuronal demostrada.
- La hipótesis es arquitectónica: la compuerta ahora tiene capacidad de retención selectiva. Que aprenda una política útil requiere entrenamiento con secuencias narrativas admisibles y comparación independiente.
- La tasa de retención puede saturarse; se deben observar distribución real de tasas por token, normas, gradientes y estabilidad en los siguientes entrenamientos. El sesgo inicial 0,9 se conserva solo como prior.
- El cambio añade parámetros y operaciones; el presupuesto de entrenamiento se ajustó para reflejarlo.

## Decisión provisional

Conservar como implementación experimental: las pruebas de gradiente por diferencias finitas y los tres workflows obligatorios pasan. Mantener PR en draft y no integrar el stack mientras las PR base no se hayan resuelto. El checkpoint anterior requiere reentrenamiento completo y recalibración/reconstrucción de recuperación por cambio de encoder.

## Siguiente paso técnico

Cuando llegue un paquete DATA-148 admisible y privado, instrumentar durante un entrenamiento la distribución de `r_t` por tarea, idioma/variante, tipo de token y distancia temporal; comparar la versión 0.15.0 y 0.16.0 sobre exactamente las mismas obras retenidas, sin ajustar en test. Priorizar recuperación de hechos distantes y continuidad de personajes; comprobar simultáneamente causalidad, temporalidad, referencias, diálogo, coherencia y abstención.
