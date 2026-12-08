# DATA-209 — separar la cola de descubrimiento de las obras ya aprobadas

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — adquisición de corpus externo Wikisource  
**Estado:** corrección y prueba añadidas; CI pendiente.

## Incidencia detectada

La ejecución de descubrimiento de pins posterior a DATA-206 falló antes de acceder a Wikisource. El validador de `discover-wikisource-candidate-pins.mjs` rechazó el catálogo porque incluía tres registros con estado `approved-pinned-exact-page-and-ai-rights-review`.

Esas tres obras ya tienen su revisión y pin en `wikisource-ai-review-manifest-2026-12-08.json`; no deben volver a aparecer como candidatas pendientes de descubrimiento.

## Corrección

- Se retiran del catálogo de descubrimiento los registros aprobados árabe, turco e indonesio.
- Se conservan intactos sus pins, licencias, evidencias y revisiones en el manifiesto de adquisición aprobado.
- Se mantienen 30 candidatos pendientes en la cola de descubrimiento.
- Se añade una prueba que impide volver a mezclar registros aprobados con candidatos pendientes.

## Seguridad

El catálogo de descubrimiento solo obtiene metadatos (page ID, revision ID y licencia); no descarga texto ni autoriza entrenamiento. La admisión de corpus sigue dependiendo del manifiesto de derechos por obra y del workflow específico de adquisición.

## Reejecución

Tras integrar esta corrección, la ejecución de descubrimiento debe volver a pasar la validación y consultar solo las 30 candidaturas pendientes. La adquisición y el entrenamiento DATA-206 permanecen separados y conservan su gate de licencias.
