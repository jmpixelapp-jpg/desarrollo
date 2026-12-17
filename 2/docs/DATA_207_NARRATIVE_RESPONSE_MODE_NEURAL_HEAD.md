# DATA-207 — cabeza neuronal supervisada de modo de respuesta narrativa

Fecha: 17-12-2026

## Implementación

Se incorpora `scripts/train-narrative-response-mode-head.mjs`, un primer consumidor neuronal del esquema de supervisión DATA-200/201. Entrena una MLP pequeña de embeddings de n-gramas de caracteres Unicode con cuatro salidas:

- `answer`
- `abstain`
- `contradiction`
- `continuation`

La entrada de características combina el texto de todos los documentos de la historia con la pregunta. No usa el campo de tarea como atajo de etiqueta. Los caracteres se normalizan NFKC y el muestreo determinista de contexto conserva cobertura a lo largo de historias largas.

## Separación de datos y selección

- Valida el dataset completo mediante el contrato narrativo, que exige revisión humana y aislamiento de historias/documentos/textos entre particiones.
- Optimiza únicamente sobre `train`.
- Selecciona el mejor checkpoint en `calibration` por macro-F1 y, en empate, menor entropía cruzada.
- Calcula métricas finales una sola vez en `test`.
- Reporta métricas globales, por clase, por idioma y por variante.
- Compara el test neuronal con una línea base constante que siempre predice la clase mayoritaria de train.
- Aplica pesos de clase acotados para reducir el sesgo de clases mayoritarias.

## Inferencia

El módulo exporta `predictNarrativeResponseMode(model, { question, contextDocuments })`. Valida la estructura del modelo y devuelve la clase y sus cuatro probabilidades. Esta interfaz tampoco genera texto de respuesta ni citas; es exclusivamente un selector de modo.

## Uso

```bash
npm run train:narrative-response-head -- --records /ruta/privada/narrative-reviewed.jsonl
```

Los pesos y el reporte se guardan fuera del repositorio, en un directorio privado (permisos restrictivos). Puede cambiarse con `--output` o `DATA30_NARRATIVE_HEAD_DIR`.

## Alcance estricto

Este primer consumidor aprende solo el modo de respuesta. **No genera respuestas textuales, no resuelve referencias por sí solo, no demuestra causalidad ni comprensión narrativa general.** No debe conectarse como motor de respuesta final. Es una pieza supervisada medible para la decisión answer/abstain/contradiction/continuation.

Las pruebas automatizadas usan fixtures sintéticas para verificar el algoritmo y el aislamiento de particiones; no son corpus humano adjudicado y no prueban rendimiento lingüístico. Para obtener métricas empíricas se necesitan registros narrativos humanos revisados suficientes en train, calibration y test, con representación de las cuatro clases.

## Archivos

- `scripts/train-narrative-response-mode-head.mjs`
- `tests/narrative-response-mode-head.test.mjs`
- `package.json`
