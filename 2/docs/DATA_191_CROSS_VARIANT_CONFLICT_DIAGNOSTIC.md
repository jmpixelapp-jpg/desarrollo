# DATA-191 — diagnóstico para conflictos de identidad entre variantes

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; validación completa aprobada en CI sobre HEAD `3ddf1b3878a7c2857b74716bb16ef156f3046480`.

## Defecto detectado

El auditor detecta duplicados de `sourceId`, textos exactos y `resourceId` mediante mapas globales, después de auditar cada slot. Al aplicar el estado `blocked` por conflicto entre variantes, el código anterior conservaba `diagnosticCode=none` y `recommendedAction=none` de la primera auditoría del slot.

Eso hacía que el mismo tipo de bloqueo apareciera sin diagnóstico estable en cobertura/cola.

## Corrección

- Cuando la detección global de identidad bloquea un slot que aún no tiene un diagnóstico más específico, ahora asigna `cross-variant-identity-conflict`.
- Toda colisión cruzada recomienda `manual-review-preserve-files`.
- Si el slot ya tenía un diagnóstico específico (por ejemplo, hash incorrecto o metadatos ausentes), se conserva ese código original. `resource-hash-mismatch` identifica un hash incorrecto. Si solo tenía `slot-validation-failed`, código genérico, se sustituye por el diagnóstico de conflicto cruzado.
- Se conservan los contadores separados de duplicados de sourceId, texto y resourceId; el nuevo código es la clasificación operativa común.

## Pruebas

Se amplían los tests de duplicación de sourceId, texto exacto y resourceId entre tags para comprobar el código y acción recomendada en ambos slots implicados.

## Resultado esperado

El código fluye sin pérdida:
auditoría → DATA-51 → DATA-149 → JSON/Markdown/TSV/CSV.

No se publican los IDs en conflicto, el texto duplicado ni hashes en reportes.

## Correcciones surgidas de CI

- La primera ejecución encontró que `slot-validation-failed` genérico estaba prevaleciendo sobre el conflicto global; ahora puede sustituirse por `cross-variant-identity-conflict`, conservando diagnósticos específicos.
- La prueba de privacidad de DATA-190 se ajustó para comprobar ausencia de `documentId` en filas, no buscar esa secuencia en todo el JSON (donde aparece legítimamente en el flag `documentIdsIncluded`).

## Próximos pasos

1. Ejecutar build y suites Área 2/Área 3 e integración sobre el HEAD corregido.
2. Añadir pruebas de consumo del código de conflicto en todas las representaciones de cola cuando el siguiente ciclo operativo se habilite.

## Validación CI final del HEAD `3ddf1b3878a7c2857b74716bb16ef156f3046480`

- Workflow Área 2→3 [#47471330493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47471330493): **SUCCESS**.
- Build Área 2 y Área 3: success.
- Preparación del intake de 30 idiomas/97 variantes/194 slots, auditoría de integridad y calidad del corpus: success.
- Suite Área 2: **1.300/1.300 pruebas, 0 fallidas**.
- Suite Área 3: **2.718/2.718 pruebas, 0 fallidas**.
- Integración real DATA-30→COMPRENSIÓN-30: **16/16, 0 fallidas**.
- Workflow transversal [#47471330799](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47471330799): **SUCCESS**. Build y suite Área 1 **2.196/2.196**, Área 2 **1.300/1.300**, Área 3 **2.718/2.718**; pruebas de integración entre áreas **31/31**.
- Casos críticos confirmados: concurrencia del importador (prueba 556), duplicado resourceId (739), hash inválido junto a duplicados (747), cola humana con diagnósticos (853), reporte de cobertura (864), con todos los tests en estado `ok`.
- Adquisición/minería externa y exportación/publicación de la cola permanecieron skipped por la política vigente. Los 194 slots se prepararon y auditaron, pero no equivalen a 194 documentos humanos recibidos.

