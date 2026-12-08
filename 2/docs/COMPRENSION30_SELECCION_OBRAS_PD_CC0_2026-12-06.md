# COMPRENSIÓN-30 — selección de obras narrativas PD/CC0
Fecha de auditoría: 2026-12-06

## 1. Alcance y regla de admisión

Esta selección parte del manifiesto completo de `tideswellgroup/multilingual-classics-markdown` (144 registros, 66 locales). Se revisaron el README, `manifest.json`, `FRONTMATTER.md`, `CORPUS.md`, `QUALITY.md`, `LICENSE-CONTENT.md` y las fichas/textos individuales de la selección.

**No se interpreta la etiqueta “Public domain in the United States” como prueba de dominio público en Brasil.** Para obras con autor identificado se aplica como filtro inicial la regla brasileña del art. 41 de la Ley 9.610/1998: 70 años desde el 1 de enero siguiente al fallecimiento; coautoría indivisible se revisa por el último coautor (art. 42). Para obras anónimas se aplica el art. 43: 70 años desde el 1 de enero siguiente a la primera publicación, salvo que el autor se dé a conocer dentro del plazo. La comprobación final debe cubrir también traducciones, edición/transcripción, anotaciones y cualquier capa editorial.

Fuentes legales:
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- https://www.gov.br/cultura/pt-br/assuntos/direitos-autorais/perguntas-frequentes/perguntas-frequentes

El repositorio declara CC0 1.0 para su selección, arreglo, metadatos y versión Markdown, pero reconoce expresamente que CC0 no elimina derechos de terceros que no controla. Por tanto, se excluyen capas declaradas CC BY/CC BY-SA y cualquier registro cuya transmisión o edición no esté despejada. La licencia MIT de las herramientas no es una licencia del texto literario subyacente.

## 2. Fuente y pin reproducible

- Repositorio: https://github.com/tideswellgroup/multilingual-classics-markdown
- Commit de `main` examinado: `9b46e42725b2a7409d057eed93498682a3801099` (2026-10-06).
- Manifiesto: https://github.com/tideswellgroup/multilingual-classics-markdown/blob/9b46e42725b2a7409d057eed93498682a3801099/manifest.json
- El manifiesto contiene 144 entradas y 66 locales. El propio README advierte que la mayoría de los textos no han sido revisados por una persona competente en su idioma y que IA ayudó a localizar, convertir y reparar textos. La validación mecánica no equivale a lectura humana ni a gold.
- Identificadores SHA de blob de GitHub de cada fichero seleccionable, registrados abajo. Son IDs de blob Git; **no** se presentan como SHA-256 del contenido.

## 3. Selección prioritaria — lote de lectura y anotación humana

Se seleccionan ocho obras (aprox. 407.889 palabras en total) para construir el primer paquete narrativo multilingüe. La selección prioriza texto narrativo sustancial, personajes identificables, diálogo, secuencia de acontecimientos, referencias anafóricas y dependencias causales/temporales. Las obras se mantienen en su idioma original; no se incorporan traducciones.

| Prioridad | Obra / idioma | Palabras del manifiesto | Base de derechos y edición | Blob Git |
|---|---|---:|---|---|
| P0 | *A Escrava Isaura* — pt-BR | 51.540 | Bernardo Guimarães (fallecido 1884); edición fuente identificada como Río de Janeiro, 1875. Obra y edición histórica superan ampliamente el plazo brasileño. El repositorio declara CC0 para su Markdown. | `c07b276a4952d3e9ff7aae630dd752fb2d8062b5` |
| P0 | *Memórias Pósthumas de Braz Cubas* — pt-BR | 61.705 | Machado de Assis (fallecido 1908); portada del texto identifica Typographia Nacional, 1881. El fichero registra correcciones estructurales de encabezados, sin cambio textual. | `70039b0e754ea265459c557957eebd9ea9e76201` |
| P0 | *Vida de Lazarillo de Tormes* — es-ES | 20.096 | Autor desconocido; la ficha identifica edición de Burgos de 1554 y marca interpolaciones de Alcalá 1555. Bajo art. 43, el plazo calculado desde la primera publicación expiró hace siglos; mantener trazabilidad de ambas capas históricas. | `282b72a065ccd4b18ff0e23705d2034e60723e1a` |
| P0 | *Don Quijote de la Mancha, Primera parte* — es-ES | 182.377 | Cervantes (fallecido 1616); primera parte de 1605, autor y obra inequívocamente en PD Brasil. **Condición:** antes de admitir el fichero, registrar la edición/transcripción exacta que subyace al texto Gutenberg #2000; el frontmatter actual no la identifica con precisión. | `e99d54830ffec4b7739dc8c1725277683f299611` |
| P0 | *Der Sandmann* — de-DE | 12.496 | E. T. A. Hoffmann (fallecido 1822); obra publicada en 1816. Fuente Project Gutenberg; revisar y fijar la edición exacta en el manifiesto de adquisición. | `77a3bd6879a06d05fcb001f87c719345a86f9750` |
| P0 | *Die Verwandlung* — de-DE | 19.317 | Franz Kafka (fallecido 1924); el propio texto identifica la edición de Kurt Wolff Verlag, Leipzig, 1917. El plazo brasileño expiró en 1995. Conservar la ortografía de la edición y no añadir material de ediciones posteriores. | `a254ecacf866bdd9308150522d257625e3857012` |
| P0 | *Boule de Suif* (selección de tres relatos) — fr-FR | 18.703 | Guy de Maupassant (fallecido 1893); relatos publicados en 1880, 1884 y 1886 según la ficha. La selección y sus límites deben permanecer explícitos; verificar que el fichero solo contiene las tres narraciones declaradas. | `b978a55119052f80b41bd24a4019ae04c1b3459d` |
| P0 | *Le avventure di Pinocchio* — it | 41.655 | Carlo Collodi (fallecido 1890); edición fuente identificada como Bemporad ilustrada, 1902. Los marcadores de ilustración se omiten; no incorporar imágenes ni pies editoriales. | `e6f3f13c7ea08e3bc39996e864692935fd901fb1` |

