> **ACLARACIÓN DATA-189 — 2026-12-06:** cualquier frase que indique «sin revisión nativa/humana» describe que no se ejecutó esa revisión en el snapshot; no establece un requisito vigente. La evaluación lingüística corresponde al asistente de IA por idioma/tag según DATA-189. Hasta registrar esa evaluación, no afirmar calidad lingüística, dialecto ni naturalidad validados. Se conserva la procedencia asistida por IA, no humana y no gold; la evaluación IA no cambia la autoría.

# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido DATA-77: 1.940 escritos únicos

El corpus cubre los **97 tags del catálogo**, con veinte escritos por tag:

- 30 idiomas base × 20 documentos = 600 documentos.
- 67 variantes regionales × 20 documentos = 1.340 documentos.
- Total: **1.940 escritos únicos**.

Cada tag dispone de un aviso público de dos párrafos, tres narraciones cortas, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos narraciones extensas, dos entradas de diario, un parte de incidencia y un acta de reunión. DATA-76 añade un acta y DATA-77 un aviso público original, ambos de dos párrafos por tag, redactada directamente en su idioma/variante sin traducir ni reciclar textos anteriores.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags desde quince shards JSONL;
- exige veinte escritos para cada código base y cada variante regional, con cobertura de todos los géneros declarados;
- valida 1.940 IDs de documento/fuente y 1.940 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante;
- exige tres cartas por tag, dos narraciones extensas de tres párrafos y dos entradas de diario de dos párrafos por tag;
- conserva estados parciales y rangos pendientes si se alcanza un límite de procesamiento.
## Enfoque de longitud

Cada uno de los 97 tags tiene dos narraciones extendidas independientes de varios párrafos. Las muestras se compusieron directamente en el idioma o variante; no se creó cobertura regional reutilizando o traduciendo el texto base. Los offsets son UTF-16 y los límites de longitud se controlan sin usar un umbral único que penalice escrituras densas.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios.

## CI DATA-61

Run [46830178224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830178224) confirmó 582/582 escritos completos, 0 parciales, 159.899 unidades procesadas, 0 mismatches de escritura/dirección y 1.021/1.021 pruebas de Área 2 aprobadas. El build independiente de Área 3 falló fuera del alcance de esta carpeta.

## Siguiente trabajo

DATA-83 añadió `acquisitionSignals` agregados por los 30 idiomas y 97 tags: puntos de código/UTF-16, escrituras y dirección, grafemas, estructura, unidades candidatas/no resueltas, citas, números y puntuación. DATA-84 y DATA-85 aplicaron dos tandas de léxico japonés provisional derivado únicamente del corpus propio. En el snapshot DATA-85 validado se procesaron 1.940/1.940 documentos sin parciales: 516.411 grafemas, 183.867 unidades de texto y 3.930 tramos no resueltos globales. Japónés bajó a 1.056 tramos no resueltos (213,94 por 1.000 grafemas); chino permanece en 2.252 y tailandés en 622. Siguiente prioridad: seguir inspeccionando los tramos japoneses restantes con criterios de recurrencia/holdout, luego abordar chino y tailandés. Un cero de tramos en idiomas segmentados por espacios no implica validez léxica. La presencia de muestras y la extracción de superficie no certifican cobertura dialectal ni comprensión narrativa completa.


## DATA-85 — segundo lote de candidatos japoneses

Se añadieron `状態`, `資料室`, `入口`, `前回`, `午後` y `駅前` al léxico provisional japonés tras comprobar recurrencia en documentos de entrenamiento y presencia en el holdout interno determinista. La validación de la preparación sobre los 1.940 escritos bajó los tramos no resueltos japoneses de 1.085 a 1.056 y el total global de 3.959 a 3.930. Estos candidatos son señales internas del corpus asistido por IA; no equivalen a un diccionario normativo ni a validación humana.

## DATA-83 — agregados por idioma y tag

El preparador genera `acquisitionSignals` para el corpus completo, cada idioma base y cada tag. Comprueba que los totales por idioma y variante reconstruyen los agregados globales. Las señales incluyen puntos de código, UTF-16, escrituras, dirección, grafemas, estructura, unidades de texto, citas, numerales y puntuación. Solo se agregan métricas; no se exponen superficies, textos, IDs ni hashes dentro de estos agregados. Los contadores son técnicos y no son puntuaciones de calidad humana ni certificación dialectal.

