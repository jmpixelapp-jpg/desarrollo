# Puente de marcos predicativos — contadores de participantes (2026-12-03)

## Cambio
El informe de `bridgeMultilingualVerbalCandidatesToFrames` expone ahora cuatro contadores agregados del inventario validado por `auditMultilingualPredicateFrames`:
- `participants`: total de participantes anotados.
- `expressedParticipants`: participantes marcados `expressed`, con evidencia textual validada.
- `notExpressedParticipants`: participantes marcados `not-expressed`, sin evidencia textual.
- `unknownParticipants`: participantes cuyo estado de expresión permanece desconocido.

Los contadores se calculan una sola vez por marco anotado. No se multiplican cuando un marco se enlaza con varios candidatos verbales solapados. El puente mantiene intacta la distinción entre alineación de spans y validación lingüística: no infiere roles, argumentos ni estructura sintáctica.

## Prueba
Se añadió una regresión con un marco y tres participantes (uno expresado, uno no expresado y uno desconocido) y se exige el desglose exacto 3/1/1/1. El fixture es sintético y solo valida el contrato de conteo.

## Validación
La implementación y la prueba están publicadas en la rama de Área 3. La ejecución de typecheck/build/tests y la CI de este HEAD quedan pendientes de confirmación; no se declara validación hasta disponer de esos resultados.

## Archivos
- `3/src/multilingual-verb-frame-bridge.ts`
- `3/tests/multilingual-verb-frame-bridge.test.mjs`
- `3/docs/PUENTE_MARCOS_PREDICATIVOS_PARTICIPANTES.md`

## Límites y siguiente paso
Estos contadores describen anotaciones, no comprensión automática. El siguiente trabajo debe mejorar la relación verificable entre predicados y participantes expresados, manteniendo evidencia exacta y procedencia, y ampliar pruebas contrastivas por idioma sin convertir fixtures sintéticos en gold.
