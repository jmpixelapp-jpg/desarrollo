# DATA-173 — permisos privados de almacenamiento Common Voice

**Área:** Carpeta 1  
**Rama:** main  
**Fecha:** 2026-12-03  
**Estado:** implementación y suites de Área 1/ingesta batch aprobadas; integración transversal del commit en ejecución al publicar esta nota.

## Alcance

La protección de permisos aplicada al importador Tatoeba se extendió a los dos caminos Common Voice:

- importación individual: scripts/import-common-voice-transcripts.mjs;
- importación por manifiesto: scripts/import-common-voice-batch.mjs.

## Cambios

- Los directorios de salida nuevos se crean con modo POSIX 0700.
- Los JSONL de entrenamiento se crean con modo POSIX 0600.
- Los resúmenes de importación individual y los recibos agregados del lote se escriben con creación exclusiva (wx) y modo POSIX 0600.
- Los temporales existentes no se siguen ni se truncan; la creación exclusiva falla si ya existe el nombre temporal.
- Los dos importadores revalidan la ruta física de salida antes de crear carpetas, escribir metadatos o renombrar temporales, para mantener el bloqueo de symlinks que redirigen a carpetas versionadas.
- El comportamiento para directorios preexistentes no los cambia de permisos; no se ejecuta chmod recursivo sobre carpetas privadas ya existentes.

En Windows los bits POSIX no expresan ACL completas; los archivos heredan las ACL de la carpeta privada. El propietario debe conservar la raíz de salida en una ubicación con acceso limitado a su usuario.

## Pruebas

- tests/common-voice-transcript-import.test.mjs verifica el modo 0700 de la carpeta nueva y 0600 del JSONL/resumen individual.
- tests/common-voice-batch-import.test.mjs verifica el modo 0700 de la carpeta nueva, 0600 de cada JSONL/resumen y 0600 del recibo batch.
- La suite específica Common Voice también conserva las pruebas de symlink físico, allowlist exacta de release/licencia/locale, descarte de speaker IDs/audio/rutas/demografía y recuperación de lote parcial.

## Evidencia CI — 3 de diciembre de 2026

- Área 1 [#47054125479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125479): success; type-check/build, 1.898/1.898 pruebas, 0 fallos, benchmark aprobado y auditoría/preflight de los 30 idiomas.
- Common Voice batch [#47054125367](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125367): success; 28/28 pruebas de importación, privacidad y procedencia, más 7/7 pruebas del lector de entrenamiento.
- La integración cruzada [#47054125667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054125667) estaba aún en su suite final al registrar esta nota; no se declara éxito hasta la conclusión del workflow.

## Contabilidad y límites

Estas pruebas usan TSV sintéticos. No descargan paquetes Common Voice ni aumentan el número de transcripciones reales importadas. A la fecha de esta nota, el catálogo v27 contiene 27 locales base exactos y cuatro candidatos regionales; el número de paquetes Common Voice descargados/importados de verdad sigue en cero hasta que el propietario obtenga los paquetes y ejecute la importación privada local.

## Integración transversal final — 3 de diciembre de 2026

La integración [#47054522367](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47054522367) terminó **success** sobre el commit de código `cb2b948`: builds de las tres carpetas, auditoría de 30 idiomas, suites de las tres áreas, auditoría de 30 idiomas/97 variantes e integración real de contratos. Se verificó también el bloqueo de la raíz `acquired/` cuando se intenta redirigir mediante symlink a una carpeta versionada. La prueba omite la manipulación si la carpeta privada ya existe, para no tocar datos del propietario.


## Extensión al generador del manifiesto local — 2026-12-03

El manifiesto local Common Voice (que contiene rutas de TSV privados) ahora se crea con directorio nuevo `0700` y archivo temporal/final `0600` en POSIX. La escritura mantiene creación exclusiva y rename atómico. No se ejecuta chmod sobre directorios existentes. En Windows se depende de ACL heredadas de la carpeta privada; esto queda documentado y no se afirma que los bits POSIX equivalgan a ACL.


### Comprobación de permisos por nivel
La preparación del directorio del manifiesto ya no utiliza una creación recursiva única (cuyo modo no se aplica necesariamente igual a todos los niveles). Recorre los componentes ausentes y crea cada uno por separado con `0700`; el archivo temporal/final se mantiene en `0600`. Los directorios preexistentes conservan sus permisos y ACL.


### Symlink/junction del directorio de manifiesto
La creación de cada nivel valida primero el ancestro físico resuelto. Una ruta nominal externa que termina dentro del repositorio mediante symlink queda bloqueada antes de crear el manifiesto. La regresión comprueba que el destino versionado permanece intacto.


## Helper de permisos compartido — validación 2026-12-03

El helper `ensurePrivateOutputDirectory` centraliza la creación de cada nivel nuevo con modo POSIX `0700`, preservando los permisos de niveles que ya existían y rechazando symlinks físicos hacia rutas versionables. Se migraron Tatoeba, preparación privada, manifiestos y modelos n-gram, además de los importadores Common Voice. Los archivos temporales y finales mantienen `0600`.

La prueba del helper se ejecuta en Common Voice [#47069944607](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944607): **35/35 pruebas PASS**; lector 7/7. La integración global [#47069944676](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47069944676) terminó **success**: 1.922/1.922 Área 1, 1.110/1.110 Área 2, 2.303/2.303 Área 3 y 23/23 contratos.


### Delegación al helper compartido — 2026-12-03
El generador de manifiestos Common Voice dejó de mantener su propia copia del creador de directorios y delega ahora en `ensurePrivateOutputDirectory` del intake Tatoeba. Así los manifiestos, datasets y modelos comparten exactamente la misma validación física y creación nivel a nivel.
