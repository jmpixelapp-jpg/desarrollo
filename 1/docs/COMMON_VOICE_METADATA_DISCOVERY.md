# Descubrimiento de metadatos del catálogo Common Voice

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** este documento describe una adquisición, importación o entrenamiento externo anterior. La política vigente permite únicamente consulta lícita como referencia para desarrollo independiente; no autoriza descarga/copia, importación, entrenamiento, redistribución ni incorporación al producto. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Activación de CI:** commit en `main` con `[live-cv-catalog]` o `[live-corpus-smoke]`.

## Alcance de esta etapa

- Consulta el catálogo público de Common Voice y sus metadatos de idioma/paquete.
- Registra cuántas entradas informa el catálogo y cuántos paquetes coinciden exactamente con idiomas/variantes que el proyecto admite.
- No descarga archivos ZIP, clips, transcripciones ni otros archivos de audio.
- No importa datos de audio al repositorio ni al modelo runtime.
- Los resultados son una comprobación de disponibilidad y procedencia, no una validación lingüística ni una aprobación de licencia de un archivo de audio no descargado.

## Interpretación

Un idioma puede aparecer en el catálogo sin disponer de un paquete que coincida exactamente con la etiqueta del proyecto. La ejecución debe informar ambas cantidades y las coincidencias exactas, y no inferir que hay datos utilizables para los 30 idiomas solo por el total del catálogo.
