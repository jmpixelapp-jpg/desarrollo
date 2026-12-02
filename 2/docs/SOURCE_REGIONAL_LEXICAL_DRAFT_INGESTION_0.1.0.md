# DATA-35 — Ingesta de borradores léxicos regionales 0.1.0

**API:** `ingestSourceRegionalLexicalDraftResource(input)`  
**CLI conectado:** `npm --prefix 2 run ingest:own-data -- --project-id ID`  
**Archivo de origen:** `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`  
**Paquete Área 2:** 0.12.86

## Propósito

Incorporar al intake de Área 2 una familia de datos que antes quedaba fuera: candidatos léxicos regionales creados para los 67 tags adicionales de los 30 paquetes de Área 1. El importador no los convierte en recursos activos ni los mezcla con el léxico base. Es una vía explícita de recepción/observación de borradores no registrados, no una aprobación lingüística.

## Contrato

El importador verifica los bytes exactos del JSONL, byteLength, SHA-256, UTF-8, LF final, ausencia de CR, límites de tamaño/filas, esquema exacto, unicidad de IDs/tags, igualdad de languageTag/variantTag, correspondencia del código base (incluidos nb/nn → no), autoría asistida original, política sin datasets de terceros y estados de revisión pendientes.

Se exige que cada ejemplo contenga la forma observada y que el contenido no esté vacío, tenga Unicode bien formado y no exceda los límites. El lote debe coincidir con los tags regionales derivados de `targetVariantTags` de los manifiestos; no se usa una lista copiada ni se asume que los tags futuros son idénticos.

## Revisión de script y dirección

Los `scriptCodes` deben ser una lista de etiquetas ISO 15924 de cuatro caracteres, no vacía y sin duplicados. La dirección debe ser `rtl` para escrituras árabe/hebreo y `ltr` para las demás escrituras observadas en este lote. El importador conserva el registro como bloqueado si esa metadata no es válida; no inventa el script por el idioma ni lo hereda de otra variante.

En el lote actual de 67 filas:
- 65 candidatos tienen scripts/direcciones estructuralmente utilizables;
- 2 filas quedan bloqueadas: `nb-NO` y `nn-NO`, porque omiten `languageName` y contienen `scriptCodes: [null]`;
- ambas filas permanecen identificadas por tag y razón `invalid-script-codes`, sin corregir ni reescribir la fuente.

El estado global de la ingesta es por tanto `partial-unregistered-draft`, aunque los 67 tags estén presentes: presencia de fila no equivale a metadata válida.

## Salida y privacidad

La API devuelve candidatos completos para un consumidor explícito y estados por tag/idioma. La CLI solo publica un resumen sanitizado: cantidad de candidatos/bloqueados, tags faltantes/sobrantes, digest, tamaños, estado y razones de bloqueo. No imprime lemas, glosas, ejemplos ni texto fuente.

La lectura usa la ruta relativa fija bajo el directorio autorizado de Área 1 y el lector local existente, que rechaza rutas que escapan del root, symlinks, archivos no regulares y tamaños inválidos. No modifica Área 1, ni copia ni publica el JSONL.

## Separación de estados

Todos los registros siguen marcados como:
- asistidos por IA y redactados directamente como borradores originales del proyecto;
- revisión nativa y de uso regional pendiente;
- derechos/privacidad pendientes de revisión;
- no gold y no corpus empírico;
- fuera de `manifest.resources`.

El resultado conserva `packageIntegration: false` y `gateEffect: "none"`. No se incrementan G-DATA-30, G-EXTRACT-30 ni RUNTIME-30; no se abre interpretación. Tampoco se declara que un candidato sea exclusivo o representativo de la región indicada.

## Pruebas

Las pruebas unitarias cubren integridad, tags/idiomas, alias noruegos, script faltante, dirección, duplicados, payload repetido, esquema, JSONL malformado y prevención de promoción de revisión. La prueba de integración del intake real verifica 67 tags, 30 códigos base, 65 candidatos, dos bloqueados y ausencia de lemas/ejemplos en el informe de CLI.

Los tests usan filas técnicas sintéticas para el contrato. La lectura del staging es el recurso propio real recibido desde Área 1; las pruebas no validan la naturalidad de sus formas ni sustituyen la revisión humana regional.


## Validación posterior al merge

**CI posterior al merge:** Área 1 1131/1131 y Área 2 951/951; builds y auditorías de Áreas 1/2 correctos. El build de Área 3 queda bloqueado por TS2345 en `3/src/narrative-document-continuity.ts:148` y TS7006 en `3/src/narrative-pronoun-continuity-context.ts:63` y `3/src/narrative-pronoun-dialogue-bridge.ts:90,100`. El intake regional produjo 65 candidatos y bloqueó `nb-NO`/`nn-NO` por `languageName` ausente y `scriptCodes:[null]`. `gateEffect:none`; no corpus empírico ni gold.
