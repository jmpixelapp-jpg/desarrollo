# DATA-200 — compatibilidad del modelo autoregresivo con frases CC0 cortas

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Rama:** `area2/fix-short-cc0-sentences-neural-lm-20261208`  
**Estado:** corrección implementada; CI de rama pendiente de resultado.

## Incidencia reproducida

La ejecución de integración `48074678099` descargó y validó el paquete Wikisource, preparó 3.664 ejemplos externos para entrenamiento narrativo y ejecutó el RNN multitarea. El paso siguiente del modelo autoregresivo falló en `scripts/neural-character-language-model.mjs` con `Documento de lenguaje vacío o demasiado corto`.

La causa fue una condición heredada que exigía un mínimo de 20 unidades UTF-16 por documento. El importador Tatoeba CC0 admite frases cortas válidas; el entrenador generativo las incluye con un presupuesto de dos muestras por frase. El validador las rechazaba antes de que el muestreador pudiera aprovecharlas.

## Corrección

- La validación del modelo de caracteres ahora mide puntos de código Unicode después de trim + NFC y exige un mínimo de tres, coherente con `makeSamples`, que necesita al menos tres caracteres para producir contextos.
- Se mantienen las validaciones de idioma, variante y split.
- Los textos vacíos, de solo espacios y de uno o dos puntos de código siguen rechazándose.
- No se cambia la licencia, la procedencia, el split ni el límite de muestras de Tatoeba. La fuente CC0 permanece auxiliar y train-only.
- Se agregaron pruebas para frases breves multilingües y para los límites inferiores rechazados.

## Evidencia previa y alcance

En `48074678099`, la adquisición de Wikisource superó sus gates y el entrenamiento narrativo produjo 7.384 ejemplos de train (incluidos 3.664 externos), 1.496 de calibración y 10.368 de evaluación reservada. La ejecución reportó cobertura de presencia 30/30 idiomas y 97/97 tags en el inventario DATA-77; esto no demuestra competencia lingüística ni evaluación gold. El paso autoregresivo falló antes de publicar su modelo.

La ejecución separada `48074678177` terminó con éxito para el RNN multitarea DATA-77. La integración Área 2–3 `48074678104` también terminó con éxito.

## Validación pendiente

La CI de esta rama debe confirmar:
1. build/typecheck y suite completa de Área 2;
2. pruebas nuevas del modelo de caracteres;
3. suite e integración de Área 3;
4. nueva ejecución del flujo autoregresivo con Tatoeba y Wikisource, sin cambiar los gates de derechos;
5. evaluación reservada DATA-77 con perplexity, exactitud de siguiente carácter y desconocidos.

No se declara el fallo corregido en producción hasta que la ejecución completa de la rama termine correctamente. No se publican textos ni checkpoints privados. No se modifican las carpetas `1/` o `3/` ni las ramas de otros colaboradores.
