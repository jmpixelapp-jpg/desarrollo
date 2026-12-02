# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido vigente: 254 escritos únicos

El lote cubre los **97 tags del catálogo**:

- 30 idiomas base × 4 géneros = 120 documentos.
- 67 variantes regionales adicionales × 2 géneros (escena y diálogo) = 134 documentos.
- Total: **254 escritos únicos**.

Cada código base tiene prosa narrativa, diálogo, descripción y carta. Cada variante adicional tiene una escena y un diálogo originales compuestos directamente para el tag declarado. No se reetiqueta el texto base ni se traduce una semilla común.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios en el desarrollo.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags;
- verifica que cada documento declara una variante asignada al idioma base correcto;
- exige cuatro géneros para cada código base;
- exige una escena y un diálogo independientes para cada tag regional adicional, incluidos los alias nb y nn;
- valida 254 IDs de documento/fuente y 254 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante.

El informe no incluye texto fuente ni spans literales. La suite de Área 2 incluye la validación e ingestión de los 254 documentos.

## Alcance

Todas las variantes tienen dos tipos de muestra propios, pero esto no certifica la calidad dialectal exhaustiva. El siguiente incremento es ampliar la longitud, los géneros y los registros por tag, y mejorar la adquisición específica por variante a partir de resultados medidos.
