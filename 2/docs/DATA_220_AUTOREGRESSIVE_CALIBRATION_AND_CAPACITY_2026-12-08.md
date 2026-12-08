# DATA-220 — calibración del generador autoregresivo y ampliación de capacidad

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal generativo  
**Estado:** implementación en rama; la próxima ejecución de GitHub Actions debe producir la comparación de validación y test.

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

## Validación pendiente

La suite unitaria comprueba la nueva versión, el límite de vocabulario 4.096 y el rechazo de valores superiores. Tras integrar el cambio, el workflow generativo debe comparar ambos candidatos y publicar el resultado agregado. No se afirmará mejora hasta ver el test reservado de esa ejecución.
