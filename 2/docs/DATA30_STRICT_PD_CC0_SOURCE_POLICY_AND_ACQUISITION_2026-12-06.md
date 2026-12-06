# DATA-30 — política estricta de admisión de fuentes y adquisición (2026-12-06)

## Regla obligatoria de derechos

DATA-30 solo puede incorporar material cuyo texto/datos fuente estén demostrablemente en **dominio público** o bajo una dedicación **CC0 verificable**. No se admiten CC BY, CC BY-SA, CC BY-NC, CC-UDA, Apache, GPL, licencias personalizadas, permisos ambiguos, ni material con licencia de la anotación pero no del texto subyacente. Si falta evidencia o hay contradicción entre README, LICENSE, ficha y origen, el material queda en revisión y no entra en ningún split.

Esta regla se aplica a cada obra, treebank, archivo, registro y componente de datos, no solo al repositorio que los empaqueta. El corpus original generado por el proyecto no se usa: no consta una dedicación PD/CC0 verificable.

## Fuentes con admisión confirmada o condicionada

### United Nations Parallel Corpus v1.0 — dominio público

- Ficha oficial: https://www.un.org/dgacm/en/content/uncorpus
- Descarga oficial: https://www.un.org/dgacm/content/uncorpus/Download
- La ONU describe el corpus como registros oficiales y documentos parlamentarios en dominio público, traducidos manualmente entre seis idiomas oficiales y alineados por oración.
- Adquisición completada en GitHub Actions run `47642274267`.
- Se generaron 2.000 alineaciones 6-way, expandidas a 30 direcciones ordenadas (2.000 pares por dirección; 60.000 ejemplos fuente-anotados).
- Artefacto: `data30-un-parallel-corpus-v1-47642274267`, 5.627.295 bytes, SHA-256 del ZIP `1071ec7a30a843070ea7d3b2dbdc58edd256c8965d27a7212a2bba19a64e8e7d`.
- El subcorpus oficial test/dev se conserva aparte y no se mezcla con train. La muestra actual es de train.
- Atribución y disclaimer ONU se conservan en el manifiesto.

### Wikidata — CC0

- Política oficial: https://www.wikidata.org/wiki/Wikidata:Licensing
- Los datos estructurados de los namespaces main, Property, Lexeme y EntitySchema se dedican a CC0.
- Solo se importan esos datos estructurados; no texto de páginas de discusión, descripciones no estructuradas fuera del namespace cubierto ni texto copiado de fuentes externas.
- Sirve para relaciones tipadas y etiquetas/lexemas donde existan; no constituye por sí solo supervisión de comprensión contextual o QA.
- Run actual de adquisición: `47642435156`; estaba consultando WDQS y aún no había producido artefacto en la última comprobación.

### Mozilla Common Voice Text Language Identification — CC0

- Ficha oficial de Mozilla Data Collective: https://mozilladatacollective.com/datasets/cmj8ddapc02c8mb07l6wyr882
- La ficha declara CC0-1.0 y 19 millones de frases etiquetadas de más de 300 lenguas.
- El script `2/scripts/acquire-mozilla-common-voice-lid.py` verifica además que la API oficial devuelva exactamente `CC0-1.0`, conserva solo coincidencias exactas con los 97 tags DATA-30 y mantiene train/dev/test separados.
- Supervisión: reconocimiento por etiqueta `lang`; variante regional solo cuando el valor coincide exactamente con un tag no base; además crea proxies machine-derived de sintaxis (orden de tokens), cloze y continuación. No se infiere ninguna región desde el idioma base.
- Bloqueo operativo: la descarga requiere `MDC_API_KEY` como secreto de GitHub Actions y aceptación de las condiciones de acceso del dataset. No se debe pegar el token en el chat ni versionarlo. El workflow manual ya existe: `.github/workflows/data30-acquire-mcv-lid.yml`. No se declara adquirido hasta que el workflow produzca un artefacto.

### Universal Dependencies 2.19 — solo subconjunto PD/CC0

- Release oficial: https://universaldependencies.org/download.html
- Handle oficial: https://hdl.handle.net/11234/1-6316
- UD es una colección de licencias mixtas por treebank. La licencia de la anotación no basta si el texto subyacente no está en dominio público o CC0.
- El importador se ha endurecido para aceptar únicamente treebanks con declaración explícita PD/CC0; CC BY, CC BY-SA, NC, ND, C-UDA, GPL, licencias personalizadas, ausencia de licencia o discrepancias quedan fuera.
- La última ejecución anterior a esta regla estricta, `47642177050`, publicó un artefacto de 4.681.619 bytes, pero ese artefacto puede contener CC BY 4.0 y **queda invalidado; no debe entrenarse**.
- Nueva adquisición estricta: run `47642693278`, iniciado desde el commit `ebf2311d36ff143ec544ad01b102f24e4971775a`; estaba descargando al último chequeo. Solo su nuevo artefacto, tras auditoría PD/CC0, podrá usarse.
- Las etiquetas UD se mapean a tags base exactos; no se inventa cobertura regional. Las anotaciones se conservan como `source-annotated`, no `human-reviewed`.

## Fuentes CC0 adicionales seleccionadas del catálogo MDC

El inventario público de Mozilla Data Collective devolvió 47 candidatos NLP con etiqueta de licencia CC0-1.0 y locales relacionados con DATA-30. Se seleccionaron tres fuentes pequeñas y con evidencia expresa de los derechos del contenido subyacente; las capturas masivas de solicitudes/documentos potencialmente personales no se incorporan.

