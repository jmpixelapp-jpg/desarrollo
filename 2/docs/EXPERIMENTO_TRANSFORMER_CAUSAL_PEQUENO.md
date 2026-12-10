# Experimento: Transformer causal pequeño DATA-30

Estado: **prototipo experimental; no sustituye al modelo de referencia ni está aprobado para producción**.

## Propósito

Proporcionar una arquitectura neuronal alternativa pequeña, entrenable localmente con Node.js y sin dependencias externas ni claves API. Implementa una capa de autoatención causal de una cabeza, conexión residual, una red feed-forward por posición de anchura 2×dimension con activación tanh y otra conexión residual, y proyección softmax sobre tokens BPE con respaldo UTF-8 de bytes. Reutiliza el vocabulario y el muestreo por locale/procedencia del modelo de referencia para que la comparación sea controlada.

**Límite arquitectónico conocido:** sigue siendo un bloque mínimo de una sola cabeza y una sola capa; todavía no incorpora normalización de capa, múltiples cabezas ni embeddings de posición relativos. La red feed-forward ya está integrada, pero no debe presentarse como un Transformer completo ni como una mejora demostrada.

## Uso

Importar `trainTinyCausalTransformer`, `evaluateTinyCausalTransformer` y `serializeTinyCausalTransformer` desde `scripts/tiny-causal-transformer.mjs`. Entrenar únicamente con documentos `split: "train"`; evaluar en documentos separados de calibración o prueba. Mantener idénticos los documentos, particiones, semilla y presupuestos de muestras al comparar con `neural-character-language-model.mjs`.

La prueba `tests/tiny-causal-transformer.test.mjs` queda incluida en la recolección automática de `scripts/run-project-tests.mjs`.

## Métricas obligatorias

Registrar por idioma y variante: entropía cruzada, perplejidad, precisión de siguiente token, tasa de objetivos desconocidos y NLL estimada por punto de código Unicode; además, pérdida por época, muestras, tamaño del vocabulario, contexto, parámetros y tiempo de ejecución. La comparación debe usar macro-promedios de 30 idiomas y 97 variantes y reportar regresiones de la peor decila. No elegir un checkpoint por la pérdida de entrenamiento.

## Salvaguardas

- El modelo de referencia permanece intacto.
- No evaluar con datos de entrenamiento ni seleccionar usando el conjunto de prueba.
- No interpretar métricas de siguiente token como prueba de comprensión semántica.
- Los datos externos requieren recibo de licencia, procedencia, versión, hash e integridad antes de entrar en entrenamiento.
- El prototipo es CPU/local y no requiere secretos ni servicios externos.
- La serialización de checkpoints debe mantenerse fuera del repositorio público si contiene pesos entrenados sobre corpus de uso restringido.

## Integración con el entrenamiento DATA-30

La versión 0.3.0 incorpora una red feed-forward residual tanh de anchura 2×dimension después de la atención causal y usa el tokenizador BPE multilingüe ya existente, con 256 símbolos de respaldo UTF-8 y fusiones subléxicas aprendidas solo desde la muestra equilibrada de train (48 documentos máximos por idioma, variantes y fuentes recorridas en round-robin). Los ejemplos de entrenamiento se intercalan por locale exacto, procedencia y documento antes de aplicar las cuotas; el límite opcional `sampleLimit` por documento se respeta (por ejemplo, Tatoeba queda limitado a dos objetivos por frase). El informe registra tanto muestras como documentos únicos por fuente. El recibo del tokenizador también incluye `documentsBySource` y `documentsByLocaleAndSource`, para auditar que el BPE no haya excluido una procedencia o variante. El modelo conserva métricas agregadas de muestras por locale y fuente.

El entrenador `scripts/train-neural-character-language-model.mjs` entrena el candidato experimental con **los mismos documentos train-only** que recibe el modelo autoregresivo, reutiliza el mismo tokenizador BPE ya entrenado y evalúa por separado en calibración y test. El LM de caracteres de referencia comparte el muestreo round-robin por documento, aplica los límites por frase y ahora incluye objetivos EOS cuando recorre el documento completo. Si Tatoeba o Wikisource se admiten pero no aportan muestras efectivas a los gradientes en todos los locales exactos incorporados, el proceso falla. El informe `externalGradientCoverageBySource` declara locales esperados/muestreados, documentos únicos y muestras efectivas por fuente. El informe y el checkpoint se escriben únicamente en el directorio privado de artefactos.

