# DATA-231 — evaluación de variante integrada en los recibos de adquisición

**Fecha:** 7 de diciembre de 2026  
**Área:** DATA-30 / intake y cobertura por tag exacto  
**Estado:** implementación en PR #435; CI pendiente.

## Integración

- Cada recibo documental incluye variantAssessment, calculado desde idioma base, tag declarado y texto de la muestra.
- La cobertura por variante agrega variantAssessmentStatusCounts para consistent, mismatch, mixed, unverifiable, not-applicable y not-profiled.
- Una evidencia china mismatch, mixed o unverifiable impide marcar la variante como lista para anotación gold.
- Los tags sin reglas regionales propias continúan explícitamente not-profiled; no se presentan como validados ni se bloquean solo por falta de perfil.
- El texto de origen no se modifica, no se añade a los recibos y no se infiere una variante distinta de la declarada.

## Pruebas agregadas

- Señal única y repetición de un carácter 40 veces: unverifiable.
- Dos pares simplificados: consistent.
- Dos pares tradicionales frente a zh-Hans: mismatch.
- Mezcla simplificada/tradicional: mixed.
- Tag regional no perfilado es-MX: permanece not-profiled.

## Límites

El conjunto de pares chinos es una señal ortográfica parcial, no un clasificador de dialectos, conversor ni prueba de comprensión. Los tests usan fixtures sintéticos; no son corpus ni evidencia de adquisición real.
