# Concordancia de participantes de eventos y marcos proposicionales 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Propósito
Comparar dos anotaciones independientes de participantes: las relaciones de dependencia enlazadas a entidades/eventos y los participantes de marcos predicativos. La unión exige el mismo `propositionId` y el mismo span textual exacto.

## Resultado
Se conservan ambas etiquetas de rol y se informa si son textualmente iguales o diferentes. Las discrepancias quedan visibles; no se selecciona una etiqueta como correcta. También se listan participantes expresados sin correspondencia y asociaciones de evento sin pareja.

## Límites
No se emparejan participantes no expresados o desconocidos. La coocurrencia evento-entidad no demuestra participación semántica en el acontecimiento. La igualdad de etiquetas no valida lingüísticamente una anotación; una diferencia tampoco demuestra error. No se infieren agencia, causalidad, intención ni correferencia.

## Pruebas
10 casos sintéticos originales escritos en `tests/multilingual-event-frame-concordance.test.mjs`; no ejecutados.
