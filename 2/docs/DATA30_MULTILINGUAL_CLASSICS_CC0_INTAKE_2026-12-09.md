# DATA-30 — integración de corpus literario multilingüe CC0 (2026-12-09)

## Objetivo y alcance

Se incorpora un importador privado y reproducible para el corpus público **multilingual-classics-markdown**, destinado exclusivamente a ampliar el texto de entrenamiento generativo del modelo de caracteres/idioma de DATA-30.

No se incorpora el contenido al corpus original propiedad del proyecto, no se generan etiquetas narrativas y no se utiliza este material para calibración, selección de hiperparámetros, test ni evaluación gold. El único destino admitido es la partición `train` del modelo autoregresivo generativo.

## Fuente fijada

- Repositorio: https://github.com/tideswellgroup/multilingual-classics-markdown
- Release: `v1.0.1`
- Commit fijado: `ec33e9cea2480add1627ad1e79435edb92402184`
- Archivo: https://codeload.github.com/tideswellgroup/multilingual-classics-markdown/tar.gz/ec33e9cea2480add1627ad1e79435edb92402184
- SHA-1 Git del blob `manifest.json`: `8698dee3058ed68222f46d0b63fc6e089a5a7992`
- Licencia de la colección y su representación Markdown: CC0 1.0 Universal.
- Declaración individual de las obras admitidas: `Public domain in the United States`.

La licencia CC0 cubre el contenido que el repositorio declara propio (selección, disposición, metadatos, representación Markdown y notas); la declaración de dominio público de cada obra se mantiene separada. El proveedor advierte expresamente que CC0 no alcanza derechos que no posee y que las leyes no son uniformes entre jurisdicciones. DATA-30 conserva esa limitación; no presenta la admisión como dictamen jurídico ni como certificación independiente de dominio público mundial.

El README del proveedor también declara que la mayoría de las obras no han sido verificadas por alguien que lea el idioma. El corpus es, por tanto, texto de entrenamiento con procedencia, no material de referencia lingüística gold ni evidencia de comprensión.

## Cobertura del snapshot y exclusiones

La release contiene 145 obras y 66 locales. El cruce exacto del manifiesto con el registro de objetivos DATA-30 identifica 97 registros de obra en 35 tags regionales/base y 27 de los 30 idiomas base.

El filtro excluye:

1. `books/ko/Anonymous/춘향가.md`: aparece en `v1.0.1`, pero el proveedor la retiró de `main` después de publicar esa release mientras revisa su fuente. No se reintroduce desde el snapshot antiguo.
2. Obras con `text_quality: noisy` o `alpha` en el manifiesto. El texto marcado como ruidoso no se usa.
3. Obras que contienen metadatos de traductor hasta completar una revisión separada de los derechos de la traducción.
4. Obras cuyo enunciado individual de derechos no coincide con la lista admitida o cuya edición fuente supera el corte permitido por el importador.
5. Archivos con menos de 64 puntos de código Unicode, coincidencias plausibles de datos de contacto directo (correo/teléfono) o texto duplicado dentro del mismo idioma base.

Por lo tanto, 97 es el número de candidatos del manifiesto antes de las exclusiones, no el total de documentos que necesariamente se entrenará. El número final se calcula desde los textos adquiridos y queda en `preparation-report.json`. La cobertura esperada de la fuente antes de los filtros de texto es 35/97 tags exactos y 27/30 idiomas base; no se atribuye cobertura a los 62 tags restantes ni se infieren variantes a partir de una etiqueta base.

## Importador y trazabilidad

Implementación: `scripts/prepare-multilingual-classics-training-corpus.mjs`.

El proceso:

- descarga sin credenciales el archivo público asociado al commit completo fijado;
- comprueba raíz y rutas del archivo, tamaños, UTF-8, cantidad de obras/locales, Git blob SHA-1 del manifiesto y declaraciones de licencia CC0;
- vuelve a comprobar el aviso editorial del proveedor antes de procesar textos;
- cruza cada `locale` explícito con el catálogo DATA-30 de 30 idiomas y 97 variantes;
- verifica metadatos de frontmatter frente al manifiesto y retiene por obra procedencia, autor, título, edición, URL HTTPS, notas, etiqueta exacta e hashes;
- distingue el texto humano original de su transcripción digital derivada y lo marca como no sintético;
- aplica filtros de longitud, privacidad y duplicados;
- guarda JSONL preparado y recibo agregado fuera de la raíz del repositorio (por defecto, en el directorio hermano `.data30-multilingual-classics-private/`; CI usa `$RUNNER_TEMP`) y con permisos privados;
- elimina el archivo de descarga temporal al terminar.

El recibo no contiene texto fuente, IDs individuales, rutas ni hashes por documento. El JSONL privado sí conserva trazabilidad por documento y hashes para validar la integridad de los registros antes de entrenar.

## Integración con el motor neuronal de DATA-30

El entrenador `scripts/train-neural-character-language-model.mjs` acepta dos variables opcionales:

- `COMPRENSION30_MULTILINGUAL_CLASSICS_PREPARED`
- `COMPRENSION30_MULTILINGUAL_CLASSICS_REPORT`

Deben proporcionarse juntas. El entrenador vuelve a validar el recibo, release, commit, licencia, integridad del texto, idioma, tag exacto y partición. Deduplica el texto frente a las otras fuentes de entrenamiento por idioma base y contenido NFC. Los registros admitidos se agregan como `split: "train"` y `sourceId: "multilingual-classics-markdown"`.

