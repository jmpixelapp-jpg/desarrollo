# DATA-32 — reclamar sourceId y texto antes de validar/importar el recurso

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.83  
**Preflight:** 0.9.0  
**Estado:** implementación, regresiones y documentación comprometidas; CI pendiente de verificación.

## 1. Hallazgo

DATA-27 comparaba sourceId y SHA-256 del texto entre tags BCP 47, pero el preflight llenaba esos mapas solo después de que ingestSourceCorpusJsonlResource devolvía una ingesta completa. Esto dejaba fuera de la comparación toda fila de un recurso que fallara antes o durante la importación.

Ejemplos reproducibles:
- El primer JSONL contenía sourceId/texto repetidos, pero resource.json declaraba un SHA-256 incorrecto. El primer slot quedaba bloqueado antes del importador y sus claims no se registraban.
- El primer JSONL contenía filas parseables, pero faltaba resource.json. El slot quedaba bloqueado por metadata ausente y sus claims tampoco participaban en DATA-27.

En cualquiera de esos casos, una segunda variante podía reutilizar la misma fuente o el mismo texto y no quedar bloqueada por colisión transversal.

## 2. Cambio

Se incorpora un escaneo preventivo de identidad sobre el texto JSONL decodificado, antes de fallar por metadata ausente, BOM, hash de bytes, metadatos incompletos o validación integral del importador.

Para cada línea JSON que se puede parsear dentro de los límites del contrato, el preflight registra separadamente:
- sourceId cuando es una cadena no vacía, de hasta 128 unidades UTF-16, recortada y sin caracteres de control;
- SHA-256 del campo text cuando es texto no vacío, bien formado en Unicode y no supera el límite por documento.

El digest se calcula con sha256Utf8 del proyecto, la misma primitiva usada por el importador. Los claims quedan asociados al tag/familia del slot en el que se recibió el archivo. Un registro incompleto puede aportar el claim que sí sea parseable (por ejemplo, sourceId aunque text no sea válido). Las líneas JSON que no se pueden parsear no aportan claims.

Los mapas permanecen solo en memoria. El informe no serializa sourceId, hash de texto ni manuscritos. La comparación sigue bloqueando todos los slots cuando sourceId o texto exacto aparecen entre tags distintos, sin cambiar las reglas de reutilización autorizada de un mismo titular interno.

## 3. Orden del flujo

El preflight ahora:
1. Lee los bytes del JSONL dentro del límite del recurso.
2. Intenta decodificar UTF-8 sin descartar la posibilidad de reclamar resourceId si la decodificación falla.
3. Lee y registra resourceId cuando resource.json existe.
4. Registra sourceId y huellas exactas de texto desde filas JSON parseables antes de elevar errores de metadata/hash/importador.
5. Valida familia/tag/ruta, UTF-8, byteLength y SHA-256.
6. Invoca el importador completo y calcula métricas de extracción.
7. Combina todos los mapas de identidad y bloquea cada slot afectado.

Se elimina el registro tardío de sourceId/texto a partir de ingestion.documents. El escaneo preventivo es la única fuente de los mapas DATA-27, evitando duplicación de claims y permitiendo detectar recursos inválidos.

## 4. Regresiones

Se incorporan dos pruebas:
1. Primer slot con SHA-256 incorrecto y sourceId/texto repetidos en otro tag con payload válido. Ambos slots deben acabar blocked, con un grupo de sourceId duplicado y otro de texto duplicado; el primer slot mantiene su diagnóstico de hash; el informe no revela IDs ni textos.
2. Primer slot con JSONL parseable pero sin resource.json y segundo tag con los mismos sourceId/texto y payload válido. Ambos slots quedan blocked; los dos grupos de duplicación y los dos slots afectados se contabilizan; el informe no revela el contenido.

Se mantienen las pruebas DATA-30/31 para resourceId declarado sin payload, resourceId entre familias, y ausencia legítima de los dos archivos.

## 5. Límites

El escaneo preventivo solo reclama identidades que puede recuperar de líneas JSON parseables dentro de los límites por línea y documentos del contrato. No interpreta texto, no detecta paráfrasis/traducciones, no acredita procedencia o derechos, no autentica autoría humana, no verifica la competencia de revisores y no sustituye la firma Ed25519. No crea corpus, texto sintético ni contenido de terceros.

## 6. Resultado empírico y puertas

No se ha recibido ni creado corpus con DATA-32. G-DATA-30 permanece **0/30**, G-EXTRACT-30 integral **0/30**, corpus literario/dialogal humano **0**, interpretación **BLOQUEADA**. Los slots sin originales permanecen not-received. Esta protección solo evita contabilizaciones incorrectas; no suma cobertura.

La siguiente acción de adquisición real sigue siendo recibir originales internos, independientes y autorizados para los tags/familias, completar procedencia/derechos/privacidad, obtener revisión humana independiente, registrar recursos en Área 1 e iniciar ingesta firmada en Área 2.

## 7. Commits

- Escaneo preventivo de sourceId/texto: `0b560b6f385d4a87e6c0ca4733eb7a9f4faa12cf`.
- Regresiones hash incorrecto y metadata ausente: `7b225e8d9f2267554217ed65a6db670e743628a7`.
- Informe 0.9.0: `aeddedb76b4e7cd76f029b7fe79495ced843faf3`.
- Aserciones de versión: `06d637ddcd3a4a7bb74adfe3e121e556a1a572e1`.
- Paquete 0.12.83: `42eeb6b0b38474c5fc3df2a6f20204c2206067a9`.

**Validación:** no se declara build, typecheck ni suite aprobados hasta consultar la ejecución del CI correspondiente al HEAD exacto.
