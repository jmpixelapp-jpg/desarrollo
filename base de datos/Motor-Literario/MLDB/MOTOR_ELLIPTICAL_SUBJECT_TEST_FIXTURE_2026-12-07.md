# Motor Literario — fixture epistémico en pruebas de sujeto elíptico

Fecha: 2026-12-07
Rama: `fix/motor-elliptical-subject-test-epistemic-fixture-20261207`

## Hallazgo

La suite del Motor Literario requiere que cada observación declare explícitamente su `epistemicFrame`. El módulo `narrative-elliptical-subject-discovery` rechaza observaciones sin ese campo para evitar propagar sujetos desde creencias, hipótesis o discurso referido como si fueran hechos narrados.

El helper de fixture `observation()` de `narrative-elliptical-subject-discovery.test.mjs` no declaraba ese campo, por lo que las pruebas que pretendían modelar narración objetiva fallaban antes de alcanzar la lógica que querían probar.

## Corrección

Se declara `epistemicFrame: "narrator-asserted"` en el helper común. Las pruebas que sobrescriben explícitamente el marco (por ejemplo, `character-belief`) mantienen ese valor y continúan comprobando el rechazo conservador.

No se modifica la validación de producción ni se rebajan los requisitos epistémicos.

## Estado

- Corrección de fixture implementada.
- CI pendiente.
- Esta corrección solo resuelve el helper de este archivo; no se atribuye que solucione las demás fallas de Motor Literario.
