# Escalabilidad de comparación de afirmaciones de identidad

## Problema

La auditoría ya calculaba un presupuesto de pares interdocumentales antes de comparar, pero el bucle posterior recorría todas las combinaciones de afirmaciones dentro de cada grupo y descartaba las parejas del mismo documento una vez visitadas. Un grupo concentrado en un solo documento podía consumir tiempo cuadrático sin gastar el presupuesto interdocumental.

## Cambio

Cada grupo de `entityId + attributeId` se subdivide primero por documento. La comparación recorre únicamente combinaciones entre dos documentos distintos. Por tanto, el trabajo del bucle de comparación queda alineado con el presupuesto de pares interdocumentales precomputado.

Se conservan las reglas semánticas:
- Solo se comparan afirmaciones `supported`.
- Las afirmaciones ambiguas se excluyen del cotejo.
- Diferencias generan candidatos de conflicto para revisión humana, no contradicciones confirmadas.
- La igualdad sigue siendo literal tras NFC, trim y minúsculas; no se infieren equivalencias semánticas.

## Regresión

Una prueba usa 6.000 afirmaciones en un documento y una en otro. Verifica que solo se comparan los 6.000 pares interdocumentales, sin combinar las 17.997.000 parejas internas del primer documento.
