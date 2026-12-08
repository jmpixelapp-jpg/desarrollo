# DATA-189 — HeQ: pares de comprensión lectora en hebreo

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** adquisición, pruebas enfocadas y entrenamiento estadístico privado completados en CI #47958519373 SUCCESS; reporte agregado retenido y staging/modelo temporal eliminados.

## Fuente y licencia

- Repositorio: https://github.com/NNLP-IL/Hebrew-Question-Answering-Dataset
- Revisión completa fijada: f46d2ff1b796a95e897530f167ae0d5bed123fe1.
- Archivo único: data/data v1.1/train v1.1.json.
- Tamaño exacto: 14.245.767 bytes.
- SHA-256 verificado del archivo en la revisión fijada: b0e38250e7428ae44e4738473ef6ad7862d6151c2c7cdea49419ade8664404e4.
- Licencia del repositorio: CC BY 4.0; requiere atribución, enlace de licencia e indicación de cambios.
- El README identifica a Hilla Merhav Fine, Roei Shlezinger y Amir David Nissan Cohen como contribuyentes; agradece a Webiks/MAFAT y declara expresamente que Geektime permitió anotar sus artículos y compartir el dataset.

## Contenido medido en el archivo train

- 3.798 artículos.
- 27.142 preguntas en train.
- Del total train, 13.622 preguntas provienen de Geektime: 9.667 answerable y 3.955 unanswerable.
- Solo se importa el subconjunto Geektime, que el README declara compartido con permiso de la fuente.
- Se excluye por completo el subconjunto Wikipedia (13.520 preguntas; 9.987 answerable y 3.533 unanswerable) para no mezclar términos share-alike y requisitos de atribución por artículo en este importador.
- No se importan los splits validation/test.

## Proyección y privacidad

El importador proyecta únicamente título, colección Geektime, pregunta, primer answer span y etiqueta de calidad. Conserva prompt/completion separados y genera una clave local estable a partir de índices del archivo, no del UUID original.

- No persiste el párrafo context.
- No persiste UUID de pregunta ni wrong_answers.
- No lee validation/test.
- Rechaza preguntas sin respuesta válida, emails/teléfonos probables y registros fuera del idioma he.
- Conserva la procedencia Geektime y la atribución a los autores del dataset y a la fuente que autorizó compartir el subconjunto.

## Implementación

- Registro source-specific en data/external-training-sources/registry.json, con revisión, bytes, SHA-256, licencia, split, conteos, campos excluidos y atribución.
- Parser parseHeqDatasetRows en scripts/prepare-external-training-corpus.mjs; solo emite preguntas answerable con su primer span de respuesta.
- Validador assertArea2HeqPreparedRecords en scripts/external-training-source-policy.mjs; revalida revisión, licencia CC-BY-4.0, atribución, idioma, colección y ausencia de contexto/IDs.
- Importador scripts/acquire-heq-dataset-training.mjs; verifica host HTTPS raw.githubusercontent.com, ruta, Content-Length dentro del límite seguro, bytes decodificados, SHA-256, versión, artículos y recuentos antes de preparar. Content-Length puede describir el cuerpo comprimido; tamaño real y SHA se validan después de decodificar.
- Comando: npm --prefix 2 run acquire:heq-dataset-training.
- Pruebas: tests/heq-dataset-intake.test.mjs.
- Workflow .github/workflows/area2-heq-private-intake.yml: adquiere, prepara, entrena perfil privado, publica solo training-report.json agregado y elimina fuente, pares y perfil temporal.

## Adquisición y entrenamiento real verificados

**Workflow final con pruebas:** [#47958519373](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47958519373) — **SUCCESS**. El job ejecutó primero los cuatro tests específicos de HeQ; todos pasaron antes de adquirir y entrenar.

- Fuente descargada: 14.245.767 bytes; SHA-256 coincide exactamente con el pin.
- Subconjunto Geektime: 2.317 artículos, 13.622 preguntas; 9.667 answerable aceptadas, 3.955 unanswerable excluidas.
- Preparación: 9.667 pares aceptados; 0 rechazados; 0 duplicados. Solo idioma base he.
- Perfil: 8.701 documentos de entrenamiento + 965 holdout; idioma entrenado he; 0 idiomas de bajo volumen.
- La evaluación de identificación de idioma devolvió `insufficient-trained-language-profiles` y accuracy null porque este perfil contiene un solo idioma y no hay perfiles competidores. No es un fallo de adquisición ni una métrica de QA.
- Artefacto agregado: [16121597950](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47958519373). El workflow eliminó JSONL, atribuciones y perfil temporal después de publicarlo.
- Reporte agregado conjunto Aya/OASST1/HeQ: [data184-data186-data189-profile-training-2026-12-08.json](../reports/data184-data186-data189-profile-training-2026-12-08.json).

## Uso y límites

El subconjunto Geektime aporta pares de comprensión lectora en hebreo moderno bajo la licencia CC-BY-4.0 declarada por el dataset y con la autorización de compartir indicada en su README. Se excluye el subconjunto Wikipedia, que requiere tratar por separado términos CC BY-SA y atribución por artículo. El entrenador de Área 2 crea un perfil estadístico provisional de n-gramas de caracteres; no es un modelo neuronal ni demuestra comprensión semántica. El perfil no se incorpora a RUNTIME-30 ni al producto.

## Cobertura

La unión de pares auxiliares Aya+OASST1+HeQ ahora cubre **28/30 idiomas base**. HeQ añade he con 9.667 pares aceptados; siguen faltando no y ro. No acredita ninguna variante regional ni 97/97.

## Próximos pasos

1. Buscar fuentes autorizadas con pares para no y ro; no inferir cobertura a partir de literatura monolingüe de RUNTIME-30.
2. Auditar solapamiento antes de combinar HeQ con otras fuentes y mantener separado el holdout.
3. Diseñar evaluación QA propia para HeQ; su perfil de un solo idioma no puede producir accuracy de identificación de idioma ni prueba de comprensión.
