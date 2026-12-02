# DATA-30 — escritos originales en 30 idiomas y 97 variantes

## Contenido vigente: 187 escritos

El lote cubre los **97 tags del catálogo**:

- 30 idiomas base × 4 géneros = 120 documentos.
- 67 variantes regionales adicionales × 1 escena original = 67 documentos.
- Total: **187 escritos únicos**.

En cada idioma base hay prosa narrativa, diálogo, descripción y carta. Cada tag regional adicional tiene una escena original independiente compuesta directamente en la variante declarada. No se reetiqueta el texto base ni se traduce una semilla común.

## Procedencia

Contenido original del proyecto creado con asistencia de IA. No es escritura humana ni gold y no se presenta como tal. No se incorporó contenido de terceros. No se requiere certificación humana para crear, almacenar, procesar y utilizar estos datos propios en el desarrollo.

## Preparación

Desde la raíz del repositorio:

`npm --prefix 2 run prepare:written-corpus-30`

El comando:
- lee el catálogo oficial local de 30 idiomas y 97 tags;
- verifica que cada documento declara una variante asignada al idioma base correcto;
- exige cuatro géneros para cada código base;
- exige una escena original independiente para cada tag regional adicional, incluidos los alias nb y nn;
- valida 187 IDs de documento/fuente y 187 textos únicos;
- ejecuta cada escrito con el observador integrado y calcula métricas por documento, género, idioma y variante.

El informe no incluye texto fuente ni spans literales. La cobertura de un tag demuestra que el programa recibió y procesó una muestra escrita declarada para ese tag; no equivale a validación dialectal exhaustiva ni a extracción semántica integral.
