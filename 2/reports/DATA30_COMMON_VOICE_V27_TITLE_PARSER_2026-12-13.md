# DATA-30 — Common Voice v27: formato de título del catálogo

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** corrección propuesta; ejecución de pruebas y consulta posterior al catálogo pendientes.

## Evidencia

El artefacto de catálogo más reciente disponible contiene 139 filas y 139 exclusiones por `wrongReleaseOrTitle`, con cero candidatos. La versión anterior del parser solo aceptaba el título largo `Common Voice Scripted Speech 27.0 - ...`. El formato de título compacto usado por la API (por ejemplo, `CV 22 Greek`) no pasaba ese filtro.

El artefacto es de metadatos únicamente: no contiene oraciones, audio, descargas ni evidencia de entrenamiento. Por tanto, este cambio no incrementa el corpus entrenado por sí mismo.

## Corrección

- Reconoce el formato largo y los formatos compactos `CV 27 ...` / `CV 27.0 ...`.
- Mantiene el corte exacto de versión y excluye v26, v27.1 y etiquetas ambiguas.
- Mantiene sin cambios las validaciones de CC0-1.0, ASR, MP3, identidad/URL oficial y locale exacto.
- Añade pruebas de aceptación y rechazo de títulos compactos.

## Próxima comprobación

Ejecutar `node --test 2/tests/discover-common-voice-v27-locales.test.mjs` y volver a consultar el catálogo público. Solo si el informe resultante identifica datasets concretos, se podrá evaluar adquisición; solo después de preparar y registrar muestras consumidas por el entrenamiento se contabilizará aumento de datos entrenados.
