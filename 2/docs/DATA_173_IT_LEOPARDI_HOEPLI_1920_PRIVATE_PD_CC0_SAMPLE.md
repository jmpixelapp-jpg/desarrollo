# DATA-173 — registro de muestra italiana humana PD/CC0 para pruebas privadas

**Fecha de revisión:** 4 de diciembre de 2026  
**Idioma base:** `it`  
**Estado:** adquisición privada confirmada por CI; auditoría técnica aprobada; sin admisión a DATA-30  
**Uso:** pruebas técnicas privadas exclusivamente

## Identificación

- Obra: *I Canti*.
- Autor: Giacomo Leopardi (1798–1837).
- Publicación original declarada: 1835.
- Edición fuente: cuarta edición Hoepli, Milán, 1920, editada por Michele Scherillo.
- Contribución editorial: introducción biográfica de Michele Scherillo (1860–1930).
- Fuente digital: Project Gutenberg eBook 55236, transcripción fijada al commit `9b46e42725b2a7409d057eed93498682a3801099` del repositorio `tideswellgroup/multilingual-classics-markdown`.
- ID: `it-i-canti-leopardi-1920-pd-cc0`.

## Derechos por capa y jurisdicción

**Obra:** Treccani registra a Giacomo Leopardi como fallecido en 1837. El plazo patrimonial brasileño de 70 años desde el 1 de enero siguiente termina en 1907.

**Edición y capa editorial:** el manifiesto upstream identifica la cuarta edición Hoepli de Milán de 1920 y a Michele Scherillo como editor. El Edinburgh Journal of Gadda Studies describe la edición Hoepli de 1920; el boletín de adquisiciones de la Biblioteca de la Università Suor Orsola Benincasa también registra el volumen de 1920. Treccani registra que Scherillo murió en 1930; su plazo brasileño de 70 años terminó en 2000.

**Transcripción:** la colección externa aplica CC0 1.0 a la curation, frontmatter, notas y rendition Markdown que aporta y advierte que no puede dedicar derechos que no posee. La obra y edición se han revisado de modo independiente para esta prueba privada. Esta es una revisión documental de proyecto, no un dictamen legal.

## Calidad conocida

La nota upstream documenta una corrección OCR puntual (`Taltre` restaurado a `l'altre`) y la retirada del índice del front matter como duplicación de navegación. El resto del texto no se declara libre de errores OCR ni cotejado integralmente con escaneos. La introducción biográfica de Scherillo pertenece a la edición; no debe confundirse con la voz autoral de los poemas. No es gold, benchmark semántico ni revisión nativa.

## Reglas de contabilización y uso

| Dimensión | Resultado |
|---|---|
| Idioma base | `it` |
| Locale origen | `it` |
| Edición | Hoepli, cuarta edición, 1920 |
| Familia | `literary-corpus` |
| Adquisición | solo staging privado |
| Uso en DATA-30 / entrenamiento / producto / runtime | prohibido |
| Gold / calidad semántica nativa | no acreditado |
| Redistribución | no autorizada por este registro |

## Trazabilidad

- Manifiesto y transcripción: `tideswellgroup/multilingual-classics-markdown`, commit `9b46e42725b2a7409d057eed93498682a3801099`.
- Catálogo local: `2/data/human-test-corpus/verified-github-source-catalog.json`.
- Adaptador: `2/scripts/acquire-human-pd-cc0-github-test-corpus.mjs`.
- Prueba: `2/tests/acquire-human-pd-cc0-github-test-corpus.test.mjs`.
- Workflow: `.github/workflows/area2-data163-human-pd-cc0.yml`.
- Derechos de la obra: https://www.treccani.it/enciclopedia/giacomo-leopardi/.
- Derechos de la contribución editorial: https://www.treccani.it/enciclopedia/michele-scherillo_%28Enciclopedia-Dantesca%29/.
- Bibliografía de la edición: https://www.gadda.ed.ac.uk/Pages/journal/monographs/cecche/Ceccherleop3.php.
- Catálogo bibliotecario de la edición 1920: https://www.unisob.na.it/universita/biblioteca/materiali/2022_3_bollettino.pdf.
- Obra original en Project Gutenberg: https://www.gutenberg.org/ebooks/55236.
- Dedicación de la versión Markdown: https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md.

## Estado de validación

A la creación de esta ficha, la adquisición automatizada y el análisis DATA-30 del italiano aún están pendientes. Tras el workflow se añadirá su resultado real, con bytes, puntos de código, advertencias y limpieza del workspace. El estado del registro no se elevará a adquirido hasta que CI confirme el recorrido completo.

## Resultado de adquisición DATA-174 (4 de diciembre de 2026)

Workflow DATA-163 **success**: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47444954850. La muestra italiana se adquirió en staging privado con 147.852 bytes y 146.677 puntos de código; un documento completo, cero parciales, `auditStatus=passed`, SHA-256 verificado y evidencia CC0 coincidente. El informe señala 27 advertencias, incluida una señal `language-fit-mixed`, que debe revisarse antes de cualquier uso lingüístico posterior. La limpieza de su workspace privado terminó `success`.

Esta adquisición no certifica calidad nativa ni gold, no añade el texto al corpus DATA-30, y no acredita variantes regionales.
