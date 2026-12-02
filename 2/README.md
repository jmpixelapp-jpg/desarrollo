# Carpeta 2 — Adquisición y preparación de escritos en 30 idiomas

**Prioridad DATA-30:** crear escritos originales directamente en los 30 idiomas y 97 tags, incorporarlos como datos propios, prepararlos y ejecutar sobre ellos el observador del programa. No esperar textos humanos certificados.

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](PLAN_DE_TRABAJO.md)
- [DATA-57: cinco géneros base y cuatro regionales](docs/DATA_57_FOUR_GENRES_ALL_97_TAGS.md)
- [DATA-58: narración extendida en 30 idiomas](docs/DATA_58_LONG_FORM_WRITINGS_30_LANGUAGES.md)
- [DATA-59: narración extendida en los 97 tags](docs/DATA_59_LONG_FORM_WRITINGS_ALL_97_TAGS.md)
- [DATA-60: tres párrafos medidos en las 97 narraciones largas](docs/DATA_60_LONG_FORM_DEPTH_97_TAGS.md)
- [DATA-61: segundo diálogo original para los 97 tags](docs/DATA_61_SECOND_DIALOGUE_97_TAGS.md)
- [DATA-62: presupuesto reducido y cola UTF-16 en las 97 variantes](docs/DATA_62_BUDGET_TAIL_97_VARIANTS.md)
- [DATA-63: seis presupuestos independientes por capa en los 97 tags](docs/DATA_63_INDEPENDENT_LAYER_BUDGETS_97_TAGS.md)
- [DATA-64: segunda narración corta original en los 97 tags](docs/DATA_64_SECOND_SHORT_PROSE_ALL_97_TAGS.md)
- [DATA-65: segunda descripción original en los 97 tags](docs/DATA_65_SECOND_DESCRIPTION_ALL_97_TAGS.md)
- [DATA-66: segunda carta original en los 97 tags](docs/DATA_66_SECOND_LETTER_ALL_97_TAGS.md)
- [DATA-67: tercer diálogo original en los 97 tags](docs/DATA_67_THIRD_DIALOGUE_ALL_97_TAGS.md)
- [DATA-68: tercera narración corta original en los 97 tags](docs/DATA_68_THIRD_SHORT_PROSE_ALL_97_TAGS.md)
- [DATA-69: tercera descripción original en los 97 tags](docs/DATA_69_THIRD_DESCRIPTION_ALL_97_TAGS.md)
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
- [Corpus y ejecución](data/original-written-corpus-30/README.md)

## Estado DATA-30

El lote DATA-69 contiene **1.164 escritos originales únicos**, doce por cada uno de los 97 tags: 360 documentos base (30 idiomas) y 804 regionales (67 variantes). Cada tag tiene nueve escritos literarios (tres narraciones cortas, tres descripciones, dos cartas y una narración larga) y tres diálogos originales, compuestos directamente en su idioma o variante declarada.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

Todo el contenido es original del proyecto creado con asistencia de IA; no se presenta como escritura humana ni gold. No se incorporó material de terceros. No se necesita certificación humana para crear y procesar estos datos propios.

## Siguiente prioridad

**DATA-70:** tercera carta original para cada uno de los 97 tags; después integrar las 97 piezas al preparador, medir la adquisición y validar la cobertura antes de abrir otra familia.

CI DATA-66 #46837540784 confirmó 873/873 escritos completos, 0 parciales, 201.338 unidades procesadas, 0 discrepancias de escritura/dirección y 1.026/1.026 pruebas Área 2; typecheck/build y auditoría QA 30/97 success. El workflow global falló por el build independiente de Área 3. CI DATA-67 #46839462706 (commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`) confirmó typecheck/build, suite y auditoría QA 30/97 correctos en Carpeta 2. Las pruebas verificaron 970/970 documentos completos, 30/30 idiomas, 97/97 tags y 291 diálogos (tres por tag), sin discrepancias de escritura/dirección. El workflow global finalizó en failure por el build independiente de Carpeta 3; su suite y la integración 2→3 quedaron omitidas. CI DATA-68 #46841690175, commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2. La interpretación permanece bloqueada.