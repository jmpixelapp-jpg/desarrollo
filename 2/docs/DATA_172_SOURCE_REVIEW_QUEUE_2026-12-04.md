# DATA-172 — cola de revisión de fuentes humanas para las bases restantes

**Corte:** 4 de diciembre de 2026  
**Área:** 2 — corpus, adquisición, calidad y trazabilidad  
**Rama:** `data163-multiscript-bn-pl-20261204`  
**Estado:** criba bibliográfica y de derechos; ningún candidato de este documento está aprobado para adquisición.

## 1. Alcance de la revisión

Se inspeccionó el manifiesto upstream fijado a `tideswellgroup/multilingual-classics-markdown@9b46e42725b2a7409d057eed93498682a3801099`. El manifiesto contiene 144 entradas distribuidas en 53 códigos de locale. Esto es un inventario de candidatos de terceros, no cobertura aprobada de DATA-30 ni de los 97 tags del proyecto.

En la matriz de los 30 idiomas base, el manifiesto no tiene entradas para:

| Base | Estado de ese repositorio |
|---|---|
| id — indonesio | Sin entradas |
| ro — rumano | Sin entradas |
| da — danés | Sin entradas |

Se deben localizar fuentes distintas para estas tres bases; no se puede rellenar su cobertura usando idiomas afines ni textos traducidos.

## 2. Candidatos con escritura distinta: revisión y decisión

| Base | Obra candidata | Fuente declarada | Estado DATA-172 |
|---|---|---|---|
| ru | `Пиковая дама`, Alexander Pushkin, 1834 | Wikisource (ru) | **Bloqueado:** la página fuente dice que su texto se reproduce de la edición crítica `Полное собрание сочинений`, 10 vols., Leningrado: Nauka, 1978, vol. 6, pp. 210–237. La primera publicación de 1834 no identifica la edición moderna efectivamente transcrita. |
| hi | `नमक का दारोगा`, Premchand | Wikisource (hi), dentro de `सप्तसरोज` | **Bloqueado:** la entrada bibliográfica indica que la colección tuvo primera edición en 1917, pero la página/escaneo actualmente vinculado identifica una reimpresión 16.ª de 1938 y contiene aparato editorial. La transcripción tiene además una lectura OCR/tecleo defectuosa que el upstream corrigió manualmente. No basta el año atribuido a la obra para despejar derechos de la edición. |
| ar | `حي بن يقظان`, Ibn Tufayl | Wikisource (ar) | **Bloqueado:** el manifiesto no identifica la edición concreta transcrita. Se encontraron ediciones árabes catalogadas de 1939 y 1952, pero no se ha demostrado que alguna sea el ejemplar base de este texto. No adquirir hasta identificar y cotejar la edición y su aparato. |
| ja | `坊っちゃん`, Natsume Sōseki | Aozora Bunko | **Rechazado para esta ruta de adquisición:** la ficha oficial de Aozora identifica como base `ちくま日本文学全集` (1992) y como edición antecedente `ちくま文庫` (1987). La obra apareció por entregas en 1906 y en libro en enero de 1907; el texto actual se basa en una edición editorial moderna, por lo que la condición PD de la obra no basta para aprobar esa transcripción. Buscar un cotejo/transcripción independiente desde la primera edición de 1907 o una edición probadamente libre. |

## 3. Evidencia bibliográfica comprobada

