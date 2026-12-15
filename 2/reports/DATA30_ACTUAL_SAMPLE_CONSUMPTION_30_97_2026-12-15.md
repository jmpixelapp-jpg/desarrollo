# DATA-30 — consumo efectivo obligatorio en los 30 idiomas y 97 variantes

Fecha: 2026-12-15  
Rama: `data30/resumable-owned-neural-motor-20261215`

## Cambio implementado

El entrenamiento del motor neuronal independiente ahora valida el recibo de muestras consumidas por cada modelo (MLP subword y Transformer causal), no solo la presencia de idiomas y variantes en los documentos de entrada.

Al terminar cada entrenamiento exige:
- 30 idiomas base con al menos una muestra consumida por idioma;
- 97 etiquetas de variante exacta con al menos una muestra consumida por variante;
- que los contadores provengan de `training.samplesByLanguage` y `training.samplesByLocale` del propio modelo.

La prueba de integración del motor comprueba explícitamente esos contadores para ambos modelos. Si una variante existe en el corpus pero el sampler no la utiliza, la ejecución falla y no publica un recibo de entrenamiento que aparente cobertura completa.

## Por qué importa

La cobertura del inventario documental no equivale a cobertura de entrenamiento. Este cambio convierte la cobertura de consumo real en una condición ejecutable del pipeline, reduciendo el riesgo de declarar 30/97 por la sola presencia de metadatos.

## Límites

La condición demuestra que cada idioma y variante aportó al menos una muestra en este entrenamiento. No demuestra equilibrio cuantitativo, competencia lingüística, comprensión semántica ni calidad suficiente para producción. El modelo continúa marcado como experimental y usa exclusivamente el corpus original de proyecto de DATA-30.

## Validación

Los cambios de código se registraron en:
- `74b4881f9a40722e0e391f8c4e33cb93d5edeea5` — guardia de cobertura consumida en el entrenador.
- `ceab4623e619d0c16eac4a3d3af2570feb6fc310` — prueba de integración para ambos modelos.

La validación de GitHub Actions para estos commits queda pendiente hasta que terminen los workflows del nuevo head. No se declara aprobada todavía.
