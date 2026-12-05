# DATA-188 — diagnósticos estables para recepciones incompletas

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementado en PR #351; workflow Área 2→3 aprobado sobre HEAD `23b5783f09e96f1cb4e52a9f07e1791915a0ff20`.

## Problema operativo

La auditoría ya detectaba y bloqueaba restos de recepciones interrumpidas, pero los consumidores recibían principalmente mensajes de error variables. Eso dificultaba automatizar paneles, colas de revisión y procedimientos de recuperación sin interpretar texto libre.

## Cambio implementado

Cada slot de intake expone dos campos nuevos:

- `diagnosticCode`: código estable, sin contenido del documento ni identificadores internos.
- `recommendedAction`: `none` o `manual-review-preserve-files`.

Códigos introducidos:

| Código | Condición observada | Acción |
|---|---|---|
| `none` | Slot sin recepción ni anomalía | Ninguna |
| `receipt-resource-with-empty-payload` | Existe `resource.json`, pero `documents.jsonl` está vacío | Preservar y revisar |
| `receipt-resource-without-payload` | Existe declaración de recurso, pero falta `documents.jsonl` | Preservar y revisar |
| `receipt-payload-without-resource-metadata` | Hay JSONL, pero falta `resource.json` | Preservar y revisar |
| `receipt-resource-metadata-invalid` | Metadatos inválidos/corruptos en una recepción incompleta | Preservar y revisar |
| `slot-validation-failed` | Otro fallo de validación bloquea el slot | Preservar y revisar |

## Pruebas

Se amplían las pruebas de `original-source-intake-workspace.test.mjs` para cubrir:

- recurso existente con payload vacío;
- recurso presente y payload ausente;
- payload presente sin metadatos;
- metadatos JSON corruptos y payload vacío;
- slot realmente vacío, que debe conservar `diagnosticCode=none`;
- hash incorrecto, que debe producir diagnóstico genérico bloqueado.

Las pruebas comprueban también que los archivos privados no se imprimen en el reporte y que G-DATA-30/G-EXTRACT-30 no cambian.

## Recuperación segura

Los códigos son diagnósticos, no instrucciones de borrado. El auditor no elimina, reescribe, renombra ni reconstruye archivos. La acción recomienda preservar el material para revisión humana y recuperación explícita, porque el proceso puede haberse interrumpido en cualquier punto.

## Validación CI observada

Workflow Área 2→3 [#47469256614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47469256614), HEAD `23b5783f09e96f1cb4e52a9f07e1791915a0ff20`: **SUCCESS**.

- Build de Área 2 y Área 3: success.
- Preparación del workspace 30/97/194, auditoría de intake y auditoría de corpus: success.
- Suite Área 2: **1.297/1.297 pass, 0 fail**; test de metadatos corruptos 744 y estados incompletos adyacentes pasaron.
- Suite Área 3: **2.718/2.718 pass, 0 fail**.
- Integración real 2→3: **16/16 pass, 0 fail**.

El workflow transversal [#47469256611](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47469256611) compiló correctamente Áreas 1, 2 y 3, pero falló en la suite de Área 1: `1/tests/language-pragmatics.test.mjs`, tests 789–791. Los tres resultados observados fueron: no se generó el hallazgo de petición indirecta esperado; dos casos devolvieron estado `complete` donde el test esperaba `partial`. Esta suite pertenece a RUNTIME-30 y queda fuera del alcance de DATA-30; no se modificó.

## Próximos pasos

1. Conectar `diagnosticCode` y `recommendedAction` a la cola/panel de revisión sin exponer texto fuente, IDs o hashes.
2. Diseñar un comando de recuperación solo después de definir pruebas de bloqueo obsoleto, propiedad y preservación no destructiva.
3. Resolver en trabajo separado los tres fallos de `language-pragmatics.test.mjs` para completar el check transversal.
