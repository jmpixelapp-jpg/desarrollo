# DATA-30 — estado de adquisición y bloqueos verificados (2026-12-06)

## Automatizaciones añadidas

- ONU: `2/scripts/acquire-un-parallel-corpus.mjs` + `.github/workflows/data30-acquire-un-corpus.yml`. Descarga el subcorpus plenamente alineado de seis idiomas y conserva el set oficial test/dev por separado, hashes y atribución.
- Universal Dependencies 2.19: `2/scripts/acquire-ud-2.19.mjs` + `.github/workflows/data30-acquire-ud.yml`. Descarga el release desde el handle LINDAT, recorre directorios UD, lee README/LICENSE por treebank, cuenta anotaciones CoNLL-U por split y clasifica licencias. Solo PD/CC0 es auto-admisible; CC BY/SA queda pendiente de revisión; NC/ND se excluye.
- Wikidata: `2/scripts/acquire-wikidata-cc0.mjs` + `.github/workflows/data30-acquire-wikidata.yml`. Recupera relaciones estructuradas y lemas CC0 en 30 códigos base, conservando URIs, idioma, conteos y hashes.

## Commits de implementación
- ONU: `f6bb6330eddcb79a56821bfd6feb8abcf4fb4b60`, `38088e75b22a11530d2d8984dc61f8cb09f98fd7`, `066fca10bb7a8a950fa635ca090d8d77c5010d14`.
- UD 2.19: `9b6d9c829ba2e862a2b8e928a3c01f8a3a6e5dfb`, `04a27500163bf0fe8511f6ea0a0e72f444ed7dcd`, `7f6c849805a9225d60ef6439761bede2ad0fa841`, corrección de descubrimiento/metadata `922410b8d83d266bfa1ba2d8f5063f8186f49dc2`.
- Wikidata CC0: `7e0b705eb651a32d7d7112cc06ebfead2fbd308b`, `7eed6f93516984244ecbec5e615169aa396fd790`, `31f862e1e79eecb13d2c51f71ecb91ea62d1f11e`.

## Verificación al cierre de esta sesión

Los tres scripts y workflows existen en la rama y sus archivos fueron recuperados nuevamente desde GitHub. No aparece un run de Actions asociado a los commits de adquisición. En este entorno no hay una acción GitHub disponible para ejecutar `workflow_dispatch`, ni un runner/terminal con salida HTTPS que permita bajar los corpus directamente. Por ello no se afirma que los archivos de datos ya estén descargados ni que se hayan producido inventarios.

El run previo de siete proxies (`47638027343`) seguía `in_progress` en su job principal; el paso de preparación/entrenamiento no había terminado y no había artefactos publicados. El run de nueve tareas (`47638939755`) no tenía jobs activos al consultarlo. No se ha generado un checkpoint verificado de nueve tareas.

## Uso real permitido de cada fuente

- ONU: traducción manual y alineación de oraciones en ar, zh, en, fr, ru, es. Su test/dev oficial contiene 4.000 oraciones por conjunto y debe permanecer evaluación. No supervisa las otras ocho tareas ni los 97 tags.
- UD 2.19: 402 treebanks y 226 códigos lingüísticos. CoNLL-U proporciona anotaciones UPOS, FEATS, lemma y dependencias cuando están presentes. La licencia debe decidirse por treebank; el archivo global no es una licencia uniforme. Un código UD no demuestra variante regional exacta.
- Wikidata: CC0 para datos estructurados y Lexeme. Las relaciones son triples tipados; no deben convertirse en texto contextual sintético ni contarse como QA/contexto.

## Próximas acciones bloqueantes

1. Ejecutar los tres workflows desde GitHub Actions o un runner autorizado y guardar los artefactos privados.
2. Validar los manifests, hashes, tamaños y estructura extraída. Resolver fallos de descarga antes de importar.
3. Importar CoNLL-U PD/CC0 como `source-annotated` para morfología y sintaxis, conservando splits y IDs; no marcar `human-reviewed` sin revisión independiente.
4. Construir pares ONU solo desde alineaciones oficiales y mantener el test/dev intacto.
5. Usar Wikidata como supervisión estructurada de relaciones/lexemas, no como sustituto de semántica contextual.
6. Conseguir corpus anotados adicionales para reconocimiento, comprensión, contexto, generación y variante regional, por cada uno de los 97 tags donde corresponda.
7. Ampliar el auditor para separar `source-annotated`, `human-reviewed` y `machine-derived`; actualmente exige `reviewStatus: verified`, lo cual no representa adecuadamente la procedencia original.
8. Ampliar el motor experimental: su objetivo actual sigue siendo predicción genérica de tokens y no implementa nueve heads/objetivos especializados.

## Criterio de finalización
No lanzar el entrenamiento conjunto estricto hasta que existan datos específicos y trazables para las nueve tareas, revisión/estado de supervisión honesto, cobertura exacta exigida por tarea y splits train/validation/test sin fuga. La descarga de estas tres fuentes es un avance real de adquisición, pero no satisface por sí sola esa puerta.
