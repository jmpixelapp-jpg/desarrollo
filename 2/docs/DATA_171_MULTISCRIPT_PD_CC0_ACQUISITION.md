# DATA-171 — adaptación multiescritura y dos fuentes humanas adicionales de prueba

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Estado:** los dos registros se añaden al allowlist para pruebas privadas; adquisición real y auditoría de los nuevos IDs pendientes de workflow. No se contabilizan como muestras adquiridas.

## Corrección del bloqueo multilingüe

El adaptador anterior exigía `Script=Latin` para cualquier texto. Esto impedía procesar muestras originales de idiomas que usan otras escrituras. La nueva comprobación declara una escritura esperada por cada idioma base:

| Escritura | Idiomas base |
|---|---|
| Latina | en, es, fr, de, pt, it, nl, tr, pl, sv, id, vi, ro, cs, da, no |
| Han | zh |
| Han, hiragana o katakana | ja |
| Cirílica | ru, uk |
| Árabe | ar, ur, fa |
| Hangul | ko |
| Devanagari | hi |
| Bengalí | bn |
| Griega | el |
| Hebrea | he |
| Tailandesa | th |
| Tamil | ta |

Esta condición confirma presencia de caracteres de la escritura declarada; no identifica automáticamente idioma, no revisa dialecto y no prueba calidad nativa. El observador y la revisión competente siguen siendo necesarios.

La comprobación de procedencia coteja ahora `source_note` y `year_note` del manifiesto, para no perder evidencia bibliográfica situada en cualquiera de esos dos campos.

## Registros nuevos de prueba privada

Ambos se fijan al commit upstream `9b46e42725b2a7409d057eed93498682a3801099`. La licencia de contenido de la colección dedica a CC0 1.0 su propia selección, metadatos, notas y rendición Markdown; la obra y la edición se evalúan por separado.

### Bengalí — `bn-kapalkundala-1870-pd-cc0`

- Obra: `কপালকুণ্ডলা`, de Bankim Chandra Chattopadhyay; primera publicación 1866.
- Edición: segunda edición bengalí, Kolkata, 1870; el manifiesto lo declara y la ficha del facsímil lo identifica como segunda edición digitalizada de la British Library.
- Autor fallecido en 1894; según art. 41 de la Lei brasileña 9.610/1998, plazo patrimonial hasta el 31-12-1964.
- Edición/facsímil: [Wikimedia Commons — copia digitalizada de British Library](https://commons.wikimedia.org/wiki/File:কপালকুণ্ডলা_(দ্বিতীয়_সংস্করণ).pdf).
- Autoría/fechas: [Museums of India](https://museumsofindia.gov.in/repository/record/vmh_kol-R2824-17621) y [West Bengal Tourism](https://www.wbtourism.gov.in/legends-view-byId/63e0a8e750952a1a1b0e95ed/tsp.html).
- Cuenta como idioma base `bn` solamente; sin variante regional inferida.
- Calidad: edición antigua identificada, pero no hay revisión nativa ni corrección independiente acreditada en esta tanda.

### Polaco — `pl-pan-tadeusz-1834-pd-cc0`

- Obra: `Pan Tadeusz`, de Adam Mickiewicz.
- Edición: primera edición, París, 1834. El recurso incluido contiene los dos primeros libros completos de doce; no es la obra íntegra.
- Autor fallecido en 1855; según art. 41 de la Lei brasileña 9.610/1998, plazo patrimonial hasta el 31-12-1925.
- Edición y autoría: [Biblioteca de Kórnik / Academia Polaca de Ciencias](https://platforma.bk.pan.pl/en/search_results/210670).
- Registro del primer volumen: [Biblioteca de la Universidad de Łódź](https://www.bcul.lib.uni.lodz.pl/dlibra/publication/83802).
- Cuenta como idioma base `pl` solamente; sin variante regional inferida.
- Calidad: la fuente identifica la primera edición y conserva la ortografía histórica; excerpto explícito, no obra completa y sin revisión nativa independiente.

## Licencia y límites

- [Lei 9.610/1998, art. 41 — Planalto](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm): 70 años desde el 1 de enero siguiente al fallecimiento.
- [Licencia de contenido upstream, commit fijado](https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md): la dedicación CC0 se limita a los aportes de esa colección, incluida su rendición Markdown.
- Revisión de trabajo para pruebas privadas BR; no es dictamen legal ni cubre traducciones, contribuciones o variantes no identificadas.

## Pruebas y estado real

- Se agregan fixtures sintéticos originales en bengalí y polaco, prueba de escritura positiva por muestra, y negativos de escritura cruzada/código desconocido.
- El test de adquisición recorre automáticamente todos los sampleId catalogados; no se copian pasajes externos a fixtures.
- DATA-170 en `main` tenía cuatro adquisiciones ejecutadas (`ta`, `es`, `en`, `fr`). DATA-171 amplía el allowlist a seis, pero **bn y pl no cuentan como adquiridos** hasta una ejecución privada independiente.
- Los textos externos se guardan solo en workspaces efímeros privados; no entran en DATA-30, producto, entrenamiento, runtime, gold ni distribución. No cambian `G-DATA-30`, `G-EXTRACT-30` ni `COMPRENSIÓN-30`.

## Próximos pasos

1. **P1:** ejecutar typecheck/build y suite completa de Área 2 en CI; revisar todas las pruebas añadidas.
2. **P1:** ejecutar las adquisiciones `bn` y `pl` por separado en workspaces efímeros y verificar SHA-256, manifiesto y auditoría.
3. **P1:** revisar `languageFit`, advertencias y escrituras ajenas; no eliminar caracteres automáticamente ni llamar gold a una muestra no revisada.
4. **P2:** incorporar más idiomas solo con revisión por obra/edición/transcripción/jurisdicción.
5. **P2:** calificar fuentes dialogales aparte; estas dos muestras son literarias.

**CI de la rama:** pendiente de ejecución. No se atribuye un resultado verde a cambios todavía no probados.
