# Demo ejecutable de coherencia narrativa global

**Estado:** escenario de integración local implementado; no equivale a validación lingüística ni a comprensión de corpus real.  
**Fecha:** 2026-12-01  
**Alcance:** exclusivamente `3/`.

## Objetivo

Demostrar que Área 3 puede recibir un snapshot documental y anotaciones narrativas explícitas, resolver el documento mediante el proveedor del anfitrión, despachar la operación solicitada y producir una señal de coherencia global con evidencia verificable.

## Escenario original de prueba

El texto de demostración fue escrito desde cero para este repositorio:

> Mara guardó la llave en el cajón. Más tarde, Mara afirmó que nunca tuvo la llave.

Se suministran dos observaciones anotadas explícitamente por fuentes de auditoría distintas y un vínculo `contradicts`. La demo **no** pretende que Área 3 descubra por sí sola esas observaciones a partir del texto; comprueba la composición de entradas ya anotadas y la auditoría de coherencia que le corresponde.

## Ejecución

Desde `3/`:

```sh
npm run build
node scripts/run-global-coherence-demo.mjs
node --test tests/literary-global-coherence-demo.test.mjs
```

El script usa `LiteraryOperationExecutor`, `createSnapshotLiteraryHandlerRegistry`, el proveedor documental y el handler integrado `narrative-global-coherence-audit`. No usa red, servicios, modelos ni dependencias de runtime externas.

## Criterios comprobados

- El executor resuelve exactamente el proyecto y documento solicitados.
- El DTO declara contrato, productor, proyecto, documento y revisión coincidentes.
- Cada fragmento conserva offsets UTF-16 y coincide exactamente con `snapshot.text.slice(start, end)`.
- Se indexan dos observaciones de auditorías distintas y un vínculo explícito.
- La salida incluye `explicit-observation-contradiction`.
- La prueba exige estado `completed` y ausencia de advertencias/omisiones.

## Límites

- El texto y las anotaciones son sintéticos y originales; solo sirven para QA.
- No se acredita corpus humano, derechos, revisión lingüística ni cobertura de ninguno de los 30 idiomas.
- No se demuestra extracción automática de personajes, eventos, contradicciones ni causalidad.
- La demo cubre un único snapshot y una sola operación.
- El vínculo contradictorio es una anotación de entrada; el auditor no decide si la contradicción es un error del autor o una revelación intencional.

## Siguiente paso

Ampliar el escenario a una composición narrativa con DTOs reales versionados de Área 2 (sin importar su código), cuando el productor de afirmaciones/eventos esté disponible y su contrato esté aprobado. Mantener la separación entre anotaciones explícitas, inferencias y ambigüedades.
