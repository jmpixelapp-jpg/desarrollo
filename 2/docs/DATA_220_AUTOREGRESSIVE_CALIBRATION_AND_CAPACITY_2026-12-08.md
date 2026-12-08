# DATA-220 — calibración del generador autoregresivo y ampliación de capacidad

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal generativo  
**Estado:** smoke training DATA-77-only ejecutado correctamente en GitHub Actions (`48109955416`, commit `55adf011bbdc9a937e942f64efe83f2632a2b91a`); el entrenamiento completo con corpus externo está en ejecución (`48109955179`).

## Problema medido en el baseline

La ejecución externa completada en el workflow `48105300459` entrenó el generador con 89.040 documentos (86.954 Tatoeba CC0, 1.629 documentos únicos derivados de Wikisource y 457 documentos originales de DATA-77). El baseline v0.2.0 usó vocabulario máximo 2.048, contexto 8, embedding 8, capa oculta 16, 2 épocas y 16.000 muestras.

En el test reservado de DATA-77 obtuvo:

- 5.000 predicciones de siguiente carácter.
- Cross-entropy: 3,9453.
- Perplejidad: 51,69.
- Exactitud de siguiente carácter: 20,04 %.
- Objetivos desconocidos: 222.

La cobertura por idioma mostró limitaciones especialmente visibles en japonés, tailandés, bengalí, griego y chino. La cifra global no acredita fluidez ni comprensión semántica.

## Correcciones implementadas

1. **Separación train/calibration/test:** DATA-77 `development` alimenta entrenamiento, `validation` selecciona hiperparámetros y `test` permanece completamente reservado.
2. **Selección basada en calibración:** se comparan dos configuraciones usando el promedio de cross-entropy por los 30 idiomas base y las 97 variantes exactas. La tasa de objetivos desconocidos y la exactitud de siguiente carácter son desempates. El test no participa en la selección.
3. **Mayor capacidad Unicode:** el límite del vocabulario sube de 2.048 a 4.096 puntos de código, con reparto de vocabulario por idioma conservado.
4. **Contexto ampliado:** se añade un candidato de contexto 12 frente al baseline de contexto 8.
5. **Generación en los 30 idiomas:** las comprobaciones de generación recorren cada idioma base, en lugar de limitarse a español, inglés, árabe y japonés.
6. **Trazabilidad:** el reporte conserva configuración seleccionada, métricas de calibración por idioma/variante, comparación de candidatos y métricas del test independiente.

## Configuraciones comparadas

| Candidato | Vocabulario máx. | Contexto | Embedding | Hidden | Épocas | Muestras |
|---|---:|---:|---:|---:|---:|---:|
| Baseline v0.2 | 2.048 | 8 | 8 | 16 | 2 | 16.000 |
| Capacidad v0.3 | 4.096 | 12 | 8 | 16 | 2 | 16.000 |

La versión del artefacto pasa a `0.3.0` y el identificador de arquitectura a `unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3`.

## Controles de integridad

- Los textos externos permanecen exclusivamente en train.
- La partición DATA-77 validation no se entrena; solo elige el candidato.
- La partición DATA-77 test no interviene en selección ni calibración.
- Se exige cobertura de calibración y test en los 30 idiomas y 97 tags.
- Los reportes no contienen texto fuente.
- `humanGold=false` y `productionEligible=false` se mantienen.

## Resultado del smoke training — 2026-12-08

El workflow `.github/workflows/area2-autoregressive-neural-lm-smoke.yml` ejecutó ambos candidatos con DATA-77 original únicamente tanto en la PR como en `main`; la ejecución de `main` terminó correctamente (48109955416):

| Métrica | Baseline v0.2 | Vocabulario 4.096 / contexto 12 |
|---|---:|---:|
| Macro cross-entropy de calibración | 4,0483 | 4,0730 |
| Macro tasa de objetivo desconocido | 1,5376 % | 1,5376 % |
| Macro exactitud siguiente carácter | 17,54 % | 17,16 % |

El selector escogió correctamente el baseline, ya que obtuvo menor cross-entropy de calibración. La ampliación de vocabulario/contexto **no mejoró** en este smoke test; no se fuerza su selección.

El test reservado de este smoke obtuvo 5.000 muestras, cross-entropy 4,1707, perplejidad 64,76, exactitud 17,16 % y 156 objetivos desconocidos. Las comprobaciones de generación produjeron al menos un carácter nuevo en los 30 idiomas. El reporte mantuvo `productionEligible=false`.

**Límite de interpretación:** este smoke utilizó 457 documentos originales DATA-77 y 187 documentos de calibración, sin Tatoeba ni Wikisource. Sus métricas no se comparan directamente con el entrenamiento externo de 89.040 documentos. Sirve para validar la separación de datos, la selección por calibración y la ejecución real del código, no para afirmar mejora de calidad.

## Validación siguiente

Tras integrar DATA-220, ejecutar de nuevo el entrenamiento completo con Tatoeba CC0 y Wikisource, manteniendo las mismas particiones DATA-77. Comparar baseline y candidato en validation y reportar una sola evaluación final en el test reservado. No se afirmará mejora hasta que el entrenamiento completo la demuestre.
