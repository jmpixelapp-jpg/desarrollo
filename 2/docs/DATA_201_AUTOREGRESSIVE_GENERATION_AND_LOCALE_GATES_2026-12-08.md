# DATA-201 — gates reales de generación y cobertura de entrenamiento por locale

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Rama:** `area2/verify-autoregressive-output-and-locale-balance-20261208`  
**Base:** `f10a600f7809f8d27c3d7b25c7d2c22900380087`  
**Estado:** corrección implementada; CI y entrenamiento completo pendientes.

## Problema detectado

El entrenamiento autoregresivo tenía una comprobación de generación débil: comparaba la longitud del texto generado (que incluye el prompt) con una longitud fija de 24. Un modelo que devolviera únicamente el prompt podía pasar el gate sin generar ningún carácter nuevo.

Además, el informe exponía muestras por locale, pero el gate final no exigía explícitamente que los 97 pares idioma-variante tuvieran muestras positivas en el conjunto de entrenamiento.

## Cambios

- La comprobación de generación ahora separa el prompt de la continuación y exige al menos un punto de código nuevo en español, inglés, árabe y japonés.
- Cada idioma de control debe estar presente en los documentos de entrenamiento; la ausencia ya no se omite silenciosamente.
- El gate exige exactamente 30 idiomas, 97 variantes y 97 pares con muestras de entrenamiento positivas.
- Se conservan las evaluaciones reservadas por idioma y variante, sin mover datos de test a train.
- La prueba unitaria exige continuación no vacía, no solo que la salida conserve el prompt.
- El informe registra `trainingLocalePairs` y la longitud efectiva de continuación por idioma.

## Alcance y derechos

No se cambia el registro de fuentes, la licencia ni los datos de entrenamiento. Wikisource sigue sujeto a revisión de derechos por obra; Tatoeba sigue CC0 y train-only; el corpus original DATA-77 permanece separado y la evaluación reservada no se entrena. Los textos y checkpoints permanecen en almacenamiento privado.

## Criterio de aceptación

1. Suites de Área 2 y contratos inter-área correctas.
2. Entrenamiento autoregresivo real finalizado con pérdida finita.
3. 30/30 idiomas y 97/97 variantes con muestras train positivas.
4. Métricas held-out por cada idioma y variante: muestras, perplexity, exactitud de siguiente carácter y desconocidos.
5. Continuación no vacía en es/en/ar/ja.
6. El informe mantiene `humanGold=false` y `productionEligible=false`: estas métricas de predicción de caracteres no certifican comprensión semántica ni calidad de producción.

No se declara el entrenamiento completado hasta que el workflow publique un informe generado por la ejecución real y pase todos los gates.
