# Auditoría de coocurrencia de operadores proposicionales

## Alcance

`multilingual-proposition-operator-audit.ts` detecta pistas léxicas de negación y modalidad y las vincula a tramos proposicionales anotados explícitamente. No interpreta alcance, polaridad, fuerza modal ni estructura sintáctica.

## Aclaración sobre combinaciones múltiples

Cuando una proposición contiene N pistas de negación y M pistas modales, el auditor produce N × M registros de coocurrencia. Estos registros enumeran combinaciones de candidatos dentro del mismo tramo; **no** afirman que cada negación forme una pareja lingüística con cada modalidad.

Cada registro lleva:

- `pairingBasis: "cartesian-cooccurrence-not-operator-pairing"`;
- `relationStatus: "co-occurrence-only-not-semantic-scope"`;
- `semanticScope: "unresolved"`.

El contador `cooccurrenceCombinations` declara explícitamente que cuenta combinaciones, no relaciones lingüísticas. Se conserva `negationModalityPairs` por compatibilidad y tiene el mismo valor; no debe interpretarse como número de pares semánticos.

## Evidencia y límites

Los candidatos conservan sus evidencias literales y el identificador de la proposición explícita. El orden textual se registra únicamente como orden de offsets. La coocurrencia y el orden lineal no resuelven alcance sintáctico ni semántico.

Las pruebas de este módulo usan textos sintéticos. No acreditan cobertura exhaustiva, naturalidad ni comprensión validada por hablantes en los 30 idiomas.
