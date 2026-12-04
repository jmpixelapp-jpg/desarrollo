# Informe de análisis del corpus humano — 29 idiomas

> **HISTÓRICO / CUARENTENA — NO REUTILIZAR:** este informe fue generado al analizar textos de terceros que ahora están en cuarentena por `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03`. Las cifras, fragmentos, señales y hashes aquí descritos no son métricas vigentes, datos de prueba, evaluación, gold, entrenamiento ni recursos del producto. No volver a ejecutar el análisis ni reutilizar sus resultados. El manifiesto actual marca los 29 archivos como `quarantined-historical-not-for-use`.


**Proyecto:** COMPRENSIÓN-30 / Área 3  
**Fecha de registro:** 2026-12-03 (ejecución CI registrada en UTC el 2026-12-04)  
**Modo:** análisis del documento completo, sin truncamiento  
**Motor:** `understandMultilingualDocument`  
**Commit evaluado:** `a542b3cf9a53407f480d6859f7f869edacf458b4`  
**CI Área 3:** [47263353060](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47263353060) — SUCCESS, 2.580/2.580 pruebas, 0 fallos.

## Cobertura y resumen

- **29/30 idiomas** con muestra humana fuente incorporada; falta `id`.
- **29/29 documentos** analizados completamente, sin errores de análisis.
- **0 documentos gold**; no hay anotación humana doble independiente ni adjudicación.

| Señal del motor | Total |
|---|---:|
| Unidades UTF-16 | 2.708.256 |
| Unidades de oración | 64.366 |
| Hipótesis de límites de cláusula | 95.731 |
| Candidatos de conectores | 49.517 |
| Candidatos de negación | 10.895 |
| Candidatos de modalidad | 2.098 |
| Candidatos de formas verbales | 26.635 |
| Candidatos de diálogo citado | 2.075 |
| Candidatos de referencia pronominal | 82.559 |
| Señales narrativas | 48.351 |
| Candidatos de acontecimientos narrativos | 2.735 |
| Candidatos de relaciones temporales | 98 |
| Fragmentos causales candidatos | 2.348 |
| Hallazgos de integridad Unicode | 320 |

Estos valores son **conteos de señales y candidatos**, no aciertos ni métricas de comprensión. No deben interpretarse como precisión, recall, F1, cobertura semántica o ranking de idiomas. El tamaño, género, época, ortografía y formato de cada obra son distintos.

## Incorporaciones recientes

| Idioma | Obra | Fuente | Tamaño | Oraciones | Pronombres candidatos | Señales narrativas | Eventos candidatos |
|---|---|---|---:|---:|---:|---:|---:|
| ro-RO | Barbu Lăutariul — Vasile Alecsandri (1854) | [RoDraCor / TEI CC0](https://github.com/dracor-org/rodracor/blob/main/tei/alecsandri-barbu-lautariul.xml) | 2.193 | 47 | 42 | 12 | 0 |
| da-DK | Et Særsyn i det nittende Aarhundrede — N.F.S. Grundtvig (1804) | [Grundtvig's Works / CC0](https://huggingface.co/datasets/chcaa/grundtvigs-works) | 1.797 | 21 | 60 | 12 | 0 |

### Observaciones sobre estas dos muestras

- **Rumano:** se convirtió el cuerpo TEI a Markdown y se conservaron acotaciones y etiquetas de hablante como estructura textual. El detector actual de diálogo citado no interpreta automáticamente etiquetas TEI convertidas en rótulos; los cero candidatos de evento no demuestran ausencia de acontecimientos. Comparación manual con el TEI pendiente.
- **Danés:** ensayo breve completo fechado el 5 de diciembre de 1804, con ortografía histórica conservada. La fuente y el archivo exacto están fijados a un commit upstream inmutable; la comparación con edición impresa sigue pendiente.
- Ambas fuentes declaran CC0 para el archivo digital incorporado; la revisión de derechos local y de edición permanece pendiente antes de cualquier uso externo.

## Integridad Unicode

Los 320 avisos se limitan a controles de unión que pueden ser necesarios ortográficamente:

- Bengalí (`bn`): 84 — 66 U+200C ZERO WIDTH NON-JOINER y 18 U+200D ZERO WIDTH JOINER.
- Persa (`fa`): 236 — U+200C ZERO WIDTH NON-JOINER.
- En el lote: 0 sustitutos UTF-16 sin pareja, 0 controles prohibidos, 0 controles bidireccionales y 0 caracteres de reemplazo U+FFFD.

No se eliminaron ni normalizaron. Deben revisarse con hablantes competentes; no son corrupción confirmada.

## El idioma pendiente: indonesio

Se registraron candidatos, pero no se incorporaron porque no superan aún todos los filtros:

- **LibriVox Indonesia 1.0:** el conjunto declara Public Domain/CC0 y contiene transcripciones indonesias de audiolibros; el visor está deshabilitado y hace falta recuperar el archivo, separar una obra completa y comprobar derechos de la traducción concreta.
- **Gelanggan Pemoeda (1946):** la ficha de Leiden Libraries declara CC0, pero solo se exponen imágenes de páginas, no una transcripción de texto verificable.
- **Azab dan Sengsara:** la obra subyacente se declara de dominio público en Indonesia, pero la transcripción de Wikisource está bajo CC BY-SA; se excluye de esta admisión estricta PD/CC0.
- **Tjerita Njai Dasima:** registro con variedad histórica de bajo malayo y transcripción CC BY-SA; no se cuenta como muestra de indonesio moderno.

No se sustituye el texto faltante por traducción moderna, OCR sin cotejo o material con licencia dudosa.

## Lo que no se ha demostrado

- No existen anotaciones gold adjudicadas: `annotatedPropositions=0`, `annotatedEntities=0`, `annotatedEventParticipants=0`, `annotatedOperatorPairs=0`.
- No se han medido precisión, recall, F1, acuerdo interanotador ni exactitud de resolución de correferencia.
- Los candidatos pronominales, eventos, relaciones temporales y fragmentos causales no son relaciones confirmadas.
- Una obra por idioma no valida variantes regionales ni generalización entre autores, épocas o géneros.
- El corpus contiene 29 idiomas, pero el objetivo de proyecto incluye 97 variantes regionales; no debe declararse cobertura de las 97 variantes.

## Estado de integración

- Área 3: [47263353060](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47263353060), SUCCESS, 2.580/2.580.
- Las ejecuciones de integración 2→3 y 1→2→3 para este commit se cancelaron antes de completar las suites por pushes concurrentes. No se declaran aprobadas.
- Una ejecución anterior completó 23/23 pruebas contractuales de integración, pero el workflow global quedó cancelado y la suite independiente de Área 1 registró 7 fallos de 2.175. No equivale a aprobación integral.

## Conclusión

El motor procesó los 29 documentos completos y generó candidatos trazables. **No se ha validado todavía que esos candidatos sean correctos ni que el sistema comprenda el contenido.** El siguiente trabajo es cerrar la adquisición indonesia, revisar las fuentes con hablantes competentes y producir anotaciones dobles independientes con adjudicación.
