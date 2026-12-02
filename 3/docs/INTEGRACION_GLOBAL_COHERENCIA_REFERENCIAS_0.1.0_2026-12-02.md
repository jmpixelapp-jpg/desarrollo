# Integración global de coherencia de referencias

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Consolidar en una única salida las señales de relaciones interdocumentales y ciclos estructurales junto con el informe epistemológico global ya existente.

## API
Módulo: `src/narrative-global-reference-coherence.ts`

Función:
`integrateNarrativeReferenceCoherenceGlobally({ epistemicCoherence, relationComparison, cycleAudit })`

Los tres informes deben declarar la misma versión compatible y el mismo `projectId`.

## Salida
La propiedad `epistemicCoherence` conserva el informe original sin modificarlo. `referenceSignals` reúne:
- `relation-annotation-variation`: variaciones de tipo, dirección, estado o continuidad en una pareja de entidades.
- `directed-reference-cycle`: componente fuertemente conexo detectado por la auditoría estructural.
- `reciprocal-reference-pattern`: anotaciones explícitas en ambas direcciones.

Cada señal conserva IDs de entidades y claims. Las variaciones conservan los documentos fuente; los ciclos y patrones recíprocos conservan sus claims y entidades.

## Límites semánticos
Las señales se mantienen separadas de los clusters documentales de coherencia global: no se convierten en observaciones ni contradicciones. No se infiere que las anotaciones se refieran al mismo hecho, no se impone cronología, no se deduce causalidad ni se resuelven identidades. Toda señal exige revisión y no prueba contradicción semántica.

## Pruebas
Se añadieron 8 grupos con fixtures sintéticos originales: integración de las tres señales, preservación del informe epistemológico, interpretación no concluyente, deduplicación de claims, incompatibilidad de proyecto, versión no soportada, clasificación de ciclo inválida e inmutabilidad de salida. No se han ejecutado.
