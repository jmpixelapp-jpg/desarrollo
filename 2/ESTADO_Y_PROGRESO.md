# Estado y progreso — CARPETA 2 — INTELIGENCIA NARRATIVA Y BASE DE CONOCIMIENTO

**Estado:** paquete autónomo inicial implementado; validación de ejecución pendiente.  
**Identificador:** narrative-intelligence  
**Versión del paquete:** 0.1.0  
**Versión del contrato de integración:** 1.0.0  
**Última actualización:** 2026-11-29

## Alcance
Construir el subsistema que comprende y organiza lo que ocurre en la obra con evidencias exactas, procedencia, límites y ambigüedades visibles.

## Estado de capacidades

| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | INSTRUCCIONES_IA.md | Revisar en cada sesión |
| Contrato común | Definido | CONTRATO_INTEGRACION.md | Mantener compatibilidad |
| Inventario del motor narrativo existente | Parcial | docs/AUDITORIA_INICIAL.md | Auditoría funcional completa |
| Paquete autónomo TypeScript/ESM | Implementado en código | package.json, tsconfig.json | Ejecutar instalación y build |
| Tipos del contrato y adaptador | Implementado en código | src/contracts.ts, src/adapter.ts, src/index.ts | Fixtures de integración |
| Validación de instantáneas y solicitudes | Implementado en código | src/evidence.ts | Pruebas de ejecución y límites |
| Evidencia exacta UTF-16 | Implementado en código | src/evidence.ts | Ampliar casos históricos y grandes |
| Vinculación literal nombre/alias | Implementado en código | src/entity-mentions.ts | Pruebas Node y cobertura Unicode adicional |
| Ambigüedad por homónimos | Implementado en código | src/entity-mentions.ts | Revisión humana y persistencia futura |
| Extracción de nombres no catalogados | Pendiente | — | Diseñar candidato nominal con evidencia |
| Correferencia y diálogo | Pendiente en este paquete | — | Adaptación independiente con fixtures |
| Acciones, eventos y relaciones | Pendiente en este paquete | — | Definir participantes y evidencia |
| Grafo narrativo e historial | Pendiente en este paquete | — | Diseñar composición incremental |
| Adaptador público | Implementado inicialmente | src/adapter.ts | Completar contrato operacional |

## Primera capacidad implementada

discoverEntityMentions vincula formas canónicas y alias del catálogo con apariciones del texto. Normaliza grafemas a NFC/minúsculas y mantiene un mapa a los offsets originales UTF-16. Cada hallazgo incluye fragmento literal, documento, revisión, candidatos y tipo de coincidencia. Si la forma coincide con varias fichas, devuelve ambiguous y conserva todos los IDs.

No realiza búsqueda difusa, no crea entidades, no resuelve pronombres, no fusiona identidades y no modifica el manuscrito. Es un vinculador nominal exacto, no un extractor semántico completo.

## Límites de recursos

- Texto documental: 2.000.000 unidades UTF-16.
- Evidencia: 10.000 unidades UTF-16.
- Catálogo: 5.000 entidades, 100 alias por entidad y 10.000 formas globales.
- Patrón: 250.000 unidades.
- Hallazgos por llamada: 10.000.
- El truncamiento genera estado partial, warning y omisión explícita.

## Validación real

- Typecheck de 2/: no ejecutado.
- Build de 2/: no ejecutado.
- Tests de 2/: añadidos, no ejecutados.
- Tests del motor principal: no ejecutados en esta tanda.
- Integración cruzada: no ejecutada.
- Motivo: el acceso de GitHub disponible permite inspección y escritura remotas, pero no proporciona un checkout ejecutable. El workflow TypeScript existente no se activa con cambios bajo 2/.

La implementación no debe considerarse validada por compilación hasta ejecutar npm install, npm run typecheck y npm test desde 2/ con Node 22 o superior.

## Siguiente acción
Completar la auditoría detallada de extractores existentes y reforzar pruebas del vinculador nominal (Unicode, alias compartidos, colisiones y solapamientos). No avanzar a correferencia confirmada hasta disponer de datos lingüísticos y evidencia suficientes.
