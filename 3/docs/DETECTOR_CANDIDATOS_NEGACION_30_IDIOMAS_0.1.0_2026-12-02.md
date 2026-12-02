# Detector inicial de candidatos de negación en 30 idiomas — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente \`3/\`, COMPRENSIÓN-30.

## API
\`scanMultilingualNegationCandidates(snapshot)\` localiza formas superficiales de negación en el texto del snapshot y devuelve offsets UTF-16 y evidencia exacta. El inventario inicial contiene entradas originales para los 30 códigos objetivo del proyecto.

## Qué hace y qué no hace
- Detecta candidatos léxicos mediante coincidencias normalizadas Unicode y límites de palabra.
- Conserva el texto original y sus offsets; no modifica el documento.
- No decide si una forma funciona como negación en contexto.
- No determina alcance, polaridad de una proposición, doble negación ni interpretación semántica.
- No afirma exhaustividad dialectal, morfológica o fraseológica.
- Cada salida queda en estado \`lexical-candidate\`, nunca \`supported\`.

## Pruebas
Una prueba sintética por cada uno de los 30 idiomas, más controles de offsets, ausencia de pistas, idioma indeterminado y no-promoción semántica. Fixtures marcados \`synthetic_test\`. No ejecutadas.

## Estado
Es una primera capacidad operacional limitada, no comprensión lingüística validada. No hay textos humanos ni corpus de terceros incluidos.
