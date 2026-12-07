# DATA-232 — actualización del registro de corpus y evaluación de nuevas fuentes

**Fecha:** 2026-12-07  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Actualización del registro de procedencia

Se actualizó `2/data/source-manifests/DATA30_SELECTED_PD_CC0_TRAINING_SOURCES_2026-12-06.json` con los identificadores exactos de los artefactos más recientes:
- Tatoeba CC0: workflow run `47758523111`, artifact `16033521741`, 86.963 frases originales, 20 idiomas base representados, 10 ausentes.
- PleIAs PD/CC0: workflow run `47758523149`, artifact `16032638597`, 18 documentos PD en alemán en el shard verificado, cero documentos CC0 en esa muestra.

La actualización conserva hashes y límites de uso. No aumenta artificialmente el alcance de los corpus ni declara cubiertos los idiomas ausentes.

## Corrección técnica adicional — Wikidata

Se detectó que la importación de etiquetas exactas Wikidata utilizaba el tag regional como etiqueta de destino en ambas tareas. Ahora:
- `language-recognition` usa la clase base (`pt`, `en`, etc.).
- `regional-variant` mantiene el tag BCP-47 exacto (`pt-BR`, `en-GB`, etc.).

Se añadieron pruebas para las dos transformaciones y para el rechazo de targets incompletos. El cambio está en `2/scripts/acquire-wikidata-exact-language-tags.mjs` y `2/tests/acquire-wikidata-exact-language-tags.test.mjs`.

## Cribado de fuentes adicionales

### Eulogikon — Ancient Greek Texts

Repositorio: https://github.com/eulogikon/ancient-greek-texts  
La ficha pública declara unas 1.358 autorías, 4.060 obras y aproximadamente 44 millones de palabras; el texto se declara Public Domain Mark 1.0 y el andamiaje CC0. El corpus es griego antiguo. El registro DATA-30 utiliza `el` para griego moderno y no incluye `grc` como target. Por ello, **no se importa ni se etiqueta como `el`**. Se mantiene como candidato de investigación hasta que el propietario decida si griego antiguo merece un alcance separado o un mapeo lingüístico explícito. La licencia de dominio público no elimina la diferencia lingüística.

### BYOB Public-Domain Book Corpus

Dataset: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus  
La ficha declara CC0-1.0 y contenido de dominio público de varias fuentes, incluyendo literatura griega y otras lenguas. Es una fuente potencial para adquisición de textos largos. Antes de usarla se deben inspeccionar el manifiesto por obra, tags reales, ediciones y exclusiones de materiales de terceros; no se importará un shard agregado solo por su declaración global. El corpus declara sesgo hacia inglés y prohíbe explícitamente contenido ruso.

### Harvard Library Public Domain Corpus

La colección anuncia aproximadamente un millón de libros y más de 230 idiomas, pero requiere solicitar acceso. No es una fuente de descarga inmediata y no se marca como adquirida. Se mantiene como posible fuente para una fase posterior de acceso institucional.

### Wikisource

Wikisource mezcla obras de dominio público con obras bajo CC BY-SA. No se hará descarga indiscriminada de dumps completos. Solo se podrían importar obras individualmente verificadas como dominio público, excluyendo contribuciones editoriales y traducciones con licencia incompatible.

## Validación automatizada disparada

Los cambios de código, tests y registro disparan las suites de CI y las adquisiciones configuradas por rutas. Al redactar esta nota, la nueva ejecución de validación de las cabezas de clasificación y las nuevas ejecuciones de Tatoeba/Wikidata se encuentran en cola o ejecución. Se registrarán resultados cuando terminen; no se anticipan como exitosos.

## Próximos pasos

1. Verificar el CI de la corrección de etiquetas Wikidata y comprobar las filas regionales reales.
2. Auditar los 10 idiomas base ausentes de Tatoeba con fuentes PD/CC0 específicas.
3. Inspeccionar por obra el BYOB corpus y sus idiomas antes de crear un importador con pin de revisión, hashes y licencia.
4. Continuar la búsqueda de documentos largos para fa, id, ko, ro, ta, th, tr, ur y vi; el griego antiguo se mantiene separado de `el`.
5. Revisar artefactos Biblia/Midvash y la ejecución de entrenamiento conjunto; no relajar las puertas de derechos, cobertura ni supervisión.
6. Mantener en paralelo el desarrollo de cabezas de tarea, evaluación retenida por documento/idioma y auditoría de los nueve objetivos.
