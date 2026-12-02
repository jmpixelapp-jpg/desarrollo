# DATA-85 — segunda tanda de candidatos léxicos japoneses

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.3  
**Estado:** código, regresión, adquisición completa y CI Área 2→3 confirmados. Runs [46884393707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46884393707) y [46884393666](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46884393666), HEAD probado `3e0b631f32d6a5164907ed5888f19fba2c7e1e6e`: Área 2 **1.059/1.059**, Área 3 **2.243/2.243** e integración **23/23**, en success.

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

La simulación previa estimó 29 tramos no resueltos menos. La preparación integrada de CI confirmó exactamente ese efecto: **1.085 → 1.056** tramos no resueltos en japonés (−29), con densidad **219,81 → 213,94 por 1.000 grafemas**. Por variante, `ja` pasó de 547 a **531** (213,77/1.000) y `ja-JP` de 538 a **525** (214,11/1.000). El conjunto global bajó de 3.959 a **3.930** tramos no resueltos; las unidades de texto subieron de 183.857 a **183.867**. El lote siguió procesando 1.940/1.940 documentos completos, cero parciales y cero discrepancias de escritura/dirección.

## Límites

Son escritos originales asistidos por IA y un conjunto pequeño de solo 40 documentos japoneses. La recurrencia en entrenamiento y holdout internos indica repetición dentro de este corpus, no exactitud general, comprensión, cobertura dialectal ni validación humana. No cambia ningún gate G-DATA-30, G-EXTRACT-30, RUNTIME-30 o gold.