La calibración y el conjunto de test siguen siendo exclusivamente las particiones originales de DATA-77. El material externo no participa en la selección de hiperparámetros ni en la evaluación retenida. Si la descarga del corpus falla en GitHub Actions, el paso es tolerante al error y las fuentes ya existentes pueden seguir su flujo; la ausencia de este corpus no bloquea el entrenador anterior.

## Pruebas

Suite añadida: `tests/multilingual-classics-training-corpus.test.mjs`.

Cubre: cruce exacto de las etiquetas; ausencia de inferencia regional; exclusión de la obra retirada y del material marcado como ruidoso; metadatos de licencia y procedencia; clasificación como externo/no sintético/train-only; prohibición de usarlo como etiqueta narrativa o evaluación; detección de manifiestos alterados; y rechazo de partición, tag o hash incorrectos.

Comandos:

```bash
npm run test:multilingual-classics-training-corpus --prefix 2
npm run prepare:multilingual-classics-training-corpus --prefix 2
```

## Estado de ejecución y evidencia CI (2026-12-09)

**Ejecución completada con éxito:** GitHub Actions run [48431748082](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48431748082), commit `e7504eae795880e526ea9bba5be033139a7cc22e`.

- La compilación de los contratos de Folder 3 pasó.
- Las seis pruebas de `multilingual-classics-training-corpus.test.mjs` pasaron.
- La adquisición del archivo público fijado pasó; SHA-256 del archivo: `ff7a779d0a4dbd9cdb41208556ff28887bacc94eec3b4d19635d629ee6c63819`.
- Se prepararon y validaron 95 de 97 registros candidatos del manifiesto. Se excluyeron exactamente una obra marcada `noisy` y la obra coreana retirada por upstream.
- Los 95 registros admitidos se incorporaron al entrenamiento generativo, sin duplicados frente a las fuentes ya cargadas en esa ejecución.
- Cobertura exacta acreditada para esta fuente: 27 idiomas base y 35 de 97 tags objetivo. No cubre los tres idiomas base indonesio, rumano y danés, ni los otros 62 tags regionales/base.
- Corpus usado por el modelo en esa ejecución: 552 documentos de entrenamiento, compuestos por 457 documentos originales del proyecto y 95 documentos de esta fuente.
- La fuente clásica aportó 15.361.272 puntos de código Unicode; el manifiesto upstream cuenta palabras mediante espacios, por lo que la métrica de puntos de código es la señal más comparable entre escrituras.
- DATA-77 mantuvo 187 documentos de calibración y 1.296 documentos de test; ambos conjuntos conservaron 97 pares idioma/tag. La fuente clásica no se usó para calibración, selección de hiperparámetros ni test.
- Se entrenaron y compararon dos candidatos; el seleccionado se eligió únicamente por calibración. En test retenido: 5.000 muestras, cross-entropy 4,0156, perplexity 55,45 y exactitud del siguiente carácter 19,04 %. Media macro de exactitud: 18,36 % por idioma base y 20,10 % por tag.
- La comprobación técnica generó texto nuevo para los 30 idiomas base. No es una prueba de comprensión semántica ni de razonamiento.
- El informe indicó `humanGold: false`, `productionEligible: false` y `rawTextPublished: false`. El staging privado del runner se eliminó.

La ejecución demuestra adquisición, preparación e incorporación al entrenamiento, además de evaluación autoregresiva retenida. **No demuestra comprensión, razonamiento, fluidez lingüística ni validación humana/native-speaker.** Tampoco convierte las 35 etiquetas de la fuente en 35 variantes lingüísticas expertamente verificadas.

## Ejecución combinada posterior con RoDraCor

La ejecución posterior [48433427819](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48433427819) mantuvo los 95 documentos clásicos y añadió 90 obras de RoDraCor. Resultado combinado: 642 documentos (457 originales + 95 clásicos + 90 rumanos), con 20.456.513 puntos de código. Bajo el mismo candidato `baseline-v0.2`, las mismas 187 muestras de calibración y las mismas 1.296 muestras retenidas de DATA-77, el test de 5.000 caracteres obtuvo cross-entropy 3,9647, perplexity 52,71 y exactitud de siguiente carácter 19,58 %. La ejecución anterior con solo el corpus clásico obtuvo 4,0156, 55,45 y 19,04 %, respectivamente. Es una mejora observada en esta evaluación autoregresiva, no prueba de comprensión ni de generalización humana. DATA-77 no cambió; no se incluyeron los corpus externos en calibración/test.

La fuente rumana está etiquetada solo como `ro`. El conjunto combinado ya incluía `ro`, `ro-RO` y `ro-MD` en los datos originales, por lo que RoDraCor incrementa volumen para el idioma base, no el número de tags distintos.

## Próximos pasos verificables

1. Comparar estos resultados con la ejecución anterior sin esta fuente, usando el mismo test DATA-77 sin alterarlo; no asumir que más datos mejoran automáticamente la métrica.
2. Buscar corpus suplementarios con evidencia exacta para los 62 tags no cubiertos y los tres idiomas base que faltan en esta fuente, especialmente indonesio, rumano y danés.
3. Ampliar la cantidad de texto por variante: una etiqueta con una obra o un fragmento corto no equivale a cobertura suficiente.
4. Mantener separadas las evaluaciones de generación de caracteres, calidad lingüística, comprensión, razonamiento y conocimiento; las últimas requieren conjuntos de evaluación específicos y gold independiente.
