# Interpretación del corpus original de Área 2 desde Área 3

## Propósito

Ejecutar el intérprete proposicional de Área 3 sobre el corpus versionado de escritos originales de Área 2, conservando identidad de documento, fuente, idioma, variante, género, partición, revisión y hash SHA-256 del texto.

Comando reproducible desde la raíz:

`npm --prefix 3 run corpus:area2-interpretation -- --output=/tmp/area2-written-corpus-interpretation.json`

## Contrato de entrada

El script lee `2/data/original-written-corpus-30/registry.json` y todos los shards JSONL enumerados en `corpusFiles`. Exige el ID de dataset, los 30 códigos base, el número de documentos del manifiesto, IDs de documento/fuente únicos y la procedencia declarada por Área 2. Las rutas de shards deben permanecer directamente dentro del directorio del corpus.

## Alcance de interpretación

- Se procesan todos los documentos de los 30 idiomas.
- Inglés, español, portugués y francés pasan por el intérprete experimental de predicados, negación, modalidad y candidatos de proposición.
- Los otros 26 idiomas quedan registrados como abstención explícita; no se les asigna una interpretación inventada.
- Cada resultado conserva el ID y la fuente, el tag regional, el género, la partición, la revisión, el hash del texto y las evidencias con offsets del intérprete.
- El workflow de Área 3 publica el informe como artefacto independiente de CI.

## Límites de validez

El corpus de entrada contiene escritura original del proyecto asistida por IA; no es escritura humana certificada, no está revisado por hablantes y no es gold. Los resultados son candidatos producidos por reglas explícitas, no comprensión semántica validada. La cifra de documentos procesados no debe confundirse con cobertura lingüística: 26 idiomas se abstienen mientras no exista un intérprete específico y pruebas representativas para ellos.

La evaluación de precisión/recall requiere anotaciones gold adjudicadas independientes por idioma y fenómeno. Este informe no modifica ni sustituye las puertas de admisión de corpus ni la evaluación gold.

## Integridad de la revisión gold en Área 2

La puerta de evaluación de Área 2 valida referencias distintas de al menos dos revisores por variante, evidencia y adjudicación registradas, y fecha UTC de revisión con ida y vuelta de calendario. Una fecha imposible que JavaScript pudiera normalizar (por ejemplo, 31 de febrero) se rechaza. Esta validación estructural no demuestra por sí sola que las personas revisoras sean independientes en sentido institucional ni que su adjudicación lingüística sea correcta; esas garantías dependen de la procedencia y de la auditoría humana externa.

La asignación de variantes se contrasta con el registro oficial de objetivos de Área 2, no con una regla de prefijo improvisada. Esto conserva los mapeos explícitos del grupo noruego (incluidos `nb` y `nn`) al idioma base `no`, y exige veinte escritos por cada uno de los 97 tags.

La validación de fecha mantiene las precisiones UTC permitidas (segundos enteros o fracciones de 1 a 3 dígitos), normaliza solo para comparar el calendario y conserva el valor original registrado. Las fechas inexistentes se rechazan sin alterar la fecha aportada.

## Resultado de ejecución integral — 2026-12-03

La ejecución GitHub Actions `47156582561` terminó con `success` sobre el commit `50d275ca571ecebf8b4b69b60425c51795481f60`. Se completaron compilación y pruebas de Áreas 1, 2 y 3, análisis de 90 muestras lingüísticas, procesamiento de los 1.940 escritos e integración transversal.

El artefacto `area2-written-corpus-interpretation` confirma:

| Indicador | Resultado |
|---|---:|
| Escritos procesados | 1.940 |
| Idiomas base cubiertos por el inventario | 30 |
| Tags base/regionales | 97 |
| Escritos por tag | 20 |
| Documentos con análisis candidato (en/es/pt/fr/de/it) | 480 |
| Documentos en abstención explícita (24 idiomas) | 1.460 |
| Candidatos predicativos | 1.006 |
| Candidatos proposicionales | 922 |
| Hallazgos negativos candidatos | 36 |
| Construcciones modales candidatas | 12 |
| Proposiciones ambiguas | 77 |

**Lectura correcta:** 1.940/1.940 mide procesamiento y trazabilidad del corpus, no comprensión semántica validada. Solo 340 documentos reciben análisis candidato con las reglas actuales; los otros 1.460 se abstienen porque no hay intérprete proposicional implementado para esos idiomas. El corpus es escritura original generada por el asistente, no corpus humano, no revisado por hablantes y no gold. Las cifras son salidas de reglas experimentales, no aciertos ni métricas de precisión.

La ejecución y sus dos artefactos están disponibles en [GitHub Actions 47156582561](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47156582561).

## Desglose por género, familia y partición

El informe también agrega, para cada valor de `genre`, `family` y `partition`, tres cantidades separadas: documentos totales, documentos con análisis candidato y documentos en abstención. Cada dimensión se reconcilia independientemente con el total del corpus. Esto permite detectar, por ejemplo, si un género o una partición concentra escritos que el intérprete aún no cubre, sin presentar la ausencia de análisis como un resultado negativo.

### Distribución observada por familia y partición

| Familia | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Literario | 1.358 | 238 | 1.120 |
| Diálogo | 291 | 51 | 240 |
| Informes estructurados | 97 | 17 | 80 |
| Actas | 97 | 17 | 80 |
| Avisos públicos | 97 | 17 | 80 |
| **Total** | **1.940** | **340** | **1.600** |

