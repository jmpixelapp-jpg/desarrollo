# DATA-190 — extender diagnósticos y ruta canónica a la cola humana

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; validación completa aprobada en CI sobre HEAD `3ddf1b3878a7c2857b74716bb16ef156f3046480`.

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

