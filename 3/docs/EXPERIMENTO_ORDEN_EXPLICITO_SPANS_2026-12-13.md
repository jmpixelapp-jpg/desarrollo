# Experimento COMPRENSIÓN-30 — orden explícito de spans dentro de capítulo

**Fecha:** 2026-12-13  
**Rama:** `research/comprension30-require-source-offsets-for-multispan-order-20261213`  
**Base:** PR #780, HEAD `273a671efbbb1424974d7855ceff288f75e5ab58`  
**Área:** 3 / motor neuronal secuencial.

## Problema observado

Los grupos recurrentes ordenan capítulos por `sequenceIndex`, pero los segmentos de un mismo capítulo pueden requerir `sequenceOffset`. El comparador anterior caía a `order` (posición de entrada) cuando faltaba el offset de cualquiera de los dos elementos. Si un capítulo contenía varios spans sin offsets o una mezcla de spans con/sin offset, el orden dependía de cómo el paquete enumerara los ejemplos, no de evidencia de origen. La reconstrucción de contexto de calibración/evaluación y el flujo de entrenamiento podían además tratar de forma distinta los spans sin offset dentro del mismo capítulo.

## Hipótesis

Exigir offsets explícitos cuando un capítulo contiene más de un span distinto impide entrenar o evaluar sobre una secuencia narrativa ambigua. Se permite omitir el offset cuando hay un único span por capítulo, porque `sequenceIndex` ya establece su orden relativo. La regla debe aplicarse tanto a reconstrucción de contextos como a construcción de secuencias de entrenamiento.

## Cambio implementado

- Añade un ordenador común de spans de continuidad.
- Rechaza mezcla de spans con y sin `sequenceOffset`.
- Rechaza múltiples spans de un capítulo cuando ninguno tiene offset.
- Mantiene permitido un solo span por capítulo sin offset.
- Usa la misma validación al construir contextos y flujos recurrentes de entrenamiento.

## Archivos modificados

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/docs/EXPERIMENTO_ORDEN_EXPLICITO_SPANS_2026-12-13.md`
- `3/BITACORA_DE_DESARROLLO.md`
- `3/ESTADO_Y_PROGRESO.md`

## Datos y reproducibilidad

No se utilizan corpus narrativos ni datos externos. Las pruebas emplean fixtures sintéticos solo para verificar el contrato de ordenamiento; no son entrenamiento, calibración ni evaluación de comprensión. El cambio es determinista, no modifica pesos y no depende de semillas.

## Pruebas

1. Múltiples spans en el mismo capítulo sin offsets: rechazo.
2. Mezcla de spans con y sin offset: rechazo.
3. Un único span por capítulo sin offset: aceptación.
4. Se conserva la regresión existente que ordena por offset de origen y evita fuga de spans futuros.

La primera CI de Área 3 detectó una prueba histórica que construía varios spans del mismo capítulo sin offsets y esperaba el orden de entrada. Se corrigió el fixture para declarar offsets de origen explícitos y se actualizó la profundidad esperada porque ahora el contexto incluye los spans previos del mismo capítulo. No se relajó la validación. La nueva CI y los resultados de integración se registrarán tras ejecutarse. No se afirma mejora de comprensión: la mejora buscada es impedir secuencias ambiguas en el aprendizaje/evaluación longitudinal.

## Límites

La regla no crea continuidad ni recupera offsets ausentes; requiere que la fuente admisible suministre metadatos de orden. Los datos actuales sin secuencias multicapítulo siguen sin permitir medir la eficacia de memoria a largo plazo.
