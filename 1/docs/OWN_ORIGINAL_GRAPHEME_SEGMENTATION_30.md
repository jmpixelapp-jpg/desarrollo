# Sondas originales de segmentación de grafemas — 30 idiomas base (v0.1.0)

**Área:** 1 — Ingesta  
**Etapa:** LNG-011B.30  
**Fecha:** 2026-12-01  
**Familia candidata:** `grapheme-segmentation`  
**Procedencia:** `assistant-authored-original-draft`  
**Estado:** borrador no registrado; revisión competente pendiente; no gold.

## Objetivo

Completar el primer lote de sondas para los 30 códigos base del registro maestro. El lote contiene seis probes estructurales por idioma: secuencia de escritura, marca combinante, unidad característica de escritura, puntuación/espaciado, secuencia emoji extendida y mezcla de escrituras. Son **180 propuestas originales**, no una colección de corpus humanos.

## Archivos

- Datos: `data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0/samples.jsonl`
- Índice e integridad: `data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0/registry.json`
- Verificador: `scripts/verify-own-grapheme-segmentation-base-drafts.mjs`
- Pruebas: `tests/own-grapheme-segmentation-base-drafts.test.mjs`
- Comando: `npm --prefix 1 run verify:base-grapheme-drafts`

## Contrato del lote

Cada fila conserva texto literal, `candidateClusters`, offsets acumulados UTF-16, idioma/tag base, tipo de probe y procedencia/revisión. El registro contiene SHA-256 y byteLength globales y por idioma. El verificador compara los 30 códigos con `data/own-language-packs/registry.json`, exige seis tipos y seis muestras por código, reconstrucción exacta y offsets consistentes.

## Límites de validez y procedencia

- Los clusters son **anotaciones candidatas asistidas**, no una implementación normativa de UAX #29 ni una adjudicación humana.
- Las muestras de marcas combinantes y secuencias complejas necesitan revisión competente de escritura.
- Los probes emoji son transversales y no constituyen vocabulario del idioma.
- No se afirma cobertura regional: el lote se limita a los 30 tags base.
- No se incorporó material de terceros, corpus público, salida de API, traducción ni texto protegido.
- No se inventan autores humanos, contratos, titulares diferentes, revisores ni adjudicaciones.
- El lote queda fuera de `manifest.resources`; no altera las familias aprobadas, los paquetes completos ni G-DATA-30.

## Verificación

El verificador comprueba formato JSONL, códigos, IDs, texto UTF-16 bien formado, reconstrucción desde clusters, offsets, estado no gold/no empírico, byteLength y SHA-256. Esa comprobación demuestra integridad mecánica, no corrección normativa de los límites ni adquisición real.

**Resultado de esta entrega:** 30 códigos base, 180 probes candidatas; cero revisiones humanas recibidas, cero muestras gold, cero corpus empíricos añadidos y cero paquetes READY_OFFLINE nuevos. G-DATA-30 continúa BLOQUEADA. No se sustituye la revisión humana por aprobación automática.

## Pruebas

Se añaden cuatro pruebas para lote completo, reconstrucción/offsets, rechazo de offsets manipulados y rechazo de lote incompleto. La ejecución local no se declara aquí. El resultado de CI se incorporará únicamente después de que GitHub Actions lo reporte.
