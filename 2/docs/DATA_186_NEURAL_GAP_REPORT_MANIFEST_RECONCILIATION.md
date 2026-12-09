# DATA-186 — conciliación de manifiestos del informe de brechas neuronales

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / alimentación y evaluación del motor neuronal  
**Rama de trabajo:** `codex/data30-neural-gap-report-integrity-20261209`  
**Estado:** implementación y pruebas añadidas; CI pendiente.

## Problema corregido

El informe `report-neural-training-gaps.mjs` consumía el desglose granular por tarea, idioma, variante, etiqueta y partición, pero no comprobaba que ese desglose coincidiera con los agregados del manifiesto (`total`, `byTask`, `byLanguage`, `byVariant` y `bySplit`). Un manifiesto desactualizado o inconsistente podía producir prioridades de adquisición incorrectas sin que el informe detectara el problema.

## Cambio implementado

- Suma los ejemplos del desglose granular y exige igualdad con `counts.total`.
- Reconstruye los contadores por tarea, idioma base, tag exacto y partición, además de las combinaciones tarea/locale, tarea/partición, tarea/etiqueta y tarea/locale/partición.
- Compara claves y valores de cada agregado cuando está presente; mantiene compatibilidad con manifiestos anteriores que solo contienen total y desglose granular. Si un agregado opcional aparece, rechaza claves faltantes, adicionales, inválidas o valores divergentes.
- Añade `manifestIntegrity.aggregateCountsReconciled`, la lista de agregados presentes/omitidos y `examplesReconciled` al informe resultante. La suma granular también queda protegida contra desbordamiento de enteros seguros.
- No lee ni publica texto fuente, IDs, URLs ni hashes de documentos.

## Regresiones añadidas

`tests/neural-training-gap-report.test.mjs` cubre:
1. Manifiesto coherente para catálogo de 30 idiomas y 97 pares exactos.
2. Total distinto de la suma granular.
3. Agregado por tarea inconsistente.
4. Agregado por partición inconsistente.
5. Agregado combinado tarea/locale/partición inconsistente.
6. Compatibilidad con manifiestos históricos válidos sin agregados redundantes.

La suite de carpeta 2 descubre automáticamente los archivos `.test.mjs` nuevos.

## Validación y límites

- Escritura del cambio y del archivo de pruebas confirmada en la rama indicada.
- CI de carpeta 2 y de carpeta 3: **success**; compilaciones independientes, auditoría de unión de corpus (30 idiomas), auditoría de duplicados, suite de carpeta 2, auditoría QA 30/97, suite de carpeta 3 e integración real 2→3: **success** (workflow 48263180066).
- La comprobación transversal de contratos entre áreas sigue ejecutándose (workflow 48263180065); no se declara completada.
- Esta corrección valida coherencia de contadores. No adquiere corpus ni entrena pesos por sí misma, y no acredita competencia lingüística ni modifica G-DATA-30/G-EXTRACT-30.
- No se modificó `main` ni ninguna rama de colaboradores.

## Siguiente paso

Completar la comprobación transversal pendiente y ejecutar el informe con un manifiesto real generado por `validate-neural-training-feed.mjs`, conservando sus brechas por los 97 tags y ocho tareas.
