# DATA-190 — extender diagnósticos y ruta canónica a la cola humana

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; CI del nuevo HEAD pendiente.

## Problemas encontrados

La revisión posterior a DATA-189 detectó que DATA-149 (cola humana) todavía:
- mantenía una segunda definición de la ruta `.private-source-intake-v2`;
- convertía todo slot `blocked` en una acción genérica;
- descartaba `diagnosticCode` y `recommendedAction` al construir filas y resúmenes por tag.

Por ello, los diagnósticos del auditor y del reporte de cobertura no llegaban a la cola utilizada para planificar la recepción humana.

## Cambio funcional

- DATA-149 importa `DEFAULT_SOURCE_INTAKE_WORKSPACE` del módulo compartido; no mantiene un path duplicado.
- Cada fila de la cola incluye `diagnosticCode` y `recommendedAction`.
- Cada familia dentro del resumen de tag conserva ambos campos.
- Cada resumen de tag contiene `diagnosticCount` y `diagnosticCodes` únicos, ordenados determinísticamente.
- Cuando existe `manual-review-preserve-files`, la acción siguiente pasa a `preserve-intake-files-and-request-manual-recovery-review`.
- El CSV detallado y el CSV agregado por tag exportan esos campos/códigos.
- Se conservan las garantías de privacidad: no se exponen texto fuente, documentId, rutas privadas, IDs de recurso, sourceId ni hashes.

## Pruebas

- El default exportado por DATA-149 coincide con los defaults del auditor y del módulo canónico.
- Una recepción simulada bloqueada transmite código y acción a la fila, familia y resumen por tag.
- La acción visible indica preservar archivos y solicitar revisión manual.
- Los CSV incluyen el diagnóstico sin filtrar rutas, IDs o hashes.

## Alcance y restricciones

- No ejecuta la exportación de la cola en CI ni abre el workspace persistente.
- Las pruebas usan un workspace temporal vacío con un slot marcado como bloqueado.
- No se crean documentos/autores y no se altera la política de fuentes externas ni las puertas G-DATA-30/G-EXTRACT-30.

## Próximos pasos

1. Confirmar build y suite Área 2→3 sobre el nuevo HEAD.
2. Mantener la exportación real de la cola sometida a la política de privacidad/autorización; no se ejecuta automáticamente desde CI.
3. Diseñar recuperación únicamente tras definir ownership/lease y verificación de estado obsoleto.
