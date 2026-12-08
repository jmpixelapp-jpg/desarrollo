# DATA-215 — Corrección de masa probabilística en generación autoregresiva

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal de caracteres  
**Estado:** implementado en rama de trabajo; validación automatizada pendiente de CI.

## Problema reproducible

En `generateNeuralCharacterText`, el bucle sumaba todas las probabilidades escaladas y solo después fijaba `BOS` en cero. Como `BOS` es un token de contexto y no debe generarse, su masa permanecía dentro del intervalo aleatorio. Cuando la muestra caía en esa masa excluida, el recorrido podía terminar sin seleccionar un token válido y conservar el índice inicial `BOS`, produciendo pasos de generación vacíos.

## Corrección

- Enmascarar `BOS` antes de calcular la masa total.
- Calcular el total únicamente sobre tokens generables.
- Validar que la masa resultante sea finita y positiva.
- Inicializar el fallback en `EOS`, nunca en `BOS`.
- Añadir una regresión determinista que fuerza una probabilidad dominante para `BOS` y una alternativa conocida; comprueba que se genera el carácter permitido.

## Archivos modificados

- `scripts/neural-character-language-model.mjs`
- `tests/neural-character-language-model.test.mjs`

## Validación

La regresión `excludes BOS probability from the autoregressive sampling range` pasó en GitHub Actions. La suite de Área 2 ejecutó 1.411 pruebas: 1.411 correctas y 0 fallidas. PR #595 quedó integrada en `main` (merge commit `b8463cf1ef9d79c2b79894c811032fb2848657a3`). No se modificaron corpus, manifiestos de licencia, pesos publicados ni datos de entrenamiento.

## Alcance y limitaciones

Esta corrección elimina un error de muestreo; no aumenta por sí sola la cobertura lingüística ni demuestra comprensión, razonamiento o competencia en ningún idioma. Las métricas de cobertura y evaluación deben seguir reportándose por idioma, variante y partición.
