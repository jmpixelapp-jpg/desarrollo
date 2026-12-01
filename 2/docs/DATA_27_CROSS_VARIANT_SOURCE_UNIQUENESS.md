# DATA-27 — control de reutilización entre variantes en la recepción original

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de señales de fuente  
**Paquete:** 0.12.75  
**Estado:** implementado; CI específica Área 2→3 aprobada.

## 1. Riesgo que se corrige

El importador JSONL existente valida duplicados dentro de un recurso y dentro de una variante. Sin una comprobación global del lote, una misma fuente o un texto copiado literalmente podía aparecer en dos tags BCP 47 diferentes, superar por separado sus mínimos locales y producir una apariencia engañosa de cobertura regional/multilingüe.

Las variantes no pueden considerarse adquisiciones independientes por reutilizar el mismo texto o identidad de fuente.

## 2. Nuevo control transversal

El preflight DATA-26 compara en memoria todos los documentos recibidos en los 194 slots:

1. Agrupa `sourceId` entre todos los slots y detecta cuando un identificador aparece bajo más de un tag BCP 47.
2. Agrupa SHA-256 del texto literal y detecta cuando el mismo texto aparece en más de un tag BCP 47, aunque los `sourceId` declarados sean distintos.
3. Bloquea todos los slots afectados por cada conflicto, no solo la segunda aparición.
4. Marca `meetsStructuralMinimum=false` en esos slots, añade el motivo genérico a `missingRequirements` y cambia su estado a `blocked`.
5. Conserva los documentos recibidos como contabilidad de entrada, pero no los considera aptos para preflight.
6. No escribe los identificadores ni los hashes de cada texto en el informe. Solo emite contadores de grupos y slots afectados.

Los campos nuevos del informe v0.2.0 son:
- `crossVariantDuplicateSourceGroupCount`: grupos de sourceId que aparecen en más de un tag.
- `crossVariantDuplicateTextGroupCount`: grupos de SHA-256 de texto repetido en más de un tag.
- `crossVariantConflictSlotCount`: slots afectados por al menos uno de esos conflictos.

Cada slot incluye `crossVariantDuplicateSourceCount` y `crossVariantDuplicateTextCount`.

## 3. Regla y límites

El control es por tag BCP 47, no por el idioma base. Por ejemplo, reutilizar un documento entre `en` y `en-US` bloquea ambos slots, aunque las dos etiquetas pertenezcan al mismo idioma base. Se permite que el mismo autor interno contribuya a idiomas/variantes diferentes: el control se refiere al identificador de la fuente original, no a `sourceOwnerId`.

Un mismo `sourceId` o texto puede seguir apareciendo en varios documentos de la misma variante cuando el importador los permite, pero el mismo identificador o texto no puede justificar cobertura de dos tags distintos. El control opera entre familias también: la misma fuente compartida de una variante a otra no se cuenta como dos aportes independientes.

El algoritmo detecta identidad exacta de fuente declarada y duplicación literal por hash. No detecta paráfrasis ni traducciones encubiertas, no verifica identidad humana, competencia lingüística ni derechos y no adjudica diferencias dialectales. Esos requisitos siguen necesitando revisión independiente.

## 4. Pruebas

La suite de Área 2 añade dos escenarios de lote:
- mismo `sourceId` bajo dos variantes con textos diferentes; ambos slots quedan bloqueados;
- mismo texto literal bajo dos variantes con `sourceId` diferentes; ambos slots quedan bloqueados.

Ambos escenarios verifican que:
- se contabilice un grupo de conflicto;
- se señalen los dos slots afectados;
- el estado no se promueva a producto;
- el informe no revele `sourceId`, texto ni digest de contenido.

La suite previa de DATA-26 sigue comprobando los 194 slots vacíos, staging repetible, preservación de archivos, hash incorrecto, fuentes de terceros, aprobación sin firma y enlaces simbólicos.

## 5. Informe y puertas

El preflight actualiza la versión de informe a **0.2.0**. Un conflicto eleva el slot afectado a `blocked`; el comando termina con código de error de validación (2 cuando hay slots bloqueados).

No cambia:
- `productIntakeEligible: false`;
- `gateEffect: "none"`;
- `interpretation: "BLOCKED"`;
- G-DATA-30 ni G-EXTRACT-30.

No modifica Área 1, manifiestos, documentos locales ni recursos de terceros. El staging por defecto sigue excluido de Git.

## 6. Estado real

El control adicional endurece la integridad del lote, pero no crea corpus. Los espacios vacíos continúan siendo `not-received`; ninguna plantilla ni muestra asistida por IA se convierte en una recepción humana por esta mejora.


## 7. Validación CI

Workflow específico [Área 2→3 #46717402787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402787):
- Build/typecheck Área 2: **success**.
- Build/typecheck Área 3: **success**.
- Suite Área 2: **920/920**, incluidos los dos casos nuevos de duplicación.
- Auditor QA 30 idiomas / 97 variantes: **success**.
- Suite Área 3: **1294/1294**.
- Integración real 2→3: **15/15**.

Workflow cruzado [#46717402704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402704):
- Builds de Áreas 1/2/3: **success**.
- Suite Área 2: **920/920**.
- Auditor QA: **success**.
- Suite Área 3: **1294/1294**.
- Integración cruzada 1→2→3: **21/21**.
- Suite de Área 1: **1035/1039**; fallos 320, 870, 1009 y 1011 (verificación de XML, kit de revisión humano, UCD y hashes/licencias). Son fallos de Área 1; no se modificó esa carpeta.
