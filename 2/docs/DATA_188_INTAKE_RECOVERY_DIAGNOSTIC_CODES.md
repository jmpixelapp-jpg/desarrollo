# DATA-188 — diagnósticos estables para recepciones incompletas

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación en PR #350; CI del nuevo HEAD pendiente.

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

## Próximos pasos

1. Validar la nueva suite en CI.
2. Conectar `diagnosticCode` y `recommendedAction` a la cola/panel de revisión sin exponer texto fuente, IDs o hashes.
3. Diseñar un comando de recuperación solo después de definir pruebas de bloqueo obsoleto, propiedad y preservación no destructiva.


## Regresión adicional de seguridad

La suite incluye un `documents.jsonl` que es un enlace simbólico hacia un archivo temporal externo al workspace. El auditor debe bloquearlo antes de leer el destino, devolver `slot-validation-failed` y `manual-review-preserve-files`, y no incluir el contenido marcador ni la ruta externa en el reporte. La prueba no incorpora corpus ni material de terceros.
