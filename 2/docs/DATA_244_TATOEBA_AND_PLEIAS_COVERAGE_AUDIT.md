# DATA-244 — auditoría de cobertura de Tatoeba CC0 y PleIAs Common Corpus

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Estado:** artefactos adquiridos e inspeccionados; cobertura parcial confirmada; corrección de manifiesto y workflow añadida; CI pendiente.

## Tatoeba CC0 — ejecución 47981201883

Artefacto inspeccionado: `data30-tatoeba-cc0-original-sentences-47981201883` (17,241,180 bytes comprimidos; 387,405,042 bytes descomprimidos).

Manifiesto de la fuente:
- Exportación oficial `sentences_CC0.tar.bz2`, licencia CC0-1.0.
- 562.315 filas fuente; 86.963 oraciones originales aceptadas; 12 filas rechazadas; cero duplicados aceptados.
- 20 de los 30 idiomas base representados (66,67 % de presencia de idioma base).
- Ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`.
- 475.352 filas con códigos ISO 639-3 no mapeados al alcance DATA-30, mayormente `kab` y `ber`; no se deben reasignar a otro idioma objetivo.
- No se usaron traducciones, audio ni metadatos de colaboradores.
- No se infirieron variantes regionales.
- Ejemplos derivados: language-recognition tiene etiquetas de fuente; syntax, comprehension, generation y context son supervisión débil/machine-derived, no anotaciones expertas.

Distribución por idioma base aceptado:
`en 41516, ru 23135, fr 14202, bn 7151, sv 208, uk 393, pl 57, hi 57, nl 50, de 46, da 34, he 27, es 37, pt 17, it 19, no 5, cs 4, ar 2, ja 2, zh 1`.

El artefacto no cubre por sí solo DATA-30. En particular, una etiqueta base `en` no acredita `en-US`, `en-GB` ni ninguna de las 97 variantes.

## PleIAs Common Corpus — ejecución 47981206782

Artefacto inspeccionado: `data30-pleias-pd-cc0-task-examples-47981206782`.

- Dataset revision fijada y verificada antes y después: `307910e4c5d040d6f318e6edf2a2b97849155771`.
- Un único shard inspeccionado: `common_corpus_8/subset_72_10.parquet`.
- 46.374 filas escaneadas; 18 documentos aceptados con derechos por documento verificables; todos Public Domain.
- Cobertura observada: solo alemán (`de`), 18 documentos.
- 270 ejemplos train, 15 dev y 6 test; no hay ejemplos de variante regional.
- No se admite extrapolar este shard al dataset completo. Las tareas derivadas son supervisión débil, no etiquetas gold.

## Corrección implementada

El importador Tatoeba ahora registra explícitamente:
- `coverageStatus` COMPLETE o PARTIAL para idiomas base;
- número requerido (30), cubierto, ausente y porcentaje de presencia;
- contrato de 97 variantes, declarando explícitamente que no se infieren;
- filas/códigos no mapeados y número de códigos no mapeados.

El workflow verifica el contrato 30/97 y publica esta cobertura en los logs. La adquisición parcial puede seguir siendo útil como fuente de entrenamiento, pero no puede confundirse con cobertura completa.

## Próximos pasos

1. Verificar CI del nuevo importador y el workflow de adquisición.
2. Incorporar Tatoeba y PleIAs al intake mixto solo después de validar manifiestos, checksums, splits y derechos.
3. Priorizar fuentes con contenido real para los diez idiomas ausentes de Tatoeba.
4. Inspeccionar los artefactos de Naciones Unidas, Wikidata y Wikidata Lexemes; medir cobertura y calidad por idioma.
5. Mantener una matriz por idioma y variante; nunca inferir variantes regionales de una etiqueta base.
6. Entrenar y evaluar únicamente después de auditar los datasets y conservar test held-out.

## Evidencia

- [Tatoeba Actions run 47981201883](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981201883)
- [PleIAs Actions run 47981206782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981206782)
- [Nueva validación Tatoeba con cobertura explícita](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981484340)
- [Validación de preentrenamiento conjunto](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47981484305)

No se afirma que DATA-30 esté completo ni que el nuevo preentrenamiento se haya ejecutado.


## Incidencia CI y corrección inmediata

La primera validación de los nuevos campos de cobertura falló por un error de sintaxis en el bloque Node inline del workflow: se insertó literalmente la secuencia `\\n` en lugar de un salto de línea. El importador sí produjo el manifiesto con la cobertura; el fallo ocurrió al ejecutar la validación del workflow, no durante la descarga ni la preparación.

Corrección aplicada en commit `0cdc6f97b57b7976c033bfe7c6e851e98e7229ef`: se sustituyó la secuencia literal por un salto de línea real. Se espera la nueva ejecución de CI para acreditar la corrección.


## Revalidación de fuentes — ejecución 2026-12-08

Se repitieron las adquisiciones y se descargaron los nuevos artefactos:
- Tatoeba [47982514100](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982514100): confirma los mismos 86.963 originales, 20/30 idiomas (66,67 %), 10 ausentes, 475.340 filas no mapeadas y 295.329 ejemplos train / 16.912 dev / 16.409 test. La supervisión de idioma es source-annotated; syntax, comprehension, generation y context son machine-derived. No hay traducciones ni etiquetas regionales inferidas.
- PleIAs [47982514198](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47982514198): revisión fijada, 18 documentos individuales de dominio público, solo alemán, 16/1/1 ejemplos de reconocimiento de idioma y ejemplos derivados para syntax/context/comprehension/generation. No cubre variantes regionales ni los demás idiomas.

Ambas adquisiciones terminaron correctamente. Su contenido continúa siendo parcial y sus objetivos derivados no se describen como anotaciones expertas.
