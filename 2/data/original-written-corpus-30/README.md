# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido vigente: 418 escritos únicos

El lote cubre los **97 tags del catálogo**:

- 30 idiomas base × 5 géneros = 150 documentos.
- 67 variantes regionales × 4 géneros = 268 documentos.
- Total: **418 escritos únicos**.

Cada código base tiene prosa narrativa, diálogo, descripción, carta y una narración extendida de varios párrafos. Cada variante regional adicional tiene escena, diálogo, descripción y carta originales compuestos directamente para el tag declarado. No se reetiqueta el texto base ni se traduce una semilla común.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags;
- exige cinco géneros para cada código base y cuatro géneros para cada variante regional;
- valida 418 IDs de documento/fuente y 418 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante;
- conserva estados parciales y rangos pendientes si se alcanza un límite de procesamiento.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se necesita certificación humana para crear, almacenar, procesar y utilizar estos datos propios.

## Enfoque de longitud

Los 30 idiomas base ahora incluyen narraciones de varios párrafos para probar entradas más largas que las muestras de escena y diálogo. Las escrituras CJK y otras escrituras densas se miden por puntos de código y offsets UTF-16, sin imponer un mínimo idéntico al de textos latinos. El siguiente incremento es ampliar longitud por variante y comparar comportamiento con presupuestos y spans exactos.
