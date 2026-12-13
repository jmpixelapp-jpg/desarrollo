# Experimento COMPRENSIÓN-30 — observabilidad de la retención selectiva

**Fecha:** 2026-12-13  
**Área:** 3 — encoder neuronal secuencial propio  
**Rama:** `research/comprension30-retention-gate-diagnostics-20261213`  
**Base:** PR #785 (presupuesto completo de la compuerta selectiva).  
**Estado:** instrumentación y validación de esquema añadidas; CI de Área 3, Área 2–3 y transversal aprobadas.

## Problema

La arquitectura 0.16.0 aprendía una tasa de retención condicionada por token y estado, pero el checkpoint solo informaba el prior del sesgo y las normas L2 de las proyecciones. Esas cifras no revelan la distribución de las tasas que realmente produce la compuerta después del entrenamiento. No era posible detectar con claridad saturación cerca de 0/1, retención casi constante o diferencias de distribución entre tareas y pares idioma/variante.

## Instrumentación

En la pasada final de exactitud train-only, después de actualizar los pesos, el forward ya recorre todos los spans de entrenamiento. Se reutiliza esa pasada para agregar las tasas sigmoid de la compuerta sin ejecutar un segundo forward ni almacenar tokens/texto.

El informe nuevo `stateCarryGateDiagnostics` incluye:
- distribución global;
- distribución por tarea supervisada en cada span;
- distribución por par exacto idioma/variante;
- número de pasos y valores ocultos, media, mínimo, máximo e histograma de diez intervalos entre 0 y 1.

Las tasas de un span se asocian a las tareas etiquetadas en ese mismo span; por tanto, las distribuciones por tarea comparten observaciones cuando el span lleva varias etiquetas. El conteo global, en cambio, cuenta cada paso de la secuencia una sola vez.

El alcance se fija en `train-only-post-update`: no lee calibration/test ni produce métricas de generalización. No se guardan tokens, fragmentos, IDs de obra ni citas.

## Integridad

- Se mantiene `stateCarryRateMean` como estadística histórica del prior del sesgo, no como media observada de la compuerta.
- El nuevo bloque de diagnóstico es opcional al cargar artefactos para conservar compatibilidad con checkpoints 0.16.0 ya creados.
- Cuando está presente, el validador comprueba alcance, límites, conteos, suma del histograma, tareas y pares idioma/variante.
- Una actualización retrieval→RNN invalida estos diagnósticos, ya que describen el encoder anterior; no se conservan métricas obsoletas tras cambiar sus pesos.
- La prueba exige que los pasos globales concilien con `statefulTokensPerEpoch`, que los histogramas concilien con el número de valores, que las ocho tareas/locale de la fixture aparezcan y que no se almacene texto fuente.
- Una prueba negativa altera el histograma y exige rechazo del checkpoint.

## Datos y límites

Solo fixtures sintéticos autorizados para pruebas de software. No se usó corpus externo, DATA-77, LitBank, Wikisource CC-BY-SA, archivos en cuarentena ni datos privados. No se entrenó checkpoint de producto. Los histogramas son instrumentación de comportamiento de la compuerta, no evidencia de comprensión ni de calidad de etiquetas.

## Validación y siguiente paso

CI final: Área 3 SUCCESS — 3.121 PASS, 0 FAIL, 4 omitidas; Área 2–3 SUCCESS — Área 2 1.489/1.489, Área 3 3.121/3.121, integración 19/19; transversal SUCCESS — Área 1 2.445/2.445, Área 2 1.489/1.489, Área 3 3.121/3.121, contratos compartidos 34/34. Cuando haya un paquete narrativo CC0/PD admitido y runner privado, usar estas estadísticas para comparar 0.15.0 y 0.16.0 por obra, tarea, idioma/variante y distancia de capítulo. Investigar especialmente saturación de la compuerta, sin usar test para ajustar parámetros.