### Decisión operativa por obra

- **Aprobación de selección para revisión y anotación:** A Escrava Isaura, Memórias Pósthumas, Lazarillo, Der Sandmann, Die Verwandlung, Boule de Suif y Pinocchio.
- **Selección condicionada:** Don Quijote. La obra está en PD Brasil, pero falta fijar en el expediente la edición/transcripción precisa de la fuente digital antes de copiar o preparar el fichero.
- Esta aprobación es una selección documental, no una certificación jurídica externa ni una autorización para descargar en lote, publicar o redistribuir. Antes de staging se debe conservar evidencia de CC0 de la versión exacta del repositorio y comprobar cualquier capa de terceros.

## 4. Reservas condicionadas

| Obra | Motivo para no incluir en P0 | Qué evidencia falta |
|---|---|---|
| *Iracema* (pt-BR) | Autor José de Alencar fallecido en 1877, pero el fichero sigue una edición de Lisboa de 1890 que conserva noticia biográfica; separar texto original y material biográfico/editorial. | Confirmar derechos y procedencia de la noticia biográfica, y decidir si se excluye esa capa. |
| *El Zarco* (es-MX) | Autor fallecido en 1893 y obra en PD Brasil, pero la transcripción Wikisource no tiene respaldo de escaneo ni edición base declarada. | Edición identificada y scan cotejable; resolver la procedencia de la transcripción. |
| *Пиковая дама* y *Смерть Ивана Ильича* (ru) | Obras de autores fallecidos hace más de 70 años, pero proceden de Wikisource y las fichas no individualizan la edición impresa ni despejan por separado la capa de transcripción comunitaria. | Edición fuente precisa y confirmación de que no se reutiliza una capa protegida de terceros. |
| *Los de abajo* (es-MX) | Aunque Mariano Azuela falleció en 1952 y el plazo general brasileño ya habría expirado, la ficha advierte que el texto usado es la edición revisada de 1920 y que el estatus difiere en México; es OCR de Internet Archive. | Revisión jurisdiccional y de la edición de 1920, OCR y derechos de transmisión. No incluir en el lote inicial. |
| *Tomóchic* (es-MX) | Marcado `text_quality: noisy`; 244 líneas requieren lectura humana y limpieza; la edición fuente 1911 es re-OCR. | Revisión completa por lector competente y cotejo de edición. |
| *Babička* (cs), *Constitution of the Cherokee Nation* (chr), *Yoruba Proverbs* (yo) | El manifiesto/QUALITY registra problemas de calidad, OCR o verificación lingüística. | No usar como gold ni como base P0 hasta cerrar las banderas de calidad con lectores competentes. |
| *Utendi wa Mwana Kupona* (sw) | La transcripción deriva de una edición crítica de 1971 con posible capa editorial de terceros. | Rehacer desde Werner 1917 y documentar esa procedencia. |
| *Old Tibetan Chronicle* (bo) | La transcripción del OTDO declara CC BY 4.0; incompatible con el filtro CC0/PD exclusivo. | Excluir, salvo una transcripción independiente de la capa CC BY que supere derechos y control. |

## 5. Descartes por inadecuación al objetivo

- Registros de 7, 20, 39, 66, 74, 81, 96, 102 o 104 palabras (entre otros) no son obras narrativas completas y no deben contarse como ejemplos de comprensión narrativa.
- Poemarios, vocabularios, gramáticas, constituciones, antologías de fragmentos y obras de referencia pueden ser auxiliares de idioma/segmentación, pero no sustituyen narraciones para las ocho habilidades.
- No admitir colecciones mixtas por el mero hecho de que el repositorio completo declare CC0. Revisar por obra y por capa.
- No admitir ningún registro marcado `text_quality: noisy` o `alpha` como gold sin completar primero su revisión humana. La ausencia de bandera de calidad tampoco equivale a verificación legal local.

