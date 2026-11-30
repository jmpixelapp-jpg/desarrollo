# Integración de contexto narrativo en Análisis Literario

**Versión:** 0.1.0  
**Estado:** consumidor de recurrencia de menciones implementado; aún no es una operación pública del adaptador de área.

## Propósito y origen

Consumir menciones ya resueltas por Carpeta 2 y agrupar recurrencias con procedencia exacta. La interfaz actual de `2/src/entity-mentions.ts` entrega hallazgos `supported` o `ambiguous`, candidatos con `entityId/entityKind` y evidencia documental.

El anfitrión/adaptador transforma cada candidato en `NarrativeEntityReferenceInput`, conservando el estado del hallazgo y enriqueciendo la evidencia con `projectId` del snapshot correspondiente. No se importa código fuente de Carpeta 2 ni se cambia el contrato común 1.0.0.

## Comportamiento

`analyzeNarrativeEntityRecurrence` devuelve grupos con dos o más menciones respaldadas, ordenados de forma determinista y con evidencias exactas. Solo cuenta menciones `supported`; excluye las ambiguas para evitar fusionar homónimos.

La salida describe recurrencia, no redundancia. La presencia repetida de un personaje, objeto o lugar puede ser necesaria para continuidad, orientación, énfasis, recapitulación o desarrollo de motivos. No sugiere eliminar texto.

## Validaciones

- Proyecto, documento y revisión deben coincidir con el snapshot.
- Offsets UTF-16 y extracto deben corresponder al texto exacto.
- Se rechazan rangos duplicados para una misma entidad y cambios de tipo dentro del mismo grupo.
- Máximo 10.000 menciones por llamada; umbral configurable entre 2 y 10.000.
- Los registros ambiguos se contabilizan como excluidos.

## Límites

La interfaz pública actual de Carpeta 2 expone menciones de entidades y menciones descriptivas candidatas, pero no un contrato de afirmaciones semánticas, eventos o ideas adecuado para evaluar repetición de información. Por ello, esta versión solo consume menciones de entidades. La detección de paráfrasis o reiteración de una misma afirmación queda pendiente de una fuente narrativa estructurada y trazable.

No se anuncia una nueva operación en `literaryQualityAdapter` hasta que exista integración de extremo a extremo y validación de solicitud.
