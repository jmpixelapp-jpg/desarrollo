# DATA-220 — reserva mínima de vocabulario Unicode por idioma

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / generador neuronal autoregresivo  
**Rama:** `data30/neural-vocabulary-language-floor-20261209`  
**Estado:** implementación y regresión añadidas; CI de esta rama pendiente.

## Problema reproducido

El vocabulario compartido del generador autoregresivo distribuía todos los espacios de tokens proporcionalmente a la cantidad de puntos de código distintos observados por idioma. Con un presupuesto pequeño y una escritura de inventario muy grande, el redondeo podía asignar cero tokens a uno o más idiomas de inventario reducido. La cobertura macro por idioma podía ocultar esa pérdida antes de evaluar el conjunto reservado.

## Corrección

- Se reserva primero un token Unicode observado por cada idioma presente en el lote de entrenamiento.
- El presupuesto restante se distribuye proporcionalmente a los caracteres distintos disponibles por idioma, mediante restos mayores y desempate determinista.
- Se mantiene el relleno global por frecuencia cuando quedan posiciones libres.
- Se rechaza explícitamente un presupuesto incapaz de reservar al menos un token por idioma, además de BOS/UNK/EOS.
- No se leen textos de evaluación para construir el vocabulario; la función sigue recibiendo exclusivamente documentos de entrenamiento.

## Regresión añadida

La prueba crea 30 lotes lingüísticos sintéticos independientes, con inventarios Unicode disjuntos, y comprueba que cada idioma aporta al menos un token al vocabulario. También verifica el rechazo de un presupuesto de 29 tokens útiles para 30 idiomas. Los fixtures son sintéticos y no se contabilizan como corpus ni como entrenamiento real.

## Alcance y límites

El cambio mejora la protección mínima de representación Unicode; no demuestra fluidez, comprensión ni mejora automática de métricas de evaluación. La mejora cuantitativa debe medirse con el siguiente entrenamiento reproducible y compararse con el checkpoint anterior usando el mismo holdout, semilla y configuración. No se modifica ninguna otra carpeta ni rama colaboradora.

## Próximos pasos

1. Ejecutar la suite de Área 2 en esta rama y corregir cualquier regresión.
2. Reentrenar con el mismo feed privado autorizado y configuración del run de referencia.
3. Comparar OOV por idioma/tag, cross-entropy, perplexity y exactitud macro.
4. Si el presupuesto de vocabulario es insuficiente para los inventarios observados, aumentar el límite con una medición de memoria/tiempo; no inflarlo sin benchmark.
