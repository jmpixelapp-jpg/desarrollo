# Puente de entidades y dependencias 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Integrar menciones de entidad y relaciones sintácticas anotadas, vinculándolas solo cuando coinciden exactamente el identificador de proposición y el span de evidencia.

## Entradas y salida
Entradas: informe `PropositionEntityBridgeReport` e informe `MultilingualDependencyRelationReport` del mismo proyecto, documento y revisión. Salida: enlaces entidad–participante–relación sintáctica, relaciones sin pareja, menciones sin pareja y menciones ambiguas.

## Criterio de enlace
- Misma proposición.
- Mismos offsets de inicio y fin.
- Evidencia de participante expresada.
- Si varias menciones ocupan el mismo span, no se asigna enlace y se marca ambigüedad.

## Límites
Las funciones sintácticas, voz y roles semánticos permanecen como campos distintos. El módulo no deduce agente, paciente, causalidad, correferencia ni argumentos omitidos. La falta de coincidencia no prueba ausencia en el texto.

## Pruebas y validación
10 casos sintéticos originales escritos en `tests/multilingual-entity-dependency-bridge.test.mjs`; no se declara su ejecución. No se incorpora corpus humano ni se valida comprensión lingüística por idioma.
