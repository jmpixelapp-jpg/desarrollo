# Auditoría de cobertura de anotaciones de interpretación (0.1.0)

Fecha: 2026-12-03. Área: `3/` — COMPRENSIÓN-30.

## Implementación

`auditMultilingualInterpretationCoverage` consume un `MultilingualDocumentInterpretationLedger` ya validado y calcula cobertura descriptiva por proposición en seis canales independientes:

1. marco predicativo;
2. mención de entidad;
3. participante de evento;
4. relación entre cláusulas;
5. concordancia de participante;
6. par de operadores.

Para cada proposición expone canales anotados/no anotados, canales pendientes, número de elementos, IDs de relaciones y spans de evidencia deduplicados. A nivel documental informa cobertura por canal y distingue proposiciones con todos los canales, parte de ellos o ninguno. Añade un resumen de procedencia que mantiene separados los conteos sintéticos y humanos para menciones de entidad y participantes de evento; no los suma como si tuvieran el mismo estatus probatorio.

## Decisiones de seguridad interpretativa

La ausencia de anotación no equivale a ausencia del fenómeno. Los canales tampoco son igualmente obligatorios para cada proposición; sus porcentajes son descriptivos, no una puntuación de calidad. El módulo no infiere semántica, no adjudica etiquetas y no promueve fixtures sintéticos a validación humana.

## Pruebas

Once pruebas cubren ausencia de anotación, métricas por canal, tres niveles de cobertura, deduplicación de spans, orden de IDs, rechazo de proposiciones duplicadas, ledger vacío y separación/validación de contadores de procedencia y coherencia de los contadores agregados con las anotaciones del ledger.

Ejecutar en `3/` con Node.js >=22.13.0: `npm run typecheck` y `npm test`. No declarar PASS hasta que CI confirme el HEAD de la rama.


La auditoría también contrasta los totales declarados por el ledger (proposiciones, menciones, participantes, concordancias y operadores) con los elementos observables. Si los contadores no coinciden o faltan, rechaza el informe en lugar de producir métricas aparentemente válidas.
