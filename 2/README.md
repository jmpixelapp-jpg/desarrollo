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
- [DATA-70: nota de campo original en los 97 tags](docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md)
- [DATA-71: segunda narración extensa original en los 97 tags](docs/DATA_71_SECOND_LONG_FORM_ALL_97_TAGS.md)
- [DATA-72: entrada de diario original para los 97 tags](docs/DATA_72_ORIGINAL_DIARY_ENTRIES_97_TAGS.md)
- [DATA-73: segunda entrada de diario original para los 97 tags](docs/DATA_73_SECOND_DIARY_ENTRIES_97_TAGS.md)
- [DATA-74: tercera carta original para los 97 tags](docs/DATA_74_THIRD_LETTERS_97_TAGS.md)
- [DATA-75: partes de incidencia originales para los 97 tags](docs/DATA_75_ORIGINAL_INCIDENT_REPORTS_97_TAGS.md)
- [DATA-76: actas de reunión originales para los 97 tags](docs/DATA_76_ORIGINAL_MEETING_MINUTES_97_TAGS.md)
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
- [Corpus y ejecución](data/original-written-corpus-30/README.md)

## Estado DATA-30

Cada tag tiene catorce escritos literarios (tres narraciones cortas, tres descripciones, tres cartas, dos narraciones extensas, una nota de campo y dos entradas de diario), tres diálogos, un parte de incidencia y un acta de reunión originales, compuestos directamente en su idioma o variante declarada: diecinueve documentos por tag.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

Todo el contenido es original del proyecto creado con asistencia de IA; no se presenta como escritura humana ni gold. No se incorporó material de terceros. No se necesita certificación humana para crear y procesar estos datos propios.

## Siguiente prioridad

**DATA-76 validado por CI** (Area 2-3 run [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y cross-area run [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), commit probado `a44018bb70423f8eaaba7318dedbc494f0d46ffb`): 97 actas de reunión originales, una por tag, dos párrafos por acta. Corpus de 1.843 escritos (570 base + 1.273 regionales), diecinueve por tag. Typecheck/build, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3: success. La prueba integrada exige 1.843/1.843 completos, 0 parciales y 0 discrepancias de escritura/dirección.

CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. El fallo no corresponde a la validación independiente de Carpeta 2.

CI DATA-71 #46849705222 validó el build y la suite de Carpeta 2 (1.031/1.031 pass) y auditoría QA 30/97. La suite independiente de Carpeta 3 tuvo 40 fallos en 2.210 pruebas; las pruebas reales 2→3 pasaron 16/16. Ese resultado no invalida Área 2.


DATA-72 está conectado a diez shards: 1.455 registros, 97 entradas de diario y una por tag. Build/typecheck, suite y auditoría QA 30/97 están pendientes de CI.


El preflight de DATA-73 confirmó 97/97 tags, 30 idiomas base + 67 variantes, 97 textos únicos, 97 IDs de documento y 97 IDs de fuente nuevos, dos párrafos por entrada y cero colisiones con los 1.455 textos previos. No declarar procesamiento hasta CI.


- [DATA-77 — avisos públicos originales en 97 tags](docs/DATA_77_ORIGINAL_PUBLIC_NOTICES_97_TAGS.md)
