# COMPRENSIÓN-30 — Auditoría de fuentes de dominio público y CC0

**Fecha de corte:** 2026-12-06  
**Issue de seguimiento:** [#405 — paquete narrativo autorizado para las ocho habilidades](https://github.com/jmpixelapp-jpg/desarrollo/issues/405)  
**Rama de documentación:** `comprension30/pd-cc0-source-audit-20261206`

## 1. Regla de admisión obligatoria

Este documento aplica el filtro estricto solicitado para COMPRENSIÓN-30:

1. Se admite únicamente el texto original cuya protección patrimonial haya expirado en la jurisdicción aplicable, con evidencia de autoría, fecha de fallecimiento, coautoría y edición; o una obra/material cuya dedicación **CC0 1.0** sea verificable.
2. La licencia del contenedor, repositorio, artículo, software o metadatos no se presume aplicable al texto subyacente, a traducciones, ediciones, grabaciones, imágenes, anotaciones ni aportes de terceros.
3. No se equipara “gratis”, “open access”, “open data”, “uso académico”, CC BY, CC BY-SA, CC BY-NC, Apache, MIT ni una licencia de investigación con dominio público o CC0.
4. CC0 del conjunto de anotaciones no despeja automáticamente los derechos de la obra anotada. La admisión requiere verificar ambas capas y su procedencia.
5. No se incorpora ningún conjunto en bloque si la licencia o los derechos varían por documento. Se filtra obra por obra y archivo por archivo.
6. No se inventan etiquetas ni se convierte texto sin anotar en gold. Las anotaciones deben tener procedencia y evidencia verificables.
7. No se admite material sintético como gold humano. Los datos sintéticos, si alguna vez se autorizan, deben quedar separados y no contaminar entrenamiento/evaluación humana.
8. La consulta de recursos como referencia no constituye autorización de descarga, almacenamiento, procesamiento como corpus ni entrenamiento. La allowlist y las puertas de ingestión del repositorio siguen siendo obligatorias.

### Marco brasileño aplicado como referencia de jurisdicción

La Ley brasileña 9.610/1998, art. 41, fija el plazo patrimonial general en 70 años contados desde el 1 de enero del año siguiente al fallecimiento del autor. El art. 42 establece regla especial para coautoría indivisible: se cuenta desde la muerte del último coautor sobreviviente. Deben revisarse también los casos anónimos/pseudónimos, obras audiovisuales, traducciones, ediciones y normas de conflicto de leyes cuando corresponda.

Fuente oficial: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm  
Guía oficial complementaria: https://www.gov.br/museus/pt-br/centrais-de-conteudo/publicacoes/guias-e-manuais/direitos-autorais-orientacoes-gerais-para-a-aplicacao-pratica-em-museus

**Importante:** esta regla de plazo no sustituye un dictamen jurídico sobre cada obra, ni autoriza copiar una edición moderna protegida de una obra cuyo original sea de dominio público.

**Control jurisdiccional reforzado:** Project Gutenberg advierte expresamente que su determinación de dominio público se realiza bajo la ley de Estados Unidos y no garantiza el estado en otros países. Por tanto, una ficha PG o el hecho de que una obra esté en PG nunca será evidencia suficiente por sí sola para admitirla en el proyecto. Para obras usadas desde Brasil, verificar individualmente la Ley 9.610/98: regla general de 70 años contados desde el 1 de enero siguiente al fallecimiento (art. 41), último coautor sobreviviente en obras indivisibles (art. 42), y reglas separadas para obras anónimas/pseudónimas y audiovisuales/fotográficas (arts. 43–44). Verificar además traducción, edición crítica, transcripción y aparato editorial por separado.

Fuentes oficiales:
- Ley brasileña 9.610/98: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Guía oficial del Ministerio de Cultura de Brasil: https://www.gov.br/cultura/pt-br/assuntos/direitos-autorais/perguntas-frequentes/perguntas-frequentes
- Advertencia jurisdiccional de Project Gutenberg: https://www.gutenberg.org/policy/terms_of_use.html y https://www.gutenberg.org/policy/permission

## 2. Candidatos con anotaciones: estado y alcance

### 2.1 GerDraCor-Coref — candidato anotado prioritario, aprobación por obra pendiente

- Fuente: https://github.com/quadrama/gerdracor-coref/tree/gold
- Rama auditada: `gold`
- Commit inspeccionado: `3e6f6bbbb5388de85ba2e2b125b8ceebbb45ffb5`
- README blob SHA: `db25c9ac61726f2ba98d165b8d14f09796f3e208`
- LICENSE blob SHA: `3bbbc1ee92562e6a2eebfc6a366f4309d06c7d54`
- `plays.csv` blob SHA: `39a956274d482cfc8ee1bd89494f8f9b3fabeec7`
- El README declara versión 1.5.0 y CC0 1.0 para GerDraCor-Coref. Describe textos dramáticos alemanes escritos entre 1730 y 1920, anotación manual de sintagmas nominales, eliminación de singleton mentions, anotación explícita de entidades genéricas, anáforas abstractas y menciones ambiguas (estas dos últimas solo en parte del corpus).
- La página de la Universidad de Stuttgart describe aproximadamente 40 actos de 30 dramas. El `plays.csv` del commit contiene 47 entradas de obra/registro; no confundir número de entradas, actos parciales y obras completas.
- Árbol de la rama inspeccionada: 2.157 archivos, 336.046.073 bytes; 1.272 archivos CoNLL bajo `conll/`, 683 TEI, 47 XMI y 145 archivos en `parallel_annotations/`. Estos son conteos de archivos, no obras independientes.
- Las anotaciones manuales originales se almacenan en XMI; CoNLL, TEI y DIRNDL son exportaciones. Existen actos parciales y anotaciones paralelas de distintos anotadores. DIRNDL incorpora columna de hablante; TEI conserva estructura de actos/escenas y turnos.
- Muestra técnica: `conll/Sara.xml.rjmw.0.CoNLL2012.conll`, blob SHA `f0f6fed22b09bec4c777755518f72de3f2381942`, 2.281.737 bytes, 33.147 filas-token, 11 columnas, 623 IDs de coreferencia y 9.020 filas con marca de coreferencia. Par DIRNDL SHA `0d16cb55579913658c51aaf7312998e289865136`, 33.147 filas-token y 15 columnas.
- Cobertura directa demostrada: `reference` / correferencia. `character` y `dialogue` podrían derivarse de entidades, turnos y hablantes, pero requieren un mapeo de etiquetas y validación propios. No se debe declarar cobertura gold de `memory`, `event`, `temporal`, `causal` o `coherence` por el solo hecho de que sean obras dramáticas.
- Riesgo de metadatos: `plays.csv` atribuye `Judas. Ein Arbeiterdrama` a “Mühsam, Ludwig”; fuentes de DraCor/TextGrid identifican a Erich Mühsam. Mantener esta obra bloqueada hasta corregir el registro con evidencia y revisar la edición.
- La colección base GerDraCor declara CC0, pero la selección de textos/ediciones debe validarse individualmente. La lista de fechas de escritura/publicación no basta: faltan fechas de fallecimiento completas, evidencia de autoría, fuente textual exacta y revisión de traducciones/ediciones para cada obra.
- Decisión: **no importar el corpus completo**. Candidato prioritario para revisión por obra, parser y mapeo de anotaciones; aún no es una fuente de entrenamiento aprobada.

Fuentes:
- https://www.ims.uni-stuttgart.de/en/research/resources/corpora/gerdracor-coref/
- https://github.com/quadrama/gerdracor-coref/tree/gold
- https://dracor.org/ger
- https://dracor.org/doc/corpora
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

### 2.2 Novel Dialogues — solo *A Study in Scarlet*, candidato PD + CC0

- Fuente: https://github.com/nataliehouse/noveldialogues
- README blob SHA: `c9ee23da50332c02c28aaf9a113db83e7915d257`
- LICENSE CC0 blob SHA: `0e259d42c996742e9e3cba14c677129b2c1b6311`
- CSV *A Study in Scarlet* blob SHA: `a310fd3ffe15a9aa3fd286011ea8f2aa2d74df54`, aproximadamente 244 KB.
- El esquema incluye capítulo, diálogo, hablante y receptor. Las anotaciones son manuales; el propio README reconoce que algunos receptores se infieren contextualmente y que un turno dirigido a varios receptores puede repetirse.
- Arthur Conan Doyle falleció en 1930; la obra se publicó en 1887. Bajo el plazo general brasileño de vida +70, el plazo patrimonial venció al cierre de 2000. La obra original puede considerarse de dominio público en Brasil desde el 1 de enero de 2001: el plazo de 70 años se cuenta desde el 1 de enero de 1931 y concluye el 31 de diciembre de 2000.
- El repositorio incluye otros tres libros cuyos autores no superan el plazo brasileño a la fecha de esta auditoría (Agatha Christie, Harry Harrison y Andre Norton): excluir esos CSV.
- El CSV contiene campos de diálogo multilínea; el parser debe ser CSV-aware. Las líneas físicas no equivalen a filas/ejemplos.
- Cobertura potencial: `dialogue`, `character`, relación hablante-receptor. No cubre por sí solo las otras seis habilidades.
- Decisión: **candidato elegible provisional**, no importado ni entrenado. Antes del staging: fijar commit/release, validar estructura/duplicados/receptores, cotejar edición exacta con la obra PD, producir hashes de los bytes y revisar anotaciones.

Fuentes:
- https://github.com/nataliehouse/noveldialogues
- https://www.gutenberg.org/ebooks/244
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

## 3. Fuentes de texto PD/CC0 sin anotaciones gold

### 3.1 BYOB Public-Domain Book Corpus

- https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- La ficha declara CC0-1.0 y curación de textos que el proyecto presenta como public domain only; incluye manifiestos por autor y tiers congelados.
- La ficha indica explícitamente que el conjunto **no está anotado** y no sirve directamente para tareas supervisadas que requieren etiquetas.
- Fuentes mezcladas: Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource. La propia ficha advierte que el aparato editorial de Wikisource puede estar bajo CC BY-SA y que la normalización NFKD es derivativa.
- Decisión: no admitir en bloque. Posible fuente de texto solamente tras seleccionar cada obra, verificar derechos en Brasil, excluir aparato editorial/traducciones protegidas, fijar release y cotejar checksum. No es gold para las ocho habilidades.

### 3.2 PleIAs Common Corpus

- https://huggingface.co/datasets/PleIAs/common_corpus
- La ficha describe 2,27 billones de tokens, multilingüe y trazabilidad a nivel de documento, con materiales no protegidos y materiales licenciados.
- La categoría “open licensed” no equivale a dominio público/CC0. Solo serían elegibles documentos individualmente demostrados como dominio público, con derechos de edición y transcripción resueltos.
- La lectura completa del conjunto ya había fallado por límites de tamaño del row group; no existe un lote PD/CC0 concreto validado para COMPRENSIÓN-30.
- Decisión: no incorporar en bloque ni declarar corpus adquirido. Mantener como búsqueda documental por registro, solo si es posible obtener y verificar procedencia/bytes/rights.

### 3.3 GerDraCor completo

- https://dracor.org/ger
- La colección declara CC0 y ofrece cientos de obras, pero cubre autores y fechas de los siglos XVI a XX, con variación de derechos por obra/edición.
- Decisión: fuente de candidatos, no allowlist global. La licencia CC0 de la infraestructura no prueba que todas las ediciones/transcripciones de terceros sean PD en Brasil.

### 3.4 Tatoeba CC0 — auxiliar lingüístico ya procesado en otra etapa, no corpus narrativo gold

- El proyecto tiene un registro previo de exportación oficial CC0; 86.952 documentos aceptados en 20 idiomas y evaluación de 8.658 documentos para cinco idiomas base (bn, en, fr, ru, uk). Hash registrado: `57c16a549ae0d3edf9f9adb3a2a45adeb8eb1e9c664f7cfcfd68ea17989d1460`; workflow run `47084507789`; artifact `15707972492`.
- Este recurso aporta frases/traducciones y señal lingüística; no aporta gold narrativo completo de las ocho habilidades. No aporta por sí mismo ejemplos narrativos gold para las capacidades de COMPRENSIÓN-30.
- No reabrir ni duplicar su pipeline; consultar `2/docs/TATOEBA_CORPUS_TRAINING_AND_AUDIT.md` y la política vigente antes de cualquier reutilización.

### 3.5 Common Voice CC0 — auxiliar de frases, no narrativa

- El texto de frases del corpus puede tener licencia CC0 según la versión/exportación; no se debe confundir con audio, voz, identidad de hablantes ni narraciones.
- Puede servir como señal lingüística auxiliar tras comprobar release/idioma/registro concreto. No es gold de memoria, eventos, causalidad o coherencia narrativa.



### 3.6 Naturalistic Free Recall Dataset (NFRD) — CC0 declarado, pero no admitido aún

- Artículo: https://www.nature.com/articles/s41597-024-04082-6
- Depósito OSF: https://osf.io/h2pkv/
- El artículo declara CC0 1.0 para el depósito. Incluye transcripciones de cuatro estímulos narrativos, recuerdos libres hablados de cientos de participantes, transcripciones de esos recuerdos revisadas por personas y marcas temporales por palabra.
- Potencial: `memory` (recuerdo libre, omisiones y orden de recuperación), y señal auxiliar para `event`/`temporal`.
- Bloqueo de derechos: el paquete incluye los cuatro textos y audios de estímulo. La declaración CC0 del depósito no basta por sí sola para probar que los autores/productores de cada narración original dedicaron también sus obras al dominio público/CC0 ni que las transcripciones derivadas puedan reutilizarse sin restricción. Deben verificarse por separado cada narración, su audio, autoría, fuente y relación con las transcripciones de recuerdo.
- Bloqueo de privacidad/consentimiento: los recalls proceden de participantes humanos y el paquete incluye encuestas/demografía. Se requiere revisar consentimiento y alcance de la cesión para entrenamiento comercial, excluir demografía/cuestionarios y cualquier dato personal/sensible, y comprobar si los recuerdos textuales contienen datos identificables.
- Decisión: **no descargar ni incorporar todavía**. Mantener como candidato de memoria en espera de evidencia documental de derechos de los cuatro estímulos, consentimiento compatible, revisión de privacidad y autorización en allowlist. Si no se puede demostrar, excluirlo por completo.

Fuentes:
- https://www.nature.com/articles/s41597-024-04082-6
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11615391/
- https://osf.io/h2pkv/

### 3.7 CLEVRER-Humans — CC0, pero no gold narrativo humano admisible

- Material suplementario: https://proceedings.neurips.cc/paper_files/paper/2022/file/32fea358f4811ec6d703e8c17028ce1d-Supplemental-Datasets_and_Benchmarks.pdf#page=11
- Los autores declaran CC0 para los datos. El recurso contiene descripciones de eventos físicos y grafos de relaciones causales; se obtuvieron descripciones humanas en etapas de crowdsourcing, pero el artículo también describe generación automática de descripciones mediante un modelo a partir de respuestas recogidas.
- Potencial temático: `event` y `causal`, pero son eventos físicos representados en clips sintéticos, no comprensión de narrativas humanas.
- Restricción del repositorio: no usar datos sintéticos/automáticamente generados como gold humano ni como aprendizaje de producto. La licencia CC0 resuelve la condición de licencia declarada del conjunto, pero no cambia su naturaleza de dominio (escenas físicas) ni permite presentar las descripciones generadas por máquina como anotación humana.
- Decisión: **excluido del gold de COMPRENSIÓN-30 y no incorporado**. No convertirlo en cobertura narrativa causal/evento. Solo podría reconsiderarse como evaluación auxiliar separada si una política futura lo autoriza expresamente, preservando la distinción entre respuesta humana, descripción generada y etiqueta de relación.

Fuente:
- https://proceedings.neurips.cc/paper_files/paper/2022/file/32fea358f4811ec6d703e8c17028ce1d-Supplemental-Datasets_and_Benchmarks.pdf

### 3.8 NEMAR Free Recall of Word Lists — CC0, fuera del dominio narrativo

- Fuente: https://ww2.nemar.org/dataset/on005411
- Versión: v1.0.0; DOI https://doi.org/10.82901/nemar.on005411
- El catálogo declara CC0 y describe 48 participantes en una tarea de recuerdo libre de listas de palabras repetidas, con datos conductuales y registros intracraneales.
- No contiene narraciones ni etiquetas de comprensión de eventos/personajes/relaciones; el recurso es principalmente conductual/neurofisiológico y pesa aproximadamente 157 GB.
- Decisión: **no incorporar a COMPRENSIÓN-30**. La licencia CC0 es positiva, pero el contenido y la modalidad no satisfacen la necesidad de ejemplos lingüísticos narrativos. No descargar datos clínicos/neurofisiológicos innecesarios.

Fuente:
- https://ww2.nemar.org/dataset/on005411

### 3.9 The “Narratives” fMRI dataset — CC0 parcial, estímulos no despejados

- Artículo: https://www.nature.com/articles/s41597-021-01033-3
- OpenNeuro: https://openneuro.org/datasets/ds002345
- El artículo indica que los datos MRI y metadatos se publican bajo CC0. También contiene estímulos narrativos, transcripciones temporizadas y derivados; esa declaración específica sobre MRI/metadatos no prueba que los textos/audios narrativos subyacentes sean CC0 ni que las transcripciones de estímulos puedan incorporarse.
- Las respuestas de comprensión/recuerdo y los datos derivados deben revisarse por separado para derechos de los estímulos, consentimiento y privacidad.
- Decisión: **no admitir como corpus textual** hasta obtener licencia explícita y trazable para cada estímulo/transcripción y revisar el consentimiento. La licencia CC0 de neuroimagen/metadatos no se extiende por inferencia a la obra literaria/audio.

Fuentes:
- https://www.nature.com/articles/s41597-021-01033-3
- https://openneuro.org/datasets/ds002345

## 4. Fuentes descartadas bajo el filtro solicitado

| Fuente | Motivo de exclusión |
|---|---|
| LitBank | Anotaciones CC BY 4.0, no CC0. Aunque las obras fuente sean PD, las etiquetas no superan el filtro. |
| OpenBoek | CC BY 4.0; no CC0. |
| Whisperbook PDNC | Anotaciones CC BY 4.0; no CC0. |
| AMI Meeting Corpus | Transcripciones/anotaciones CC BY 4.0. |
| Fables-DTR | Apache 2.0 y traducciones/textos con derechos no despejados; no CC0. |
| EventStoryLine | CC BY 3.0; textos periodísticos subyacentes requieren derechos. |
| Two-Annotator Short Stories | CC BY 4.0; no CC0. |
| Roadtrip Nation personal narratives | CC BY 4.0 y derechos de relatos/videos de origen no resueltos. |
| MAVEN-ERE | Licencia del repositorio/software no despeja texto de Wikipedia ni anotaciones; no hay evidencia CC0 integral. |
| GUM | Licencia varía por texto fuente; incluye CC BY-NC-SA y otras condiciones. |
| CorefUD 1.4 | Licencias mixtas, incluye CC BY-NC y NC-SA. |
| KoCoNovel | CC BY-SA 4.0. |
| GLUCOSE / GOLEMcoref | CC BY-NC 4.0 o restricciones no comerciales/derechos de fanfiction. |
| SHARE | Apache para empaquetado no despeja derechos de guiones cinematográficos; anotación automatizada. |
| Narrative Dialogue Dataset (2026) | CC BY 4.0 y textos de origen de terceros; no CC0. |
| ATANT | CC BY 4.0 y benchmark que declara no ser para entrenamiento de modelos de lenguaje. |
| Hippocorpus | Acuerdo de uso abierto, no dedicación CC0 ni garantía de derechos subyacentes; además contiene información personal sensible. |
| Harvard Public Domain Corpus | Acceso sujeto a solicitud y limitación a usos sin fines de lucro/investigación; no satisface la política de uso libre requerida. |
| NFRD | El OSF declara CC0 para el paquete y hay transcripciones de recuerdo revisadas por humanos, pero los estímulos/transcripciones de las cuatro narraciones de terceros requieren despejar derechos y relación derivada; no se incorpora hasta verificar cada historia, consentimiento y privacidad. |
| FilmFestival / OpenNeuro ds004042 | Datos principales de neuroimagen/eventos; no se encontró transcripción textual narrativa apta para el entrenamiento. |
| Corpus sintéticos o anotaciones automáticas | No se aceptan como gold humano. |

La lista es una decisión de esta auditoría, no una afirmación de que todos esos recursos sean ilegales: se excluyen porque no cumplen el criterio positivo más estricto solicitado.

### 4.12 OpenBoek — anotación narrativa valiosa, licencia incompatible

- Repositorio y documentación: https://github.com/andreasvc/openboek
- Artículo técnico: https://www.clinjournal.org/clinj/article/view/157
- Dominio del texto: el repositorio declara que los textos son literatura neerlandesa de dominio público tomada de Project Gutenberg, pero algunas obras incluyen modificaciones manuales de ortografía. Deben distinguirse los archivos originales de las versiones corregidas.
- Anotaciones disponibles: coreferencia corregida manualmente, entidades, hablantes de discurso directo y anotaciones de eventos con REALIS/IRREALIS y roles AGENT/PATIENT; aproximadamente 103.000 tokens en fragmentos literarios.
- Licencia del corpus y sus capas: **CC BY 4.0**, expresamente indicada por el repositorio y el artículo. No equivale a CC0 ni a dominio público; el filtro vigente exige PD/CC0 verificable.
- Decisión: **excluido** del paquete de entrenamiento COMPRENSIÓN-30. Se conserva únicamente como referencia bibliográfica/técnica para diseñar esquemas de eventos, agentes, pacientes y coreferencia. No descargar ni incorporar sus anotaciones ni sus versiones editadas de textos.

Fuentes:
- https://github.com/andreasvc/openboek
- https://pure.rug.nl/ws/portalfiles/portal/568151840/14_Cranenburgh_openboek.pdf
- https://www.clinjournal.org/clinj/article/view/157

### 4.13 InScript — acceso público no equivale a dominio público/CC0

- Registro CLARIN-D / Text+: https://registry.text-plus.org/doc/collection/499193a3-ad2c-4881-bcba-071fd5663300
- Repositorio del proyecto: https://fedora.clarin-d.uni-saarland.de/sfb1102/
- Artículo descriptivo: https://aclanthology.org/L16-1555/
- Contenido: 1.000 relatos cortos crowdsourced en inglés, diez escenarios cotidianos, etiquetas de eventos y participantes, y cadenas de correferencia. Tiene alta relevancia potencial para `event`, `character`, `reference` y `coherence`.
- Situación de derechos: el registro de Text+ muestra el campo `License: public`, que describe acceso público, pero no identifica una licencia CC0 ni una dedicación verificable al dominio público. Acceso abierto, disponibilidad pública y licencia de reutilización son conceptos distintos. Los relatos fueron aportados por participantes/crowdworkers, por lo que tampoco debe presumirse que sean obras PD.
- Decisión: **no incorporar** mientras el proveedor no entregue la licencia legal exacta y evidencia de que cubre tanto los textos crowdsourced como todas las capas de anotación y autoriza el uso previsto. Solicitar aclaración al repositorio; hasta entonces es solo candidato bloqueado, no fuente aprobada.

Fuentes:
- https://registry.text-plus.org/doc/collection/499193a3-ad2c-4881-bcba-071fd5663300
- https://fedora.clarin-d.uni-saarland.de/sfb1102/
- https://aclanthology.org/L16-1555/

### 4.14 Fables-DTR — licencia de software no equivale a licencia de datos

- Repositorio: https://github.com/LIAAD/fables
- Contenido: 45 fábulas de Esopo multilingües (portugués europeo, polaco e inglés) con anotaciones de relaciones discursivas y temporales; esquema compatible con SemAF-Time y SemAF-DR-Core.
- La licencia identificada en el repositorio para el proyecto es Apache 2.0. Esta licencia no satisface el filtro PD/CC0, y no se debe inferir que la licencia del código cubra independientemente los textos, traducciones y anotaciones. Las traducciones modernas pueden tener derechos propios incluso cuando el texto fuente de Esopo sea antiguo.
- Decisión: **excluido por ahora**. Reconsiderar únicamente si cada traducción, archivo de anotación y texto tiene dedicación CC0 o estatus PD demostrado de manera separada; no usar Apache como sustituto.

Fuente:
- https://github.com/LIAAD/fables

### 4.15 MM Long Storytelling Bench — CC0 declarado; candidato de evaluación narrativa, no gold aún

- Dataset card: https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench
- Versión documentada: v4, fechada 2026-09-29.
- Alcance declarado: 1.749 preguntas sobre 146 novelas de dominio público de Project Gutenberg, 329 contextos; lectura de contexto largo y preguntas que pueden exigir el libro completo o varios libros.
- Licencia declarada en el catálogo: CC0-1.0 para el paquete. La tarjeta indica que las novelas proceden de Project Gutenberg y son de dominio público en EE. UU.; eso **no prueba** que cada novela esté en dominio público en Brasil. La elegibilidad de cada texto se debe validar por autor, coautores, traducción, edición y jurisdicción antes de incorporar el texto.
- Calidad/procedencia de las preguntas: la tarjeta informa que 1.013 preguntas están en estado `Awaiting verification`. No se ha verificado de forma independiente el proceso de autoría, revisión humana, fundamento textual ni fiabilidad de las etiquetas/respuestas. Por ello, CC0 no basta para convertir las preguntas en gold humano.
- Potencial: benchmark auxiliar para `memory` de largo contexto, `coherence` entre capítulos/obras y recuperación de hechos; no cubre automáticamente las ocho tareas ni equivale a anotación exhaustiva.
- Decisión: **candidato en cuarentena, no importado**. Primero auditar versión inmutable, manifiestos de las 146 obras, jurisdicción PD en Brasil, origen/licencia de preguntas y respuestas, revisión humana, citas/evidencia por respuesta, duplicados y separación por obra. Solo preguntas verificadas por revisores humanos y ligadas a spans/evidencia podrían considerarse como evaluación auxiliar; no contarlas como entrenamiento hasta que política y calidad lo autoricen.

Fuente:
- https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench

### 4.16 Common Corpus — posible cantera de textos PD, no corpus gold

- Dataset card: https://huggingface.co/datasets/oahegiaerhg/common_corpus
- El proyecto describe 2,27 billones de tokens, procedencia trazable por documento y un campo `license` que distingue material no protegido (dominio público, dominio público federal de EE. UU. y CC0 en Wikidata) de otras licencias abiertas.
- La colección OpenCulture incluye libros de dominio público y periódicos patrimoniales; el conjunto completo mezcla fuentes y licencias, por lo que **no se puede admitir en bloque**. Se tendría que filtrar cada registro a PD/CC0 verificable y comprobar el estado en Brasil, más derechos de edición/transcripción/OCR.
- No proporciona por sí mismo las anotaciones narrativas gold de las ocho tareas.
- Decisión: **solo fuente de búsqueda y selección documental**, nunca ingestión masiva. No descargar ni incorporar hasta disponer de un manifiesto de registros individualmente aprobados y una allowlist de proyecto.

Fuente:
- https://huggingface.co/datasets/oahegiaerhg/common_corpus

### 4.17 MM Long Storytelling Bench — verificación adicional de la versión v4 y del subconjunto `sourced/`

Esta revisión precisa y restringe la conclusión provisional de 4.15:

- La tarjeta pública identifica v4 (2026-09-29), 1.749 preguntas, 146 novelas, 329 contextos y licencia declarada CC0-1.0 para el paquete. Expone los campos `supporting_quotes`, `reasoning`, `board_status`, `source` y `story_ids`; por tanto, es posible auditar evidencia textual y separar por obra.
- La misma tarjeta informa que 1.013/1.749 preguntas están en `Awaiting verification`. Define `Submitted` como aprobado por revisión de dos lectores, `Compiled` como construido a partir de partes revisadas y `Sheet` como escrito y verificado por un estudiante en una hoja compartida. Esos estados son pistas de flujo de revisión declaradas por el proveedor, no verificación independiente de calidad.
- Historial visible: v3 retiró del benchmark 756 preguntas redactadas por modelo y las conservó en archivo; la versión v4 actualizó los archivos de preguntas. No inferir que todas las preguntas actuales son humanas solo por esa corrección.
- Inspección del subconjunto `sourced/`: su README lo califica explícitamente como borrador/preview y dice que las preguntas candidatas fueron generadas automáticamente (`drafted_by: auto-gpt4o`), no escritas ni verificadas por humanos. Por lo tanto, **todas las preguntas de ese subconjunto quedan excluidas de gold humano y evaluación oficial**, aunque la tarjeta del paquete declare CC0. Las historias de ese subconjunto son textos fuente de Project Gutenberg declarados PD en EE. UU.; su elegibilidad en Brasil sigue requiriendo auditoría obra por obra.
- El archivo `provenance.md` identifica seis novelas/extractos (Louis Tracy, M. P. Shiel, George Griffith, Fred M. White, Guy Boothby y J. S. Fletcher) y cinco relatos de Barry Pain, pero algunos registros son extractos de unas 3.000 palabras, no obras completas. Debe fijarse la edición exacta y la procedencia de cada transcripción.
- Uso potencial limitado: la estructura de preguntas con citas y razonamiento puede inspirar el formato de un futuro protocolo de evaluación de lectura extensa; no habilita reutilizar las preguntas auto-generadas ni afirmar que cubre `memory`/`coherence` gold.
- Decisión revisada: **no importar ni usar para entrenamiento**. Mantener el paquete en cuarentena. Si se evalúa más adelante, considerar únicamente preguntas no pertenecientes a `sourced/`, con estado de revisión explícito, verificación independiente de la respuesta contra la obra, auditoría PD Brasil por texto/edición y partición por `workId`. Las filas `Awaiting verification` quedan excluidas.

Fuentes primarias inspeccionadas:
- Tarjeta v4 y estados: https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench
- Historial y archivos v2/v3/v4: https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench/tree/main/data
- README del subconjunto sourced: https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench/blob/main/sourced/README.md
- Manifiesto de procedencia: https://huggingface.co/datasets/luoojason/mm-long-storytelling-bench/resolve/main/sourced/provenance.md

### 4.18 Open Stories — textos originales con CC0 declarado; no gold anotado

- Repositorio: https://github.com/penwriterink/open-stories
- El README declara ficción breve original y dedicación CC0-1.0; el repositorio visible enumera dos relatos (`The Lighthouse`, `The Garden That Opens`).
- Es una colección pequeña, sin esquema de anotación narrativa ni etiquetas verificadas para las ocho habilidades. La declaración CC0 del repositorio es evidencia inicial de licencia, pero antes de incorporar bytes se debe fijar commit, revisar LICENSE, verificar que quien publicó tiene derechos para dedicar cada relato y registrar hashes.
- No hay evidencia pública suficiente en el README para certificar autoría humana, revisión editorial, idioma/variante, ni anotación humana de los relatos.
- Decisión: **no es un recurso gold para COMPRENSIÓN-30**. Puede quedar como candidato de texto original CC0 solo tras fijar procedencia y validar la autoridad de la dedicación; no usarlo para evaluación gold ni afirmar que satisface cobertura de ninguna tarea.

Fuente:
- https://github.com/penwriterink/open-stories

### 4.19 Common Corpus — fijar el repositorio canónico y no confundir “abierto” con PD/CC0

Se corrige la referencia de 4.16: el repositorio canónico identificado por la tarjeta es **PleIAs/common_corpus**, no el mirror/derivado citado inicialmente.

- Tarjeta: https://huggingface.co/datasets/PleIAs/common_corpus
- La documentación declara 2.267.302.720.836 tokens y metadatos contextuales por documento sobre procedencia/licencia; mezcla libros, prensa, artículos, documentos oficiales, código y patrimonio cultural.
- La propia descripción incluye materiales sin copyright y materiales con licencias permisivas. “Open”, “permissively licensed” o elegible para la definición OSI no equivale a PD/CC0 bajo el filtro de COMPRENSIÓN-30.
- Solo puede usarse como índice de descubrimiento. Un registro individual solo pasa si el campo de licencia y la fuente primaria prueban PD o CC0, la edición/transcripción está despejada y la obra es PD en Brasil. Excluir todos los registros que dependan de CC BY, BY-SA, NC, Apache, MIT u otra licencia no admitida por el proyecto.
- No contiene por sí mismo etiquetas gold de las ocho tareas.
- Decisión: **no ingestión masiva; cero registros admitidos por esta auditoría**. No se descargó.

Fuentes:
- https://huggingface.co/datasets/PleIAs/common_corpus
- https://huggingface.co/datasets/PleIAs/common_corpus/tree/main

### 4.20 Revalidación de corpus anotados frecuentemente confundidos con PD/CC0

- **LitBank**: excelente cobertura de entidades, eventos, coreferencia y atribución de citas sobre 100 obras de ficción; sin embargo, el repositorio licencia el dataset completo bajo CC BY 4.0. Los textos base de Project Gutenberg no cambian la licencia de las anotaciones. Excluido.
- **OpenBoek**: declara literatura neerlandesa subyacente de dominio público y coreferencia corregida manualmente, pero el corpus/anotaciones se publican bajo CC BY 4.0. Excluido.
- **GOLEMcoref**: benchmark gold de ficción en siete idiomas, pero la licencia es CC BY-NC 4.0 y los textos provienen de plataformas de fanfiction. Excluido.
- **InScript**: 1.000 narraciones crowdsourced con eventos, participantes y coreferencia, pero el registro solo declara `public`, no una dedicación CC0 ni prueba PD. Bloqueado.
- **Narrative Dialogue Dataset (2026)**: el artículo describe generación sintética/automática y el depósito story_to_script.jsonl declara CC BY 4.0. Excluido tanto por licencia como por no ser gold humano original.
- **Naturalistic Free Recall**: CC0 declarado para el dataset, pero contiene transcripciones de recuerdo de participantes, estímulos narrativos de terceros y datos demográficos. No admitir sin autorización compatible de participantes, derechos de cada estímulo y revisión de privacidad.

Fuentes:
- LitBank: https://github.com/dbamman/litbank
- OpenBoek: https://github.com/andreasvc/openboek
- GOLEMcoref: https://github.com/GOLEM-lab/GOLEMcoref/
- InScript: https://registry.text-plus.org/doc/collection/499193a3-ad2c-4881-bcba-071fd5663300
- Narrative Dialogue Dataset: https://pmc.ncbi.nlm.nih.gov/articles/PMC13039689/
- Naturalistic Free Recall: https://pmc.ncbi.nlm.nih.gov/articles/PMC11615391/

### 4.21 Ruta de adquisición gold compatible con el filtro PD/CC0

La búsqueda pública no ha identificado un corpus único con licencia PD/CC0 verificable que aporte anotaciones humanas y derechos despejados para las ocho tareas. No se debe llenar ese vacío con corpus CC BY, “public”, sintéticos o datos de derechos mixtos.

Ruta controlada propuesta, todavía no ejecutada:
1. Seleccionar obras completas con evidencia de dominio público en Brasil y una edición/transcripción concreta sin capa editorial protegida.
2. Fijar texto, edición, commit/URL, checksum y análisis de derechos por obra.
3. Crear un protocolo de anotación humana original para cada tarea; no generar etiquetas mediante un modelo y presentarlas como humanas.
4. Obtener de cada anotador una dedicación CC0 válida para las anotaciones o una cesión/documentación legal equivalente que permita la dedicación, conservando evidencia privada.
5. Hacer doble anotación y adjudicación independiente; guardar guideline, offsets, evidencia textual y acuerdo interanotador.
6. Particionar por `workId`; bloquear el test antes de entrenar.
7. Solo entonces preparar el paquete privado de entrenamiento del motor COMPRENSIÓN-30 y someterlo a las puertas de validación del proyecto.

Esta ruta requiere trabajo humano autorizado y revisión jurídica por obra; el repositorio no debe simular que ya se obtuvieron esos datos.

### 4.22 Brahe-Novels — paquete CC0 declarado con anotaciones mixtas; no gold humano admisible

- Ficha: https://huggingface.co/datasets/Pclanglais/Brahe-Novels
- La ficha indica licencia `cc0-1.0`, 8.226 filas y 25,8 MB; contiene fragmentos narrativos y campos como resumen, tropo, arco narrativo, enunciación, tono, género, personajes activos y tiempo diegético.
- El propio responsable declara que las anotaciones son una mezcla de anotaciones sintéticas y manuales. La ficha no proporciona un campo fiable para separar, por fila, qué anotación fue humana, cuál sintética y cuál híbrida.
- La afirmación de que datos sintéticos son dominio público según una interpretación del Copyright Office estadounidense no prueba su condición jurídica en Brasil ni convierte esas etiquetas en gold humano.
- Los textos proceden mayoritariamente de Project Gutenberg; no se facilita en la vista auditada un manifiesto legal por obra/edición que pruebe PD en Brasil. La presencia de textos en español, portugués y otros idiomas exige comprobar autor, traductor, editor y transcriptor individualmente.
- Decisión: **no incorporar como gold, entrenamiento ni evaluación oficial**. Se conserva como candidato de investigación para estudiar un esquema de metadatos de narrativa, sujeto a separar etiquetas humanas/sintéticas, validar la procedencia y revisar cada obra. No inferir que las 8.226 filas son anotaciones humanas.

### 4.23 ScANT — anotación narrativa relevante, licencia incompatible

- Paper: https://ceur-ws.org/Vol-3370/paper15.pdf
- DOI de corpus y guías: https://doi.org/10.15131/shef.data.21517908
- Contiene 14 capítulos de seis fuentes, 2.796 oraciones y 55.635 palabras, con segmentación manual de escenas; dos estudiantes doctorales nativos anotaron el corpus.
- La licencia declarada para corpus y guías es CC BY-NC 4.0. El artículo incluye además una obra infantil con permiso específico del autor, no dominio público.
- Las otras obras incluyen títulos Gutenberg que se declaran fuera de copyright en EE. UU./Reino Unido, lo que no despeja derechos de las anotaciones CC BY-NC ni garantiza PD en Brasil.
- Decisión: **excluido**. La estructura de SceneML y las definiciones de escena/relaciones narrativas pueden consultarse como referencia técnica, sin copiar el corpus ni sus anotaciones.

### 4.24 Igbosyncorp — recurso CC0 de narrativas orales, candidato limitado y sensible a procedencia

- Harvard Dataverse: https://doi.org/10.7910/DVN/YB9FWK
- La ficha de depósito declara CC0 1.0. Describe narrativas orales en igbo, 110 grabaciones, transcripciones ELAN; subconjunto gold de 90 minutos (19.722 palabras / 2.761 oraciones) con transcripción fonética y ortográfica, traducción al inglés, glosas y etiquetas POS. El resto se describe como non-gold.
- El registro declara consentimiento de consultores para publicar en acceso abierto; no obstante, antes de incorporar se debe revisar el documento de consentimiento, los archivos de metadatos demográficos, los identificadores, la correspondencia audio/transcripción y cualquier dato personal o cultural sensible.
- El conjunto no contiene anotaciones explícitas de las ocho habilidades narrativas. Su posible valor es un recurso lingüístico auxiliar y una fuente de narrativas orales para una eventual anotación humana nueva, si la política y el consentimiento cubren expresamente ese uso.
- Decisión: **candidato CC0 en cuarentena; no descargado ni incorporado**. No incluir audio ni metadatos demográficos en ningún material de entrenamiento de COMPRENSIÓN-30. Evaluar únicamente transcripciones/textos tras confirmar consentimiento, anonimización, licencia de cada capa y derechos de traducciones/glosas.

### 4.25 N2 Narrative Corpus — no se puede usar en bloque

- Sitio del proyecto: https://narrative.csail.mit.edu/n2/
- El corpus declara 96 historias y 42.280 palabras, anotadas en múltiples capas sintácticas y semánticas. Aproximadamente la mitad procede de una colección del Center for Strategic Communication y está sujeta a un Data-Use Agreement, con restricciones FOUO y acceso limitado a participantes del programa DARPA N2.
- No hay una dedicación CC0/PD general que cubra todas las historias y anotaciones. El acuerdo restringido impide admitir el corpus completo.
- Decisión: **excluido en bloque**. No acceder ni copiar el subconjunto restringido. Cualquier obra restante requeriría licencia y procedencia individual demostrada antes de consideración.

### 4.26 Narrative Framing Corpus — fuente textual CC0 no transmite derechos a anotaciones MIT

- Paper: https://aclanthology.org/2023.acl-long.486/
- El estudio utiliza 428 artículos de noticias NELA 2017–2019, que declara CC0 1.0; sin embargo, publica el Narrative Frames Corpus y su código bajo licencia MIT.
- Incluye etiquetas de marcos, entidades, roles narrativos y categorías de stakeholders. MIT no equivale a PD/CC0 bajo la política del proyecto. El hecho de que los artículos fuente sean CC0 no cambia la licencia de las anotaciones.
- Decisión: **excluido como dataset anotado**. Los artículos NELA podrían estudiarse como fuentes de texto por separado, pero cada artículo requiere procedencia, licencia CC0 efectiva y verificación de jurisdicción; no se importó nada.

### 4.27 REDEWIEDERGABE — anotación narrativa humana útil, condiciones de uso insuficientes

- Recurso: https://lrec2020.lrec-conf.org/en/shared-lrs/
- Corpus histórico alemán con aproximadamente 490.000 tokens, textos narrativos y periodísticos (1840–1920), anotación de representación de habla/pensamiento/escritura directa, indirecta y libre indirecta, medio, frase de encuadre y fuente. La ficha informa consenso de dos anotadores independientes y formatos TEI, XMI y CoNLL.
- La ficha indica “Conditions of use: Freely Available” pero no establece una licencia CC0 ni una prueba suficiente de dominio público de las anotaciones.
- Decisión: **bloqueado** hasta recibir una licencia PD/CC0 verificable que cubra texto y anotaciones, además de revisión de derechos por obra. “Freely available” no equivale a CC0.

### 4.28 Thai Sentence Boundaries — subconjunto CC0 pequeño, solo auxiliar de segmentación

- Repositorio: https://github.com/capytron/thai-sentence-boundaries
- Declara 905 oraciones verificadas manualmente en ocho registros. El campo `license` distingue 26 documentos CC0 (incluye literatura PD, estatutos, un registro de diálogo novelístico y prosa) de 150 documentos Tatoeba CC BY 2.0-FR.
- El repositorio recomienda filtrar estrictamente por `license`; la mezcla total no se puede incorporar en bloque. Las anotaciones son límites de oración, no gold de las ocho tareas narrativas.
- Decisión: **solo candidato auxiliar CC0 para pruebas de segmentación tailandesa**, sujeto a fijar commit, revisar la lista exacta de 26 documentos, verificar obras y hashes. Excluir todas las filas CC-BY y no usarlo para declarar cobertura narrativa.

### 4.29 NorNENARC — metadato CC0 con restricción expresa sobre redistribución de textos base

- Ficha: https://huggingface.co/datasets/fransis3/NorNENARC
- La ficha del mirror declara `cc0-1.0`, 758 ejemplos, idiomas noruego Bokmål/Nynorsk, y capas `markables`, `corefs`, `split_antecedents`, `bridges` y entidades.
- Pero el propio dataset card aclara que hereda la licencia de Norwegian Dependency Treebank: CC0 **con una cláusula de no redistribución para los textos originales de terceros**. Además combina anotaciones de NARC y NorNE.
- No asumir que el metadato CC0 de la tarjeta autoriza copiar y redistribuir el texto íntegro, ni que cubre por igual las capas de fuentes subyacentes. Requiere verificar por separado derechos de NDT, NARC, NorNE y permiso de almacenamiento/entrenamiento para cada capa.
- Decisión: **no incorporar al corpus de entrenamiento ni al paquete redistribuible** mientras exista esa restricción. Puede estudiarse como referencia metodológica de coreferencia, entidades, split antecedents y bridging; no se copia texto.

Fuentes:
- https://huggingface.co/datasets/fransis3/NorNENARC
- https://github.com/ltgoslo/NARC
- https://github.com/ltgoslo/norne

### 4.30 Two-Annotator Sentence-Level Annotations — narrativas españolas humanas, pero CC BY 4.0 y con identificador indirecto

- Registro: https://zenodo.org/records/18791170
- Zenodo identifica explícitamente CC BY 4.0 en la sección Rights (no CC0). Se excluye por la regla estricta del proyecto.
- Recurso de 2025-12-01 con dos ficheros de anotación independiente: 742 filas del anotador 1 y 770 del anotador 2; 25 y 26 sujetos únicos respectivamente. Las historias son principalmente en español y contienen etiquetas de función narrativa (Plot Description/Plot Action), agencia del protagonista, acciones previas y dependencias causales.
- El propio registro explica que `DATE + CLASS SEAT` aproxima un identificador de sujeto y advierte que los relatos podrían ser sensibles, aunque no contengan nombres ni correos. El README recomienda seleccionar una licencia que corresponda al consentimiento y requisitos institucionales; la licencia efectiva del registro es CC BY 4.0.
- Valor técnico: demuestra una estructura de anotación de acciones, agencia y dependencias causales en español y doble anotación. No se debe copiar, adaptar ni incorporar bajo el filtro actual.
- Decisión: **excluido por CC BY 4.0**. No importar texto, etiquetas ni identificadores; conservar solo la referencia bibliográfica y el conocimiento general del esquema.

Fuentes:
- https://zenodo.org/records/18791170
- https://doi.org/10.5281/zenodo.18791170

### 4.31 Catálogo NLTK — distinguir corpora de dominio público sin anotación narrativa

- Inventario de licencias de NLTK Data: https://github.com/nltk/nltk_data/blob/gh-pages/DATASET-LICENSES.md
- El inventario clasifica como Public Domain paquetes como `genesis`, `gutenberg`, `inaugural`, `shakespeare`, `udhr` y `udhr2`; advierte expresamente que las categorías “distributed with permission” o “freely redistributable” no son licencias estándar y requieren revisar términos originales.
- Estos paquetes pueden ser fuentes auxiliares de texto o pruebas de ingestión, pero el listado no acredita anotaciones narrativas gold ni derechos por edición/obra en Brasil.
- Decisión: **no añadir paquetes NLTK al entrenamiento de COMPRENSIÓN-30 por el mero listado**. `gutenberg`/`shakespeare` solo podrían considerarse como localizadores de obras, con validación de edición y PD Brasil; `inaugural` y `udhr` no cubren narrativa. No se descargó ningún paquete.

Fuente:
- https://github.com/nltk/nltk_data/blob/gh-pages/DATASET-LICENSES.md

### 4.32 Common Voice — confirmar el alcance exacto de CC0 y la vía formal para dedicar texto

- Política oficial: https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/
- Mozilla confirma que las frases y grabaciones de los datasets de idioma Common Voice se publican bajo CC0; cada dataset de dominio específico puede llevar otra licencia, por lo que se debe comprobar la release concreta.
- Para añadir texto, el titular debe aceptar CC0, firmar el acuerdo de contribución de texto y remitir el acuerdo y el texto a Mozilla. La documentación advierte que solo deben enviarse frases de dominio público o con renuncia CC0 del titular.
- Decisión: Common Voice puede ser auxiliar para segmentación, normalización, cobertura de idiomas y pruebas acústico-textuales cuando la release concreta sea CC0. **No es corpus gold de comprensión narrativa** ni autoriza usar automáticamente audio, identidad, demografía o cualquier colección específica con licencia distinta.

Fuente:
- https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/

### 4.33 Igbo Natural Language Processing Tasks I y II — confirmar CC0, separar narrativas de metadatos personales

- Registros Dataverse:
  - https://doi.org/10.7910/DVN/RXBNCZ
  - https://doi.org/10.7910/DVN/YB9FWK
- Las fichas declaran CC0 1.0. Describen 110 grabaciones de narrativas orales Igbo, con 38.8075 horas en el conjunto de audio; archivos ELAN gold de 90 minutos (19,722 palabras / 2,761 oraciones) con transcripción fonética y ortográfica, traducción al inglés, glosas y POS; el resto tiene transcripción ortográfica y traducción. La ficha dice que se obtuvo consentimiento de los consultores para publicar el conjunto en acceso abierto.
- El material etiquetado se orienta a transcripción, traducción, glosas y POS; no contiene evidencia de etiquetas gold para character, memory, event, dialogue, reference, temporal, causal o coherence.
- La ficha también identifica archivos Excel de metadatos demográficos de consultores y dominios de habla. Esos metadatos personales quedan excluidos de cualquier ingestión; no descargar ni procesar audio/identidad para COMPRENSIÓN-30. El consentimiento descrito para acceso abierto no sustituye una revisión de minimización de datos.
- Decisión: **candidato CC0 solo para investigación lingüística auxiliar, no para el entrenamiento narrativo de COMPRENSIÓN-30**. No importar hasta revisar ficheros individuales, alcance de la dedicación CC0, permisos de cada capa y política interna. En caso de evaluación lingüística futura, usar solo texto anonimizado estrictamente necesario; no audio ni metadatos demográficos.

Fuentes:
- https://doi.org/10.7910/DVN/RXBNCZ
- https://doi.org/10.7910/DVN/YB9FWK

### 4.34 US-PD-Books (Internet Archive OCR) — CC0 del dataset no cubre los textos

- Ficha: https://huggingface.co/datasets/storytracer/US-PD-Books
- Declara 653,983 filas y 87.4 MB. El propio card separa expresamente: los textos completos se presumen de dominio público **en Estados Unidos**, según las instituciones aportantes; el dataset como estructura/datos, excluyendo los textos completos, está bajo CC0.
- Los textos OCR se obtienen de Internet Archive; la calidad varía y la ficha asigna al usuario la responsabilidad de cumplir la ley de su jurisdicción.
- Decisión: **no incorporar el corpus en bloque**. El CC0 de metadatos/estructura no convierte los textos en CC0; PD de EE. UU. no demuestra PD en Brasil. Solo una obra concreta podrá pasar a candidato tras revisar autor, fallecimiento, coautoría, traducción, edición y OCR.
- No se descargó ni procesó el corpus.

Fuente:
- https://huggingface.co/datasets/storytracer/US-PD-Books

### 4.35 empathyai/books-ner-dataset — CC0 declarado para el catálogo, no para obras literarias

- Ficha: https://huggingface.co/datasets/empathyai/books-ner-dataset
- El card justifica CC0 para títulos y nombres de autores como hechos bibliográficos; esto no demuestra que el texto íntegro de los libros esté bajo CC0 ni que el dataset constituya un corpus narrativo anotado.
- Decisión: **no incorporar para entrenamiento narrativo**. Puede servir como referencia de metadatos bibliográficos, sujeto a verificación de la procedencia/licencia de cada campo. No usar su declaración CC0 para autorizar libros enlazados.

Fuente:
- https://huggingface.co/datasets/empathyai/books-ner-dataset

### 4.36 CR4-Interact y NarraDetect — corpus anotados encontrados; licencia PD/CC0 no demostrada

- Catálogo del laboratorio: https://txtlab.org/data-sets/
- CR4-Interact declara 13,395 pasajes etiquetados por 1,915 participantes para interacciones entre personajes.
- NarraDetect declara más de 13,000 pasajes y un subconjunto de 400 pasajes anotados manualmente para narratividad.
- La página consultada describe contenido y anotación, pero no acredita una licencia CC0 ni dominio público para textos, anotaciones y contribuciones de participantes.
- Decisión: **bloqueados, no descargar ni incorporar** hasta obtener una declaración de derechos explícita, verificable y aplicable a cada capa. El valor técnico de una anotación no reemplaza la licencia.

Fuente:
- https://txtlab.org/data-sets/

### 4.37 CLAUSE-ATLAS — anotación narrativa valiosa, licencia no admisible

- Ficha: https://huggingface.co/datasets/troianea/CLAUSE-ATLAS
- La ficha muestra 41.7k cláusulas de obras literarias, con tres anotaciones humanas y tres anotaciones por prompt para clasificar experiencia subjetiva (S), eventos externos (E) e información contextual (C), además de los personajes/experimentadores.
- La licencia efectiva publicada es `CC-BY-NC-SA-4.0`, no CC0 ni dominio público. El hecho de que las obras subyacentes se describan como copyright-free no cambia la licencia de la compilación y las anotaciones.
- Potencial técnico: inspira distinción entre experiencia subjetiva, evento y contexto, y la evaluación de desacuerdo entre anotadores; no cubre por sí solo las ocho habilidades.
- Decisión: **excluido**. No descargar, copiar, adaptar ni incorporar texto, etiquetas o anotaciones bajo el filtro actual. Solo conservar referencia metodológica.

Fuente:
- https://huggingface.co/datasets/troianea/CLAUSE-ATLAS

### 4.38 CoNSSA — novelas españolas con texto marcado PD, pero TEI y metadatos CC BY

- Repositorio: https://github.com/cligs/conssa
- El README declara que los textos disponibles se publican con Public Domain Mark y que XML-TEI/markup y metadatos tienen CC BY 4.0. El corpus contiene 358 novelas de autores españoles de 1880–1939, 26.7 millones de tokens; 217 novelas están actualmente disponibles porque otras no pueden publicarse por copyright.
- Separación esencial: solo la capa de texto plano declarada PD puede considerarse como candidata. No copiar XML-TEI, metadatos, enriquecimientos ni anotaciones CC BY. Las novelas traducidas o con ediciones/traducciones protegidas requieren revisión independiente. Public Domain Mark en el repositorio no sustituye la comprobación de dominio público en Brasil para cada autor, coautor, traductor y edición.
- Potencial técnico: base textual en español para diseñar y probar capacidades narrativas tras la selección individual; no aporta gold validado para las ocho habilidades.
- Decisión: **candidato textual condicionado, no admitido**. Antes de cualquier descarga, seleccionar títulos concretos de la lista de 217, comprobar autor y fallecimiento bajo la ley brasileña, excluir traducciones/ediciones con derechos vigentes, fijar versión y checksum del archivo de texto plano y validar que el fichero no arrastre la capa CC BY.

Fuente:
- https://github.com/cligs/conssa

### 4.39 LitBank — anotaciones literarias completas en tareas parciales, pero CC BY 4.0

- Repositorio: https://github.com/dbamman/litbank
- LitBank declara 100 obras de ficción en inglés, con anotaciones de entidades, eventos, correferencia de entidades y atribución de citas; aproximadamente 2.000 palabras por obra, 210.532 tokens. El corpus declara CC BY 4.0.
- Aunque el repositorio describe las obras fuente como textos de dominio público, la licencia del conjunto anotado es CC BY 4.0. No satisface la regla estricta CC0/PD para el material compuesto.
- Potencial técnico: referencia metodológica para character/reference/event/dialogue y diseño de anotaciones; no utilizar los archivos anotados.
- Decisión: **excluido del entrenamiento**. Se puede consultar el artículo y las definiciones generales para diseñar un esquema original, sin copiar sus anotaciones ni su compilación.

Fuente:
- https://github.com/dbamman/litbank

### 4.40 BYOB-PD — CC0 de la compilación declarado, con revisión de procedencia y jurisdicción por obra

- Ficha: https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus
- La ficha actual declara CC0-1.0, 252,391,613 filas estimadas y 36.3 GB; incluye literatura multilingüe y declara fuentes Project Gutenberg, Standard Ebooks, Internet Archive y Wikisource. El propio card dice que los textos están en dominio público en su jurisdicción de origen y pide verificar la situación en la jurisdicción del usuario.
- También advierte que el aparato editorial de Wikisource puede estar bajo CC BY-SA y que la normalización NFKD es una transformación derivada. El tamaño y la licencia del paquete no prueban por sí mismos los derechos brasileños de cada obra ni de cada capa.
- Potencial técnico: localizar obras y obtener texto base después de selección individual; no aporta anotaciones narrativas humanas para las ocho habilidades.
- Decisión: **no incorporar el paquete masivo**. Solo podrían seleccionarse archivos/obras individuales tras identificar fuente original, autoría, fallecimiento, traductor, edición, jurisdicción PD Brasil y excluir aparato editorial/capas incompatibles. No se ha descargado ni importado.

Fuente:
- https://huggingface.co/datasets/disco-jack-basement/byob-pd-book-corpus

### 4.41 Revisión de alcance: Common Corpus y selección por documento

- Ficha y README vigente: https://huggingface.co/datasets/PleIAs/common_corpus
- La ficha consultada describe 2.27 billones de tokens y metadatos contextuales por documento que distinguen material sin copyright de material con licencias libres. El conjunto mezcla libros, prensa, artículos científicos, documentos gubernamentales/legales, código y otras fuentes.
- Que el conjunto se describa como “open” o “permissively licensed” no significa que todos sus documentos sean dominio público o CC0. Para COMPRENSIÓN-30 solo puede considerarse el subconjunto documental cuya ficha individual pruebe PD o CC0 y cuya obra, traducción, edición, OCR y jurisdicción hayan sido despejadas para Brasil.
- El conjunto no aporta anotaciones humanas validadas de las ocho habilidades narrativas. Por tanto, incluso un texto admitido solo sería material fuente para anotación humana original; no se convierte automáticamente en ejemplo supervisado.
- Decisión: **no importar ni entrenar sobre Common Corpus en bloque**. No usar el filtro de “open” genérico ni aceptar CC BY, CC BY-SA u otras licencias abiertas. Antes de cualquier operación, exigir un manifiesto por documento con identificador estable, source URL, workId, autor, fecha de fallecimiento, idioma, traductor/editor, release, licencia exacta, jurisdicción, checksum y evidencia verificable.

Fuente:
- https://huggingface.co/datasets/PleIAs/common_corpus

### 4.42 Revisión de LitBank: utilidad técnica confirmada, incompatibilidad legal confirmada

- Ficha primaria: https://github.com/dbamman/litbank
- El README confirma 100 obras de ficción, 210.532 tokens y anotaciones de entidades, eventos, correferencia y atribución de citas. También confirma que la licencia del conjunto anotado es CC BY 4.0.
- Aunque las obras de origen se obtuvieron de Project Gutenberg, la licencia de la compilación anotada no cumple el filtro de COMPRENSIÓN-30. El artículo sobre correferencia además identifica una publicación bajo CC-BY-NC, por lo que no debe asumirse que la licencia del artículo y la del repositorio son intercambiables.
- Decisión: **excluir los archivos de LitBank**. Solo usar la descripción pública de alto nivel como referencia metodológica, sin copiar anotaciones, ejemplos extensos ni estructura protegida. Las obras originales pueden localizarse por separado y verificarse individualmente en Brasil.

Fuentes:
- https://github.com/dbamman/litbank
- https://aclanthology.org/2020.lrec-1.6/

### 4.43 Estado de búsqueda: recursos de anotación narrativa frente al filtro PD/CC0

- La búsqueda adicional encontró repositorios con anotación humana valiosa para entidades, eventos, correferencia, atribución de diálogo y relaciones temporales/causales. Los casos consultados más relevantes siguen sin satisfacer la política: LitBank CC BY 4.0; InScript con licencia registrada simplemente como “public” sin instrumento CC0/PD verificable; y recursos de relaciones de eventos como Event StoryLine/ECB+ declarados CC BY.
- La etiqueta “public”, disponibilidad de descarga, acceso institucional o licencia “open” no equivale a dominio público ni a CC0.
- Decisión: no incorporar ninguno de esos paquetes. Mantener el foco en seleccionar obras completas elegibles y producir anotaciones originales bajo dedicación CC0 documentada, con revisión humana independiente.

Fuentes:
- https://registry.text-plus.org/doc/collection/499193a3-ad2c-4881-bcba-071fd5663300
- https://github.com/AlonEirew/event-relation-resources/blob/main/datasets.md
- https://github.com/dbamman/litbank

### 4.44 multilingual-classics-markdown — nuevo candidato multilingüe con procedencia por obra

- Repositorio: https://github.com/tideswellgroup/multilingual-classics-markdown
- README consultado el 2026-12-06: declara 144 obras en 53 idiomas, 66 locales, 14 familias lingüísticas y 19 sistemas de escritura; archivos Markdown con frontmatter YAML, manifest.json y esquema verificable por CI.
- La declaración del proyecto es: contenido CC0 cuando la obra ya está en dominio público; herramientas MIT. Cada obra incluye URL de origen, año de publicación y postura de licencia en su frontmatter. Esta separación facilita filtrar por obra, pero no constituye una aprobación jurídica automática para Brasil.
- **Advertencia decisiva:** el propio README reconoce excepciones de transmisión/editoriales, entre ellas:
  - Old Tibetan Chronicle (bo): transcripción académica bajo CC BY 4.0; excluir.
  - Mwana Kupona / sw: transcripción editada, con nota de calidad y necesidad de volver a una edición de 1917; no admitir hasta resolver capa editorial.
  - Varias obras usan bases de transmisión posteriores (p. ej. 1935, 1955, 1961, 2001–2013); revisar la naturaleza de la edición y derechos conexos/editoriales antes de cualquier uso.
  - El README reconoce que IA ayudó a localizar, convertir y reparar textos; la mayor parte no ha sido revisada por un lector competente en cada idioma. No es gold anotado y requiere control de calidad lingüística.
- Fuentes de origen heterogéneas: Project Gutenberg, Wikisource, Aozora Bunko, Project Ben-Yehuda, Ganjoor, sagadb.org, Internet Archive, africanpoems.net y Old Tibetan Documents Online. No heredar una licencia general sin validar la fuente y la capa de cada obra.
- Potencial para COMPRENSIÓN-30: candidato para localizar textos literarios multilingües, probar tokenización/segmentación y crear anotaciones humanas originales. La presencia de 53 idiomas no demuestra cobertura suficiente ni etiquetas para character, memory, event, dialogue, reference, temporal, causal o coherence.
- Regla de elegibilidad por libro:
  1. Leer manifest.json, frontmatter y source_note del archivo individual.
  2. Excluir sacred_text si no aplica a los criterios del proyecto, toda capa CC BY/CC BY-SA y toda transmisión editorial no despejada.
  3. Verificar autoría, coautoría, traductor, fecha de fallecimiento, primera publicación, edición/transcripción y derechos en Brasil (vida + 70 años, con particularidades legales aplicables).
  4. Guardar URL de origen y URL de edición, release/commit inmutable, locale BCP-47, checksum SHA-256 y decisión jurídica por obra.
  5. Revisar manualmente una muestra de OCR/Unicode por lector competente; no asumir que el lint técnico garantiza fidelidad semántica.
- Decisión: **candidato prioritario para selección por obra, no admitido en bloque y no descargado**. La declaración CC0 del repositorio no sustituye la comprobación brasileña ni alcanza las capas identificadas como CC BY.

Fuentes:
- https://github.com/tideswellgroup/multilingual-classics-markdown
- https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/README.md
- https://github.com/tideswellgroup/multilingual-classics-markdown/blob/main/manifest.json
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

### 4.45 Novel Dialogues — restricción de elegibilidad por título

- Repositorio: https://github.com/nataliehouse/noveldialogues
- README declara CSV con líneas de diálogo, personaje emisor, receptor y capítulo; anotación manual, con advertencia explícita de que algunos receptores se infieren contextualmente y pueden ser subjetivos. El repositorio incluye una licencia CC0-1.0 para los archivos de anotación.
- De los cuatro títulos enumerados, únicamente A Study in Scarlet de Arthur Conan Doyle es candidato provisional para PD Brasil bajo el plazo general vida + 70 (autor fallecido en 1930), sujeto a confirmar la edición exacta de Project Gutenberg, traducciones inexistentes en el fichero, y derechos de la capa de anotación CC0. Los otros títulos no deben incorporarse por la mera presencia en el mismo repositorio: Agatha Christie falleció en 1976, Harry Harrison en 2012 y Andre Norton en 2005; sus obras no han cumplido el plazo general brasileño.
- El campo receiver puede contener inferencia contextual; debe marcarse como etiqueta de menor certeza y revisarse por humanos antes de usarla como supervisión. Las filas repetidas por múltiples receptores no son ejemplos independientes y deben agruparse para evitar fuga entre splits.
- Potencial: dialogue, character y relaciones entre personajes; no cubre las otras seis habilidades.
- Decisión: **mantener solo A Study in Scarlet como candidato de alta prioridad**, sin importar el resto del repositorio ni tratar las etiquetas como gold hasta auditar muestra, offsets, errores y provenance. No se ha descargado ni incorporado.

Fuentes:
- https://github.com/nataliehouse/noveldialogues
- https://github.com/nataliehouse/noveldialogues/blob/main/README.md
- https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

### 4.46 Selección por obra desde multilingual-classics-markdown

- Manifiesto completo revisado: 144 obras / 66 locales, pin de origen `tideswellgroup/multilingual-classics-markdown@9b46e42725b2a7409d057eed93498682a3801099`.
- Se creó el expediente de selección: [COMPRENSION30_SELECCION_OBRAS_PD_CC0_2026-12-06.md](COMPRENSION30_SELECCION_OBRAS_PD_CC0_2026-12-06.md).
- Lote prioritario: siete obras con base histórica/autoría que supera preliminarmente el plazo brasileño y procedencia Gutenberg/CC0 declarada por el corpus: *A Escrava Isaura*, *Memórias Pósthumas de Braz Cubas*, *Lazarillo de Tormes*, *Der Sandmann*, *Die Verwandlung*, *Boule de Suif* y *Le avventure di Pinocchio*.
- *Don Quijote* queda condicionado a fijar la edición/transcripción exacta del texto Gutenberg #2000 antes de staging.
- Reservas: *Iracema* (separar noticia biográfica de 1890), *El Zarco* (sin scan/edición base), dos textos rusos de Wikisource (despejar capa de transcripción), y otros textos con calidad o procedencia insuficiente.
- La selección cubre materia prima para las ocho habilidades, pero **no contiene etiquetas gold**. No se descargaron ni incorporaron textos y no se ejecutó entrenamiento.
- Criterio brasileño documentado: Ley 9.610/1998, arts. 41–43; se distingue el plazo de autor identificado del régimen de obras anónimas. La etiqueta PD de EE. UU. no se acepta como prueba suficiente en Brasil.

## 5. Matriz de cobertura para COMPRENSIÓN-30

| Habilidad | Candidato con evidencia PD/CC0 actual | Estado |
|---|---|---|
| `character` | Novel Dialogues (personajes asociados a hablantes); GerDraCor (entidades/coref) | Parcial, validación pendiente |
| `memory` | Ningún gold humano PD/CC0 con estímulos y derechos despejados | Bloqueado |
| `event` | Ningún gold humano PD/CC0 validado | Bloqueado |
| `dialogue` | Novel Dialogues / *A Study in Scarlet*; GerDraCor DIRNDL hablantes | Candidato, validación pendiente |
| `reference` | GerDraCor-Coref | Candidato, aprobación por obra pendiente |
| `temporal` | Ningún gold humano PD/CC0 validado | Bloqueado |
| `causal` | Ningún gold humano PD/CC0 validado | Bloqueado |
| `coherence` | Ningún gold humano PD/CC0 validado | Bloqueado |

**No se debe fabricar cobertura** mediante la conversión de etiquetas de otra tarea sin un protocolo documentado, ni inferir gold a partir del mero texto de una obra.

## 6. Registro obligatorio para cada futuro archivo elegible

Cada documento/ejemplo debe registrar, como mínimo:

- `id`, `documentId`, `sourceDocumentId`, `workId`
- idioma y variante exactos
- nombre de obra, autor, fechas relevantes, coautores y fuente de autoridad para fechas
- edición, editor, traductor, transcriptor y origen exacto de los bytes
- release/tag/commit inmutable y ruta dentro del paquete
- licencia del texto subyacente y licencia de anotaciones, separadas
- URL de evidencia legal/licencia y evidencia de dominio público en jurisdicción de uso
- SHA-256 del archivo fuente y del ejemplo procesado
- estado de privacidad y consentimiento, cuando aplique
- permisos explícitos de almacenamiento, procesamiento, entrenamiento y evaluación
- tarea, etiqueta, spans/offsets, guideline y versión de anotación
- anotador/revisor identificable en el registro interno autorizado; no publicar datos personales
- partición por obra completa, evitando que el mismo `workId` aparezca en train y holdout.

## 7. Puertas de ingestión y entrenamiento

No descargar/importar/stagear ni activar entrenamiento por el mero hecho de que una fuente figure como candidata en este documento.

Orden requerido:

1. Verificar texto, edición, autoría, jurisdicción, coautoría y licencia CC0/PD.
2. Verificar por separado la licencia de anotaciones y su alcance.
3. Confirmar que la política/allowlist vigente del repositorio autoriza expresamente la fuente y la ruta de entrenamiento.
4. Obtener bytes desde una fuente autorizada; fijar release/commit y SHA-256.
5. Parsear sin perder spans, normalización, turnos, offsets o estructura; crear auditoría de duplicados.
6. Validar etiquetas con guideline y revisión humana independiente; no sintetizar etiquetas.
7. Construir JSONL privado con metadatos por ejemplo.
8. Separar train/test por `workId` sin solapamiento.
9. Validar el paquete de entrenamiento de COMPRENSIÓN-30: ocho habilidades, cobertura de clases, holdout separado por obra y permisos completos.
10. Solo después ejecutar el entrenador autorizado: `npm run neural:train -- <train.jsonl> <test.jsonl> /tmp/comprension30-checkpoint.json`.
11. Revisar métricas por tarea/idioma/variante y mantener checkpoint privado fuera de Git.

## 8. Estado real a la fecha

- Fuentes externas inspeccionadas y decisiones registradas; la auditoría llega hasta 4.46 e incluye NorNENARC, anotaciones narrativas españolas, catálogo NLTK, Common Voice, dos depósitos Igbo CC0, US-PD-Books, books-ner y los catálogos CR4-Interact/NarraDetect; ver comentarios del issue #405.
- GerDraCor-Coref: auditoría técnica de commit/árbol y muestra CoNLL/DIRNDL; aprobación legal por obra pendiente.
- Novel Dialogues / *A Study in Scarlet*: candidato provisional PD Brasil + CC0 anotaciones; parser, edición y paquete privado pendientes.
- BYOB y Common Corpus: fuentes potenciales de texto, no gold; no lote admitido. NorNENARC queda bloqueado por la restricción de no redistribución de textos base; el dataset español de dos anotadores queda excluido por CC BY 4.0; Common Voice solo es auxiliar de idioma/segmentación. Igbo NLP I/II declara CC0, pero sus etiquetas son lingüísticas auxiliares y los metadatos demográficos se excluyen; US-PD-Books tiene CC0 solo para la estructura, no para los textos completos; books-ner limita CC0 a hechos bibliográficos; CR4-Interact/NarraDetect no acreditan licencia PD/CC0 en la página consultada.
- No se descargó ni se incorporó ningún nuevo corpus de esta auditoría. CoNSSA y multilingual-classics-markdown quedan como candidatos textuales condicionados; de Novel Dialogues solo A Study in Scarlet es candidato provisional para revisión PD Brasil; CLAUSE-ATLAS y LitBank se excluyen por CC BY-NC-SA/CC BY; BYOB-PD y Common Corpus no se admiten en bloque y exigen selección documental/obra por obra.
- Se creó un expediente de selección de siete obras P0 y una condicionada, sin descarga ni incorporación: ver sección 4.46 y documento de selección.
- No se creó un paquete narrativo validado para entrenar COMPRENSIÓN-30.
- No se ejecutó el entrenamiento de ocho habilidades ni se produjo checkpoint de COMPRENSIÓN-30.
- El issue #405 sigue abierto porque el bloqueo real permanece: faltan ejemplos gold elegibles para completar las ocho tareas.

## 9. Registro de evidencias del issue #405

- Novel Dialogues: https://github.com/jmpixelapp-jpg/desarrollo/issues/405#issuecomment-7456366189
- Auditoría inicial de nuevas fuentes PD/CC0: https://github.com/jmpixelapp-jpg/desarrollo/issues/405#issuecomment-7456381593
- GerDraCor-Coref, revisión técnica/derechos: https://github.com/jmpixelapp-jpg/desarrollo/issues/405#issuecomment-7456393690
- Corrección y alcance por habilidad: https://github.com/jmpixelapp-jpg/desarrollo/issues/405#issuecomment-7456404691

---

**Conclusión:** existen candidatos reales con licencia CC0 y/o textos potencialmente en dominio público, pero hoy no hay evidencia suficiente para declarar un paquete completo, legalmente validado y etiquetado para las ocho habilidades. La prioridad es convertir los candidatos en selecciones por obra con derechos, hashes, etiquetas y particiones comprobadas; no relajar el filtro ni iniciar entrenamiento parcial.
