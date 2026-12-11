# DATA-30 — seguridad de secuencias largas en BPE

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** corrección implementada; validación CI posterior pendiente.  
**Objetivo:** permitir que el tokenizador procese documentos extensos íntegros sin truncarlos ni fallar por límites de argumentos del motor JavaScript.

## Fallo reproducido

La ejecución del smoke DATA-30 en el commit `a355812d` falló durante el entrenamiento del tokenizador BPE con:

`RangeError: Maximum call stack size exceeded`

La traza identifica `sequence.splice(0, sequence.length, ...updated)` en `2/scripts/multilingual-subword-tokenizer.mjs`. El operador spread convierte todos los tokens del documento en argumentos de una llamada; en secuencias largas se supera el límite de argumentos de Node.js. El fallo bloqueaba el entrenamiento de los candidatos BPE con la selección ampliada de documentos.

## Corrección

- Compactar cada secuencia directamente en su arreglo mediante dos índices de lectura/escritura. Esto conserva el orden y el contenido, evita expandir el documento como argumentos y elimina el arreglo temporal completo de cada fusión.
- Añadir una prueba de estrés con un documento de 300.000 caracteres y una operación BPE.
- Registrar en el recibo del entrenamiento BPE el número de documentos, los puntos de código acumulados y la longitud máxima de documento seleccionada para el tokenizador.

La corrección no descarta documentos, no altera el presupuesto de muestras del optimizador y no modifica particiones train/calibration/test. La prueba de estrés verifica la seguridad de la ruta de secuencias largas; las métricas de capacidad deberán seguir midiéndose con el smoke completo.

## Criterio de validación

El cambio se considerará verificado solo cuando:
1. la prueba unitaria de BPE para 300.000 caracteres termine correctamente;
2. el smoke de entrenamiento vuelva a terminar, incluyendo candidatos de caracteres, BPE-MLP y Transformer;
3. el recibo confirme cobertura de 30 idiomas y 97 variantes, y muestre los diagnósticos de entrada del tokenizador;
4. se mantengan las comprobaciones de calibración y test retenido, sin declarar elegibilidad para producción.

No se atribuye una mejora de pérdida, bits por byte ni calidad de generación a esta corrección antes de disponer de esa nueva ejecución.
