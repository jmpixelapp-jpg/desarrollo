# DATA-188 — base neuronal entrenable propia: modelo de caracteres con embeddings

**Fecha:** 2026-12-07  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Estado:** implementación experimental incorporada a rama; CI pendiente.  
**Módulo:** `src/neural-character-bigram.ts`  
**Pruebas:** `tests/neural-character-bigram.test.mjs`

## Objetivo

Crear una primera ruta neuronal ejecutable y entrenable con datos explícitos del proyecto, sin depender de un modelo alojado. El módulo implementa una red neuronal de bigramas a nivel de punto de código Unicode: embedding de carácter anterior, proyección lineal a vocabulario y softmax. Optimiza pesos y sesgos mediante descenso de gradiente estocástico y entropía cruzada.

## Separación de datos y procedencia

Cada documento requiere ID, tag BCP 47, clase de corpus y referencia de derechos/autoría. Las clases se mantienen separadas: original sintético del proyecto, original humano del proyecto y externo autorizado. Los documentos de evaluación se suministran en una partición distinta y se rechaza cualquier ID repetido entre entrenamiento y evaluación. El vocabulario se construye exclusivamente desde entrenamiento; caracteres no vistos se asignan a `<unk>`.

## Prueba que incorpora

La suite comprueba entrenamiento real de parámetros, disminución de pérdida en una secuencia controlada, medición de holdout separado, conservación de puntos de código suplementarios, rechazo de duplicados/fuga entre particiones, validación de procedencia y predicción de distribución siguiente.

## Límites explícitos

- Es un prototipo neuronal pequeño de predicción local del siguiente carácter, no un Transformer ni un LLM.
- No demuestra comprensión semántica, razonamiento, traducción, generación coherente ni cobertura lingüística real.
- No incorpora todavía tokenización subword, atención, contexto largo, memoria externa, batching, checkpoints ni aceleración GPU.
- La evaluación solo tiene valor lingüístico cuando recibe un holdout independiente, auténtico y autorizado, con procedencia comprobada. Los fixtures de prueba no son corpus de entrenamiento acreditado.
- No se han descargado ni añadido corpus externos con este módulo.

## Próximos pasos

1. Ejecutar CI y corregir problemas de compilación o regresiones.
2. Añadir serialización versionada/checksum de checkpoints y reanudación.
3. Implementar tokenizer multilingüe subword con vocabulario entrenado sin fuga entre particiones.
4. Incorporar minibatches, validación por idioma/tag y métricas macro/micro.
5. Diseñar una arquitectura causal con atención y contexto ampliado; comparar con baseline antes de escalar.
6. Alimentar el entrenamiento solo desde manifiestos DATA-30 y fuentes externas que hayan superado el gate de derechos y adquisición.
