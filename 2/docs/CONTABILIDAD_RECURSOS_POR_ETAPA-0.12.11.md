# Contabilidad de recursos por etapa — 0.12.11

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.11  
**Runner:** 0.2.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** implementado y validado en CI específica 2→3 sobre commit `90c0d8291ad4cedd10e5ba25acd32e18ca8480b4`; compilación, 447 pruebas de Área 2, 778 de Área 3 y 8 pruebas de integración aprobadas.

## Campos nuevos
- `inputArtifactCount`: artefactos sanitizados entregados al handler.
- `inputPayloadUtf16Units`: unidades UTF-16 de claves y valores string de payloads de entrada.
- `validatedOutputArtifactCount`: artefactos de salida validados completamente.
- `validatedOutputPayloadUtf16Units`: unidades UTF-16 de claves y valores string de las salidas validadas.

## Semántica
El coste de entrada se atribuye por etapa consumidora; un artefacto compartido se vuelve a contar para cada handler que lo recibe. La salida se contabiliza solo después de validar proyecto, revisión, alcance y clonar JSON. Si una etapa termina en `partial`, se informa el trabajo validado aunque sus artefactos se descarten. Ante varias salidas, un error posterior conserva solo el conteo de las salidas ya validadas.

`durationMs` mantiene el significado anterior: tiempo de invocación/espera del handler medido con el reloj monotónico del caller; no incluye toda la validación y serialización posterior. `payloadUtf16Units` global conserva la función de presupuesto acumulado.

El tamaño UTF-16 incluye claves de objetos y valores string. Omite números, booleanos, null, delimitadores JSON y overhead de objetos. **No equivale a bytes UTF-8, RAM, CPU, asignaciones ni latencia de hardware.**

## Pruebas y límites
Se prueba contabilidad de etapa completa, salida parcial descartada y atribución independiente en un DAG de dos etapas. Persistencia, reanudación, concurrencia, caché, invalidación, y autenticación de productor siguen pendientes. La integración real `resolveNarrativeDialogueParticipants` requiere cambios del host fuera de `2/` y no se simula como E2E real en los tests con fixture.

La validación typecheck/build/suite quedó aprobada. La CI global del commit integrado `b1d801841bc63b748c5b5c857cc4e265663994ae` [#46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095) pasó: Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración 14/14.


El primer intento global previo al merge (#46354066877) falló por seis errores TypeScript en `src/text-document-stream-reader.ts`, fuera del alcance de `2/**`. El commit integrado `b1d801841bc63b748c5b5c857cc4e265663994ae` pasó después la CI global [#46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095): typecheck/build, Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración 14/14.
