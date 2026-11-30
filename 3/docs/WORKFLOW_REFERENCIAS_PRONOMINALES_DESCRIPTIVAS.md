# Workflow editorial: referencias pronominales y descriptivas

**Fecha:** 2026-11-30  
**Área propietaria:** Carpeta 3  
**Estado:** implementación publicada; validación CI pendiente.

## Objetivo

Incorporar dos pipelines de datos ya existentes al workflow editorial compuesto, sin duplicar la detección ni resolver identidades que los productores mantienen como candidatas.

## Fuentes incorporadas

### `narrative-pronoun-reference-findings`

Entrada explícita: `sourceRequests[].options.discovery`, DTO serializado del productor pronominal de Área 2.

Composición:
1. `adaptNarrativePronounAntecedents` valida proyecto, documento, revisión, evidencia, offsets UTF-16, candidatos y procedencia del extractor.
2. `adaptPronounAntecedentReportToEditorialFindings` convierte únicamente referencias ambiguas o no resueltas en hallazgos editoriales.
3. Un único candidato no se reporta como defecto; no se confirma correferencia.

### `narrative-descriptive-reference-findings`

Entradas explícitas:
- `sourceRequests[].options.discovery`: DTO serializado de referencias descriptivas.
- `sourceRequests[].options.sourceSnapshots`: snapshots históricos de los perfiles aprobados que respaldan cada candidato.

Composición:
1. `adaptNarrativeDescriptiveReferences` valida el snapshot actual, los snapshots históricos del mismo proyecto, las identidades de revisión y los extractos exactos.
2. `adaptNarrativeDescriptiveReferencesToEditorialFindings` crea candidatos de ambigüedad y conserva las evidencias históricas como `relatedEvidence`.
3. La falta de un snapshot histórico requerido provoca fallo explícito; no se sustituye por el snapshot actual ni se descarta silenciosamente.

## Orquestación y límites

- Ambas fuentes solo se ejecutan si el anfitrión las incluye expresamente en `options.sourceRequests`.
- El workflow admite entre una y cinco fuentes únicas; cada operación fuente solo puede aparecer una vez.
- No se agregan IDs globales nuevos al catálogo de operaciones. Son operaciones fuente internas del workflow compuesto.
- Los resultados parciales conservan warnings y omissions del productor.
- Los hallazgos permanecen `candidate/unreviewed`; no alteran el manuscrito.
- Se mantiene el límite de un documento objetivo por ejecución. Los snapshots históricos se pasan como datos serializables explícitos y se validan por proyecto, documento y revisión.

## Pruebas añadidas

1. Ambigüedad pronominal con evidencia del pronombre y todos los antecedentes.
2. Ambigüedad descriptiva con dos perfiles históricos y `relatedEvidence`.
3. Rechazo cuando falta uno de los snapshots históricos.
4. Propagación de parcialidad y omisiones del productor pronominal.

## Límites conocidos

- El transporte de snapshots históricos desde el anfitrión sigue siendo explícito; no se asume que el `LiteraryHandlerContext` los proporcione.
- No se ejecutan descubridores de Área 2 desde Carpeta 3.
- No se confirma correferencia ni identidad descriptiva.
- La validación automatizada queda pendiente hasta que finalice CI del commit funcional.
