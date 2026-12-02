# Ledger multilingüe de interpretación documental 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Propósito
Reunir en una vista documental las proposiciones anotadas, sus marcos predicativos, menciones de entidades, participantes vinculados a acontecimientos, relaciones entre cláusulas y concordancias de roles.

## Integración y validación
- Exige que todos los informes correspondan al mismo proyecto, documento y revisión.
- Exige que el grafo y los marcos cubran el mismo inventario de proposiciones.
- Verifica las evidencias de proposiciones, menciones, acontecimientos, participantes y relaciones contra el snapshot original.
- Agrupa las anotaciones por `propositionId` sin completar ausencias.
- Conserva raíces, nodos aislados, nodos inalcanzables y ciclos del grafo.

## Límites
Es un ledger de anotaciones, no un motor que interprete automáticamente el texto. No transforma coocurrencias en roles semánticos, ni igualdad de etiquetas en validación, ni relaciones estructurales en causalidad. No infiere correferencia, identidad, agencia, intención, verdad ni cronología.

## Pruebas
10 casos sintéticos originales escritos en `tests/multilingual-document-interpretation-ledger.test.mjs`; no ejecutados.
