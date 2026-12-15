# Guardas de política del entrenamiento neuronal — 2026-12-15

**Área:** COMPRENSIÓN-30  
**Rama:** `main`  
**Política aplicable:** adenda operativa de 2026-12-12 en `PROJECT_PERMISSIONS.md` y `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`.

## Cambio implementado

Se alinearon las rutas ejecutables del entrenamiento neuronal con la política vigente:

- `scripts/train-narrative-neural-relations.mjs` exporta y ejecuta `assertComprehension30TrainingDataPolicy` antes de particionar o entrenar el paquete.
- `src/narrative-neural-relation-pair-engine.ts` rechaza `external-corpus` también en el motor directamente invocable, para evitar eludir la guarda del script.
- El entrenador privado solo admite `project-original`; rechaza fuentes externas, fixtures sintéticos y filas sin procedencia admitida.
- Se añadieron pruebas para permitir datos `project-original`, rechazar `external-corpus`, rechazar `synthetic-test`, rechazar paquetes vacíos/malformados y comprobar el rechazo directo del motor.

## Evidencia Git

- `dac7377f7b6163ae2ddd0def4a2a7a94af57f566` — guarda en el entrenador privado.
- `540782f99f9edac2ae09600b0e49cfb061a92bf6` — pruebas de política del entrenador.
- `24e9dfbd1b51d9a4ecc978d0914453a247ee1925` — guarda dentro del motor neuronal.
- `abadaa5e96b59547b1a02c2039c8b085cbbf0f3d` — prueba del rechazo directo del motor.

## Estado de verificación

- Los cuatro archivos de implementación/prueba se volvieron a leer desde `main`; las guardas y los tests añadidos están presentes.
- La consulta de GitHub Actions para los eventos `push` y `pull_request` del último commit no devolvió una ejecución asociada. Por tanto, **estas nuevas pruebas todavía no se declaran ejecutadas**.
- La integración Área 2→3 #49532639131, anterior a estos cambios, completó su job consumidor/productor con `success`; no valida los commits de esta adenda.
- No se ejecutó entrenamiento, no se generó checkpoint y no se publicaron datos.

## Límite de capacidad

Este cambio es una corrección de gobernanza técnica, no una mejora demostrada de comprensión narrativa. El motor de relaciones existente sigue siendo un modelo de pares de eventos; no acredita comprensión de documentos completos, ni competencia lingüística 30/97. La disponibilidad de datos originales del proyecto admitidos y la evaluación controlada siguen siendo dependencias para el entrenamiento de producción.

## Actualización de verificación — 2026-12-15

Después de la primera consulta sin ejecución asociada, el commit de indexación disparó GitHub Actions y se completó la validación del código anterior:

- Área 3 Literary Analysis Quality #49532961107: **SUCCESS**. Type-check aprobado; build y suite automatizada completados con success. El job #152501783870 terminó success.
- Área 2→3 narrative integration #49532961136: **cancelled**; no se declara integración aprobada para este HEAD.
- Cross-area contract integration #49532961378: **cancelled**; no se declara integración transversal aprobada para este HEAD.

Por tanto, las pruebas nuevas de Área 3 sí quedaron ejecutadas dentro de la suite global y pasaron. Los gates de integración entre áreas permanecen sin verificación en esta tanda.


## Actualización de endurecimiento del RNN y CI — 2026-12-15

- También se cerró el bypass en `src/narrative-neural-engine.ts` y `src/narrative-neural-sequence-engine.ts`: ambos rechazan corpus externos aunque se adjunten licencias, manifiestos o revisiones que aleguen autorización.
- `scripts/train-narrative-neural-sequence-from-external-package.mjs` se sustituyó por una puerta fail-closed. Las funciones de parseo, entrenamiento y ejecución rechazan antes de leer archivos o escribir artefactos.
- Se sustituyeron los tests antiguos que admitían entrenamiento con corpus externos y se añadieron regresiones de bloqueo para entrenamiento, calibración y evaluación.
- Área 3 CI #49533873438, job #152504946908: **SUCCESS**. Type-check, build y suite automatizada completados correctamente. Esta ejecución incluye el código y las pruebas de endurecimiento de motores, pero antecede a las últimas correcciones documentales del README/índice; no hubo cambios de código después de ese HEAD.
- Integración Área 2→3 #49533873493 y transversal #49533873313: **CANCELLED**. No se declara integración aprobada.
- El workflow DATA-77 #49533520740 pertenece al HEAD intermedio que tenía dos pruebas heredadas incompatibles; falló en la suite antes de iniciar entrenamiento, por lo que el entrenamiento, calibración y evaluación fueron omitidos. No se atribuye un resultado neuronal a esa ejecución.


## Cierre de rutas de preparación y entrenamiento externo — 2026-12-15

- El entrenador multitarea DATA-77 (`scripts/train-narrative-neural-multitask.mjs`) rechaza `COMPRENSION30_EXTERNAL_PACKAGE` al inicio, antes de leer los shards del proyecto o cualquier paquete externo. Su ruta normal consume solo los 1.940 escritos originales DATA-77.
- Se añadió `scripts/narrative-neural-training-policy.mjs` y regresión para comprobar que la configuración externa falla cerrada y que la ruta sin paquete externo sigue habilitada.
- Se deshabilitaron los procesadores de texto externo: `create-wikisource-sequence-manifest.mjs`, `prepare-narrative-neural-external-package.mjs` y `prepare-narrative-neural-reviewed-fragments.mjs`. Las funciones exportadas fallan antes de leer entradas o escribir salidas.
- `src/narrative-neural-external-package.ts` conserva los contratos de tipos, pero sus validadores fallan cerrados. Se reemplazaron las pruebas de admisión/procesamiento externo por regresiones de bloqueo; no se mantienen textos de terceros en fixtures.
- Los workflows `comprension30-external-narrative-training.yml` y `comprension30-private-external-training.yml` ya estaban deshabilitados a nivel de job (`if: false`). Se mantiene ese estado. El workflow DATA-77 incorpora un preflight explícito que rechaza cualquier variable de paquete externo y sigue entrenando únicamente datos originales propios.
- El workflow DATA-77 se amplió para activarse ante cambios en estas guardas y pruebas. La ejecución de entrenamiento aún debe observarse sobre el HEAD final; no se declara entrenamiento nuevo hasta que complete.
