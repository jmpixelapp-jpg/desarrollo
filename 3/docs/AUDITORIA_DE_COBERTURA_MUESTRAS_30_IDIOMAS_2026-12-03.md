# Auditoría de cobertura real de las 90 muestras — 2026-12-03

## Procedencia y alcance

Se examinó el artefacto `own-language-sample-analysis` de GitHub Actions #4616 (ID 15748850256), generado desde 90 borradores sintéticos: tres por cada uno de 30 códigos base. El hash del archivo fuente analizado es `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`.

Esta auditoría describe la salida del código actual sobre esos borradores. No es corpus empírico, prueba de comprensión, evaluación de hablantes ni conjunto gold.

## Matriz por idioma

Los candidatos de conectores son coincidencias léxicas de superficie. La columna de intérprete indica si el pipeline genera análisis proposicional para ese idioma, no si la lengua está validada.

| Idioma | Muestras | Candidatos de conectores | Intérprete proposicional | Predicados | Proposiciones |
|---|---:|---:|---|---:|---:|
| ar | 3 | 3 | no | 0 | 0 |
| bn | 3 | 0 | no | 0 | 0 |
| cs | 3 | 2 | no | 0 | 0 |
| da | 3 | 5 | no | 0 | 0 |
| de | 3 | 9 | no | 0 | 0 |
| el | 3 | 2 | no | 0 | 0 |
| en | 3 | 6 | sí | 8 | 7 |
| es | 3 | 6 | sí | 9 | 7 |
| fa | 3 | 1 | no | 0 | 0 |
| fr | 3 | 5 | sí | 3 | 3 |
| he | 3 | 0 | no | 0 | 0 |
| hi | 3 | 2 | no | 0 | 0 |
| id | 3 | 6 | no | 0 | 0 |
| it | 3 | 2 | no | 0 | 0 |
| ja | 3 | 7 | no | 0 | 0 |
| ko | 3 | 2 | no | 0 | 0 |
| nl | 3 | 1 | no | 0 | 0 |
| no | 3 | 4 | no | 0 | 0 |
| pl | 3 | 2 | no | 0 | 0 |
| pt | 3 | 4 | sí | 8 | 8 |
| ro | 3 | 6 | no | 0 | 0 |
| ru | 3 | 1 | no | 0 | 0 |
| sv | 3 | 3 | no | 0 | 0 |
| ta | 3 | 0 | no | 0 | 0 |
| th | 3 | 5 | no | 0 | 0 |
| tr | 3 | 1 | no | 0 | 0 |
| uk | 3 | 1 | no | 0 | 0 |
| ur | 3 | 2 | no | 0 | 0 |
| vi | 3 | 3 | no | 0 | 0 |
| zh | 3 | 1 | no | 0 | 0 |

## Hallazgos revisados

- 30/30 idiomas tuvieron tres muestras sometidas a análisis superficial.
- El intérprete proposicional produjo candidatos solo para en, es, fr y pt; 26/30 idiomas se abstuvieron explícitamente.
- En los cuatro idiomas habilitados se registraron 28 candidatos de predicado y 25 candidatos de proposición.
- El análisis global registró 92 candidatos de conectores; su número no equivale a 92 relaciones de cláusula confirmadas.
- Los tres hallazgos de interpretación fueron: inglés `did not appear` (negación con do-support, candidato supported por regla), inglés `Not yet` (pista inicial ambigua/insuficiente, no proposición negativa) y portugués `nunca tinha` (negador inmediatamente antes de forma finita `tinha`; requiere revisión del alcance/aspecto).
- El análisis de calidad superficial produjo cero hallazgos; esto no certifica calidad lingüística ni ortográfica porque los controles y muestras son limitados.

## Priorización técnica derivada de los datos

1. Mantener la cobertura actual explícita y no convertir abstenciones en resultados positivos.
2. Priorizar el estudio de alemán (9 candidatos conectivos), japonés (7), y español/inglés/indonesio/rumano (6 cada uno) para preparar fixtures humanos y analizar segmentación; el volumen de coincidencias no decide por sí solo qué idioma debe implementarse.
3. Para portugués, revisar el enlace entre negación y auxiliares/aspecto (`nunca tinha`) antes de ampliar el estado `supported`.
4. Incorporar ejemplos negativos y homógrafos por idioma antes de añadir reglas productivas; conservar offsets exactos y estados de ambigüedad.
5. No declarar comprensión de los 30 idiomas hasta disponer de corpus representativo adjudicado por hablantes, métricas por fenómeno y evaluación fuera de muestra.

