# DATA-241 — Adaptador de adquisición ELTeC-rom para DATA-30

Fecha: 2026-12-07  
Rama: `work/data30-eltec-rom-acquisition-20261207`  
Fuente fijada: `COST-ELTeC/ELTeC-rom@418e9a9e92ade7656e191e71ccd99abf44e4763d`

## Implementación

Se incorpora `scripts/acquire-eltec-rom-pd.mjs` y el comando `npm run acquire:eltec-rom-pd -- <directorio-privado>`.

El adaptador:
- fija un commit inmutable del repositorio fuente;
- verifica que el README de ese commit declare los textos PD y el marcado CC BY 4.0;
- lee el TSV de metadatos y selecciona solo registros rumanos con primera edición conocida no posterior a 1928;
- valida el idioma TEI `ro`;
- extrae párrafos y genera pares de continuación con supervisión `machine-derived`;
- calcula SHA-256 del XML de origen;
- conserva URL, ID de documento, evidencia PD, atribución y licencia CC BY 4.0 del marcado;
- asigna train/dev/test por documento completo para impedir fuga;
- descarga con concurrencia limitada a cuatro y pone los documentos inválidos en cuarentena;
- aplica muestreo reservoir determinista con límites de 2.000 ejemplos train y 500 por split held-out para mantener el piloto acotado;
- escribe JSONL y un manifiesto sin imprimir el contenido textual.

El constructor mixto `build-data30-mixed-nine-task-dataset.mjs` acepta ahora un undécimo argumento opcional `<eltec-rom-pd-dir-or-dash>` e incorpora esos ejemplos a la tarea `generation`, respetando la puerta PD/CC0 ya existente.

## Derechos y versión

El README de ELTeC-rom declara que todos los textos incluidos son de dominio público y que el marcado textual se distribuye bajo CC BY 4.0. El adaptador separa ambas capas: el texto se registra como PD y el marcado/colección conserva CC BY 4.0 y atribución.

El README identifica v0.9.0 como 95 novelas, mientras que el snapshot del repositorio fijado contiene más archivos XML y metadatos. Para no fingir que el árbol actual equivale exactamente a la release DOI, la procedencia técnica se identifica como `ELTeC-rom@418e9a9e` y el manifiesto anota que v0.9.0 es la versión declarada por README. El número real de documentos elegibles se calcula durante la ejecución.

## Uso

```bash
npm run acquire:eltec-rom-pd -- .private-training-corpus/external/eltec-rom
```

Después, pasar el directorio como último argumento del constructor mixto. No se deben mezclar los directorios de entrada ni reusar los textos en otro proyecto.

## Supervisión y alcance

La única tarea que genera este adaptador es `generation` mediante continuación del siguiente párrafo. Es una señal autoregresiva débil, no una anotación experta de comprensión, semántica, sintaxis ni traducción. Los 95+ textos no cubren por sí solos las 30 lenguas ni variantes regionales.

## Pruebas

Se añaden pruebas unitarias para:
- extracción TEI y decodificación de entidades XML;
- lectura de metadatos y año de primera edición;
- split determinista por documento;
- construcción de ejemplos PD con trazabilidad y licencia separada;
- rechazo de documentos sin año PD verificable;
- integración del directorio ELTeC opcional en el constructor de nueve tareas.

## Estado real

- [x] Adaptador implementado.
- [x] Integración opcional en constructor multitarea.
- [x] Pruebas automatizadas escritas.
- [x] Workflow de CI que descarga ELTeC-rom + MOT v1.11 (ocho idiomas adicionales), entrena piloto de generación multilingüe durante ocho épocas y evalúa dev/test; publica checkpoint y reporte sin incluir texto bruto.
- [ ] CI de la rama y artefactos del piloto rumano + ocho idiomas MOT.
- [ ] Verificar cantidad real de documentos aceptados/rechazados.
- [ ] Medir cuántos ejemplos rumanos aporta a train/dev/test.
- [ ] Ejecutar entrenamiento multitarea de nueve objetivos con el dataset combinado y registrar métricas.

No se afirma que el corpus haya sido descargado o entrenado hasta que el manifiesto y los artefactos de una ejecución real lo demuestren.
