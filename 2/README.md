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
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
- [Corpus y ejecución](data/original-written-corpus-30/README.md)

## Estado DATA-30

El lote contiene **485 escritos originales únicos**, cinco por cada uno de los 97 tags: 150 documentos base (30 idiomas) y 335 regionales (67 variantes). Cada tag tiene prosa/escena, diálogo, descripción, carta y narración extendida de tres párrafos, compuestos directamente en su idioma o variante declarada.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

Todo el contenido es original del proyecto creado con asistencia de IA; no se presenta como escritura humana ni gold. No se incorporó material de terceros. No se necesita certificación humana para crear y procesar estos datos propios.

## Siguiente prioridad

Validar el paquete 0.25.0 en CI con los 485 textos, someter narraciones largas a presupuestos menores y ampliar la cantidad de documentos por género y tag. Mejorar la adquisición con métricas por idioma, variante y género; conservar explícitamente parciales y rangos no procesados.
