# DATA-09 — Observación propia de secuencias numéricas 0.1.0

**ID:** 2-DATA-09-NUMERIC-SEQUENCES-30-001  
**API:** observeNarrativeNumericSequences(snapshot, options?)  
**Integración:** observador de superficie 0.4.0

## Objetivo
Recuperar spans candidatos de secuencias decimales visibles desde el snapshot original sin convertirlos a números ni atribuirles significado. Se conservan grafía, sistemas de dígitos mezclados, separadores internos y offsets UTF-16. No decide si un span es fecha, hora, edad, importe, cantidad, capítulo, medida o identificador.

## Bloques incluidos
| Sistema | Rango | Ejemplo |
|---|---|---|
| ASCII | U+0030–U+0039 | 2026 |
| Árabe-índico | U+0660–U+0669 | ٢٠٢٦ |
| Árabe-índico extendido | U+06F0–U+06F9 | ۲۰۲۶ |
| Devanagari | U+0966–U+096F | २०२६ |
| Bengalí | U+09E6–U+09EF | ২০২৬ |
| Tamil | U+0BE6–U+0BEF | ௨௦௨௬ |
| Tailandés | U+0E50–U+0E59 | ๒๐๒๖ |
| Ancho completo | U+FF10–U+FF19 | ２０２６ |

Ocho rangos explícitos no son la categoría Unicode Nd completa. El idioma y la variante son declarados; no se detectan automáticamente.

## Separadores y límites
Se admiten coma, punto, guion-minus, barra, dos puntos, separadores decimal/de millares árabes, NBSP, espacio fino y espacio estrecho no separable solo si están entre dos dígitos reconocidos. No se añaden signos iniciales ni separadores finales y el espacio ordinario no agrupa secuencias.

Cada elemento incluye start/end UTF-16, surface literal, ordinal, digitCount, separatorCount, digitSystems y mixedDigitSystems. La salida contiene identidad de proyecto/documento/revisión, contadores por sistema, estado, presupuesto y rango no procesado.

Texto máximo: 2.000.000 unidades UTF-16. Presupuesto: 100.000 candidatos por defecto, máximo 250.000. Snapshot y opciones deben ser objetos planos con propiedades de datos. El código no normaliza ni modifica la fuente.

## Pruebas y límites
Diez grupos técnicos usan fixtures sintéticas para los ocho bloques, separadores, mezcla, offsets, presupuestos, 30 códigos declarados con ASCII, entrada vacía y entradas hostiles. No son corpus reales, anotaciones gold ni evaluación por variante.

No incluye todos los bloques Nd, números escritos con palabras, numerales tradicionales CJK, fracciones, exponentes ni convenciones regionales no enumeradas. No interpreta ningún valor.
