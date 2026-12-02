# Segmentación de unidades ortográficas multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Producir unidades de texto delimitadas por puntuación terminal y saltos de línea para los 30 códigos objetivo. Cada unidad conserva offsets UTF-16 y evidencia literal del snapshot.

## Contrato
`segmentMultilingualSentenceUnits(snapshot)` devuelve segmentos ordenados con evidencia de texto y del delimitador posterior. Reconoce grupos de signos terminales, cierres de cita y evita dividir puntos decimales sencillos. El texto de origen no se altera.

## Interpretación deliberadamente limitada
Cada resultado lleva `orthographic-unit-not-proposition`. No equivale a oración sintáctica, cláusula o proposición. No extrae predicados ni participantes y no asigna relaciones semánticas. Abreviaturas, puntuación interna, poesía y saltos de línea editoriales pueden requerir revisión.

## Cobertura
El algoritmo común está disponible para los 30 códigos configurados. Esto es cobertura funcional de segmentación ortográfica, no validación lingüística ni comprensión autónoma de 30 idiomas.

## Pruebas
10 pruebas sintéticas originales escritas en `tests/multilingual-sentence-units.test.mjs`; no ejecutadas.
