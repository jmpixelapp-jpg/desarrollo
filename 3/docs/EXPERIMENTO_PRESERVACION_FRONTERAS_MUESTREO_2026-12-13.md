# Experimento COMPRENSIÓN-30 — preservación de fronteras bajo presupuesto de tokens

**Fecha:** 2026-12-13  
**Rama:** `research/comprension30-preserve-span-boundaries-20261213`  
**Base:** PR #777, HEAD `97d2786dc2e790bdba55395e181865ace1b56f41`  
**Área:** 3 / motor neuronal secuencial.

## Problema observado

La arquitectura v13 introduce `NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN` para distinguir spans consecutivos de texto plano concatenado. Sin embargo, el muestreo uniforme de secuencias largas seleccionaba índices sobre el flujo completo y podía omitir algunos o todos los marcadores. La ruta de contexto previo también podía perder marcadores al aplicar un recorte por sufijo. En esos casos, la señal estructural no sobrevivía al límite de tokens aunque el texto original sí contuviera fronteras.

## Hipótesis

Si el presupuesto se asigna primero a todas las fronteras estructurales y solo después al contenido léxico, el modelo conservará la topología de spans durante la reducción de secuencias. El contenido restante puede muestrearse uniformemente en la secuencia actual y por recencia en el contexto previo. Si las fronteras no caben junto con al menos un token de contenido cuando existe contenido, la operación debe fallar explícitamente.

## Cambio implementado

- Añade muestreo uniforme que reserva cada marcador de frontera antes de seleccionar contenido.
- Añade muestreo por recencia del contexto previo que conserva todos sus marcadores.
- Reasigna el presupuesto del contexto teniendo en cuenta fronteras de ambos lados y añade el marcador de separación entre `priorContext` y `currentText` cuando ambos representan spans adyacentes y el límite no está ya serializado.
- Rechaza presupuestos insuficientes en lugar de aplanar silenciosamente la secuencia.
- Conserva el comportamiento previo de muestreo cuando no existen marcadores estructurales.

## Archivos modificados

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/docs/EXPERIMENTO_PRESERVACION_FRONTERAS_MUESTREO_2026-12-13.md`
- `3/BITACORA_DE_DESARROLLO.md`
- `3/ESTADO_Y_PROGRESO.md`

## Datos, particiones y reproducibilidad

No se usan datos narrativos, corpus externos, fixtures de entrenamiento ni evaluación gold. Las pruebas crean secuencias sintéticas locales exclusivamente para verificar el contrato del muestreador. No se modifica ningún checkpoint ni peso. La modificación es determinista y no depende de semilla.

## Pruebas añadidas

1. Secuencia larga con cuatro spans y tres fronteras: exige conservar las tres fronteras, el primer token y el último token bajo un presupuesto de ocho.
2. Diez spans bajo el mismo presupuesto: exige rechazo porque las nueve fronteras no caben.
3. Contexto previo y actual con fronteras independientes: exige conservar todas las fronteras internas y la frontera añadida en la unión, además del final del span actual.
4. Ventana de solo dos tokens: exige rechazo cuando no puede representar simultáneamente evidencia previa, frontera y contenido actual.

La primera ejecución de CI pasó typecheck, pero encontró tres expectativas antiguas en `narrative-neural-context-preservation.test.mjs` (el marcador consume presupuesto y una ventana de dos tokens es insuficiente) y una aserción sensible a mayúsculas en el nuevo fixture. Se actualizaron las expectativas para el contrato estructural, sin relajar el código ni ocultar la frontera. La nueva ejecución CI se registrará aquí cuando termine. No se declara mejora de comprensión: estas pruebas demuestran únicamente que la representación estructural no se pierde durante el muestreo.

## Comparación y límites

Antes, el muestreo uniforme podía seleccionar tokens de contenido y descartar cualquier frontera que no coincidiera con los índices elegidos; el recorte del contexto previo podía descartar fronteras anteriores. Después, la implementación conserva todas las fronteras o rechaza el presupuesto. Esto mejora la fidelidad de la entrada estructural, pero no prueba que el RNN aprenda semántica de capítulo ni que mejore recuperación, causalidad, temporalidad, personajes o generalización multilingüe.

## Decisión

Conservar si typecheck, build y suites pasan. La evaluación neuronal segmentado/flattened requiere secuencias narrativas elegibles y particiones independientes; no se sustituye por fixtures sintéticos.