- **Ruso:** [Wikisource — Пиковая дама](https://ru.wikisource.org/wiki/Пиковая_дама_(Пушкин)) declara creación en 1833, publicación en 1834 y fuente basada en la edición crítica Nauka de 1978, volumen 6. [Cambridge, chronology of Pushkin](https://assets.cambridge.org/97805218/43676/frontmatter/9780521843676_frontmatter.pdf) confirma publicación en marzo de 1834 y muerte del autor en enero de 1837. La cronología de la obra no elimina los derechos editoriales de la edición de 1978.
- **Hindi:** [Wikisource — datos del índice de Saptasaroj](https://hi.wikisource.org/wiki/विषयसूची:सप्तसरोज.djvu) registra autor Premchand, editor Mannan Dwivedi Gajpuri, año 1917 y editorial Hindi Pustak Agency. La [página de la colección escaneada](https://hi.wikisource.org/wiki/सप्तसरोज) muestra una decimosexta edición de 1938, imprime la fecha de la primera edición en el prefacio y lista `नमक का दारोगा` como quinto relato. [Premchand chronology](https://www.franpritchett.com/01glossaries/soas/premchand_timeline.pdf) registra su transición de Urdu a Hindi entre 1913 y 1915; falta verificar contra el ejemplar de 1917 el idioma y la forma exacta de la primera publicación de esta historia.
- **Árabe:** [Arabic Collections Online / Columbia](https://sites.dlib.nyu.edu/viewer/books/columbia_aco000484/display?lang=en) describe una edición árabe de 1939, y [Arabic Collections Online / AUC](https://sites.dlib.nyu.edu/viewer/books/auc_aco000064/1) una edición de 1952. Son evidencia de existencia de ediciones, no evidencia de que la transcripción del manifiesto derive de ellas.
- **Japonés:** [ficha oficial de Aozora](https://www.aozora.gr.jp/cards/000148/card752.html) identifica la base de 1992 y su antecedente de 1987. [Tohoku University Library](https://www.library.tohoku.ac.jp/en/collections/soseki/works.html) distingue serialización de abril de 1906 de la edición en volumen de enero de 1907. No se habilita el archivo Aozora actual en DATA-163.

## 4. Regla para aprobar la siguiente tanda

Cada entrada nueva necesita, antes de aparecer en el allowlist:

1. Texto en idioma original confirmado a partir de una fuente directa; no usar una traducción como sustituto.
2. Autoría, fallecimiento y año de primera publicación comprobados.
3. Edición exacta que se transcribió: impresor/editor, año, repositorio y facsímil/registro o revisión de páginas.
4. Separación expresa entre derechos de obra, edición, traducción, revisión y transcripción; CC0 de una plataforma no transfiere derechos editoriales de terceros.
5. Licencia/PD comprobados en la jurisdicción de ejecución y permiso para esta prueba privada.
6. Calidad declarada: OCR, transcripción, correcciones, ortografía histórica, excerpto/completo y revisión nativa pendiente.
7. Validación técnica por escritura esperada, extracción, SHA-256 y auditador privado; cualquier señal `language-fit-mixed` queda abierta para revisión.

Si el registro no demuestra el ejemplar base o si hay una capa editorial moderna sin clearance, se deja **bloqueado**, aunque el autor haya fallecido hace siglos.

## 5. Próximas prioridades de adquisición

- **P1:** localizar y evaluar fuentes PD/CC0 independientes para id, ro y da (hoy ausentes en el manifiesto inspeccionado).
- **P1:** resolver una edición pre-1929 claramente identificada para ru y ar; buscar el primer ejemplar verificable de hi en vez de asumir que la reimpresión de 1938 es equivalente a la edición de 1917.
- **P1:** para ja, obtener la primera edición de 1907 o una transcripción independiente cuya base editorial y licencia estén despejadas; el Aozora actual no se reutiliza.
- **P1:** revisión lingüística competente de las señales mixtas ya detectadas en ta, es y bn antes de contar esos textos como calidad aceptada.
- **P2:** seguir buscando recursos de prosa larga en las otras 20 bases restantes, priorizando obras narrativas originales y fuentes con facsímil/edición identificable.
- **P2:** incorporar diálogo, narración no literaria y prosa contemporánea libre de derechos como familias separadas, sin presentar un único poema o excerpto como cobertura representativa.

**Contabilidad:** DATA-171 mantiene seis muestras técnicas adquiridas (ta, es, en, fr, bn, pl) en pruebas privadas. DATA-172 no añade fuentes al allowlist, no descarga textos, no modifica DATA-30 ni ninguno de sus gates.


## Revisión adicional DATA-173 — candidatos que sí superan el gate bibliográfico preliminar

De los recursos del manifiesto se aprobaron para pruebas privadas, tras revisión separada de edición y autor:

- **pt:** `A Escrava Isaura`, primera edición de 1875; Bernardo Guimarães falleció en 1884; el registro de USP identifica Garnier/Belhatte y la fecha; la transcripción upstream declara abreviaturas superíndice aplanadas.
- **it:** `Le avventure di Pinocchio`, texto de la edición Bemporad 1902, cotejada con scan; Collodi falleció en 1890; las ilustraciones de Chiostri no se reproducen.
- **cs:** `Babička`, séptima impresión de 1924; Němcová falleció en 1862; Wikisource da la edición concreta e informa de una hoja introductoria de 1913.
- **uk:** `Кобзарь`, primera edición de 1840; Shevchenko falleció en 1861; Library of Congress cataloga el original y British Library un facsímil. Es poesía, no prosa narrativa.

El registro y sus cautelas se detallan en [DATA-173](DATA_173_FOUR_MORE_PD_CC0_LANGUAGES.md). Estas cuatro muestras pasan a allowlist para pruebas privadas, pero solo se contarán como adquiridas tras CI.


## DATA-174 — candidato noruego revisado

Se añade al allowlist el texto completo noruego *Markens grøde*, primera edición de 1917 en dos partes. La bibliografía identifica la edición de Gyldendalske Boghandel, Kristiania/København; la nota upstream declara 31 capítulos completos y 181 NBSP. Derechos BR verificados por autor fallecido en 1952. Detalle en [DATA-174](DATA_174_NORWEGIAN_HUMAN_PD_CC0_SOURCE.md). La adquisición sigue pendiente.


## DATA-175 — candidato sueco incorporado tras anclar la edición

`Bannlyst` de Selma Lagerlöf se admite al allowlist privado como primera edición de 1918. Litteraturbanken identifica la edición Albert Bonniers, la declara libre de restricciones conocidas y licencia CC0 su propia e-text; la fuente upstream fija la presencia de dos líneas del imprint. DATA-163 verificará esas líneas contra el archivo antes de preparar el texto. La autora falleció en 1940; el plazo BR terminó en 2010. La ficha y las evidencias están en [DATA-175](DATA_175_SWEDISH_HUMAN_PD_CC0_SOURCE.md). La adquisición aún no se cuenta.
