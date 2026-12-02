# Auditoría estructural de ciclos en cadenas de referencias

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Identificar ciclos dirigidos y anotaciones recíprocas dentro del conjunto de relaciones indirectas enlazadas a contextos de referencia. La auditoría opera sobre IDs de entidades y direcciones fuente-destino ya presentes en anotaciones upstream.

## Implementación
Módulo: `src/narrative-reference-chain-cycle-audit.ts`

Función pública:
`auditNarrativeReferenceChainCycles({ chains })`

- Reconstruye la dirección de cada arista a partir de `matchedEndpoint` y `relatedEndpoint`.
- Deduplica afirmaciones repetidas entre contextos por `claimId`.
- Rechaza un mismo `claimId` si aparece con extremos incompatibles.
- Detecta componentes fuertemente conexos mediante Kosaraju iterativo, evitando recursión profunda.
- Señala pares de entidades con anotaciones en ambas direcciones.
- Cuenta por separado afirmaciones ambiguas y extremos con conflicto de identidad dentro de ciclos.

## Interpretación de resultados
`directed-cycle` significa que las aristas anotadas forman un ciclo en el grafo. No significa que el texto sea contradictorio.

`reciprocal-direction-review` indica anotaciones en ambas direcciones para el mismo par. La reciprocidad puede ser correcta según el tipo de relación y debe revisarse; no se declara contradicción demostrada.

## Garantías y límites
No se generan relaciones nuevas ni se resuelven afirmaciones. Los estados `ambiguous` y `identity-conflict` se preservan como señales. La dirección de una anotación no se interpreta como causalidad, cronología, posesión o correferencia. Los resultados son estructurales y permanecen separados de la verdad semántica.

## Pruebas
Se añadieron 8 grupos de pruebas con fixtures sintéticos originales: ciclo de tres nodos, reciprocidad, cadena acíclica, ambigüedad, conflicto de identidad, deduplicación, extremos incompatibles y validación de evidencia/estado. No se han ejecutado.