## Estructura larga DATA-60

El recibo de preparación mide `paragraphCount` por documento y `longFormStructure` en el resumen. La aceptación exige tres párrafos en cada una de las 97 narraciones largas. Esta medida es estructural y no certifica calidad dialectal.


## Cobertura dialogal DATA-61

Cada uno de los 97 tags tiene dos textos de diálogo independientes. El informe declara `dialogueStructure` con 194 documentos, mínimo y máximo de dos por tag y cobertura de 97/97 tags. La muestra adicional amplía la entrada de pruebas, pero no equivale a atribución validada de hablantes ni a corpus gold.


## DATA-62 — presupuesto y cola en las 97 variantes

La suite toma una narración larga de cada tag y ejecuta `acquireSourceText` con `maxCodePoints: 32`. Comprueba estado parcial, offset UTF-16 de inicio, cola literal conservada hasta el final, ausencia de superficies/texto fuente en el reporte y que no se corte un par sustituto. Es una prueba técnica del presupuesto; no añade contenido ni modifica límites por defecto.


### CI DATA-62

Run [46830680276](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830680276) confirmó 97/97 narraciones largas con presupuesto `maxCodePoints: 32`, colas UTF-16 correctas y reporte sin texto fuente. La suite de Área 2 quedó en 1.022/1.022 pass y la auditoría QA 30/97 success. El build independiente de Área 3 falló fuera del alcance de esta carpeta.


## DATA-63 — presupuestos por capa

La suite aplica seis límites separados a las narraciones largas de los 97 tags: tres grafemas, dos unidades, dos elementos estructurales, dos marcas de cita, dos candidatos numéricos y un signo de puntuación. Se esperan 582 comprobaciones (97 × 6) que deben preservar processedTextUnits, rango pendiente y cola UTF-16 literal. Los textos auxiliares de puntuación/números/comillas son fixtures de software, no corpus lingüístico.


### CI DATA-63

Run [46832128230](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832128230) confirmó 582/582 comprobaciones de capa, 1.023/1.023 pruebas de Área 2 y auditoría QA success. En el mismo run se procesaron los 582 escritos: 582 completos, 0 parciales, 159.899 unidades y 0 mismatches de escritura/dirección. El build independiente de Área 3 falló fuera del alcance de Área 2.


## DATA-64 — segunda narración corta en los 97 tags

Se añadieron 97 relatos cortos únicos, uno por cada tag base o regional. El lote se conserva en dos shards JSONL: `written-corpus-30.jsonl` (582 registros anteriores) y `written-corpus-30-data64.jsonl` (97 nuevos). El preparador carga ambos shards y procesa los 679 documentos mediante `acquireSourceText`.

Cobertura: 30 relatos cortos base y 67 relatos cortos regionales; todos tienen IDs y source IDs únicos. El registro nuevo utiliza `original-short-prose-2` para base y `original-variant-short-prose-2` para variantes regionales.

Procedencia: creación original asistida por IA, no humana/no gold y sin terceros. Las muestras no certifican naturalidad dialectal ni sustituyen revisión competente.

### CI DATA-64 — adquisición confirmada

Run [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976) confirmó 30 idiomas, 97 tags y 679/679 escritos completos (210 base + 469 regionales), 0 parciales, 173.579 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. La segunda narración corta quedó en 97/97 tags, dos por tag en total: 194. Suite Área 2: **1.024/1.024 pass**; typecheck/build y auditoría original QA 30/97: success. El workflow general falló por el build independiente de Área 3; sus tests y la integración 2→3 quedaron omitidos. No se modificó Área 3.


## DATA-65 — segunda descripción original en los 97 tags

Se añadieron 97 descripciones de composición independiente, una para cada tag. El tercer shard `written-corpus-30-data65.jsonl` contiene 30 textos base (`original-description-2`) y 67 regionales (`original-variant-description-2`). El preparador carga los tres shards y exige ocho documentos por tag: dos relatos cortos, dos descripciones, dos diálogos, carta y narración larga.

