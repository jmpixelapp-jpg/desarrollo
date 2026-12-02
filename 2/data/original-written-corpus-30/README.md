# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido vigente: 582 escritos únicos

El lote cubre los **97 tags del catálogo**, con seis escritos por tag:

- 30 idiomas base × 6 documentos = 180 documentos.
- 67 variantes regionales × 6 documentos = 402 documentos.
- Total: **582 escritos únicos**.

Cada código base y cada variante regional dispone de cinco géneros. Las 97 narraciones extendidas tienen exactamente tres párrafos: las 30 base ya contaban con esa estructura y DATA-60 amplió las 67 regionales con dos párrafos originales por texto. No se reetiqueta el texto base ni se traduce una semilla común.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags;
- exige cinco géneros para cada código base y cada variante regional;
- valida 582 IDs de documento/fuente y 582 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante, incluidas dos muestras dialogales por tag;
- conserva estados parciales y rangos pendientes si se alcanza un límite de procesamiento.

## Enfoque de longitud

Cada uno de los 97 tags tiene una narración extendida de varios párrafos. Las muestras se compusieron directamente en el idioma o variante; no se creó cobertura regional reutilizando o traduciendo el texto base. Los offsets son UTF-16 y los límites de longitud se controlan sin usar un umbral único que penalice escrituras densas.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios.

## CI DATA-61

Run [46830178224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830178224) confirmó 582/582 escritos completos, 0 parciales, 159.899 unidades procesadas, 0 mismatches de escritura/dirección y 1.021/1.021 pruebas de Área 2 aprobadas. El build independiente de Área 3 falló fuera del alcance de esta carpeta.

## Siguiente trabajo

Ampliar los escritos por género/tag y probar lotes grandes con presupuestos distintos, offsets UTF-16 y colas parciales por capa. La presencia de muestras y la extracción de superficie no certifican por sí solas cobertura dialectal o comprensión narrativa completa.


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
