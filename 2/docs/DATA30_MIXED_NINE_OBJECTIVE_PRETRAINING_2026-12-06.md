# DATA-30 — preentrenamiento conjunto de nueve objetivos, solo PD/CC0 (2026-12-06)

## Regla no negociable

El conjunto de entrenamiento solo puede contener material fuente de dominio público o CC0 verificable. Se excluye el corpus original generado para el proyecto porque no tiene una dedicación PD/CC0 documentada. También se excluyen CC BY/SA, NC/ND, C-UDA, Apache/GPL y licencias ambiguas. Esto se valida registro por registro tanto si es `source-annotated` como si es `machine-derived`.

## Arquitectura de los nueve objetivos

Un único modelo y un único conjunto JSONL; las nueve tareas se intercalan en el mismo plan:

| Objetivo | Fuente PD/CC0 | Tipo de supervisión real |
|---|---|---|
| Reconocimiento lingüístico | Common Voice Text LID CC0 | Etiqueta `lang` proporcionada por la fuente (`source-annotated`) |
| Morfología | Wikidata Lexeme CC0 | Lemas, formas y rasgos gramaticales estructurados (`source-annotated`) |
| Sintaxis | Common Voice CC0 | Recuperación de orden de tokens tras permutación determinista (`machine-derived`, proxy débil; no es análisis sintáctico gold) |
| Semántica | Wikidata CC0 + World Factbook CC0 | Relaciones RDF de origen (`source-annotated`) y hechos del Factbook transformados a ejemplos (`machine-derived`) |
| Contexto | Finance Sentences Spanish CC0 + literatura polaca PD/CC0 | Pares de oraciones/párrafos adyacentes (`machine-derived`) |
| Comprensión | Common Voice CC0 | Cloze de un token en contexto (`machine-derived`, proxy débil; no es QA gold) |
| Generación | Common Voice CC0 + textos Spanish/Polish CC0 | Continuación de prefijo/sufijo o párrafo (`machine-derived`) |
| Traducción | UN Parallel Corpus v1.0, dominio público | Pares manuales alineados (`source-annotated`) |
| Variante regional | Common Voice CC0 | Solo etiquetas de origen que coincidan exactamente con tags no base registrados (`source-annotated`) |

No se infiere una variante regional desde el idioma base. Las tareas débiles permanecen identificadas como machine-derived; ninguna se presenta como revisión humana ni como competencia terminada.

## Adquisición requerida

El workflow conjunto exige seis artefactos válidos de la rama:

1. UD 2.19: inventario/auditoría estricta; se permite un archivo de ejemplos vacío si no hay treebanks PD/CC0 compatibles, sin importar material incompatible.
2. ONU: pares de traducción de dominio público.
3. Wikidata estructurado: relaciones CC0.
4. Wikidata Lexeme: formas y rasgos morfológicos CC0.
5. Common Voice Text LID: reconocimiento, variantes exactas y objetivos derivados; requiere `MDC_API_KEY`.
6. Tres corpus MDC CC0 seleccionados: español norteamericano, literatura polaca de dominio público y World Factbook; requieren `MDC_API_KEY`.

Los dos workflows de MDC omiten la descarga si falta el secreto, pero el workflow de entrenamiento no continúa sin sus artefactos. Para habilitarlos, añadir el secreto en https://github.com/jmpixelapp-jpg/desarrollo/settings/secrets/actions y aceptar los términos de cada ficha. Después ejecutar Common Voice con `enable_download=true` y el workflow de MCD CC0. Nunca compartir el token en el chat ni versionarlo.

## Integridad y controles

- `2/scripts/build-data30-mixed-nine-task-dataset.mjs` no lee ni transforma el corpus original del proyecto.
- Rechaza cualquier fila cuyo `rightsBasis` no sea exactamente `public-domain` o `CC0-1.0`.
- Conserva sourceId, documentId, URL, derechos, hash, idioma/tag y split.
- Separa train/dev/test; agrupa pares por documento/lexema para impedir fuga.
- Exige al menos una muestra train para cada una de las nueve tareas antes de crear el conjunto.
- `2/scripts/audit-data30-mixed-nine-task-dataset.mjs` vuelve a comprobar los derechos de todas las filas, las etiquetas exactas, los splits y la presencia de las nueve tareas.
- El entrenamiento se realiza en un único modelo compartido y publica checkpoint, manifiesto, auditoría y log.

## Estado comprobado

- ONU run `47642274267`: adquisición/importación completadas; 60.000 pares de traducción en el artefacto.
- Catálogo MDC CC0 run `47643162995`: inventariados 47 candidatos NLP; tres fuentes pequeñas seleccionadas tras revisar los derechos del contenido subyacente.
- Common Voice runs `47642961798` y `47643558408`: no descargaron porque `MDC_API_KEY` está vacío.
- Wikidata Lexeme run `47643566602`: success; 10.280 train, 657 dev y 642 test en 27/30 idiomas base; artefacto CC0 publicado.
- UD 2.19 run `47643072407`: inventario completo, un treebank PD/CC0 (Old Turkish) sin tag DATA-30 y cero ejemplos importables.
- Wikidata estructurado run `47642435156`: consulta aún en curso, sin artefacto al último chequeo.
- Lexeme CC0 sí tiene artefacto; tres códigos base (hi, ur, no) no devolvieron filas.
- No hay checkpoint de nueve objetivos válido. Los intentos anteriores se cancelaron o fallaron antes del entrenamiento; no se presentan como entrenamiento completado.

## Criterio de finalización

Una ejecución exitosa solo prueba que el pipeline y el optimizador procesaron las nueve tareas. Para declarar capacidades reales se requiere evaluación independiente por habilidad y por cada uno de los 97 tags, cobertura de splits, calidad lingüística y revisión específica. La puerta estricta 97/97 por tarea sigue separada y no se considera satisfecha por esta fase de preentrenamiento.
