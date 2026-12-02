# Auditoría de relaciones sintácticas y diátesis — 0.1.0

Fecha: 2026-12-02. Ámbito: carpeta `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualDependencyRelations({ snapshot, frames, relations })` valida anotaciones explícitas de relaciones entre el predicado y participantes ya definidos en marcos predicativos.

## Funciones sintácticas
`subject`, `direct-object`, `indirect-object`, `oblique`, `passive-agent`, `predicate-complement`, `modifier`, `other`.

## Voz
Conserva `active`, `passive`, `middle` o `unknown`. La voz no se predice. El rol semántico (agent/patient/etc.) se mantiene separado de la función sintáctica: un sujeto no se convierte automáticamente en agente.

## Garantías y límites
Valida que cada relación apunte a un participante del marco correcto. Verifica evidencia opcional de marcadores. Puede representar participantes no expresados sin fabricar spans. No analiza sintaxis automáticamente ni infiere voz, orden, concordancia o causalidad.

## Pruebas
11 grupos de fixtures originales `synthetic_test`; no ejecutados.
