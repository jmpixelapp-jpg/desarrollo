# DATA-255 — entrenamiento morfológico y sintáctico con Universal Dependencies

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`
Fuente: Universal Dependencies 2.19, handle oficial LINDAT 11234/1-6316.

## Objetivo

Aprovechar anotaciones reales de CoNLL-U para que el motor tenga supervisión fuente-anotada en morfología y sintaxis, en lugar de usar únicamente proxies débiles derivados de frases sin etiquetas lingüísticas.

## Adquisición y filtro de derechos

El importador descarga la versión UD 2.19 desde el handle oficial, inventaría cada treebank, lee README/LICENSE individuales y solo importa treebanks clasificados explícitamente como dominio público o CC0. Los treebanks CC BY, CC BY-SA, personalizados, desconocidos o ambiguos no se importan automáticamente.

Se preservan los splits oficiales train/dev/test. Los tags de idioma se mapean únicamente a los 30 idiomas base; no se infieren variantes regionales.

## Supervisión

- Morfología: FORM, LEMMA, UPOS, XPOS y FEATS.
- Sintaxis: ID, FORM, HEAD, DEPREL y DEPS.
- Cada ejemplo conserva source ID, archivo, hash del archivo, hash de la oración, licencia y split.
- El estado es `source-annotated`; no se presenta como revisión humana independiente del proyecto.

## Entrenamiento añadido

El workflow `.github/workflows/data30-acquire-ud.yml` ahora:
1. ejecuta pruebas del proyecto;
2. descarga UD 2.19 y filtra derechos por treebank;
3. audita anotaciones, tags y aislamiento de documentos entre splits;
4. entrena en paralelo los objetivos morphology y syntax en un checkpoint de subset;
5. evalúa con dev/test retenidos y publica checkpoint y resultados compactos.

Para mantener el piloto rápido en CPU, la muestra se limita a 500 ejemplos de train, 100 de dev y 100 de test por tarea. La selección se hace de forma determinista y separada por split. No se descartan los archivos originales de origen en el runner antes de la auditoría.

## Estado

El workflow se acaba de ampliar para ejecutar entrenamiento y evaluación. Los contadores reales por idioma, treebank y split, el checkpoint y las métricas quedan pendientes de la ejecución CI. Si no existen filas elegibles PD/CC0 en alguno de los tres splits, el workflow registra `NOT_COMPLETED` y no simula entrenamiento.

## Límites

- UD no cubre necesariamente los 30 idiomas ni los 97 tags regionales.
- Las anotaciones son fuente-anotadas y dependen de cada treebank.
- Este flujo supervisa morfología y sintaxis, no semántica, traducción ni razonamiento.
- El checkpoint experimental no acredita competencia lingüística.

## Resultado real del primer inventario — run #47795585983

La descarga e inventario de UD 2.19 finalizaron correctamente:
- 402 treebanks inspeccionados.
- 398 excluidos por licencia no PD/CC0 o restrictiva.
- 3 requieren revisión adicional de derechos.
- 1 fue marcado automáticamente admisible PD/CC0: `UD_Old_Turkish-Clausal`.
- Ese único treebank no declara etiqueta de idioma que pueda mapearse a los 30 idiomas DATA-30 y no contiene splits importables; por tanto, morphology/syntax disponibles y seleccionados fueron 0 en train/dev/test.
- El paso de entrenamiento emitió `NOT_COMPLETED_MISSING_TRAIN_OR_DEV_OR_TEST_SOURCE_ROWS`; no se creó checkpoint UD ni se atribuyen métricas.

Este resultado es una auditoría útil de cobertura/licencias, pero no un entrenamiento morfológico/sintáctico exitoso. Se conserva el filtro estricto; no se relajan licencias ni se etiqueta Old Turkish como turco moderno.