El informe separa las métricas por 30 idiomas y 97 variantes. La entropía/perplejidad BPE por token no es directamente comparable con la pérdida por carácter del modelo de referencia. Se añade NLL estimada por punto de código Unicode: cada pérdida de token muestreado se pondera por la fracción de secuencia representada y se divide por los puntos de código del documento. Es una estimación estratificada cuando el límite por documento no cubre todos los tokens; la comparación conserva la macro de 97 variantes y debe acompañarse de la peor decila. No se selecciona usando el conjunto de test.

## Primera ejecución reproducible — DATA-77 smoke (2026-12-10)

Workflow [48453378887](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48453378887): **success**. El pipeline ejecutó el LM de referencia y el candidato subléxico. El conjunto de esta ejecución fue DATA-77 original, sin Tatoeba ni Wikisource.

- Train: 457 documentos originales.
- Calibración: 187 documentos.
- Tokenizador BPE: 2.048 tokens, 256 fusiones, 256 símbolos de respaldo byte.
- Muestras del Transformer: 7.995; 30 idiomas y 97 tags presentes.
- Fuentes que llegaron a gradientes: solo `AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS` (7.995 muestras).
- Pérdida de entrenamiento: 7,0698 → 6,4234 en dos épocas.
- Calibración BPE: 11.967 muestras; entropía 6,4027; perplejidad 603,46; precisión de token 1,06%.
- Test reservado BPE: 82.940 muestras; entropía 6,4503; perplejidad 632,87; precisión de token 1,15%.
- El test cubrió 30 idiomas y 97 variantes con métricas finitas.

La referencia de caracteres obtuvo en la misma ejecución test de 5.000 muestras, entropía 4,4164, perplejidad 82,7954 y precisión 12,28%. **No es una comparación válida de superioridad** porque las unidades objetivo difieren (carácter vs token BPE), y el candidato BPE no ha pasado una compuerta de selección normalizada. Por tanto permanece `experimental-trained-and-evaluated-not-selected`; no reemplaza al modelo de referencia.

## CI de regresión

Workflow [48453378898](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48453378898): **success**.
- Type-check/build de Área 2: success.
- Auditoría de unión de corpus externos (30 idiomas base): success.
- Type-check/build de Área 3: success.
- Suite Área 2: 3.060 pruebas, 3.060 pass, 0 fail.
- Suite Área 3: 1.439 pruebas, 1.439 pass, 0 fail.
- Integración Área 2→3: 19 pruebas, 19 pass, 0 fail.

El entrenamiento narrativo DATA-77 separado [48453378914](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48453378914) también terminó success. La ejecución de contrato transversal duplicada fue cancelada y no se cuenta como validación.

## Pendiente para corpus externos

El entrenador ya integra el candidato Transformer y recibe las mismas particiones train/calibration/test. Cuando Tatoeba o Wikisource se incorporen a `trainingDocuments`, exige que cada fuente admitida contribuya realmente a las muestras de gradiente del Transformer y registra el reparto. Sin embargo, **esta primera ejecución del Transformer no incluyó corpus externos**: fue deliberadamente DATA-77-only. La ejecución externa anterior (Tatoeba CC0 + Wikisource) validó el LM de referencia, no este nuevo candidato. Falta repetir el entrenamiento externo con esta versión después de integrar el PR en el flujo que adquiere esos paquetes.

## Próximo experimento

1. Repetir el entrenamiento con Tatoeba CC0 y Wikisource train-only en el workflow de adquisición externa.
2. Verificar en el recibo que ambas fuentes aportan muestras a los gradientes del Transformer.
3. Contrastar la NLL estimada por punto de código con una pasada exhaustiva o un presupuesto emparejado; mantener la comparación como diagnóstico, no como selección basada en test.
4. Evaluar macro métricas y peor decila por idioma/variante; no promover el modelo si empeora los mínimos.
5. Solo después experimentar con normalización y feed-forward, conservando este candidato y la referencia como baselines.

