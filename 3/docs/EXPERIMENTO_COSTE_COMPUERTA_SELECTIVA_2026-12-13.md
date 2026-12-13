# Experimento COMPRENSIÓN-30 — contabilidad completa del coste de la compuerta selectiva

**Fecha:** 2026-12-13  
**Área:** 3 — encoder neuronal secuencial propio  
**Rama:** `research/comprension30-gate-cost-accounting-20261213`  
**Base:** PR #784 (compuerta de retención condicionada por token y estado).  
**Estado:** corrección y regresiones implementadas; CI de Área 3, Área 2–3 y transversal aprobadas.

## Defecto

La arquitectura 0.16.0 evalúa dos proyecciones recurrentes por token:
- candidato de estado: (W x_t + U h_{t-1});
- compuerta de retención: (W_g x_t + U_g h_{t-1}).

Sin embargo, tras añadir la compuerta, tres presupuestos de coste todavía contaban una sola pareja de proyecciones: el preflight acumulado de secuencias de memoria, la reconstrucción de estados para reentrenar cabezas y la inferencia incremental por capítulo. El presupuesto global de entrenamiento y el ajuste BPTT retrieval→RNN ya contabilizaban ambas.

Esto permitía que inferencia y reconstrucción subestimaran aproximadamente a la mitad el número de operaciones matriciales recurrentes, y que el preflight aceptara una secuencia que podía exceder el límite real.

## Corrección

- Se introdujo `recurrentGateAndCandidateOperations(tokenSteps, tokenSize, hiddenSize)` como cálculo común.
- El coste por token ahora cuenta las cuatro proyecciones: dos matrices (entrada y recurrente) para el candidato y dos para la compuerta.
- El helper se usa en preflight por obra, coste de entrenamiento BPTT, ajuste retrieval→RNN, reconstrucción de estados de cabezas e inferencia incremental.
- Se evita que cada ruta mantenga fórmulas independientes que puedan divergir al cambiar la arquitectura.

## Pruebas

- La prueba de coste acumulado ahora exige el factor completo de cuatro proyecciones.
- Se añade regresión que construye un encoder de dimensiones 128×128 con fixture de software y comprueba que una secuencia larga es rechazada tanto por el preflight como por `advanceMemory`, antes de ejecutar el forward.
- Los fixtures sintéticos se usan únicamente para probar límites y contratos de software; no constituyen corpus ni evaluación de comprensión.

## Salvaguardas y límites

No se adquirió ni consumió corpus. No se usó DATA-77, LitBank, Wikisource CC-BY-SA, archivos históricos en cuarentena ni datos privados. No se entrenó checkpoint de producto. La rama mantiene la compuerta 0.16.0 como arquitectura experimental; este cambio corrige la estimación de recursos y no aumenta por sí mismo la capacidad aprendida.

El paquete MCM CC0/PD sigue siendo un flujo de entrenamiento privado/manual separado; no se ha ejecutado en esta tanda. La restricción específica de ciclo del issue #413 prevalece: solo CC0-1.0 o dominio público verificable en Brasil, con derechos revisados por capa.

## Validación

CI final: Área 3 SUCCESS — 3.120 PASS, 0 FAIL, 4 omitidas; Área 2–3 SUCCESS — Área 2 1.489/1.489, Área 3 3.120/3.120, integración 19/19; transversal SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.120/3.120, contratos 34/34. Mantener la PR apilada; no integrar aislada de sus bases.

## Siguiente paso

Tras CI, auditar que cada nueva ruta recurrente use el helper común. Después, cuando el paquete privado CC0/PD supere admisión y exista runner protegido, entrenar 0.16.0 y comparar con 0.15.0 por obra reservada; no convertir métricas weak-label en gold.
