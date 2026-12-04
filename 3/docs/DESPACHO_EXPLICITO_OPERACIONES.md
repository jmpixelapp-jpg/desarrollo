# Despacho explícito de operaciones literarias

**Módulo:** `src/literary-operation-dispatcher.ts`  
**Versión:** 0.1.0  
**Operaciones registradas:** catálogo canónico `LITERARY_OPERATION_IDS`.

## Responsabilidad

- Mantener una única lista versionada de IDs de operación (`LITERARY_OPERATION_IDS`).
- Validar la solicitud, identidad de proyecto, documentos, opciones y presupuestos antes de ejecutar.
- `dispatchLiteraryOperation(request, handlers)` invoca exclusivamente el handler correspondiente al `request.operation`.
- El dispatcher pasa una copia superficial congelada de la solicitud y no modifica el objeto del llamador.
- Si la operación no existe o no hay handler registrado, rechaza la solicitud sin ejecutar otro análisis.
- Los errores del handler se propagan al coordinador que inició la operación.

## Seguridad de ejecución bajo solicitud

El dispatcher no inicia análisis al cargar un libro, no ejecuta toda la lista de capacidades y no selecciona operaciones por sí mismo. El botón/acción de la interfaz debe producir una única `OperationRequest`; el coordinador valida y despacha solo ese ID.

El registro snapshot-first conecta las operaciones enumeradas en `SNAPSHOT_LITERARY_HANDLER_OPERATION_IDS`. `getSnapshotLiteraryHandlerCoverage()` calcula, contra el catálogo canónico, los IDs implementados y pendientes sin cifras manuales desactualizables. Las operaciones pendientes no tienen handler por defecto y se rechazan sin fallback.

## Pruebas

Las pruebas cubren selección única, no ejecución de handlers ajenos, rechazo de IDs desconocidos, handler ausente, validación de request/options/budgets, inmutabilidad, promesas, propagación de errores, protección frente a handlers heredados y consistencia del informe dinámico de cobertura.
