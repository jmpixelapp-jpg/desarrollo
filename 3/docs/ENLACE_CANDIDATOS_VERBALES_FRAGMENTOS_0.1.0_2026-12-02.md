# Enlace de candidatos verbales y fragmentos 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Relacionar las coincidencias superficiales del inventario verbal con los tramos de texto producidos por las hipótesis de fragmentación ya existentes.

## API
`linkMultilingualVerbalFormsToFragments(snapshot)` integra `scanMultilingualVerbalFormCandidates` y `proposeMultilingualClauseFragments`. Un enlace significa exclusivamente que el span verbal está contenido en un tramo candidato. Los spans se conservan literalmente.

## No inferencias
El resultado se etiqueta `co-location-only-not-predicate-link`. No identifica predicados, cláusulas, argumentos, sujeto, gobierno, dependencia ni semántica. No resuelve hipótesis solapadas.

## Pruebas
8 pruebas sintéticas originales escritas; no ejecutadas.
