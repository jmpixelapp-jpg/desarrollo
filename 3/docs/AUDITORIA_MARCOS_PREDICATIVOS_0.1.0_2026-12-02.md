# Auditoría de marcos predicativos multilingües — 0.1.0

Fecha: 2026-12-02. Ámbito: carpeta `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualPredicateFrames({ snapshots, annotations })` valida marcos anotados explícitamente. Cada marco identifica una proposición, el fragmento del predicado y participantes con roles semánticos anotados.

## Roles disponibles
`agent`, `patient`, `experiencer`, `recipient`, `beneficiary`, `instrument`, `location`, `source`, `goal`, `other`.

Cada participante distingue `expressed`, `not-expressed` y `unknown`. Solo `expressed` lleva evidencia textual. No se presupone orden fijo de palabras.

## Garantías y límites
Se valida la coincidencia exacta de offsets, proyecto, documento y revisión. No se asignan roles automáticamente, no se infieren argumentos omitidos ni se declara correcta una interpretación. Las anotaciones sintéticas no son datos humanos ni validación.

## Pruebas
13 grupos originales, con fixtures marcados `synthetic_test`. Incluyen verificación de IDs de proposición repetidos en documentos distintos y rechazo de marcos duplicados dentro del mismo documento; la CI de esta revisión está pendiente.
