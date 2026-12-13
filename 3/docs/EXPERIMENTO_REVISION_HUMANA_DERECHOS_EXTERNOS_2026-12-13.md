# Experimento COMPRENSIÓN-30 — exigir atestaciones humanas para derechos externos

**Fecha:** 2026-12-13  
**Rama:** `research/comprension30-human-rights-attestations-20261213`  
**Área:** 3 — COMPRENSIÓN-30  
**Estado:** cambio implementado; CI pendiente; no se han usado corpus ni se ha ejecutado entrenamiento.

## Problema observado

El validador estricto describía cada revisión de capa como independiente y humana, pero aceptaba cualquier `reviewerReference` no vacío. En consecuencia, una cadena como `assistant-ai` podía satisfacer el campo de revisor de derechos. También se aceptaban revisiones de privacidad, variante y procedencia de anotaciones conserva su revisión de derechos/propiedad separada sin un tipo explícito de revisor. Esto permitía que una atestación automatizada se interpretase como revisión humana.

La revisión de derechos no puede inferirse de que una URL exista, de que el manifiesto marque `rightsVerified=true` ni de que el texto sea públicamente accesible.

## Hipótesis

Exigir `reviewerType: "human"` en las atestaciones de derechos por capa, privacidad y variante, y rechazar referencias o métodos que se identifiquen como automatizados/IA, hará que el límite de admisión no confunda una comprobación automatizada con la revisión humana independiente exigida por la política.

La verificación exacta de metadatos de licencia emitidos por la plataforma sigue siendo una vía separada para las capas que la admiten; no sustituye la revisión humana de la obra subyacente.

## Cambio implementado

- Añadido el campo explícito `reviewerType: "human"` a los contratos de atestación.
- Añadido un validador común que rechaza revisores o métodos identificados como IA, bot, automatizados o generados por máquina/modelo.
- Aplicado el control a derechos por capa, privacidad y revisión de variante. La propiedad de anotaciones propias sigue validándose mediante `ownershipAttestation`.
- Añadida una prueba de regresión para una referencia `assistant-ai`, una atestación sin tipo humano y un método de revisión de IA.
- Actualizados los fixtures de contrato para declarar explícitamente su rol de revisor humano. Son fixtures de software, no narraciones, corpus, entrenamiento, calibración ni evaluación de comprensión.

## Archivos modificados

- `3/src/narrative-neural-external-package.ts`
- `3/tests/narrative-neural-external-package.test.mjs`

Este registro se añade en `3/docs/EXPERIMENTO_REVISION_HUMANA_DERECHOS_EXTERNOS_2026-12-13.md`.

## Datos, particiones y entrenamiento

No se descargaron, leyeron ni procesaron corpus. No se utilizaron los 29 archivos históricos en cuarentena. No se modificaron pesos, checkpoints, particiones ni artefactos de entrenamiento. No se ejecutó entrenamiento.

## Validación y límites

- La prueba añadida verifica el rechazo de atestaciones automatizadas a nivel de contrato.
- CI de Área 3 e integraciones transversales: pendientes de ejecución en esta rama.
- No es una mejora de capacidad neuronal ni una evaluación de comprensión.
- Un campo declarado como humano no demuestra por sí solo la identidad real ni la competencia del revisor; la referencia debe resolverse contra el registro de revisión/custodia fuera del paquete. Las etiquetas débiles generadas por código propio no se convierten en gold humano por este control.
- Los paquetes externos que no aporten `reviewerType: "human"` quedarán bloqueados hasta que el área responsable entregue atestaciones humanas reales. No se deben rellenar esos campos automáticamente ni convertir revisiones de IA en revisiones humanas.

## Decisión provisional

Conservar solo si CI completa y las pruebas de regresión pasan. No integrar ni habilitar corpus por el mero hecho de que el nuevo campo esté presente. La admisión de una fuente sigue requiriendo revisión individual de licencia, titularidad, jurisdicción, finalidad, privacidad, procedencia, release, hash y permisos aplicables.

## Siguiente paso técnico

Cuando exista un handoff externo real, verificar que las referencias de revisores humanos son trazables a registros independientes y que cada capa legal está cubierta. Mantener bloqueada cualquier fuente cuya evidencia sea automatizada, incompleta o no verificable.