| Partición | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Desarrollo | 450 | 60 | 390 |
| Prueba | 1.296 | 246 | 1.050 |
| Validación | 194 | 34 | 160 |
| **Total** | **1.940** | **340** | **1.600** |

Las dos dimensiones reconcilian exactamente con el total de documentos. Los porcentajes de análisis candidato reflejan exclusivamente qué idiomas admite el intérprete (en/es/pt/fr/de/it), no una diferencia de dificultad entre géneros o particiones. Por tanto, no deben interpretarse como puntuaciones de calidad ni como evaluación de los conjuntos de prueba.


## Revisión de cobertura tras ampliar el intérprete a seis idiomas

La implementación 0.23.1 incorpora candidatos interpretativos para alemán e italiano además de inglés, español, portugués y francés. Por tanto, los informes generados antes de esta revisión conservan su valor histórico, pero no describen la cobertura actual del motor. La próxima ejecución integral debe recalcular el corpus completo y las 90 muestras: el objetivo técnico es que seis idiomas pasen a análisis candidato y 24 continúen en abstención explícita. No se deben reutilizar los totales anteriores (340/1.600) como si fueran resultados de la versión ampliada.


## Reejecución validada con cobertura de seis idiomas — CI 47162736597

La ejecución integral del commit `180a9c170aefd62832e1ad01a84256c3420e0207` terminó con `success`. La ampliación a alemán e italiano se propagó a los dos analizadores de corpus y muestras; ambos artefactos fueron generados desde el mismo HEAD.

| Indicador | Resultado actualizado |
|---|---:|
| Documentos procesados | 1.940 |
| Idiomas base / tags | 30 / 97 |
| Análisis candidato | 480 |
| Abstención explícita | 1.460 |
| Candidatos predicativos | 1.006 |
| Candidatos proposicionales | 922 |
| Hallazgos negativos candidatos | 36 |
| Construcciones modales candidatas | 12 |
| Proposiciones ambiguas | 77 |

Los seis idiomas con análisis candidato son inglés (100 documentos), español (100), francés (80), alemán (80), portugués (60) e italiano (60). Los otros 24 idiomas mantienen abstención explícita. Las cantidades se reconcilian: 480 + 1.460 = 1.940.

### Reconciliación por familia y partición

| Familia | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Diálogo | 291 | 72 | 219 |
| Literario | 1.358 | 336 | 1.022 |
| Actas | 97 | 24 | 73 |
| Avisos públicos | 97 | 24 | 73 |
| Informes estructurados | 97 | 24 | 73 |
| **Total** | **1.940** | **480** | **1.460** |

| Partición | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Desarrollo | 450 | 90 | 360 |
| Prueba | 1.296 | 342 | 954 |
| Validación | 194 | 48 | 146 |
| **Total** | **1.940** | **480** | **1.460** |

### Alcance y límites

La salida mide documentos procesados por reglas candidatas, no aciertos. El corpus sigue siendo original generado por el asistente, sin revisión humana y no gold. La expansión no acredita comprensión general de alemán o italiano: solo habilita inventarios cerrados y reglas experimentales con abstenciones donde no hay cobertura. La ejecución y artefactos están publicados en [GitHub Actions 47162736597](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47162736597).


## Reejecución validada con cobertura de siete idiomas — CI 47165344237

La ejecución integral del commit `1b7eaf763850f61be7ba742f72f6faed3e20869b` finalizó con `success`. La revisión 0.24.0 añade neerlandés y vuelve a ejecutar el pipeline completo.

| Indicador | Resultado actualizado |
|---|---:|
| Documentos procesados | 1.940 |
| Idiomas base / tags | 30 / 97 |
| Análisis candidato | 540 |
| Abstención explícita | 1.400 |
| Candidatos predicativos | 1.120 |
| Candidatos proposicionales | 1.028 |
| Hallazgos negativos candidatos | 37 |
| Construcciones modales candidatas | 15 |
| Proposiciones ambiguas | 85 |

Los siete idiomas con análisis candidato son inglés (100 documentos), español (100), francés (80), alemán (80), portugués (60), italiano (60) y neerlandés (60). Los otros 23 idiomas mantienen abstención explícita. Reconciliación: 540 + 1.400 = 1.940.

### Reconciliación por familia y partición

| Familia | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Diálogo | 291 | 81 | 210 |
| Literario | 1.358 | 378 | 980 |
| Actas | 97 | 27 | 70 |
| Avisos públicos | 97 | 27 | 70 |
| Informes estructurados | 97 | 27 | 70 |
| **Total** | **1.940** | **540** | **1.400** |

| Partición | Documentos | Análisis candidato | Abstención |
|---|---:|---:|---:|
| Desarrollo | 450 | 105 | 345 |
| Prueba | 1.296 | 381 | 915 |
| Validación | 194 | 54 | 140 |
| **Total** | **1.940** | **540** | **1.400** |

### Alcance y límites

El neerlandés incorpora reglas candidatas cerradas para negación posverbal, modales e inventarios de conectores. Esto no constituye cobertura gramatical general ni validación humana. El corpus sigue siendo escritura original generada por el asistente, no revisada y no gold. Los 23 idiomas sin intérprete continúan en abstención. Ejecución y artefactos: [GitHub Actions 47165344237](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47165344237).
