# Auditoría de relaciones entre cláusulas — 0.1.0

Fecha: 2026-12-02. Ámbito: `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualClauseRelations({ snapshot, frames, relations })` valida vínculos anotados entre proposiciones identificadas por marcos predicativos.

## Tipos
Coordinación, subordinación, relativa, complemento, adverbial, condicional, causal, temporal, concesiva, finalidad y otra. La dirección se conserva mediante `headPropositionId` y `dependentPropositionId`.

## Evidencia y límites
Verifica la revisión y el fragmento de la relación; el conector es opcional y, si se aporta, debe quedar dentro de esa evidencia. No deduce la función a partir del conector, ni convierte una etiqueta causal/temporal en inferencia automática.

## Pruebas
23 grupos de fixtures originales `synthetic-test`, con una regresión de inventario para cada uno de los 30 idiomas objetivo., incluida la comprobación de coincidencia léxica y conservación de categorías ambiguas. La suite se ejecuta en CI de Área 3.


## Verificación léxica auxiliar de conectores

La auditoría compara opcionalmente `connectiveEvidence` con el inventario superficial del idioma en varios idiomas y conserva categorías ambiguas, incluidas las lecturas de `since`, `mientras`, `enquanto`, `alors que` y `から`. Devuelve uno de cuatro estados: no suministrado, coincidencia exacta, candidato solapado no idéntico o ninguna coincidencia. También conserva todas las categorías candidatas para una coincidencia exacta; por ejemplo, una forma ambigua no se reduce a una sola función.

Esta comprobación no cambia `relationType`, no rechaza anotaciones humanas fuera del inventario y no interpreta el nexo. Una coincidencia exacta solo acredita que el tramo anotado coincide con una forma registrada y con el snapshot. Las etiquetas de relación siguen siendo anotaciones explícitas sujetas a revisión. Para idioma indeterminado no se ejecuta el escáner.


## Rendimiento de la comprobación auxiliar

La búsqueda de candidatos exactos/solapados se realiza sobre la lista ordenada por offset con búsqueda binaria, acotando el recorrido a la longitud máxima de los conectores detectados. El escáner solo se ejecuta cuando existe al menos una anotación con evidencia de conector y el idioma está determinado. Esto evita escanear documentos innecesariamente y evita recorrer el inventario completo por cada relación. Los límites del detector de conectores siguen vigentes.

## Protección de volumen de anotaciones

La auditoría limita a 100.000 las relaciones explícitas procesadas por informe. Al superar el límite lanza `RangeError` y no devuelve un grafo parcial ni un recuento incompleto. El límite protege recursos y no impone una restricción sobre la estructura lingüística del documento.
