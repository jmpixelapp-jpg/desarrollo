# Demo ejecutable de coherencia narrativa global

**Estado:** pipeline ampliado; ejecución npm/CI pendiente de confirmación  
**Fecha:** 2026-12-01  
**Ámbito:** exclusivamente `3/`

## Objetivo

Demostrar el recorrido de una operación de coherencia global de Área 3 desde un snapshot documental hasta la auditoría, usando la adaptación de hallazgos editoriales tipados y el registro real de handlers.

## Escenario original de prueba

Texto sintético original:

> Mara guardó la llave en el cajón. Más tarde, Mara afirmó que nunca tuvo la llave.

El script crea dos hallazgos editoriales mediante `createEditorialFinding`, cada uno con evidencia exacta y procedencia explícita. Los hallazgos pasan por `adaptEditorialFindingsForGlobalCoherence`, que los convierte en observaciones globales manteniendo auditoría, sujeto, cronología y evidencia. El anfitrión declara una relación `contradicts` explícita entre las observaciones. La operación se ejecuta mediante `LiteraryOperationExecutor`, el proveedor documental y `createSnapshotLiteraryHandlerRegistry()`.

La demo **no** afirma que Área 3 descubra automáticamente la posesión, el personaje ni la contradicción a partir del texto. Comprueba el recorrido de integración cuando existen hallazgos editoriales ya anotados.

## Ejecución

Desde `3/`:

```sh
npm run demo:coherence
node --test tests/literary-global-coherence-demo.test.mjs
```

El script compila con el build del paquete y usa el runtime ya declarado. No necesita red ni servicios de análisis externos.

## Criterios comprobados por la prueba

- El adaptador editorial produce exactamente dos observaciones y no omite hallazgos.
- El transporte identifica el productor `demo-editorial-findings-adapter-v1`.
- El executor resuelve exactamente el proyecto y documento solicitados.
- Se indexan dos observaciones de auditorías distintas y un vínculo explícito.
- La salida incluye `explicit-observation-contradiction`.
- Los offsets UTF-16 corresponden a fragmentos exactos del snapshot.
- La prueba exige estado `completed` y ausencia de advertencias/omisiones.

## Límites

- El texto y las anotaciones son sintéticos y originales; sirven solo para QA.
- No acreditan corpus humano, derechos, revisión lingüística ni cobertura de ninguno de los 30 idiomas.
- No se demuestra extracción automática de personajes, eventos, contradicciones ni causalidad.
- El vínculo contradictorio es una anotación de entrada; el auditor no decide si la contradicción es un error del autor o una revelación intencional.
- No se implementa aquí creación de idioma ficticio, render cartográfico ni generación visual; esas capacidades no deben inferirse de esta demo de Área 3.

## Procedencia y dependencias

Se reutilizan únicamente módulos propios ya exportados por Área 3. No se añaden paquetes, SDK, modelos, APIs ni servicios externos. El escenario y sus anotaciones fueron redactados desde cero para este repositorio.

## Siguiente paso

Ejecutar build y pruebas en CI; después, sustituir el fixture de anfitrión por DTOs versionados emitidos por productores reales cuando las áreas responsables los publiquen y validen. Mantener separadas las observaciones apoyadas, ambiguas y candidatas.
