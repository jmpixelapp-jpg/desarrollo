# DATA-30 — resultados de entrenamiento experimental Wikisource (2026-12-10)

## Resultado verificado

Workflow: [DATA-148 — assistant-reviewed multilingual public Wikisource seed](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48601903359)  
Commit probado: `81d3c40fb694ae497e5f214bac50d475b0eec25e`  
Artefacto agregado: `data148-wikisource-multilingual-aggregate` (ID `16433575549`; SHA-256 `e8a0feabbb5ee3171c804d63aaae7bed18ff9377ce9d32cd3007b76608eba4ec`).

- Estado: `trained-from-real-public-domain-wikisource-seed-experimental`.
- 35 páginas de entrenamiento, 33 obras y 30 idiomas base.
- Cobertura: un documento en cada idioma objetivo; algunas lenguas tienen dos páginas. Esto **no** equivale a cobertura equilibrada ni a 97 variantes.
- Licencias de transcripción verificadas contra pins de página/revisión: 34 registros CC BY-SA 4.0 y 1 CC BY-SA 3.0. La condición de dominio público de las obras subyacentes se evaluó por separado.
- Tokenizador subword: vocabulario de 768.
- Transformer causal experimental: 560 muestras de entrenamiento, una época, pérdida registrada 6.619163652190469.
- 30 comprobaciones de generación, una por idioma.
- Checkpoint temporal: 288.238 bytes; SHA-256 `a6390560a0435e74cbeaa64ff4f8d836bb47a64842103c3f2f0a36a0c79799fa`.

## Interpretación correcta

Este resultado demuestra que el pipeline pudo adquirir, validar, preparar y ejecutar entrenamiento causal con material externo real en los 30 idiomas base. No demuestra comprensión lingüística, calidad de generación, generalización ni preparación para producción:

- No hubo partición de evaluación independiente (los 35 documentos se usaron solo para entrenamiento).
- Una época y 560 muestras constituyen una prueba de funcionamiento, no entrenamiento suficiente de un modelo multilingüe competitivo.
- Las comprobaciones de generación son comprobaciones técnicas, no evaluación semántica.
- La revisión de derechos es asistida por IA y no equivale a revisión humana independiente ni certificación jurídica.
- El artefacto publicado contiene solo informes agregados. El texto fuente y el checkpoint se eliminaron del runner al finalizar; no se publicaron.

## Incidencia operativa observada

Durante la adquisición se recibieron respuestas HTTP 429 de Wikisource en nueve intentos registrados. La ejecución terminó correctamente y pasó la verificación de todas las páginas, pero el tiempo de adquisición se alargó. Mantener las descargas secuenciales, respetar `Retry-After`, aplicar backoff exponencial con jitter y conservar caché temporal de respuestas ya validadas antes de reintentar son las prioridades para reducir tiempo sin aumentar presión sobre el servicio. No paralelizar descargas para intentar eludir límites.

## Validación

El job `acquire` terminó en `success`. Pasaron los 12 tests del conjunto específico, incluido el test de regresión del tokenizer para 200.000 caracteres. También terminaron correctamente las comprobaciones de recibo, cobertura del manifiesto, límites de privacidad, generación técnica y eliminación de datos privados.

## Próximos pasos de DATA-30

1. Ampliar el volumen de cada idioma con más obras independientes autorizadas; priorizar hindi, bengalí, urdu, tamil, tailandés, árabe y los idiomas con una sola muestra.
2. Crear particiones train/validation/test por obra, no por fragmento, evitando fuga de contenido entre particiones.
3. Repetir entrenamiento con varias épocas y guardar curvas completas; comparar contra baselines reproducibles.
4. Añadir corpus supervisados de tareas lingüísticas y narrativas con licencia verificada, sin confundir clasificación de intenciones con comprensión narrativa.
5. Añadir mediciones por idioma y variante, y exigir evidencia antes de marcar cobertura o capacidad como completa.
6. Mejorar backoff/caché de adquisición y mantener informes agregados sin publicar texto fuente ni checkpoints temporales.
