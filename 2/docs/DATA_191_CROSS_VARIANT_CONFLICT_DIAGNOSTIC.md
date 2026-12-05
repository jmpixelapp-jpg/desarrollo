# DATA-191 — diagnóstico para conflictos de identidad entre variantes

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; CI del nuevo HEAD pendiente.

## Defecto detectado

El auditor detecta duplicados de `sourceId`, textos exactos y `resourceId` mediante mapas globales, después de auditar cada slot. Al aplicar el estado `blocked` por conflicto entre variantes, el código anterior conservaba `diagnosticCode=none` y `recommendedAction=none` de la primera auditoría del slot.

Eso hacía que el mismo tipo de bloqueo apareciera sin diagnóstico estable en cobertura/cola.

## Corrección

- Cuando la detección global de identidad bloquea un slot que aún no tiene un diagnóstico más específico, ahora asigna `cross-variant-identity-conflict`.
- Toda colisión cruzada recomienda `manual-review-preserve-files`.
- Si el slot ya tenía un diagnóstico específico (por ejemplo, hash incorrecto o metadatos ausentes), se conserva ese código original.
- Se conservan los contadores separados de duplicados de sourceId, texto y resourceId; el nuevo código es la clasificación operativa común.

## Pruebas

Se amplían los tests de duplicación de sourceId, texto exacto y resourceId entre tags para comprobar el código y acción recomendada en ambos slots implicados.

## Resultado esperado

El código fluye sin pérdida:
auditoría → DATA-51 → DATA-149 → JSON/Markdown/TSV/CSV.

No se publican los IDs en conflicto, el texto duplicado ni hashes en reportes.

## Próximos pasos

1. Ejecutar build y suites Área 2/Área 3 e integración sobre este HEAD.
2. Añadir pruebas de consumo del código de conflicto en todas las representaciones de cola cuando el siguiente ciclo operativo se habilite.
