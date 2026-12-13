# DATA-30 — Robustez adicional del descubrimiento UNPC (2026-12-13)

## Cambios

Se corrigieron dos casos en `2/scripts/discover-un-parallel-corpus.mjs`:

1. La validación de `Content-Length` reconoce ahora correctamente cadenas compuestas por dígitos ASCII. Si el servidor declara más de 8 MiB, la respuesta se rechaza antes de leer el cuerpo.
2. Los nombres de archivo con codificación porcentual inválida se descartan como candidatos malformados. No interrumpen el análisis de los demás enlaces oficiales válidos.

## Pruebas añadidas

- El test existente de límite por `Content-Length` comprueba que el cuerpo no se lea.
- Nuevo test mezcla un enlace con ruta porcentual inválida con los seis idiomas/chunks válidos y verifica que el descubrimiento conserve todos los candidatos válidos.

## Alcance y evidencia

- Cambios confinados a `2/`.
- No se descargaron archivos UNPC ni se leyó contenido TEI.
- No se admitieron documentos ni muestras a entrenamiento.
- No se ejecutó la suite Node en este entorno ni se ha confirmado un workflow CI para estos commits. Las pruebas están añadidas al repositorio, pero su ejecución queda pendiente de CI.
- No se declara mejora de modelo ni cobertura de corpus adquirida.

## Siguiente paso técnico

Ejecutar las pruebas del descubridor y, solo después, implementar una adquisición por archivo con límites estrictos, SHA-256 fijado, extracción segura y validación TEI antes de cualquier admisión train-only. La licencia y los requisitos de atribución deben mantenerse vinculados a cada documento.