El total es 776 escritos únicos: 240 base y 536 regionales; 582 literarios y 194 dialogales. El informe `descriptionStructure` mide 194 descripciones, mínimo/máximo/promedio de dos por tag y cobertura 97/97. Los textos se marcaron como originales asistidos por IA, no humanos/no gold y sin terceros.

### CI DATA-65 — adquisición confirmada

Run [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508) confirmó 30 idiomas, 97 tags y 776/776 escritos completos (240 base + 536 regionales), 0 parciales, 188.640 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. La métrica de narraciones cortas queda en 194 (dos por tag), descripciones en 194 (dos por tag) y diálogos en 194 (dos por tag). Suite Área 2: **1.025/1.025 pass**; typecheck/build y auditoría QA 30/97: success. El workflow global falló por el build independiente de Área 3; no se modificó esa carpeta.


## DATA-66 — segunda carta original para los 97 tags

Se agregaron 97 cartas originales independientes en el cuarto shard `written-corpus-30-data66.jsonl`: 30 base (`original-letter-2`) y 67 regionales (`original-variant-letter-2`). El preparador carga los cuatro shards y exige nueve documentos por tag.

Cobertura total: 873 escritos únicos, 270 base + 603 regionales. La familia literaria cuenta 679 documentos y la dialogal 194. El informe `letterStructure` medirá 194 cartas, dos por cada uno de los 97 tags. Las cartas son originales asistidas por IA, no humanas/no gold y sin contenido de terceros.

### CI DATA-66 — adquisición confirmada

Run [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784) confirmó 30 idiomas, 97 tags y 873/873 escritos completos (270 base + 603 regionales), 0 parciales, 201.338 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. Narraciones cortas: 194 (dos por tag); descripciones: 194 (dos por tag); cartas: 194 (dos por tag); diálogos: 194. Suite Área 2: **1.026/1.026 pass**; typecheck/build y auditoría QA 30/97: success. El workflow global falló por el build independiente de Área 3; no se modificó esa carpeta.

Siguiente tarea: un tercer diálogo original por tag.


## DATA-67 — tercer diálogo original para los 97 tags

Se añadieron 97 escenas dialogales originales, una por tag, cada una con cuatro intervenciones. El quinto shard es `written-corpus-30-data67.jsonl`: 30 base (`original-dialogue-3`) y 67 regionales (`original-variant-dialogue-3`). El preparador procesa los cinco shards y exige diez escritos por tag.

Cobertura total: 970 escritos únicos, 300 base y 670 regionales. La familia literaria permanece en 679 documentos y la dialogal aumenta a 291. `dialogueStructure` medirá tres diálogos por cada uno de los 97 tags.

