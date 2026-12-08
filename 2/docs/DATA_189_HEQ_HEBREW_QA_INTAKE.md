# DATA-189 — HeQ: pares de comprensión lectora en hebreo

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** revisión de derechos/pin, parser, política, importador, pruebas y workflow añadidos; adquisición/entrenamiento privado real pendientes de CI.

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
- Importador scripts/acquire-heq-dataset-training.mjs; verifica host HTTPS raw.githubusercontent.com, ruta, Content-Length, bytes, SHA-256, versión, artículos y recuentos antes de preparar.
- Comando: npm --prefix 2 run acquire:heq-dataset-training.
- Pruebas: tests/heq-dataset-intake.test.mjs.
- Workflow .github/workflows/area2-heq-private-intake.yml: adquiere, prepara, entrena perfil privado, publica solo training-report.json agregado y elimina fuente, pares y perfil temporal.

## Uso y límites

El subconjunto Geektime aporta pares de comprensión lectora en hebreo moderno bajo la licencia CC-BY-4.0 declarada por el dataset y con la autorización de compartir indicada en su README. Se excluye el subconjunto Wikipedia, que requiere tratar por separado términos CC BY-SA y atribución por artículo. El entrenador de Área 2 crea un perfil estadístico provisional de n-gramas de caracteres; no es un modelo neuronal ni demuestra comprensión semántica. El perfil no se incorpora a RUNTIME-30 ni al producto.

## Cobertura

La adquisición previa Aya+OASST1 cubría 27/30 idiomas base y faltaban he/no/ro. HeQ está diseñado para añadir he; no/no y ro siguen pendientes en los pares auxiliares. No acredita ninguna variante regional ni 97/97.

## Próximos pasos

1. Ejecutar CI privado y verificar aceptación efectiva, limpieza y reporte de entrenamiento.
2. Actualizar la cobertura conjunta solo con el número de pares que sobrevivan los filtros.
3. Buscar fuentes autorizadas con pares para no y ro; no inferir cobertura a partir de literatura monolingüe de RUNTIME-30.
4. Auditar solapamiento antes de combinar HeQ con otras fuentes y mantener separado el holdout.
