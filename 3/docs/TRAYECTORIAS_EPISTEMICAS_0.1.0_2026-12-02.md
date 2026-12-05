# Trayectorias epistemológicas interdocumentales

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## API
`auditNarrativeEpistemicTrajectories({ evolution, continuity })` consume la evolución ya consolidada de conocimiento y compara personajes distintos que comparten `itemId` y `timelineId` anotados explícitamente.

## Estados
- `annotation-states-converge`: la primera diferencia comparable precede a una coincidencia posterior.
- `annotation-states-diverge`: primero coinciden y posteriormente difieren.
- `annotation-states-remain-different`: al menos dos puntos comparables y todas las comparaciones válidas difieren.
- `ambiguous-or-tied-history`, `insufficient-comparable-history`, `identity-conflict`: no se concluye trayectoria semántica.

La igualdad es estrictamente igualdad de etiquetas `eventKind` y `epistemicOrOriginKind`; no se interpreta el texto ni se infieren creencias.

## Pruebas
Ocho casos sintéticos originales: convergencia, divergencia, diferencia persistente, ambigüedad, conflicto de identidad, personaje sin pareja, empate temporal e historial con un único punto comparable. No son datos humanos.

## Límites
El orden procede de la evolución editorial. No se determina verdad ni fiabilidad y no se interpreta ausencia de anotación como ignorancia. Build, typecheck y ejecución de pruebas pendientes.


## Precisión de la primera transición — 2026-12-04

El resumen de cada trayectoria conserva tanto `documentOrder` como `chronologyOrder` para la primera diferencia comparable y la primera coincidencia comparable. Los campos `firstComparableDifferenceChronologyOrder` y `firstComparableAgreementChronologyOrder` evitan que dos transiciones ocurridas dentro del mismo documento queden reducidas a una única posición editorial. Los campos anteriores se mantienen por compatibilidad. La prueba de regresión verifica ambos niveles de orden con varios acontecimientos dentro del mismo documento.


## Corrección de clasificación longitudinal — 2026-12-05

La etiqueta final de convergencia/divergencia se determina ahora por el último checkpoint comparable, no por el orden de la primera coincidencia y la primera diferencia. Esto evita clasificar como divergencia una trayectoria que vuelve a coincidir tras un desacuerdo intermedio, y evita clasificar como convergencia una trayectoria que termina separándose después de coincidir.

Se añadieron dos regresiones sintéticas con tres documentos: diferencia intermedia seguida de acuerdo final, y acuerdo inicial seguido de diferencia final. Los términos describen exclusivamente estados de anotación comparables; no infieren cambios psicológicos ni comprensión semántica.
