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

## Segunda corrección de fixture detectada en CI

La misma suite identificó además que `narrative-open-thread-audit.test.mjs` contenía cuatro cadenas de prueba con saltos de párrafo literales dentro de comillas dobles, lo que provocaba `SyntaxError: Invalid or unexpected token` antes de ejecutar las pruebas del archivo. Se sustituyeron por escapes explícitos `\\n\\n`, conservando exactamente el texto y offsets esperados. La validación de producción no se modifica.

Ambas correcciones son de fixtures de prueba; el CI de la rama sigue pendiente. No se afirma que resuelvan las demás fallas del Motor Literario.

## Ajustes de expectativas y offsets tras la segunda CI

La ejecución #47793244217 redujo los fallos de la suite a 52 (1.668 aprobadas), y permitió aislar tres detalles de fixtures adicionales:
- El validador rechaza la evidencia del sujeto ajena al documento antes de la comprobación posterior; la prueba ahora comprueba el mensaje específico de evidencia de sujeto gramatical.
- Dos fixtures pronominales tenían offsets UTF-16 desplazados un carácter (30–34 en vez de 29–33); se corrigieron para que el test llegue a validar la identidad/pronombre y no falle antes por span.
- El módulo de hilos abiertos formula el límite como `no una confirmación automática`; el test ahora comprueba esa redacción conservadora sin cambiar la lógica.

Estas correcciones son solo expectativas/datos de prueba. La suite del Motor Literario sigue con fallos independientes que no se atribuyen a esta PR.

La CI #47793905808 bajó a 48 fallos (1.672 aprobadas). Se detectó que una sustitución de expectativas había afectado al test de revisión obsoleta en lugar del test de evidencia de sujeto externo. Se corrigieron por separado: revisión/documents inválidos esperan el error de observación fuera de la misma revisión; evidencia de sujeto de otro documento espera el error específico de evidencia de sujeto. Esta corrección vuelve a ser solo de expectativas de test.