Procedencia: escenas originales asistidas por IA, no humanas/no gold, sin material de terceros. La variación regional no equivale a certificación dialectal. CI DATA-67 confirmado: Run [46839462706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839462706), commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`: typecheck/build, suite de pruebas y auditoría QA 30/97 de Carpeta 2 en success. La suite integrada confirmó 970 documentos completos, cobertura 30/30 idiomas y 97/97 tags, 291 diálogos (tres por tag) y cero discrepancias de escritura o dirección. El workflow general quedó en failure por el build independiente de Carpeta 3; sus pruebas y la integración 2→3 se omitieron.


## DATA-68 — tercera narración corta original en los 97 tags

El sexto shard `written-corpus-30-data68.jsonl` contiene 97 narraciones cortas independientes: 30 códigos base y 67 variantes regionales. Cada texto es distinto, de un solo párrafo, con document ID y source ID nuevos; se compuso directamente para el tag declarado.

El corpus de proyecto asciende a **1.067 escritos únicos**: 330 base, 737 regionales, 776 literarios y 291 dialogales. Cada tag dispone de once escritos: tres narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

El preparador carga seis shards, exige once documentos por tag y calcula `shortProseStructure` con 291 narraciones cortas (tres por tag). Las 1.067 entradas pasan por `acquireSourceText`; las pruebas deben comprobar cobertura 30/30 idiomas, 97/97 tags, unicidad, procedencia y adquisición completa.

Procedencia: textos originales asistidos por IA, no humanos/no gold, sin material de terceros ni traducciones reutilizadas. Los datos regionales no certifican dialecto nativo. G-DATA-30/G-EXTRACT-30 no cambian y la interpretación continúa bloqueada.

**CI DATA-68:** Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2.


## DATA-69 — tercera descripción original para los 97 tags

El séptimo shard `written-corpus-30-data69.jsonl` contiene 97 descripciones independientes: 30 para los códigos base y 67 para tags regionales. Cada texto es un párrafo único, distinto de las otras 96 descripciones y de los seis lotes anteriores, con IDs de documento y fuente propios.

El corpus suma **1.164 escritos únicos**: 360 base, 804 regionales, 873 literarios y 291 dialogales. Cada tag dispone de doce documentos: tres narraciones cortas, tres descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

El preparador carga siete shards y exige doce registros por tag. La métrica `descriptionStructure` calcula 291 documentos, mínimo/máximo/promedio de tres descripciones por tag y 97 tags completos. La suite incorpora una prueba directa de DATA-69 y de su adquisición mediante el observador.

Los textos DATA-69 son originales asistidos por IA, no escritura humana ni gold; no se usó material de terceros ni una cadena de traducción. Las variantes son muestras de proyecto, no certificaciones dialectales. G-DATA-30 y G-EXTRACT-30 permanecen sin cambios.

**CI DATA-69:** CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. El fallo no corresponde a la validación independiente de Carpeta 2.


## DATA-70 — nota de campo original (corrección de ficha histórica)

El octavo shard `written-corpus-30-data70.jsonl` contiene 97 **notas de campo**, no terceras cartas: 30 códigos base y 67 variantes regionales. Cada tag conserva dos cartas y una nota de campo. La clasificación inicial como carta fue sustituida por los géneros `original-field-note` y `original-variant-field-note` en el preparador, las pruebas y el registro maestro.

La ficha histórica `DATA_70_THIRD_LETTER_ALL_97_TAGS.md` quedó marcada como reemplazada. La documentación vigente está en `docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md`. CI de DATA-70 confirmó build/typecheck y QA 30/97 de Carpeta 2 success, y suite de Carpeta 2 1.030/1.030 pass; el workflow global falló por build independiente de Carpeta 3, fuera de esta carpeta.


## DATA-70 — notas de campo originales para los 97 tags

El octavo shard `written-corpus-30-data70.jsonl` contiene 97 notas de campo originales: 30 códigos base y 67 variantes regionales. El registro maestro declara 1.261 escritos únicos, trece por tag: 390 base y 871 regionales. El preparador valida una nota por cada tag mediante `fieldNoteStructure`.

Los textos DATA-70 son originales con asistencia de IA; no son autoría humana ni gold, no usan contenido de terceros y no presentan una cadena de traducción. No certifican por sí mismos naturalidad regional ni elevan gates empíricos.


## DATA-71 — segunda narración extensa en los 97 tags

El noveno shard `written-corpus-30-data71.jsonl` añade 97 narraciones extensas originales: 30 códigos base y 67 variantes regionales. Cada texto posee tres párrafos, ID de documento y source ID únicos, y metadatos del catálogo. Los nuevos géneros son `original-long-form-2` y `original-variant-long-form-2`.

El registro maestro y el preparador pasan a 1.358 escritos: 420 base y 938 regionales, catorce por tag. La métrica `longFormStructure` mide 194 narraciones, dos por cada uno de los 97 tags y tres párrafos por documento. Procedencia AI-assisted, no humana/no gold, sin contenido de terceros ni traducción reutilizada. G-DATA-30 y G-EXTRACT-30 no cambian.

**CI DATA-71 confirmado:** workflow [46849705222](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46849705222), código probado en HEAD `eef8847560d7e80a9da408b152c2b06443de9255`. Type-check/build independiente de Carpeta 2: success; suite de Carpeta 2: **1.031/1.031 pass, 0 fail**; auditoría de corpus QA 30 idiomas / 97 tags: success.

El resumen de adquisición registró 30 idiomas, 97 tags, 420 documentos base, 938 regionales, **1.358/1.358 documentos completos**, 0 parciales, 334.550 unidades de texto procesadas, 1.358 textos únicos, 97 segundas narraciones extensas y 0 discrepancias de escritura/dirección. La suite comprobó 194 narraciones extensas: dos por tag, tres párrafos por documento.

El mismo workflow completó correctamente las pruebas reales de integración Carpeta 2→3. La suite independiente de Carpeta 3 quedó en failure (40/2.210 pruebas; 2.170 pass); no corresponde a los resultados de Carpeta 2 y no se modificó esa carpeta. El workflow global concluyó failure por ese resultado ajeno a DATA-71.


## DATA-72 — entradas de diario originales para los 97 tags

El décimo shard `written-corpus-30-data72.jsonl` contiene 97 entradas de diario originales: 30 códigos base y 67 variantes regionales. Cada entrada tiene dos párrafos y se compuso directamente para su idioma/tag. Los nuevos géneros son `original-diary-entry` y `original-variant-diary-entry`.

El registro maestro y el preparador declaran 1.455 escritos únicos: 450 base y 1.005 regionales, quince por tag. `diaryEntryStructure` exige 97 entradas, una por cada tag. Procedencia AI-assisted, no humana/no gold, sin contenido de terceros ni traducciones reutilizadas. G-DATA-30/G-EXTRACT-30 no cambian.

**CI DATA-72 confirmado:** workflow [46851597292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851597292), código probado en HEAD `92be5d8c7abc8a1792295064c3d1cc3f670c6a1b`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Suite completa de Carpeta 2: **1.032/1.032 pass, 0 fail**.
- Auditoría independiente del corpus QA de 30 idiomas / 97 tags: **success**.
- Adquisición integrada: **1.455/1.455 documentos completos**, 0 parciales; 373.020 unidades de texto; 1.455 textos únicos; 97 entradas de diario; 0 discrepancias de escritura y 0 de dirección.
- Integración real 2→3: **16/16 pass**.

La suite independiente de Carpeta 3 tuvo 14 fallos en 2.210 pruebas (2.196 pass). El build de Carpeta 3 sí pasó; el fallo restante pertenece a su propia suite, no al build, suite ni auditoría de Carpeta 2. No se modificó `3/`.


## DATA-73 — segundo diario original para los 97 tags

El undécimo shard `written-corpus-30-data73.jsonl` contiene 97 segundas entradas de diario originales: 30 códigos base y 67 variantes regionales. Cada entrada tiene dos párrafos y se compuso directamente para su idioma/tag. Los géneros son `original-diary-entry-2` y `original-variant-diary-entry-2`.

El registro maestro y el preparador declaran 1.552 escritos: 480 base y 1.072 regionales, dieciséis por tag. `diaryEntryStructure` exige 194 entradas, dos por cada tag. Los textos son asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducciones reutilizadas. G-DATA-30/G-EXTRACT-30 no cambian.

**CI DATA-73:** pendiente de build/typecheck, suite y auditoría QA 30/97 de Carpeta 2.

El paso CI `audit:assistant-corpus` valida un piloto independiente de 291 muestras (tres por tag); no valida el inventario DATA-30 de 1.552 escritos. La evidencia de DATA-30 es el recorrido completo de `prepare-written-corpus-30` y su prueba de adquisición integrada en `written-corpus-30.test.mjs`.


## DATA-74 — tercera carta original para los 97 tags

El duodécimo shard `written-corpus-30-data74.jsonl` contiene 97 terceras cartas originales: 30 códigos base y 67 variantes regionales. Cada carta tiene dos párrafos y se compuso directamente para su idioma/tag. Los géneros son `original-letter-3` y `original-variant-letter-3`.

El registro maestro y el preparador declaran 1.649 escritos: 510 base y 1.139 regionales, diecisiete por tag. `letterStructure` exige 291 cartas, tres por cada uno de los 97 tags. Los textos son asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducciones reutilizadas. G-DATA-30/G-EXTRACT-30 no cambian.

**CI DATA-74 confirmado:** workflow [46856163626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46856163626), código probado en HEAD `19c1f6af82fe26438e5e5f0a11bec5e68c5ab901`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Build/typecheck independiente de Carpeta 3: **success**.
- Suite de Carpeta 2: **1.034/1.034 pass, 0 fail**.
- Adquisición integrada DATA-30: **1.649/1.649 documentos completos**, 0 parciales; **433.935 unidades** procesadas; 1.649 textos únicos; 0 discrepancias de escritura y 0 de dirección.
- Métricas de género: **291 cartas (3 por tag)**, 194 diarios (2 por tag), 194 narraciones extensas (2 por tag), 291 diálogos (3 por tag), 291 descripciones y 291 narraciones cortas.
- Suite de Carpeta 3: **2.224/2.224 pass, 0 fail**.
- Integración real Carpeta 2→3: **16/16 pass**.
- `audit:assistant-corpus`: success para su piloto independiente de 291 muestras; no se presenta como auditoría de los 1.649 documentos DATA-30. El recorrido completo de DATA-30 queda acreditado por `DATA-30_ACQUISITION_SUMMARY` y la prueba integrada `written-corpus-30`.


## DATA-75 — parte de incidencia original para los 97 tags

El decimotercer shard `written-corpus-30-data75.jsonl` contiene 97 partes de incidencia originales: 30 códigos base y 67 variantes regionales. Cada parte tiene dos párrafos y se compuso directamente para su idioma/tag. Los géneros son `original-incident-report` y `original-variant-incident-report`; la familia `structured-report-corpus` permanece separada de narrativa literaria y diálogo.

El registro maestro y el preparador declaran 1.746 escritos: 540 base y 1.206 regionales, dieciocho por tag. `structuredReportStructure` exige 97 informes, uno por cada tag. Los escenarios son ficticios y los textos son originales asistidos por IA, no humanos/no gold, no dialectalmente certificados y sin contenido de terceros.

**CI DATA-75 confirmado:** run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`. La suite verificó 1.746/1.746 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección; typecheck/build, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3 en success.


