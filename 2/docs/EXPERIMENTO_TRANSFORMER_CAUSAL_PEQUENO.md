# Experimento: Transformer causal pequeño DATA-30

Estado: **experimental; no sustituye al modelo de referencia ni está aprobado para producción**.

## Propósito

Proporcionar una arquitectura neuronal alternativa pequeña, entrenable localmente con Node.js y sin dependencias externas ni claves API. Implementa una capa de autoatención causal de una cabeza, conexión residual y proyección softmax de caracteres Unicode. Reutiliza el vocabulario y el muestreo por locale/procedencia del modelo de referencia para que la comparación sea controlada.

## Uso

Importar `trainTinyCausalTransformer`, `evaluateTinyCausalTransformer` y `serializeTinyCausalTransformer` desde `scripts/tiny-causal-transformer.mjs`. Entrenar únicamente con documentos `split: "train"`; evaluar en documentos separados de calibración o prueba. Mantener idénticos los documentos, particiones, semilla y presupuestos de muestras al comparar con `neural-character-language-model.mjs`.

## Métricas obligatorias

Registrar por idioma y variante: entropía cruzada, perplejidad, precisión de siguiente carácter y tasa de objetivos desconocidos; además, pérdida por época, muestras, tamaño del vocabulario, contexto, parámetros y tiempo de ejecución. La comparación debe usar macro-promedios de 30 idiomas y 97 variantes y reportar regresiones de la peor decila. No elegir un checkpoint por la pérdida de entrenamiento.

## Salvaguardas

- El modelo de referencia permanece intacto.
- No evaluar con datos de entrenamiento ni seleccionar usando el conjunto de prueba.
- No interpretar métricas de siguiente carácter como prueba de comprensión semántica.
- Los datos externos requieren recibo de licencia, procedencia, versión, hash e integridad antes de entrar en entrenamiento.
- El prototipo es CPU/local y no requiere secretos ni servicios externos.
- La serialización de checkpoints debe mantenerse fuera del repositorio público si contiene pesos entrenados sobre corpus de uso restringido.

## Validación inicial

La prueba automatizada verifica entrenamiento determinista, métricas finitas en holdout, cobertura separada por idioma/variante, generación y serialización. La existencia de la prueba no equivale a una mejora demostrada: falta ejecutar comparación completa con el corpus DATA-30 aprobado en el entorno de entrenamiento.
