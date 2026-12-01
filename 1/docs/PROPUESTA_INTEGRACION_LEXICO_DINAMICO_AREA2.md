# Propuesta de integración de léxico v0.3.0 en Área 2

**Fecha:** 2026-12-01  
**Ámbito:** contrato `1/` → intake de `2/`.  
**Estado:** propuesta; Área 1 no modifica código ni pruebas de Área 2.

## Hallazgo reproducible

`2/tests/area1-live-lexicon-ingestion.test.mjs` procesa los recursos declarados, pero fija 48 filas por idioma, dos recursos por paquete, 60 recursos y 1.440 filas. Al registrar temporalmente v0.3.0, el paquete pasó a 80 filas y falló con `80 !== 48` (workflow `46574829593`).

## Contención aplicada

Los 960 candidatos se preservaron en `data/own-language-packs/packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`, fuera de `manifest.resources`. Los manifiestos se restauraron a `0.0.3`, tres recursos por paquete y dos recursos léxicos activos con 48 filas. No se borraron datos ni se modificó `2/`. El índice está en `data/own-language-packs/drafts/lexicon-v0.3.0/registry.json`.

## Cambio requerido antes de activar el lote

1. Iterar todos los recursos `family === "lexicon"` declarados por el manifiesto sin un número fijo de recursos.
2. Sustituir las expectativas 48/2/60/1.440 por un inventario versionado por paquete: `resourceId`, filas esperadas, variante, origen, digest y estado de revisión.
3. Comparar reporte observado con ese inventario. El conteo no equivale a aprobación ni completitud.
4. Tras revisión humana/derechos y acuerdo del contrato, actualizar primero inventario y pruebas de Área 2; después activar los 30 recursos atómicamente.
5. Mantener el aislamiento del contenido: el informe no debe exponer lemas, glosas ni definiciones; `pending` no modifica el gate.

## Bloqueos

- Los 960 elementos son propuestas asistidas por IA, no corpus humanos ni gold.
- Falta revisión nativa independiente por idioma y evidencia de derechos.
- Solo cubren los 30 tags base, no las variantes regionales.
- G-DATA-30 sigue bloqueada; 0/30 paquetes `READY_OFFLINE`.

**Regla:** no reinsertar v0.3.0 en los manifiestos antes de actualizar y validar el contrato de Área 2, y registrar revisión humana.
