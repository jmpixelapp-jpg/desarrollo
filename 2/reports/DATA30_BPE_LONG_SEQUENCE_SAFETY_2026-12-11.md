# DATA-30 — seguridad de secuencias largas en BPE

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** corrección implementada; validación CI posterior pendiente.  
**Objetivo:** permitir que el tokenizador procese documentos extensos íntegros sin truncarlos ni fallar por límites de argumentos del motor JavaScript.

## Fallo observado

El smoke DATA-30 de la rama de expansión BPE `data30/bpe-96k-balanced-training-20261211`, commit `a355812d`, falló durante el entrenamiento del tokenizador con:

`RangeError: Maximum call stack size exceeded`

La traza apunta a `sequence.splice(0, sequence.length, ...updated)` en `2/scripts/multilingual-subword-tokenizer.mjs`. El operador spread pasa todos los tokens del documento como argumentos de una sola llamada; las secuencias largas pueden superar el límite de argumentos de Node.js. Esto bloqueaba el entrenamiento BPE con documentos externos extensos.

## Corrección

- Compactar cada secuencia directamente en su arreglo mediante dos índices de lectura/escritura. Esto conserva el orden y el contenido, evita expandir el documento como argumentos y elimina el arreglo temporal completo de cada fusión.
- Añadir una prueba de estrés con un documento de 300.000 caracteres y una operación BPE.
- Registrar en el recibo de entrenamiento BPE el número de documentos seleccionados, los puntos de código acumulados y la longitud máxima de documento para el tokenizador.

La corrección no descarta documentos, no cambia el presupuesto de muestras del optimizador y no altera las particiones train/calibration/test.

## Validación requerida

El cambio se considera verificado solo cuando:
1. la prueba unitaria de BPE para 300.000 caracteres termina correctamente;
2. el smoke de entrenamiento termina y evalúa los modelos neuronales;
3. el recibo conserva cobertura de 30 idiomas y 97 variantes y muestra los diagnósticos de entrada del tokenizador;
4. las métricas retenidas se comparan con la referencia y el modelo continúa marcado como experimental hasta demostrar lo contrario.

No se atribuye una mejora de pérdida, bits por byte ni calidad de generación a esta corrección antes de disponer de esa nueva ejecución.
