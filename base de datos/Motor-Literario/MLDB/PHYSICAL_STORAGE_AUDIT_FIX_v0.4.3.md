# DATA-249 — sincronización de la auditoría física MLDB v0.4.3

Fecha: 2026-12-07

## Hallazgo reproducido

La prueba `storage-implementation-audit.test.mjs` seguía cargando `storage_mapping_v0.4.2.json`, mientras el adaptador IndexedDB y el auditor de almacenamiento ya usan la versión 0.4.3 y la base de datos versión 28.

La ejecución CI registró dos consecuencias del manifiesto obsoleto:
- `DATABASE_VERSION_MISMATCH`: el manifiesto v0.4.2 declara una versión anterior a la del adaptador.
- `UNMAPPED_RUNTIME_STORE`: el manifiesto antiguo no incluye `narrative-neural-sequence-memories`, que el adaptador ya crea.

Además, la prueba que modifica la versión base para comprobar el detector fallaba porque incrementaba 27 a 28, igualando accidentalmente la versión real del adaptador.

## Corrección

- La prueba ahora lee `storage_mapping_v0.4.3.json`, la misma versión fijada por el auditor de implementación.
- La prueba de divergencia sigue incrementando la versión base y ahora comprueba una discrepancia real (29 frente a 28).
- No se altera el adaptador, la migración IndexedDB, los almacenes ni los datos persistidos.

## Evidencia

- La ejecución CI de PR #473 reportó los dos códigos anteriores en la prueba de auditoría.
- El manifiesto v0.4.3 declara `database_version: 28` y el almacén `narrative-neural-sequence-memories`.
- El adaptador declara `DATABASE_VERSION = 28` y crea ese almacén.
- La corrección queda pendiente de nueva ejecución CI en la rama apilada.

## Alcance

Este cambio sincroniza la prueba con el manifiesto físico vigente. No demuestra por sí solo el rendimiento ni la calidad de las capacidades neuronales; solo elimina una auditoría ejecutada contra una versión obsoleta del esquema.

## Resultado CI posterior a la corrección

Ejecución Motor Literario TypeScript #47790716222:
- La prueba `todas las tablas del motor tienen almacenes IndexedDB declarados y creados` pasó.
- La prueba `detecta una versión IndexedDB distinta entre manifiesto y adaptador` pasó.
- La suite completa terminó con 1.641 pruebas aprobadas y 72 fallidas en otros módulos del Motor Literario. Por tanto, esta corrección elimina el falso fallo de manifiesto, pero no deja verde el paquete completo.
- En varias pruebas fallidas se observó un rechazo temprano por ausencia de `epistemicFrame` obligatorio en observaciones de fixture; otras presentan diferencias de contrato/expectativa. Requieren una migración de fixtures y revisión por módulo, sin relajar la validación epistémica para ocultar errores.

El estado global de CI sigue siendo fallido hasta resolver esos 72 casos. No se declara el Motor Literario terminado.
