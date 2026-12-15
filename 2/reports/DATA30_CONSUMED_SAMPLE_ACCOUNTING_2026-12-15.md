# DATA-30 — contabilidad de muestras realmente consumidas por el optimizador

**Fecha:** 2026-12-15  
**Ámbito:** exclusivamente código, pruebas y documentación bajo `2/`.  
**Rama:** `data30-consumed-sample-accounting-20261215`  
**Estado:** implementación y prueba reforzada; primera validación CI aprobada; nueva validación de catálogo exacto pendiente tras el refuerzo.

## Problema corregido

El motor subléxico ya limitaba y equilibraba las muestras antes de entregarlas al optimizador, pero el recibo solo publicaba el total de muestras y la disponibilidad por idioma. No permitía verificar qué locales exactos habían aportado muestras al entrenamiento efectivo. Esto dejaba una brecha entre la cobertura del corpus y la cobertura de consumo.

## Cambio implementado

`scripts/neural-subword-language-model.mjs` ahora calcula, a partir de la lista final seleccionada para optimización:

- `selectedSamplesByLanguage`: número de muestras consumidas por cada idioma base.
- `selectedSamplesByVariant`: número de muestras consumidas por cada par exacto `idioma|variante`.

Ambos mapas se incorporan a los metadatos de entrenamiento de las dos arquitecturas: modelo subléxico MLP y Transformer. Se cuentan después de los límites de muestra, equilibrio por idioma y selección final; no se infieren desde los documentos disponibles.

## Regresión añadida

`tests/train-data30-neural-motor.test.mjs` exige para ambas arquitecturas:

- 30 claves de idioma con muestras positivas.
- Las 97 claves exactas idioma-variante coinciden con el catálogo DATA-30, no solo con un total de 97 etiquetas.
- La suma de variantes de cada idioma coincide con el conteo declarado para ese idioma.
- La suma de los conteos por idioma y por variante coincide exactamente con `training.samples`.

La prueba falla si el corpus contiene las 97 variantes pero el optimizador deja alguna sin consumir, si aparece una etiqueta fuera del catálogo, o si los agregados por idioma y variante no concilian.

## Interpretación

Este cambio hace auditable el consumo real por locale; no aumenta por sí mismo el corpus ni la cantidad de entrenamiento. La cobertura solo se acredita cuando el informe de una ejecución concreta incluye los mapas y los conteos positivos. La presencia de muestras no demuestra suficiencia estadística, fluidez, comprensión ni preparación para producción.

## Validación pendiente

Ejecutar la prueba integrada del motor y revisar los workflows de CI disparados por el pull request. No se declara aprobado hasta obtener conclusión `success` y comprobar que ambos modelos publican la contabilidad 30/97. No se publican texto fuente ni checkpoints privados en el repositorio.
