# Propuesta de integración de léxico v0.3.0 en Área 2

**Fecha:** 2026-12-01  
**Estado:** propuesta desde Área 1; no se modifican archivos de `2/`.

## Hallazgo

`2/tests/area1-live-lexicon-ingestion.test.mjs` fija 48 filas por idioma, 2 recursos por paquete, 60 recursos y 1.440 filas totales. Registrar el tercer recurso elevó a 80 y falló con `80 !== 48` (workflow `46574829593`).

## Contención

Se preservan 960 candidatos en `data/own-language-packs/packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`. Están fuera de `manifest.resources`; los manifiestos siguen en `0.0.3`, tres recursos y 48 filas léxicas activas por idioma. El índice separado contiene `gitBlobSha1` y byteLength. `npm run verify:lexicon-drafts` comprueba la identidad del objeto Git y SHA-256 de Node sobre bytes exactos.

## Cambio necesario antes de activar

1. Procesar todos los recursos `family === "lexicon"` declarados, sin asumir número fijo.
2. Sustituir aserciones rígidas 48/2/60/1.440 por inventario versionado por paquete: recurso, filas esperadas, variante, procedencia, hashes y revisión.
3. Actualizar el contrato y tests en Área 2 primero; después registrar recursos mediante entrega atómica.
4. No ingerir ni publicar filas pendientes; la métrica de cobertura no se aprueba por el simple recuento.

## Bloqueos

Los 960 elementos son borradores IA, no corpus humano ni gold; falta revisión nativa independiente y evidencia de derechos. Solo representan tags base. G-DATA-30 sigue bloqueada y 0/30 paquetes `READY_OFFLINE`.