## DATA-76 — actas de reunión originales para los 97 tags

El decimocuarto shard `written-corpus-30-data76.jsonl` contiene 97 actas de reunión originales: 30 códigos base y 67 variantes regionales. Cada acta tiene dos párrafos y se compuso directamente para su idioma/tag. Los géneros son `original-meeting-minutes` y `original-variant-meeting-minutes`; la familia `meeting-minutes-corpus` queda separada de narrativa, diálogo y partes de incidencia.

El registro maestro y el preparador declaran 1.843 escritos: 570 base y 1.273 regionales, diecinueve por tag. `meetingMinutesStructure` exige 97 actas, una por cada uno de los 97 tags. Procedencia: contenido original asistido por IA, no humano/no gold, sin terceros ni traducciones reutilizadas. CI DATA-76 pendiente de ejecución tras los cambios de código.


**CI DATA-76 confirmado:** Area 2-3 run [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y cross-area run [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success en el commit probado `a44018bb70423f8eaaba7318dedbc494f0d46ffb`. La adquisición integrada comprobó 1.843/1.843 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección; typecheck/build, suites y auditoría QA 30/97 también success.


## DATA-77 — avisos públicos originales para los 97 tags

El shard `written-corpus-30-data77.jsonl` añade 97 avisos públicos: 30 códigos base y 67 tags regionales. Cada aviso tiene dos párrafos, al menos 100 puntos de código, IDs independientes y composición directa para su tag. La familia `public-notice-corpus` se mantiene separada de narrativa literaria, diálogo, partes de incidencia y actas.

Procedencia: textos originales asistidos por IA, no humanos/no gold, sin material de terceros ni fuente de traducción. No certifican uso dialectal nativo. El preparador y la suite DATA-30 comprueban cobertura y recorrido de adquisición antes de considerar validado este lote.

**CI DATA-77 confirmado:** [run Área 2→3 46868229873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46868229873), commit probado `910b5587a16bbc6b34433057efee6b2396d6601b`. La preparación integrada informó 30 idiomas, 97 tags, 600 documentos base y 1.340 regionales; 1.940 textos únicos, 1.940 completos, 0 parciales, 539.444 unidades procesadas y 0 discrepancias de escritura/dirección. Área 2 typecheck/build y suite 1.037/1.037 pass; Área 3 suite 2.224/2.224 pass; integración 2→3 16/16 pass. Este resultado valida el procesamiento técnico de los textos originales asistidos por IA, no corpus humano, gold o G-EXTRACT-30.
