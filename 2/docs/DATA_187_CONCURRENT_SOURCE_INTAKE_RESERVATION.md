# DATA-187 — reserva exclusiva del slot ante recepciones concurrentes

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** CI Área 2→3 aprobada sobre el commit `e706a50c3764de942ef186da4046f1a4e416fae4`.

## Riesgo concreto encontrado

En `persistOriginalSourceCorpusToIntake`, el flujo anterior abría primero `documents.jsonl` y después intentaba crear `resource.json` con exclusividad (`wx`). Dos procesos podían abrir el mismo documento vacío. Si el segundo perdía la creación exclusiva de `resource.json`, el `catch` del segundo proceso ejecutaba `truncate(0)` sobre el documento que el primer proceso podía estar escribiendo.

La condición era especialmente peligrosa porque el segundo proceso no era propietario de la recepción que intentaba revertir.

## Corrección implementada

- Se reserva primero `resource.json` mediante creación exclusiva `wx`.
- Solo el proceso que crea esa reserva puede abrir `documents.jsonl` para escribir.
- Los procesos competidores fallan en la reserva antes de adquirir un descriptor de `documents.jsonl`; por tanto, no pueden truncar la entrega ganadora durante rollback.
- Se introduce `documentWriteStarted`; el rollback solo trunca `documents.jsonl` cuando este proceso alcanzó realmente el inicio de su propia escritura.
- Si el archivo dejó de estar vacío antes de empezar la escritura propia, el proceso cancela la recepción, elimina únicamente su reserva y preserva los bytes ajenos.

## Prueba concurrente añadida

La prueba `ingest-source-corpus-jsonl-cli.test.mjs` prepara un workspace temporal y lanza 12 recepciones simultáneas válidas sobre el mismo tag/familia:

- exactamente 1 intento debe completar la recepción;
- los otros 11 deben rechazarse por reserva/datos existentes;
- `documents.jsonl` debe coincidir byte por byte con el JSONL original ganador;
- `resource.json` debe conservar el resourceId y el SHA-256 esperados;
- la auditoría posterior debe detectar un único slot recibido, con tres documentos y revisión humana pendiente.

Los bytes y las claves usados por esta prueba son fixtures sintéticos de test. No son corpus humano real ni modifican espacios privados persistentes.

## Seguridad y alcance

- No se sobrescribe un slot existente.
- No se elimina contenido que no haya escrito el proceso propietario.
- El control de autoría humana firmada, catálogo de tags, derechos, privacidad, hashes y auditoría posterior se conserva.
- No se cambia la política de fuentes externas ni las puertas G-DATA-30/G-EXTRACT-30.
- No se han modificado manuscritos ni datos reales del usuario.

## Validación CI observada

- Workflow Área 2→3 [#47468297619](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47468297619), HEAD `e706a50c3764de942ef186da4046f1a4e416fae4`: **SUCCESS**.
- Build de Área 2 y Área 3: success.
- Preparación del workspace 30 idiomas/97 tags/194 slots, auditoría del intake y auditoría de calidad del corpus original asistido por IA: success.
- Suite de Área 2: **1.296/1.296 pruebas aprobadas, 0 fallidas**. La nueva prueba de concurrencia es la prueba 556 y pasó en 937,9 ms.
- Suite de Área 3: **2.718/2.718 aprobadas, 0 fallidas**.
- Integración real Área 2→3: **16/16 aprobadas, 0 fallidas**.
- Adquisición externa, minería y exportación de cola permanecieron skipped conforme a la política vigente; no se adquirió material externo.
- Workflow transversal [#47468297671](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47468297671) falló antes de ejecutar Área 2 por errores TypeScript en `1/src/language-document-runtime.ts` y `1/src/language-semantic-relations.ts`, ajenos a DATA-30.

## Próximos pasos

1. Resolver por separado los errores de Área 1 que bloquean el workflow transversal.
2. Conservar la PR #350 abierta hasta completar los checks requeridos de integración general.
3. No declarar datos humanos recibidos por el hecho de preparar los 194 espacios de intake.
