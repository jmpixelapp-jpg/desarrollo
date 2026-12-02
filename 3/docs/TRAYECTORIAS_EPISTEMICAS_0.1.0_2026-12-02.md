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
