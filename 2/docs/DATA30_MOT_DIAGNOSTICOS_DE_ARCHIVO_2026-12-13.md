# DATA-30 — Diagnóstico seguro de fallos de MOT v1.11 (2026-12-13)

## Cambio implementado

Se centralizó en `2/scripts/training-source-coverage.mjs` la clasificación del detalle de fallos de los archivos MOT. El entrenador llama ahora a `classifyMotTrainingFailureDetail` en lugar de mantener una cadena de expresiones regulares dentro del bloque de adquisición.

El diagnóstico agregado distingue:

- `archive-member-type-rejected`: miembro que no es archivo regular/directorio permitido.
- `archive-path-rejected`: ruta absoluta o traversal.
- `archive-listing-invalid`: listado simple/verbose que no concilia o metadatos de miembro no verificables.
- `expanded-size-limit`: límite de expansión excedido.
- `archive-listing-command-failed`: fallo al listar el tar.
- `archive-extraction-command-failed`: fallo al extraer el tar.
- `archive-member-path-too-long`: ruta de miembro demasiado larga.
- `archive-or-layout-check-failed`: fallo estructural no clasificado con más precisión.

El clasificador devuelve únicamente códigos constantes. No incorpora mensajes originales, nombres de miembros, rutas privadas, URL ni texto de los artículos en los reportes. Se actualizó también el comentario de política que había quedado obsoleto: MOT se intenta automáticamente cuando hay alguna fuente externa de entrenamiento activa (Tatoeba, Common Voice, IndicCorpV2 o paquete revisado); su omisión automática es fail-open, mientras que el opt-in explícito lo hace obligatorio.

## Archivos modificados

- `2/scripts/training-source-coverage.mjs`
- `2/scripts/train-neural-character-language-model.mjs`
- `2/tests/training-source-coverage.test.mjs`

## Verificación y límites

Se añadieron pruebas unitarias para los ocho códigos estructurales, incluida la comprobación de que las rutas privadas no aparecen en la salida del clasificador. Los cambios están en la rama `data30/common-voice-neural-intake-20261213`, PR #768; **las pruebas aún no se han ejecutado en un nuevo workflow de CI**, por lo que no se declara su aprobación.

El smoke workflow observado en el commit anterior sigue siendo un entrenamiento DATA-77-only y no demuestra adquisición MOT ni entrenamiento con corpus externos. No se relajaron los controles TAR ni se contó MOT como fuente admitida. La próxima validación necesaria es una ejecución real del workflow de corpus externo para recuperar el código de fallo concreto y decidir una corrección basada en evidencia.
