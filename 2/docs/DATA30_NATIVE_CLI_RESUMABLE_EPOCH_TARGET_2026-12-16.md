# DATA-30 — continuación de épocas BPE desde el CLI (2026-12-16)

## Problema operativo

Los modelos MLP y Transformer BPE ya guardan checkpoints por época y aceptan un objetivo acumulado de épocas. Sin embargo, el punto de entrada CLI llamaba al entrenador sin pasar `trainingOptions`, por lo que el valor de configuración no podía aumentarse desde una ejecución normal del comando. Un checkpoint de dos épocas quedaba detenido en dos aunque se volviera a ejecutar el entrenador.

## Cambio

El CLI de `scripts/train-data30-native-wikisource-subword.mjs` ahora lee `DATA30_NATIVE_TARGET_EPOCHS` y entrega el valor a los dos optimizadores:

- Sin variable: objetivo acumulado predeterminado de **4 épocas**.
- `DATA30_NATIVE_TARGET_EPOCHS=3`: objetivo acumulado de 3 épocas.
- Valores explícitos admitidos: enteros de 1 a 4.
- Cualquier valor malformado o fuera de rango se rechaza antes de adquirir o entrenar.

El objetivo es acumulado, no épocas adicionales: si el checkpoint válido contiene 2 épocas y se configura 4, el optimizador continúa desde la época 2 hasta completar 4. Si ya contiene 4, no repite esas épocas. El fingerprint de corpus/tokenizador/configuración y las comprobaciones de checkpoint existentes siguen siendo obligatorios; no se fuerza la reutilización ante cambios incompatibles.

## Pruebas

Se añadieron regresiones al test de entrenador nativo para:
- el objetivo predeterminado de 4 épocas;
- objetivos explícitos 1, 3 y 4;
- rechazo de 0, 5, valores negativos, decimales, espacios y texto arbitrario;
- verificación de que el CLI pasa las opciones al entrenador.

## Ejecución y límites

Ejemplo de ejecución:

```sh
DATA30_NATIVE_TARGET_EPOCHS=4 npm run train:wikisource-native
```

La variable no aporta corpus ni eleva el límite máximo admitido por el motor. La continuación solo consume datos train ya admitidos y mantiene el test propio separado. Este cambio habilita una continuación real desde CLI, pero no constituye por sí mismo evidencia de que el comando se haya ejecutado, de que haya habido nuevas muestras consumidas o de que haya mejorado la evaluación. Esas afirmaciones requieren recibos del entrenamiento y comparación pareada sobre el mismo fingerprint held-out.

## Corrección de regresión de reanudación

La ejecución CI detectó que una prueba preexistente pedía reanudar de 3 a 6 épocas, mientras que ambos optimizadores BPE limitan deliberadamente cada ejecución a un máximo de 4 épocas. Se ajustó la prueba para verificar una continuación real de 2 a 4 épocas, dentro del contrato implementado y del límite del optimizador. Se mantiene la comparación exacta entre pesos y pérdidas del entrenamiento ininterrumpido y el reanudado. Esto corrige la incoherencia del test; no amplía el máximo de entrenamiento ni afirma una mejora de calidad.
