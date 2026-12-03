# Integración del contexto narrativo de obra en COMPRENSIÓN-30

**Fecha:** 2026-12-03  
**API:** `understandMultilingualProject`  
**Versión:** `0.1.0`

## Objetivo

Unificar en la respuesta del análisis de proyecto dos vistas que antes estaban separadas:

1. La continuidad documental de personajes, derivada de menciones upstream y con identidades todavía no verificadas.
2. El contexto narrativo de la obra, compilado desde informes de storyline ya preparados por documento.

## Contrato añadido

La entrada de `understandMultilingualProject` acepta el campo opcional:

```ts
storylineReports?: readonly NarrativeStorylineContextReport[]
```

Cada informe representa un documento con acontecimientos y relaciones previamente anotados. Los snapshots del proyecto siguen siendo la autoridad para validar sus evidencias.

La salida añade:

- `workContext`: inventario documental y consolidación de acontecimientos, relaciones temporales, vínculos causales/correlacionales e impactos de personajes.
- Contadores agregados: `narrativeEvents`, `narrativeTemporalEdges`, `narrativeCausalEdges`, `narrativeCorrelationEdges`, `characterImpacts` y `storylineReports`.

## Controles

- Cada evidencia se contrasta contra el texto, documento y revisión exactos del snapshot.
- Los documentos sin informe de storyline permanecen en el inventario y no se interpretan como documentos sin acontecimientos.
- Los IDs de personaje quedan acotados por documento y revisión; no se fusionan identidades entre capítulos.
- Las relaciones temporales y causales deben permanecer dentro del documento de origen.
- La correlación se contabiliza separadamente de la causalidad.
- No se deriva orden cronológico del orden de entrada de los capítulos.
- No se modifica el manuscrito ni el canon.

## Regresiones añadidas

- Consolida informes de dos capítulos y conserva un capítulo sin eventos.
- Mantiene identidades de personajes separadas aunque compartan el mismo ID textual upstream.
- Rechaza evidencia de otra revisión.
- Rechaza vínculos causales que intenten cruzar documentos.
- Mantiene el inventario completo cuando no se suministran informes de storyline.

Los fixtures de estas pruebas son sintéticos y prueban contratos estructurales, no calidad lingüística ni validación humana.

## Límites

El agregador no vuelve a interpretar el texto ni descubre eventos, relaciones o personajes: integra informes upstream existentes. La ausencia de un informe no es evidencia de ausencia narrativa. Los resultados siguen sujetos a revisión humana; la compilación no demuestra comprensión semántica validada en los 30 idiomas.
