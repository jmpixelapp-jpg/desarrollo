# DATA-30 — revisión de fuentes multilingües de comprensión/contexto (2026-12-06)

## TyDi QA — candidato de entrenamiento sujeto a revisión de derechos

- Fuente oficial: https://github.com/google-research-datasets/tydiqa
- La ficha describe 204.000 pares humanos de pregunta/respuesta en 11 idiomas, recopilados directamente en cada idioma y sin traducir preguntas.
- Publica train/dev para SelectP y MinSpan y un conjunto GoldP más pequeño.
- El repositorio muestra una licencia Apache-2.0, pero declara que los pasajes/artículos proceden de snapshots de Wikipedia. No se asumirá que la licencia del repositorio resuelve los derechos de los fragmentos derivados de Wikipedia.
- Decisión: **no importar todavía a train**. Revisar alcance de Apache-2.0, atribución y obligaciones de la fuente Wikipedia; conservar la decisión por separado para preguntas, respuestas y pasajes. Si no se resuelve, buscar una fuente QA con licencia inequívoca o usar solo contenido cuya licencia esté demostrada.

## Belebele — evaluación, nunca entrenamiento

- Fuente oficial: https://github.com/facebookresearch/belebele
- 109.800 preguntas de opción múltiple en 122 variantes; el campo `dialect` usa códigos FLORES-200.
- Licencia declarada: CC BY-SA 4.0.
- El propio proyecto especifica que Belebele debe usarse como conjunto de test, no para entrenamiento ni validación de ajuste; el training set ensamblado tiene licencias distintas, en su mayoría CC BY-NC, y no se incorpora.
- Decisión: **reservado para evaluación externa**, no train. Antes de usarlo, mapear cada código FLORES-200 a un tag BCP-47 DATA-30 solo cuando exista correspondencia exacta y revisada; guardar el código original y no inferir regiones. Aplicar atribución y condiciones CC BY-SA 4.0.

## Efecto en el plan

- Comprensión y contexto continúan inicialmente con proxies `machine-derived`, claramente marcados.
- No se rebaja la exigencia de derechos para completar las nueve tareas.
- La futura evaluación de Belebele y la posible incorporación de TyDi QA no cambian el estado de entrenamiento hasta que se verifiquen licencias, splits, mapeos de idioma y evaluación independiente.
