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

## Siguiente trabajo

Ampliar la cantidad de narraciones largas por tag, introducir variación de estructuras y probar lotes grandes con presupuestos distintos. La presencia de muestras y la extracción de superficie no certifican por sí solas cobertura dialectal o comprensión narrativa completa.


## Estructura larga DATA-60

El recibo de preparación mide `paragraphCount` por documento y `longFormStructure` en el resumen. La aceptación exige tres párrafos en cada una de las 97 narraciones largas. Esta medida es estructural y no certifica calidad dialectal.


## Cobertura dialogal DATA-61

Cada uno de los 97 tags tiene dos textos de diálogo independientes. El informe declara `dialogueStructure` con 194 documentos, mínimo y máximo de dos por tag y cobertura de 97/97 tags. La muestra adicional amplía la entrada de pruebas, pero no equivale a atribución validada de hablantes ni a corpus gold.
