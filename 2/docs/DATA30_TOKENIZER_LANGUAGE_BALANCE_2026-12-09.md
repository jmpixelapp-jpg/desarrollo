# DATA-30 — tokenizador subléxico con balance por idioma

**Fecha:** 9 de diciembre de 2026  
**Área:** exclusivamente `2/`  
**Rama:** `main`  
**Alcance:** corrección del sesgo de frecuencia en la construcción del vocabulario y las fusiones BPE. No modifica corpus, particiones, modelos de referencia ni carpetas externas a `2/`.

## Problema observado

La selección previa de documentos limitaba el número de documentos por idioma y recorría variantes de forma determinista, pero después agregaba frecuencias absolutas de caracteres y pares BPE. Por tanto, documentos más largos o con más repeticiones podían dominar la selección final de unidades subléxicas. El respaldo de bytes evitaba pérdida de información, pero no garantizaba representación directa para escrituras con poca presencia.

## Corrección implementada

1. Se calcula frecuencia de caracteres por idioma base.
2. Se normaliza cada distribución por el total de caracteres de ese idioma y se suma un voto por idioma antes de ordenar el alfabeto compartido.
3. Se calculan pares BPE por idioma; cada idioma aporta una puntuación normalizada por su total de pares.
4. Se mantiene el mínimo absoluto de frecuencia para evitar fusiones sustentadas en una única observación.
5. Se conserva el presupuesto explícito de 256 tokens de bytes UTF-8 y la reserva de espacio para fusiones.
6. Se incorpora `training.balancingStrategy` para identificar el método en los informes de experimentación.

La ponderación no promete igualdad de cobertura de cada grafema: el presupuesto del vocabulario sigue siendo finito y los grafemas no seleccionados se representan mediante bytes. El objetivo de esta corrección es que la longitud del corpus de un idioma no determine por sí sola la prioridad de sus caracteres y pares.

## Prueba de regresión incorporada

Se añadió una prueba que compara un documento inglés muy largo con un documento tailandés corto bajo un vocabulario reducido. La prueba comprueba que el idioma de menor volumen conserve representación directa de caracteres, que se informe la estrategia de balance y que el texto multilingüe siga realizando round-trip exacto mediante el respaldo UTF-8.

La prueba existente `tests/multilingual-subword-tokenizer.test.mjs` forma parte de la recolección automática de `scripts/run-project-tests.mjs`; no requiere claves ni secretos.

## Commits

- `4e0cca7e06d142bb24b1b401ad11c58f13991ad0` — balance de vocabulario y fusiones por idioma.
- `a5ac02b3ea8167a696edbc18fa04d739410179d5` — prueba de regresión para escrituras de bajo volumen.

## Estado de validación

- [x] Cambios escritos directamente en `2/scripts` y `2/tests`.
- [x] Prueba de regresión agregada al archivo de pruebas existente.
- [x] Estrategia de balance registrada en metadatos del tokenizador.
- [ ] Ejecución de la prueba Node.js en el entorno del repositorio.
- [ ] Ejecución completa de `npm test` de carpeta 2.
- [ ] Reentrenamiento con el tokenizador actualizado y comparación de pérdida, perplejidad, exactitud y tasa de bytes por idioma y variante.
- [ ] Aceptación del tokenizador solo si mejora métricas de calibración/retención sin regresiones inaceptables.

No se declara todavía mejora del modelo, reducción de pérdida ni aumento de comprensión. Los cambios de tokenización necesitan una nueva ejecución reproducible con los mismos datos, particiones, semillas y configuraciones del baseline.

## Próximo paso

Ejecutar el conjunto de pruebas de carpeta 2 y una comparación controlada del tokenizador antiguo frente al nuevo. Después, usar los resultados para ajustar la distribución del vocabulario y avanzar al entrenamiento con contexto progresivo, manteniendo el modelo de referencia intacto.

## Brecha de integración detectada durante la revisión

El entrenamiento actual del modelo autoregresivo todavía llama a `trainNeuralCharacterLanguageModel`, que construye muestras de puntos de código Unicode. El tokenizador BPE se entrena y se evalúa en el mismo pipeline, pero sus IDs **no alimentan todavía** los pasos de optimización del modelo. Por tanto, esta corrección mejora la selección y medición del tokenizador experimental, pero no cambia directamente el objetivo ni los pesos del LM actual.

La arquitectura de referencia también es un predictor Elman/MLP de contexto fijo con embeddings y capa oculta tanh; no es un Transformer. Se mantiene como referencia. La siguiente integración debe crear un candidato subléxico/Transformer separado, compartir las mismas particiones y semillas, y compararlo por idioma y variante antes de considerar cualquier sustitución.
