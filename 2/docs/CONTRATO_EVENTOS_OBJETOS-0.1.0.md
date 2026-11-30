# Contrato de eventos de objetos narrativos

**Versión:** 0.1.0  
**Módulo:** `src/narrative-object-events.ts`  
**Estado:** contrato/validador implementado; extracción semántica de eventos e integración operativa pendientes.

## Propósito y límite

Este módulo valida un lote de eventos de objetos que otro productor haya identificado. No busca menciones, no resuelve correferencias, no asigna identidades, no determina quién posee un objeto y no extrae cronología del texto. Su función es impedir que eventos incompletos o con evidencia no verificable crucen el límite entre áreas.

## Campos comunes

Cada evento incluye `eventId`, `objectId`, `timelineId`, `chronologyOrder`, `status`, `eventKind` y evidencia literal del snapshot. La evidencia incluye también `projectId`, además de documento, revisión, offsets UTF-16 y fragmento exacto; así queda vinculada inequívocamente al proyecto y a la revisión fuente.

Estados admitidos: `supported` y `ambiguous`. La ambigüedad se conserva; no se transforma en un hecho confirmado.

Tipos admitidos: `introduced`, `used`, `moved`, `transferred`, `lost`, `found`, `damaged`, `repaired`, `destroyed` y `unknown`.

## Requisitos de transferencia y movimiento

- `transferred` exige `fromHolderCharacterId` y `toHolderCharacterId`, ambos distintos.
- `moved` exige `fromLocationId` y `toLocationId`, ambos distintos.
- Los campos `holderCharacterId` y `locationId` representan observaciones puntuales, no prueban por sí mismos una transferencia o un trayecto.
- No se infiere robo, propiedad, intención ni legitimidad de una transferencia.

## Validación

El validador comprueba snapshot, revisión y evidencia exacta, offsets UTF-16, IDs, duplicados, tipos, estados, orden temporal entero seguro y máximo de 10.000 eventos. Devuelve un lote inmutable con contadores separados de eventos soportados y ambiguos.

## Integración

Carpeta 2 es responsable de producir los candidatos semánticos a partir de sus extractores narrativos y adjuntar evidencia. Este módulo solo valida el contrato. Carpeta 3 consume el lote para auditar continuidad y convertir señales justificadas a hallazgos editoriales. No se declara E2E hasta que un productor real alimente el validador y el consumidor con el mismo snapshot.
