# Tramos UTF-16 absolutos para el productor de participantes — 0.12.12

**Área:** 2 — Inteligencia narrativa
**Paquete/adaptador:** 0.12.12
**Adaptador de asignaciones:** 0.2.2
**Wire:** 1.0.0 (sin cambios)
**Contrato común:** 1.0.0 (sin cambios)
**Estado:** implementación y CI específica 2→3 aprobadas; la suite global tiene una incidencia única en Área 1.

## 1. Problema

El productor anfitrión resolveNarrativeDialogueParticipants admite baseOffset. Valida una evidencia local restando ese offset, pero sus resultados mantienen coordenadas UTF-16 absolutas. La versión 0.12.10 del puente rechazaba cualquier offset distinto de cero aunque la proyección ya validase contra el snapshot completo.

## 2. Contrato aceptado

- Sin baseOffset, producerInput.text debe ser idéntico a snapshot.text.
- Con baseOffset, debe ser entero seguro no negativo y el texto debe ser idéntico a snapshot.text.slice(baseOffset, baseOffset + text.length).
- El tramo queda dentro del snapshot y respeta el límite del productor de 2.000.000 unidades UTF-16.
- El inicio y final no pueden dividir un par sustituto UTF-16.
- Proyecto, documento y revisión deben coincidir exactamente antes de llamar al productor.
- Las listas densas de intervenciones, segmentos y entidades y maxAssignments conservan sus límites anteriores.
- El callback sigue siendo síncrono; Promise/thenables se rechazan.

## 3. Garantía de offsets y evidencia

El adaptador no suma ni resta offsets sobre el resultado. El productor anfitrión recibe baseOffset, lo usa internamente para validar contra el tramo y devuelve evidencias absolutas. Después, adaptNarrativeDialogueParticipantResolution valida cada evidencia mediante snapshot.text.slice(start, end) === excerpt. Un fragmento alterado, desplazado o de otra revisión se rechaza.

El uso de texto parcial no significa que el detector upstream haya encontrado todas las intervenciones del documento. complete indica que el productor procesó la lista de intervenciones suministrada. El handler consume solo referencias positivas con evidencia y no interpreta un conjunto vacío como prueba de ausencia.

## 4. Pruebas

Se añaden casos para:
1. aceptar un tramo cuyo offset aparece después de un carácter astral;
2. comprobar que el span de la evidencia y el finding pronominal conservan el offset absoluto;
3. rechazar fragmento sin baseOffset, slice que no corresponde, rango fuera de límites, offset fraccionario/negativo/inseguro y límites que dividen el par sustituto;
4. asegurar que todo error de preflight ocurre antes de llamar al callback.

## 5. Límites pendientes

- La función real anfitriona no se importa desde Área 2 ni se declara ejecutada; los tests del puente inyectan fixtures.
- La procedencia del callback no está autenticada criptográficamente.
- La cobertura semántica depende de las intervenciones que el host entrega al productor. complete no sustituye métricas de exhaustividad del detector.
- La integración real productor→Área 2→Área 3 sigue bajo propiedad del pipeline anfitrión.

La validación typecheck/build/suite debe registrarse para el commit 0.12.12; no se reutilizan resultados de 0.12.11.

## 6. Validación CI

- **Área 2→3:** [#46355638974](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355638974), success: typecheck/build, Área 2 449/449, Área 3 803/803, integración 2→3 9/9.
- **Global 1→2→3:** [#46355638973](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355638973): build/typecheck de las tres áreas y suites Área 2 449/449, Área 3 803/803, integración cruzada 15/15 correctos; Área 1 449/450 por una aserción del nuevo catálogo en `1/tests/language-catalog.test.mjs:134` (expected `unsupported-tag-shape`, actual `rejected`). El test y el archivo están fuera de `2/**`; no se editaron desde Área 2.
