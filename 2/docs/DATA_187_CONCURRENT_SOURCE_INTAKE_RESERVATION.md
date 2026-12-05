# DATA-187 — reserva exclusiva del slot ante recepciones concurrentes

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en PR #350; CI del nuevo HEAD pendiente.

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

## Validación pendiente

Ejecutar build y suite de Área 2, además del workflow Área 2→3, sobre el HEAD que incluye DATA-187. El resultado anterior de DATA-186 no se extrapola a esta nueva corrección.

## Próximos pasos

1. Confirmar que la prueba concurrente pasa repetidamente en CI.
2. Revisar que el workflow completo Área 2→3 sigue verde.
3. Mantener PR #350 abierta hasta terminar los checks transversales obligatorios.
