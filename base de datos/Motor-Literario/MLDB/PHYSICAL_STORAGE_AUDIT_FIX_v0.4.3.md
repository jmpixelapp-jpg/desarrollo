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
