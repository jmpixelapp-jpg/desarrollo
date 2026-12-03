# Despacho explícito de operaciones literarias

**Módulo:** `src/literary-operation-dispatcher.ts`  
**Versión:** 0.1.0  
**Operaciones registradas:** catálogo canónico `LITERARY_OPERATION_IDS` (34 operaciones actuales).

## Responsabilidad

- Mantener una única lista versionada de IDs de operación (`LITERARY_OPERATION_IDS`).
- Validar la solicitud, identidad de proyecto, documentos, opciones y presupuestos antes de ejecutar.
- `dispatchLiteraryOperation(request, handlers)` invoca exclusivamente el handler correspondiente al `request.operation`.
- El dispatcher pasa una copia superficial congelada de la solicitud y no modifica el objeto del llamador.
- Si la operación no existe o no hay handler registrado, rechaza la solicitud sin ejecutar otro análisis.
- Los errores del handler se propagan al coordinador que inició la operación.

## Seguridad de ejecución bajo solicitud

El dispatcher no inicia análisis al cargar un libro, no ejecuta toda la lista de capacidades y no selecciona operaciones por sí mismo. El botón/acción de la interfaz debe producir una única `OperationRequest`; el coordinador valida y despacha solo ese ID.

El registro snapshot-first conecta actualmente 11 de las 34 operaciones. `getSnapshotLiteraryHandlerCoverage()` devuelve los IDs implementados y los 23 pendientes, calculados directamente contra el catálogo canónico para evitar cifras desactualizadas. No existe todavía un registro por defecto que conecte automáticamente todas las firmas especializadas: cada mapeo pendiente requiere contratos de entrada tipados y evidencia upstream explícita. Las operaciones sin handler se rechazan sin fallback.

## Pruebas

Las pruebas cubren selección única, no ejecución de handlers ajenos, rechazo de IDs desconocidos, handler ausente, validación de request/options/budgets, inmutabilidad, promesas, propagación de errores, protección frente a handlers heredados y consistencia del informe de cobertura de handlers.
