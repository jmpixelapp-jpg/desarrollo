# DATA-131 — integridad literal de las unidades del texto fuente

**Área:** 2 — adquisición y preparación  
**Fecha:** 3 de diciembre de 2026  
**Estado de implementación:** PR #202 abierta; workflow Área 2→3 aprobado, workflow transversal pendiente.  
**Alcance:** todos los archivos `original-written-*.jsonl` del inventario 30/97.

## Problema que cubre

El estado `complete` de un observador indica que no dejó una cola sin procesar, pero por sí solo no demuestra que todas las unidades reconstruyan exactamente el texto original. DATA-131 añade una comprobación independiente sobre los spans UTF-16 y las listas derivadas.

## Implementación

- `scripts/audit-source-unit-integrity.mjs` recorre los JSONL de `data/original-written-*`, valida cobertura de catálogo e IDs documentales únicos y ejecuta `observeNarrativeTextUnits` para cada texto.
- Comprueba que las unidades tengan ordinales consecutivos, spans válidos y contiguos desde 0 hasta `text.length`, y que `text.slice(start, end)` coincida con cada superficie literal.
- Comprueba reconstrucción exacta, longitud UTF-16, puntos de código procesados, contadores y pertenencia/orden de `wordCandidates`, `eojeolCandidates` y `unresolvedRuns`.
- Agrupa incidencias, tipos de unidad y métricas por idioma base y tag regional.
- El informe agregado excluye texto, IDs de documento/fuente y hashes individuales. No altera escritos, léxicos ni gates.

## Ejecución

Desde la raíz del repositorio:

```bash
npm --prefix 2 run audit:source-unit-integrity
```

Para validar sin escribir el informe:

```bash
npm --prefix 2 run audit:source-unit-integrity -- --no-report
```

Para ejecutar la suite completa:

```bash
npm --prefix 2 test
```

## Resultado de validación

El workflow [Área 2→3 #47204441539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47204441539) terminó en `success`: Área 2 1.172/1.172, inventario real 30/30 idiomas y 97/97 tags con cero documentos inválidos, Área 3 2.487/2.487 e integración 2→3 16/16. El workflow transversal #47204441493 sigue pendiente en pruebas de Área 1.

## Criterio de aprobación

- Los 30 idiomas base y 97 tags deben estar representados.
- Ninguna observación puede ser parcial.
- Todos los spans deben cubrir el texto exactamente, sin huecos ni solapamientos.
- Ninguna superficie, offset, ordinal, lista derivada o contador puede discrepar.
- Las métricas globales y por idioma/tag deben reconciliarse.

## Límites explícitos

Un resultado aprobado demuestra integridad mecánica de segmentación y conservación literal, no gramática, naturalidad, adecuación dialectal, semántica, comprensión narrativa ni revisión por hablantes nativos. Los escritos asistidos por IA siguen sin ser corpus humano certificado ni gold. DATA-131 no cambia `G-DATA-30`, `G-EXTRACT-30`, elegibilidad de producto ni el bloqueo de COMPRENSIÓN-30.
