# Detector inicial de candidatos de negación en 30 idiomas — 0.1.0

Fecha: 2026-12-02. Ámbito: exclusivamente \`3/\`, COMPRENSIÓN-30.

## API
\`scanMultilingualNegationCandidates(snapshot)\` localiza formas superficiales de negación en el texto del snapshot y devuelve offsets UTF-16, evidencia exacta del candidato y `contextEvidence` con el segmento delimitado por puntuación o salto de línea. El inventario inicial contiene entradas originales para los 30 códigos objetivo del proyecto.

## Qué hace y qué no hace
- Detecta candidatos léxicos mediante coincidencias normalizadas Unicode y límites de palabra.
- Conserva el texto original y sus offsets; no modifica el documento.\n- Adjunta el segmento oracional local con evidencia exacta para facilitar revisión posterior.\n- La segmentación es ortográfica y conservadora; abreviaturas y puntuación no estándar pueden dividir segmentos de forma imperfecta.
- No decide si una forma funciona como negación en contexto.
- No determina alcance, polaridad de una proposición, doble negación ni interpretación semántica.
- No afirma exhaustividad dialectal, morfológica o fraseológica.
- Cada salida queda en estado \`lexical-candidate\`, nunca \`supported\`.

## Pruebas
Una prueba sintética por cada uno de los 30 idiomas, más controles de offsets, ausencia de pistas, idioma indeterminado, no-promoción semántica, contexto oracional y falso positivo interrogativo árabe. Fixtures marcados \`synthetic_test\`. No ejecutadas.

## Estado
Es una primera capacidad operacional limitada, no comprensión lingüística validada. No hay textos humanos ni corpus de terceros incluidos.
