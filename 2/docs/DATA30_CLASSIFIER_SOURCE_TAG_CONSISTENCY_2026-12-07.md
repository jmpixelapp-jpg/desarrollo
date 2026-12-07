# DATA-30 — Consistencia de tags en tareas clasificadoras (2026-12-07)

## Cambio

Las tareas `language-recognition` y `regional-variant` clasifican propiedades del texto de origen. Antes de esta corrección, la validación permitía declarar un `targetLanguageTag` distinto del `sourceLanguageTag`, aunque la etiqueta objetivo describiera el idioma/tag de origen. Esa combinación contaminaba la contabilidad de tags y podía tokenizar la etiqueta bajo un locale ajeno.

La validación ahora exige igualdad exacta entre ambos tags para esas dos tareas. Las otras siete tareas mantienen su contrato actual, incluida la traducción entre idiomas.

## Pruebas añadidas

- Rechazo de `language-recognition` con tag de destino distinto del origen.
- Rechazo de `regional-variant` con tag de destino distinto del origen.
- Aceptación de clasificación con tag exacto, incluido `es-MX`.
- La suite completa se debe ejecutar en CI sobre esta rama antes de aceptar el cambio.

## Alcance y límites

- No modifica corpus, licencias, particiones, ejemplos, checkpoints ni pesos.
- No declara entrenamiento nuevo ni mejora de exactitud.
- Es una corrección de integridad del contrato de datos de clasificación.
- No modifica `main` ni ramas de otros colaboradores; se apila sobre `work/data30-tatoeba-cc0-multilingual-pilot-20261207`.

## Estado

Implementación y pruebas de regresión añadidas. CI pendiente.
