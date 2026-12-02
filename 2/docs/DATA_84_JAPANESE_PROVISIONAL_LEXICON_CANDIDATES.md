# DATA-84 — cinco candidatos léxicos japoneses del corpus propio

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.2  
**Estado:** código, regresión y CI Área 2→3 confirmados.

## Origen y separación

Se analizaron los 40 documentos japoneses del corpus original del proyecto, recuperados de los 15 shards JSONL. No se descargaron textos, diccionarios ni recursos de terceros. La búsqueda de candidatos se hizo sobre tramos que quedaban sin resolver con el léxico provisional anterior de 47 entradas.

Para evitar seleccionar términos solo por aparecer una vez o en un único documento, se aplicó una partición determinista por FNV-1a de `documentId`: `hash % 5 === 0` asignó 11 documentos a holdout y 29 a entrenamiento. Se consideraron candidatos de 2–6 grafemas con Han/Katakana, presentes en al menos tres documentos de entrenamiento, con al menos cuatro apariciones y presencia adicional en el holdout. La partición es una comprobación interna pequeña, no una evaluación estadística ni gold.

## Entradas añadidas

| Candidato | Documentos de entrenamiento | Documentos holdout | Apariciones de entrenamiento / holdout |
|---|---:|---:|---:|
| `記録` | 4 | 4 | 5 / 4 |
| `写真` | 6 | 1 | 11 / 2 |
| `担当者` | 6 | 1 | 8 / 1 |
| `名前` | 4 | 1 | 4 / 1 |
| `番号` | 4 | 1 | 4 / 1 |

Se descartó `記録した` como entrada única porque es una forma verbal/conjugada, no un candidato nominal que convenga fijar como una sola unidad. Tampoco se agregaron sílabas o fragmentos de un solo carácter. Los cinco términos aceptados son entradas de coincidencia interna **provisional**; no se declaran palabras certificadas por humanos.

## Cambio funcional

- Se añadieron las cinco entradas a `PROVISIONAL_WORDS.ja`.
- Se subió `SOURCE_TEXT_UNITS_VERSION` de 0.6.1 a 0.6.2.
- La prueba `reconoce cinco candidatos japoneses repetidos sin inventar segmentación para el resto` exige que los cinco términos se reconozcan como `lexicon-word-candidate`, conserve offsets/superficie y mantenga `した` como tramo no resuelto.
- No se crea una regla para dividir cualquier secuencia desconocida ni se fuerza un resultado cuando el léxico no encuentra coincidencia.

## Efecto medido en el corpus completo

| Métrica | Antes DATA-84 | Después DATA-84 |
|---|---:|---:|
| Tramos no resueltos en japonés (`ja`) | 1.122 | 1.085 |
| Tasa por 1.000 grafemas japoneses | 227,31 | 219,81 |
| Tramos no resueltos globales (30 idiomas) | 3.996 | 3.959 |
| Unidades de texto globales | 183.815 | 183.857 |

El cambio reduce 37 tramos no resueltos en japonés en este lote y aumenta 42 unidades de texto reconocidas. El corpus mantiene 1.940/1.940 documentos completos, cero parciales y cero discrepancias de escritura/dirección. La mejora es local a `ja`; los agregados de chino y tailandés no cambian.

## CI

Run [46883418472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46883418472), HEAD `749bfba04369f0a9a633b95af706ea91cced446b`: build/typecheck de las áreas, suite de Área 2 **1.058/1.058**, suite de Área 3 **2.243/2.243** e integración 2→3 **16/16**, todo en success.

## Límites y siguiente trabajo

El conjunto de 40 documentos es pequeño y asistido por IA. La aparición en holdout demuestra recurrencia entre documentos de este corpus, no exactitud de segmentación en japonés general ni validez dialectal. No se eleva ningún contador humano/gold ni se considera satisfecho G-EXTRACT-30.

La siguiente prioridad sigue siendo la inspección del japonés para formas morfológicas restantes; después se aborda el léxico chino y, posteriormente, el tailandés. Las formas desconocidas deben permanecer explícitamente no resueltas hasta que exista evidencia suficiente.