## Resultado

El proyecto demuestra hoy análisis superficial de muestras en 30 códigos y candidatos interpretativos limitados en cuatro. Los otros 26 códigos continúan como trabajo pendiente de interpretación. Este es el límite verificable de la ejecución #4616.
## Reconciliación con la ejecución integral 47156582561

El artefacto `own-language-sample-analysis` de la ejecución integral registra 90/90 muestras con análisis de superficie y tres muestras con hallazgos de interpretación. El resumen agrega 92 candidatos léxicos de conectores, 27 candidatos predicativos, 25 candidatos proposicionales (21 independientes, 3 coordinados y 1 subordinado), 12 muestras con análisis proposicional candidato y 11 muestras con al menos un candidato proposicional. No se detectaron subordinadas antepuestas ni conectores subordinantes pluriverbales en estas 90 muestras.

La interpretación proposicional está disponible solo para inglés, español, portugués y francés; los otros 26 idiomas se mantienen en abstención. Los 92 conectores son candidatos superficiales generados por reglas léxicas, no relaciones semánticas confirmadas. Las muestras son borradores sintéticos del proyecto, no textos humanos revisados, no gold y no permiten calcular precisión, recall ni comprensión validada. Ejecución: [GitHub Actions 47156582561](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156582561).


## Reejecución de seis idiomas — CI 47162736597

Esta sección sustituye la lectura de cuatro idiomas de los apartados históricos anteriores. El artefacto más reciente fue generado desde el commit `180a9c170aefd62832e1ad01a84256c3420e0207`; la fuente de muestras conserva SHA-256 `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`.

| Idioma | Muestras | Intérprete candidato | Predicados | Proposiciones |
|---|---:|---|---:|---:|
| Inglés | 3 | sí | 8 | 7 |
| Español | 3 | sí | 8 | 7 |
| Portugués | 3 | sí | 8 | 8 |
| Francés | 3 | sí | 3 | 3 |
| Alemán | 3 | sí | 2 | 2 |
| Italiano | 3 | sí | 3 | 3 |
| Otros 24 idiomas | 72 | abstención | 0 | 0 |
| **Total** | **90** | **18 análisis / 72 abstenciones** | **32** | **30** |

El resumen integral registra 90/90 análisis de superficie, 18 muestras con análisis interpretativo candidato, 15 con al menos un candidato proposicional, 32 candidatos predicativos, 30 candidatos proposicionales (26 independientes, 3 coordinados y 1 subordinado), 3 hallazgos de interpretación, 0 construcciones modales y 92 candidatos léxicos de conectores. Los conectores siguen siendo coincidencias superficiales, no relaciones semánticas adjudicadas.

Los borradores son sintéticos, no revisados por hablantes y no gold. Los conteos no miden precisión ni comprensión validada. Ejecución: [GitHub Actions 47162736597](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47162736597).


## Reejecución de siete idiomas — CI 47165344237

Esta sección sustituye la lectura de seis idiomas anterior. El artefacto se generó desde el commit `1b7eaf763850f61be7ba742f72f6faed3e20869b`; la fuente de muestras conserva SHA-256 `2d8873d067cfc80d1df3ad8a04246da4915e5fa209b52891f42483b291b1cc6e`.

| Idioma | Muestras | Intérprete candidato | Predicados | Proposiciones |
|---|---:|---|---:|---:|
| Inglés | 3 | sí | 8 | 7 |
| Español | 3 | sí | 8 | 7 |
| Portugués | 3 | sí | 8 | 8 |
| Francés | 3 | sí | 3 | 3 |
| Alemán | 3 | sí | 2 | 2 |
| Italiano | 3 | sí | 3 | 3 |
| Neerlandés | 3 | sí | 1 | 1 |
| Otros 23 idiomas | 69 | abstención | 0 | 0 |
| **Total** | **90** | **21 análisis / 69 abstenciones** | **33** | **31** |

El resumen integral registra 90/90 muestras con análisis superficial, 21 muestras con análisis interpretativo candidato, 16 con al menos un candidato proposicional, 33 candidatos predicativos, 31 candidatos proposicionales (27 independientes, 3 coordinados y 1 subordinado), 3 hallazgos de interpretación, 0 construcciones modales y 92 candidatos léxicos de conectores. Las 92 coincidencias siguen siendo candidatos de superficie, no relaciones semánticas adjudicadas.

Las muestras son borradores sintéticos, no revisados por hablantes y no gold. Los conteos no miden precisión ni comprensión validada. Ejecución: [GitHub Actions 47165344237](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165344237).
