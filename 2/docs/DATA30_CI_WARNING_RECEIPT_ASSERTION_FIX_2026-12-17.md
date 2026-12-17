# DATA-30 — corrección de aserción del recibo de fallback (2026-12-17)

**Ámbito:** exclusivamente `2/`.  
**PR:** #921.  
**Commit correctivo:** `14f54d59f1c55b435606a4e49254abadf121cc86`.

## Evidencia de CI

En la ejecución `49939066303`, la compilación y las auditorías previas de Área 2 finalizaron correctamente. La suite de Área 2 detectó una única aserción desactualizada en `tests/train-data30-native-wikisource-subword.test.mjs`: el recibo esperado decía `IndicCorpV2 unavailable`, mientras que el contrato fail-closed ya produce `IndicCorpV2 temporarily unavailable`.

El log localizó el fallo en la prueba de recibos de adquisición. La prueba de CLI y las pruebas de fallback transitorio/fatal que se ejecutaron alrededor de ella pasaron. No fue un fallo del preparador, del corpus ni de los optimizadores.

## Corrección aplicada

Se alineó únicamente el texto esperado en la aserción del recibo con el mensaje temporal real. No se modificó el clasificador de errores, la admisión de fuentes, las licencias, los hashes, los datos ni el comportamiento de entrenamiento.

## Estado y límites

El commit correctivo ya está en la rama del PR #921. **La suite completa posterior al arreglo aún debe ejecutarse en CI.** La ejecución anterior no valida el commit correctivo. No se declara entrenamiento DATA-30 ejecutado ni mejora de métricas; esta corrección es de consistencia de prueba.
