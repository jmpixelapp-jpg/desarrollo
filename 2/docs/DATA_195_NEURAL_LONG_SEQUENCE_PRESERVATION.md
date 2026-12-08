# DATA-195 — conservación de secuencias largas en entrenamiento neuronal

**Área:** 2 — DATA-30 / motor neuronal propio  
**Fecha:** 8 de diciembre de 2026  
**Estado:** cambio propuesto en PR #515, apilado sobre PR #499; pendiente de integración.

## Problema corregido

El entrenador externo convertía cada documento BPE en una secuencia RNN y aplicaba `.slice(0, 512)`. Los tokens posteriores al límite se descartaban sin advertencia, métrica de omisión ni fallo. Esto hacía que el informe de puntos de código describiera el documento completo mientras el RNN solo recibía su prefijo.

## Implementación

- Se incorpora `encodeNeuralTokenDocuments` como función reutilizable y comprobable.
- Cada documento se tokeniza una sola vez y se conserva la secuencia completa.
- Las secuencias se dividen en segmentos consecutivos de hasta 512 tokens, límite admitido por el entrenador RNN.
- Los documentos cortos conservan su ID; los documentos largos usan IDs deterministas `<documentId>::chunk-N`.
- Se rechazan IDs de segmento duplicados, entradas vacías y límites incompatibles.
- La división train/holdout ocurre antes de segmentar; los segmentos permanecen dentro de la partición de su documento original.

## Semántica y límites

Cada segmento se entrena como secuencia RNN independiente: el estado oculto se reinicia en el límite y cada segmento recibe sus marcadores de inicio/fin. Se conservan todos los tokens, pero todavía no existe continuidad del estado oculto ni retropropagación entre segmentos consecutivos. Por ello, este cambio corrige la pérdida silenciosa de datos; no equivale a memoria recurrente de documento completo.

La implementación no descarga corpus, no modifica licencias ni acredita un entrenamiento externo nuevo. La validación lingüística y la evaluación gold independiente siguen siendo requisitos separados.

## Regresión añadida

La prueba crea una secuencia de 600 puntos de código no presentes en el vocabulario BPE y verifica que se emiten dos segmentos de 512 y 88 tokens, que la suma sigue siendo 600 y que los IDs son únicos. También verifica que los documentos cortos mantienen su ID y que un límite superior a 512 se rechaza.

## Validación

La compilación TypeScript y la suite de Área 2 se ejecutan en GitHub Actions para PR #515. Los resultados deben leerse desde los checks del PR; no se atribuye una ejecución local a esta documentación.