## 6. Cobertura de las ocho habilidades

Las ocho obras P0 proporcionan materia prima para diseñar anotaciones sobre:

1. `character`: inventario de personajes, alias, roles y continuidad de identidad.
2. `memory`: recuperación de hechos previos y estado narrativo distante, con evidencia textual explícita.
3. `event`: segmentación de acontecimientos, participantes y cambios de estado.
4. `dialogue`: turnos, hablante, destinatario cuando esté explícito, discurso directo/indirecto.
5. `reference`: correferencia, menciones, pronombres, alias y referentes ambiguos.
6. `temporal`: orden, duración, simultaneidad, flashback y anclajes temporales.
7. `causal`: causa, consecuencia, motivación y relaciones no causales que no deben confundirse.
8. `coherence`: continuidad global, consistencia de hechos, contradicciones y enlaces entre segmentos.

**Advertencia:** el corpus contiene texto, no anotaciones gold para estas ocho tareas. Ninguna obra se declara gold por esta selección. Las etiquetas deberán producirse mediante protocolo humano original, al menos dos anotadores independientes, adjudicación, evidencia textual y registro de acuerdo por tarea/idioma. Los splits deberán separarse por `workId`, sin que capítulos del mismo libro aparezcan en train y holdout.

## 7. Procedimiento antes de cualquier ingestión o entrenamiento

1. Fijar este commit y los blobs listados; descargar únicamente obras aprobadas, nunca el repositorio completo.
2. Conservar copia del LICENSE-CONTENT.md y de la declaración CC0 1.0 de ese commit; registrar URL, fecha de consulta y hashes SHA-256 calculados sobre los bytes exactos.
3. Completar un expediente por obra: autor/fecha de fallecimiento o primera publicación anónima, coautores, edición, fuente digital, idioma/variante, capas editoriales, decisión Brasil, decisión de uso y aprobador.
4. Para Don Quijote, resolver primero la condición de edición indicada en la sección 3.
5. Hacer control lingüístico humano por idioma, cotejo de una muestra contra la edición y revisión de OCR/estructura; el uso de IA del corpus de origen se documenta como riesgo de calidad, no como garantía.
6. Crear anotaciones originales CC0 con cesión/dedicación verificable de cada anotador y consentimiento documentado.
7. Construir los ocho conjuntos, dos clases como mínimo por tarea, balance y partición por obra; bloquear holdout antes de entrenar.
8. Validar metadatos, permisos y checksums con el runner. Solo entonces ejecutar el entrenamiento de COMPRENSIÓN-30 y conservar el checkpoint privado fuera de Git.

## 8. Estado real

- Manifiesto completo revisado: sí.
- Selección P0 propuesta: 7 obras listas para expediente de admisión + 1 condicionada (Don Quijote).
- Reservas y exclusiones documentadas: sí.
- Descarga o incorporación de textos en el repositorio del proyecto: no.
- Anotaciones humanas gold disponibles: no.
- Entrenamiento de las ocho habilidades ejecutado: no.
- Próximo bloqueo: completar expedientes por obra, resolver la edición de Don Quijote, obtener revisión humana multilingüe y crear anotaciones CC0 originales.

La selección reduce el universo de búsqueda a un primer lote manejable sin rebajar el requisito de dominio público o CC0 verificable.


## 9. Manifiesto definitivo de selección

La allowlist operativa queda cerrada en el manifiesto JSON:

`2/docs/COMPRENSION30_MANIFIESTO_SELECCION_PD_CC0_V1_2026-12-06.json`

Contiene **siete obras seleccionadas** y únicamente esas siete autorizadas para la siguiente fase de expediente y preparación de intake: *A Escrava Isaura*, *Memorias Posthumas de Braz Cubas*, *Lazarillo de Tormes*, *Der Sandmann*, *Die Verwandlung*, la selección de tres relatos *Boule de Suif* y *Le avventure di Pinocchio*. Cada registro fija locale, fuente, URL exacta, commit del corpus, ruta, blob Git, conteo de palabras, fundamento preliminar de dominio público en Brasil y notas de edición.

**Don Quijote queda fuera de la allowlist v1** hasta que se resuelva la edición/transcripción exacta de Project Gutenberg #2000. Las reservas anteriores siguen excluidas.

No se permite descargar o incorporar ningún otro libro del manifiesto upstream. La selección v1 no convierte los textos en gold ni autoriza entrenamiento: primero deben archivarse evidencias, obtenerse bytes exactos y SHA-256, completar control lingüístico y crear anotaciones humanas originales para las ocho tareas.
