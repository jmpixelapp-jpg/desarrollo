# Auditoría de coocurrencia entre negación y modalidad — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualPropositionOperators({ snapshot, scopes })` recibe segmentos proposicionales anotados explícitamente y enlaza los candidatos léxicos de negación y modalidad. Para cada segmento que contiene ambas clases, genera parejas auditables.

## Qué registra
- Identificadores de proposición y de ambos candidatos.
- Evidencia textual exacta de negación y modalidad.
- Orden lineal: negación antes, modalidad antes o mismo inicio.
- Estado fijo `co-occurrence-only-not-semantic-scope`.
- `semanticScope: unresolved`.

## Qué no concluye
No interpreta la diferencia semántica entre “no puede” y “puede no”, ni decide alcance sintáctico, polaridad, verdad, intención, atribución o causalidad. El orden de caracteres no es una relación de alcance.

## Pruebas
9 grupos con fixtures originales marcados `synthetic_test`; no ejecutados.

## Procedencia
No incorpora corpus ni textos de terceros. Los segmentos se aportan explícitamente en la entrada.