- **Finance Sentences - North American Spanish** — https://mozilladatacollective.com/datasets/cmm3gntdp00jymn07zjetwkyy — ID `cmm3gntdp00jymn07zjetwkyy`. La ficha declara CC0-1.0 y describe frases extraídas de dominios del Gobierno Federal de EE. UU.; 79.655 frases limpias y 209.061 sin limpiar. Se asigna al tag base `es`, preservando el locale original `es-US`; nunca se convierte en `es-MX`. Solo se usa para pares de continuación/contexto derivados automáticamente; la ficha advierte que no se realizó análisis sintáctico.
- **Polish Public Domain 20th Century Literature Text Corpus** — https://mozilladatacollective.com/datasets/cmm0nm2ua000eo007qs4r3m8q — ID `cmm0nm2ua000eo007qs4r3m8q`. La ficha declara CC0-1.0 y que las 54 obras están en dominio público bajo la ley polaca; aproximadamente 4,22 millones de palabras. Cada archivo también incluye metadatos `lang: pl` y `license: Public Domain`. Se usa para continuación de párrafos, con división por obra.
- **World Factbook (JSON)** — https://mozilladatacollective.com/datasets/cmll4w0ln00nemn07axe7mj09 — ID `cmll4w0ln00nemn07axe7mj09`. La ficha declara CC0-1.0 y que el contenido original de CIA es obra del Gobierno de EE. UU. en dominio público; más de 260 perfiles de entidades. Se usa como relaciones de hechos estructurados en inglés, no como prueba de comprensión contextual general.

Script: `2/scripts/acquire-mcd-cc0-text-corpora.py`. Workflow: `.github/workflows/data30-acquire-mcd-cc0-text.yml`. Verifica `licenseAbbreviation == CC0-1.0` por API, hashes, procedencia y splits por documento. Las tareas derivadas se etiquetan `machine-derived`, nunca como anotación humana.

Bloqueo: el run de Common Voice confirmó que `MDC_API_KEY` no está configurado; por eso estos archivos no se han descargado todavía. Añadirlo como secreto privado de Actions tras aceptar los términos de MDC y ejecutar los workflows de adquisición. No compartir el token en el chat ni en el repositorio.

## Derivación de objetivos permitida desde fuentes CC0/PD

- Common Voice: reconocimiento por etiqueta de origen; variante regional solo con coincidencia exacta del tag; cloze, recuperación de orden de tokens y continuación se marcan `machine-derived`.
- Finance Spanish y literatura polaca: continuación/contexto de frases o párrafos, `machine-derived` y divididos por documento.
- World Factbook y Wikidata: relaciones/valores estructurados, sin convertir triples en frases inventadas.
- Ninguna transformación se etiqueta como revisión humana o gold. El motor debe conservar la procedencia CC0/PD en cada fila.

## Fuentes examinadas y excluidas

### HPLT v2.0 — no incorporar por ahora

- Página oficial: https://hplt-project.org/datasets/v2.0
- HPLT indica que la licencia CC0 cubre el empaquetado del corpus, pero también declara expresamente que el proyecto no posee los textos de origen y que el usuario debe asegurarse de cumplir la legislación aplicable.
- El contenido se extrae de grandes colecciones web (Internet Archive/Common Crawl); la etiqueta CC0 del empaquetado no demuestra que cada texto subyacente sea de dominio público o CC0.
- Decisión conservadora: no descargar ni entrenar con HPLT hasta disponer de una lista por documento/fuente que demuestre derechos PD/CC0 del texto original. No confundir CC0 del contenedor con derechos del contenido.

### Wikipedia/Wikimedia

- No se incorpora texto de artículos ni dumps de Wikipedia: su licencia habitual CC BY-SA no cumple la regla estricta PD/CC0.
- Wikidata estructurado sí se admite bajo su política CC0.

## Artefactos y estado operativo al 2026-12-06

- ONU: adquisición/importación completa, 60.000 pares fuente-anotados, artefacto publicado.
- UD: un artefacto anterior fue invalidado por el cambio de política; la repetición PD/CC0 estricta estaba en curso.
- Wikidata: adquisición en curso, sin artefacto verificado todavía.
- Common Voice LID: fuente CC0 verificada documentalmente, pero descarga pendiente de secreto `MDC_API_KEY`.
- El preentrenamiento conjunto de nueve objetivos no se considera válido hasta consumir artefactos de origen admitidos por esta política y pasar la auditoría estricta de derechos.

## Próximos pasos

1. Completar UD con el filtro PD/CC0 y auditar que ningún registro admita otra licencia.
2. Completar Wikidata CC0 y validar conteos, idiomas, hashes y splits.
3. Ejecutar Common Voice cuando el secreto `MDC_API_KEY` esté disponible; conservar exactamente los tags que existan, sin fabricar variantes.
4. Buscar fuentes específicas CC0/PD para comprensión, contexto y variantes regionales; excluir conjuntos si solo el código/etiqueta es CC0 pero el texto no lo es.
5. Entrenar los nueve objetivos en un único modelo compartido con los datos admisibles y marcar claramente cualquier objetivo que siga siendo `machine-derived`.
6. Mantener evaluación independiente y cobertura por tag/tarea; no declarar competencia por el mero hecho de completar una ejecución.
