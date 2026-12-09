# DATA-192 — calibración de slots orientada a precisión

**Fecha:** 9 de diciembre de 2026  
**Área:** 2 — DATA-30, entrenamiento y evaluación neuronal  
**Estado:** selector F-beta implementado con beta=0,5; pendiente de ejecución completa en CI.

## Evidencia de DATA-191

La ejecución [MASSIVE #48206216351](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48206216351) terminó correctamente sobre el commit `9dbe4e770b0d4e21cddf6ca57d0e55012e8eb422`. Adquirió MASSIVE 1.1 desde la fuente pública, entrenó ambas cabezas y publicó solo métricas agregadas.

- Datos reales CC BY 4.0: 479.109 ejemplos; 333.906 train, 58.957 validation y 86.246 test; 29 locales exactos y 28 idiomas base. Checo y ucraniano no están en MASSIVE.
- Cabeza de presencia de slots: validation micro-F1 0,068133 y macro-F1 0,182455; test micro-F1 0,063592 y macro-F1 0,180662.
- En test, al agregar locales: precisión 0,034483, recall 0,407981 y F1 micro 0,063592. Se contaron 31.266 verdaderos positivos frente a 875.436 falsos positivos.
- `en-US` tuvo soporte real cero para slots en test, pero el modelo emitió 27.689 predicciones; ese locale no tiene rendimiento medible en ese corte.
- La ejecución de integración [#48206216328](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48206216328) pasó build, auditorías y suites de las tres áreas, incluida la integración real. La ejecución de contrato [#48206216454](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48206216454) también terminó correctamente.

## Cambio DATA-192

El selector previo maximizaba F1, equilibrando precisión y recall. Dado el volumen observado de falsos positivos, ahora se prueba calibración F-beta con `beta=0.5`, que pondera más la precisión:

1. Se aplica a cada slot con validation global y por locale.
2. Se mantiene el fallback global cuando un locale-slot tiene menos de 20 positivos de validación.
3. El conjunto test permanece aislado y se usa solo para evaluación.
4. El selector valida muestras y parámetros y tiene prueba unitaria que comprueba que F0,5 elige un umbral más alto que F1 en un caso controlado.
5. No se descarta F1: el test unitario compara ambos criterios; el entrenamiento CI medirá el impacto real.

## Criterio de aceptación

No se declarará mejora hasta que el nuevo workflow complete entrenamiento y publique métricas test. Se compararán precisión, recall, micro/macro-F1, falsos positivos y resultados por locale con DATA-191. Si aumenta precisión a costa de un recall inaceptable, la cabeza seguirá experimental y se revisará representación/arquitectura en vez de presentarla como extractor fiable.

## Derechos y privacidad

MASSIVE se usa como corpus auxiliar con licencia CC BY 4.0 y atribución. El texto crudo, utterances, identificadores, etiquetas individuales y checkpoints permanecen en staging privado y se eliminan al finalizar el workflow. Solo se publican agregados. Esta cabeza detecta presencia de tipos de slot; no extrae spans/valores ni demuestra comprensión narrativa.
## Corrección DATA-193 — fallback locale y regresión CI

La primera ejecución de la nueva calibración falló al entrar en un locale con menos de 20 positivos: una referencia residual al antiguo selector F1 quedó en la rama de fallback. El log de Actions identificó `ReferenceError: selectF1Threshold is not defined`; no fue un fallo de adquisición ni del corpus. Se corrigió el fallback para invocar `selectFbetaThreshold` también en ese caso y se verificó por lectura del archivo que ya no queda ninguna referencia al selector eliminado. El entrenamiento sobre la versión corregida debe completar en CI antes de aceptar las métricas. La ejecución previa con el error terminó limpiando el staging privado.
