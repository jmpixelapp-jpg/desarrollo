# DATA-30 — corrección de fixtures offline y contrato de fallback (2026-12-17)

**Ámbito:** exclusivamente `2/`.
**Rama:** `data30-cli-resumable-epoch-target-20261216`.
**PR:** #921.

## Diagnóstico basado en CI

La suite completa de Área 2 ejecutó 1.671 pruebas: 1.667 correctas y 4 fallidas. El log identificó dos causas concretas:

1. Tres pruebas de integración del entrenador nativo simulaban una caída de red lanzando un Error genérico (`network disabled by deterministic CI fixture`). El contrato fail-closed nuevo rechaza correctamente errores genéricos: solo permite fallback ante estados HTTP transitorios, errores de transporte conocidos o timeout/aborto. El fixture no representaba una respuesta HTTP transitoria y por eso bloqueaba la ruta de Tatoeba.
2. Una aserción esperaba el texto antiguo `IndicCorpV2 unavailable`, mientras que el mensaje deliberadamente más preciso ahora dice `IndicCorpV2 temporarily unavailable`.

## Correcciones aplicadas

- Las tres pruebas offline ahora simulan explícitamente una respuesta HTTP 503 sin cuerpo. Esto ejercita el mismo camino de indisponibilidad transitoria que el clasificador debe permitir, sin habilitar acceso real a red.
- La prueba del helper ahora espera el mensaje explícito de indisponibilidad temporal.
- El recibo de adquisición de prueba utiliza el mismo texto de advertencia actualizado.

No se cambió la política de admisión: errores de pin, hash, manifiesto, licencia, calidad, decodificación, HTTP 403/404 y errores genéricos continúan siendo fatales. No se debilitó el clasificador para hacer pasar las pruebas.

## Estado de validación

La ejecución observada falló con 4/1.671 pruebas; las correcciones están comprometidas en la rama. **La suite corregida aún necesita una nueva ejecución CI** antes de considerarse validada. Este cambio de fixtures no demuestra adquisición real ni entrenamiento.

## Próxima comprobación

Reejecutar la suite completa de Área 2 y el circuito de integración. Después, verificar por separado el workflow de entrenamiento BPE nativo, que debe producir un recibo privado con muestras externas realmente consumidas por MLP y Transformer y evaluación held-out aislada. No atribuir aprendizaje, mejora de métricas ni comprensión hasta que existan esos resultados.
