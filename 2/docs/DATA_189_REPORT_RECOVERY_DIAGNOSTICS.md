# DATA-189 — exponer diagnósticos de recuperación en el reporte operativo

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; CI del nuevo HEAD pendiente.

## Discrepancia corregida

DATA-188 añadía `diagnosticCode` y `recommendedAction` a los slots del auditor, pero DATA-51 construía una proyección propia de los 194 slots y no copiaba esos campos. Por tanto, los diagnósticos existían en el auditor pero se perdían al generar el informe Markdown/TSV consumido por los operadores.

## Cambio funcional

- La proyección de DATA-51 conserva `diagnosticCode` y `recommendedAction` por slot.
- Los informes JSON reciben ambos campos en `report.slots`.
- Markdown incluye columnas **Diagnóstico** y **Acción recomendada**.
- TSV incluye columnas `diagnosticCode` y `recommendedAction`.
- Cuando `recommendedAction=manual-review-preserve-files`, `nextAction` ordena preservar los archivos, no reintentar, truncar ni sobrescribir y solicitar revisión manual.
- Para compatibilidad con auditorías serializadas anteriores, los campos ausentes proyectan a `none`.

## Privacidad

El reporte sigue omitiendo rutas privadas, IDs internos, hashes de contenido y texto literal. Solo expone el código de estado, una recomendación no destructiva y los requisitos/errores de auditoría ya permitidos.

## Regresión automatizada

Nuevo test de reporte verifica:

1. Los códigos llegan desde una auditoría simulada hasta la proyección final.
2. JSON conserva los campos.
3. Markdown y TSV imprimen el diagnóstico y la acción recomendada.
4. La acción operativa indica preservar los archivos y no truncar ni sobrescribir.
5. La proyección no expone `documentsPath`, `resourceSha256` ni rutas del workspace.

## Próximos pasos

1. Validar build y suite de Área 2, más workflow Área 2→3, sobre el nuevo HEAD.
2. Conectar los mismos códigos en la cola de revisión cuando el flujo de exportación vuelva a estar permitido.
3. Mantener recuperación automática deshabilitada hasta implementar ownership/lease, verificación de estado obsoleto y pruebas de preservación.
