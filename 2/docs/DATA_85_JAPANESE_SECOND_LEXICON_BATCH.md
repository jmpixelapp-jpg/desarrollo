# DATA-85 — segunda tanda de candidatos léxicos japoneses

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.3  
**Estado:** código y regresión añadidos; CI de la tanda pendiente de confirmación.

## Fuente y partición

El análisis usó únicamente los 40 documentos japoneses originales del proyecto, contenidos en los 15 shards JSONL del corpus DATA-77. No se importaron diccionarios, textos ni modelos de terceros.

Se mantuvo la partición determinista FNV-1a de `documentId`: `hash % 5 === 0` reserva 11 documentos para comprobación y deja 29 para selección. Los candidatos tenían que ser secuencias Han/Katakana de 2–6 grafemas, estar presentes en al menos tres documentos de entrenamiento y aparecer también en al menos un documento reservado. Se excluyeron partículas y fragmentos de una sílaba, formas verbales conjugadas, nombres propios con evidencia insuficiente y términos que no aparecían en holdout.

## Seis candidatos incorporados

| Candidato | Docs train | Apariciones train | Docs holdout | Apariciones holdout |
|---|---:|---:|---:|---:|
| `状態` | 3 | 3 | 2 | 3 |
| `資料室` | 3 | 3 | 3 | 4 |
| `入口` | 3 | 3 | 2 | 2 |
| `前回` | 3 | 3 | 1 | 1 |
| `午後` | 3 | 3 | 1 | 1 |
| `駅前` | 3 | 3 | 1 | 1 |

Cada entrada se añade a `PROVISIONAL_WORDS.ja` como coincidencia interna provisional (`internal-provisional-lexicon`). No se anuncia como una palabra validada por hablantes nativos ni como lexicón lingüístico completo.

## Cambio de código y prueba

- Se añadieron `状態`, `資料室`, `入口`, `前回`, `午後` y `駅前` al perfil japonés.
- Se subió `SOURCE_TEXT_UNITS_VERSION` de 0.6.2 a 0.6.3.
- La regresión `reconoce seis candidatos nominales japoneses de la segunda tanda` comprueba que los seis se devuelvan como candidatos léxicos, que la secuencia fuente se reconstruya exactamente y que no queden tramos sin resolver en ese fixture concreto.
- La prueba no fuerza segmentación en secuencias japonesas arbitrarias; las coincidencias desconocidas continúan como `unresolved-script-run`.

## Efecto previo estimado

Una simulación del mismo segmentador sobre los 40 documentos estimó 29 tramos no resueltos menos en japonés: 547 → 531 en el tag `ja` (−16) y 538 → 525 en `ja-JP` (−13). El total japonés estimado pasaría de 1.085 a 1.056. Esta cifra es una simulación previa; no reemplaza el recuento de la preparación integrada ni la CI del commit.

## Límites

Son escritos originales asistidos por IA y un conjunto pequeño de solo 40 documentos japoneses. La recurrencia en entrenamiento y holdout internos indica repetición dentro de este corpus, no exactitud general, comprensión, cobertura dialectal ni validación humana. No cambia ningún gate G-DATA-30, G-EXTRACT-30, RUNTIME-30 o gold.

