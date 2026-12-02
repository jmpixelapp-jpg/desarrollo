# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido vigente: 388 escritos únicos

El lote cubre los **97 tags del catálogo** con cuatro géneros por tag:

- 30 idiomas base × 4 géneros = 120 documentos.
- 67 variantes regionales × 4 géneros = 268 documentos.
- Total: **388 escritos únicos**.

Cada código base tiene prosa narrativa, diálogo, descripción y carta. Cada variante regional adicional tiene una escena, un diálogo, una descripción y una carta originales compuestos directamente para el tag declarado. No se reetiqueta el texto base ni se traduce una semilla común.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios en el desarrollo.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags;
- verifica que cada documento declara una variante asignada al idioma base correcto;
- exige cuatro géneros para cada código base y para cada variante regional adicional;
- valida 388 IDs de documento/fuente y 388 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante.

El informe no incluye texto fuente ni spans literales. La suite de Área 2 incluye la validación e ingestión de los 388 documentos.

## Alcance

Los 97 tags tienen ahora cuatro tipos de muestra, pero esto no certifica exhaustivamente su gramática, vocabulario o registros. El siguiente incremento es aumentar la cantidad y longitud por género y diseñar pruebas más profundas de rasgos propios de cada variante.
