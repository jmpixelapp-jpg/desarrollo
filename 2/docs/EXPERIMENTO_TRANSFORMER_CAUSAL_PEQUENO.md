# Experimento: Transformer causal pequeño DATA-30

Estado: **prototipo experimental; no sustituye al modelo de referencia ni está aprobado para producción**.

## Propósito

Proporcionar una arquitectura neuronal alternativa pequeña, entrenable localmente con Node.js y sin dependencias externas ni claves API. Implementa una capa de autoatención causal de una cabeza, conexión residual y proyección softmax de caracteres Unicode. Reutiliza el vocabulario y el muestreo por locale/procedencia del modelo de referencia para que la comparación sea controlada.

**Límite arquitectónico conocido:** esta primera versión es un bloque mínimo de autoatención causal; todavía no incorpora normalización de capa ni una red feed-forward por posición. Por tanto, no debe presentarse como un Transformer completo ni como una mejora demostrada. Es una base de comparación que permite medir si la atención aporta valor antes de ampliar el bloque.

## Uso

Importar `trainTinyCausalTransformer`, `evaluateTinyCausalTransformer` y `serializeTinyCausalTransformer` desde `scripts/tiny-causal-transformer.mjs`. Entrenar únicamente con documentos `split: "train"`; evaluar en documentos separados de calibración o prueba. Mantener idénticos los documentos, particiones, semilla y presupuestos de muestras al comparar con `neural-character-language-model.mjs`.

La prueba `tests/tiny-causal-transformer.test.mjs` queda incluida en la recolección automática de `scripts/run-project-tests.mjs`.

## Métricas obligatorias

Registrar por idioma y variante: entropía cruzada, perplejidad, precisión de siguiente carácter y tasa de objetivos desconocidos; además, pérdida por época, muestras, tamaño del vocabulario, contexto, parámetros y tiempo de ejecución. La comparación debe usar macro-promedios de 30 idiomas y 97 variantes y reportar regresiones de la peor decila. No elegir un checkpoint por la pérdida de entrenamiento.

## Salvaguardas

- El modelo de referencia permanece intacto.
- No evaluar con datos de entrenamiento ni seleccionar usando el conjunto de prueba.
- No interpretar métricas de siguiente carácter como prueba de comprensión semántica.
- Los datos externos requieren recibo de licencia, procedencia, versión, hash e integridad antes de entrar en entrenamiento.
- El prototipo es CPU/local y no requiere secretos ni servicios externos.
- La serialización de checkpoints debe mantenerse fuera del repositorio público si contiene pesos entrenados sobre corpus de uso restringido.

## Integración con el entrenamiento DATA-30

La versión 0.2.0 usa ahora el tokenizador BPE multilingüe ya existente, con 256 símbolos de respaldo UTF-8 y fusiones subléxicas aprendidas solo desde la muestra equilibrada de train (48 documentos máximos por idioma, variantes recorridas en round-robin). Los ejemplos de entrenamiento se intercalan por locale exacto y procedencia antes de aplicar las cuotas. El modelo conserva métricas agregadas de muestras por locale y fuente.

El entrenador `scripts/train-neural-character-language-model.mjs` entrena el candidato experimental con **los mismos documentos train-only** que recibe el modelo autoregresivo, reutiliza el mismo tokenizador BPE ya entrenado y evalúa por separado en calibración y test. Si Tatoeba o Wikisource se admiten pero no aportan muestras efectivas a los gradientes, el proceso falla. El informe y el checkpoint se escriben únicamente en el directorio privado de artefactos.

El informe separa las métricas por 30 idiomas y 97 variantes. La entropía/perplejidad BPE por token no es directamente comparable con la pérdida por carácter del modelo de referencia; no se declara ganador sin normalizar ambas por puntos de código Unicode o comparar modelos con la misma tokenización y particiones.

## Validación pendiente

La integración y las pruebas se han añadido al branch/PR, pero todavía no hay ejecución de CI asociada al último commit. El entorno local de esta sesión tampoco puede resolver `github.com`, por lo que no se atribuyen resultados de ejecución. El PR permanece sin fusionar y el modelo de referencia no se modifica.

## Validación inicial

Se añadió una prueba automatizada para verificar entrenamiento determinista, métricas finitas en holdout, cobertura separada por idioma/variante, generación y serialización. **La prueba todavía no se ha ejecutado**: el entorno de esta sesión no pudo clonar el repositorio porque no tiene resolución de red hacia GitHub, y el repositorio no reportó una ejecución de Actions para estos commits. No se atribuyen resultados de ejecución ni mejoras al prototipo.

La comparación completa con el corpus DATA-30 aprobado sigue pendiente. El siguiente paso es ejecutar `node --test tests/tiny-causal-transformer.test.mjs` desde `2/`, corregir cualquier fallo y después comparar contra el modelo de referencia con las mismas particiones de calibración; solo después considerar una versión con normalización y feed-forward.
