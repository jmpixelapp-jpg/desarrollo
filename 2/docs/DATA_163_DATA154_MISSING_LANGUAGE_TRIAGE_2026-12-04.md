# DATA-163 — triage de los 11 idiomas ausentes en la adquisición Wikisource

**Fecha:** 4 de diciembre de 2026  
**Base de evidencia:** ejecución real DATA-154, workflow [#47261903682](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261903682), artefacto agregado [#15807856038](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261903682/artifacts/15807856038).  
**Dependencia:** autorización y salvaguardas [DATA-162](DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md).  
**Estado:** diagnóstico y candidatos de investigación; no es una importación adicional ni certificación de derechos.

## 1. Resultado real que se está corrigiendo

El informe privado agregado de DATA-154 confirma:

| Métrica | Resultado |
|---|---:|
| Escritos descargados realmente | 19 |
| Idiomas base representados | 19/30 |
| Observaciones completas | 17 |
| Observaciones parciales | 2 |
| Puntos de código observados | 954.346 |
| Idiomas ausentes | 11 |
| Tags regionales acreditados | 0 |
| Derechos de las obras certificados | No; revisión pendiente |

No se usa el número de filas del manifiesto como cobertura. Los 19 documentos siguen siendo candidatos externos de prueba, separados del corpus original, sin efecto en DATA-30, los gates, entrenamiento, runtime o COMPRENSIÓN-30.

## 2. Diagnóstico por idioma

| Idioma | Estado de la ejecución | Diagnóstico comprobado | Siguiente acción |
|---|---|---|---|
| zh | No preparado | `extracted-text-below-minimum`; la página pública de 阿Q正传 muestra texto y fecha de 1921, por lo que el fallo parece estar en el título/ruta o extracción elegida, no prueba ausencia de texto | Probar el título normalizado `阿Q正传` y verificar la revisión HTML antes de cambiar el manifiesto |
| ru | Candidato recuperado, aún no adquirido en main | Se encontró `Евгений Онегин (Пушкин)/1837 (ДО)/Глава 1`: página de capítulo con texto, autor 1799–1837, edición 1837, declaración de dominio público en Rusia y transcripción CC BY-SA. El manifiesto de #322 aún no integra la revisión de #324 | Revalidar el candidato en la rama activa, fijar pageId/revisionId, conservar atribución CC BY-SA y revisar jurisdicción/edición antes de descargar |
| nl | Candidato de recuperación identificado; adquisición pendiente | La página `Max Havelaar/Manuscriptindeling/Deel 29` contiene un segmento de texto más pequeño, indica que sigue la quinta impresión de 1881 y declara CC BY-SA; el autor Multatuli murió en 1887. Es una alternativa concreta al documento completo que agotó el tiempo | Probar este capítulo con el mismo límite de petición, guardar revisión exacta, atribución y resultado del observador; no aumentar límites de forma indiscriminada |
| hi | Pendiente de fuente/derechos | Hay una página Wikisource de Bharatendu-Naṭakāvalī/Bhārat Durdasha, pero falta cerrar la edición concreta, su fecha y derechos de la transcripción | Verificar portada, impresión y edición de la página antes de crear un candidato admitido |
| ur | Pendiente de fuente/derechos | Se identificó آبِ حیات (Aab-e-Hayat), con primera publicación citada en 1880 y segunda edición en 1888; aún falta demostrar qué edición reproduce la página Wikisource y su licencia de transcripción | Revisar metadatos/portada de la edición 1880/1888 y licencia de la transcripción; después ejecutar API y observador |
| tr | Pendiente de fuente/derechos | Existe un escaneo Wikisource/Commons de İntibah, edición indicada 1900 y autor Namık Kemal, pero es PDF; el importador actual solo admite HTML de revisión | Buscar HTML correspondiente a esa edición o diseñar una ruta PDF separada con prueba de extracción y metadatos; no fingir compatibilidad HTML |
| fa | Pendiente de fuente/derechos | La edición de Golestān de 1316/1937 declara expresamente `حقّ طبع محفوظ` (derechos reservados); otra edición de 1341/1962 es una edición crítica posterior | Mantener bloqueada la edición de 1937 y localizar una edición anterior con derechos de obra, edición y transcripción verificables |
| id | Candidato alternativo identificado; edición exacta pendiente | `Azab dan Sengsara` está clasificado por Wikisumber como texto en indonesio y su ficha de autor señala primera edición de 1920 y muerte de Merari Siregar en 1941; la página indica dominio público en Indonesia y licencia CC BY-SA para la transcripción. Aún no demuestra que el texto digital corresponda exactamente a la primera edición | Comparar el texto de Wikisumber con una fuente bibliográfica/ejemplar de 1920–1921; confirmar variante lingüística, revisión, atribución y compatibilidad CC BY-SA antes de admitir |
| he | No preparado | `TimeoutError`; se encontró el poema לא זכיתי באור מן ההפקר, fechado 1902, pero la página figura sin revisar y declara que fue copiado de Project Ben-Yehuda | Corregir el timeout y revisar procedencia/licencia de la transcripción y del texto antes de admitirlo |
| th | Candidato nuevo en PR dependiente; no adquirido | La PR cerrada #324 añadió `นิราศเมืองเพชร` vinculado a la compilación de 2466/1923 y a Sunthorn Phu (1786–1855). La ficha de la compilación identifica textos y fecha, pero debe probarse que la página HTML exacta contiene el texto atribuido y no solo el índice | Reabrir/revisar el candidato cuando la ruta de prueba esté autorizada e integrada; confirmar página, revisión, licencia de transcripción, atribución y extracción |
| ta | No preparado | `TimeoutError`; existe un PDF de poemas de Bharati cuya ficha de Commons declara dominio público y registra revisión VRT, pero no coincide con la ruta HTML del importador actual | Inspeccionar portada, edición y alcance de la autorización VRT; usar pipeline PDF separado o una transcripción HTML inequívocamente ligada al texto aprobado |

## 3. Fuentes de investigación y límites

### Candidatos útiles para revisar

- **Chino:** [阿Q正传, Wikisource](https://zh.wikisource.org/zh-hans/阿Q正传) muestra a Lu Xun y diciembre de 1921, con texto sustancial. El manifiesto actual usa un título con caracteres de forma distinta; probar el título de la página simplificada. No asumir que la licencia de la transcripción ya fue validada solo por esta página.
- **Neerlandés:** [Max Havelaar/Gehele tekst](https://nl.wikisource.org/wiki/Max_Havelaar/Gehele_tekst) identifica la quinta edición de Rotterdam, 1881. Es una página extensa y la ejecución sufrió timeout; dividir por capítulo es preferible a relajar límites.
- **Neerlandés — alternativa de recuperación concreta:** [Max Havelaar/Manuscriptindeling/Deel 29](https://nl.wikisource.org/wiki/Max_Havelaar/Manuscriptindeling/Deel_29) indica texto según la quinta impresión de 1881, por Multatuli; la ficha del autor indica 1820–1887. La página contiene una sección real del texto y declara CC BY-SA. Es preferible probar este segmento acotado que descargar la página completa; guardar revisión exacta y atribución.
- **Hindi:** [भारतेंदु-नाटकावली/६–भारत दुर्दशा](https://hi.wikisource.org/wiki/भारतेंदु-नाटकावली/६–भारत_दुर्दशा) ofrece un texto de Bharatendu; [el índice de la obra](https://hi.wikisource.org/wiki/भारतेंदु-नाटकावली) incluye información sobre una edición de 1883, pero no demuestra por sí solo que esa sea la edición exacta transcrita en la página objetivo.
- **Urdu:** [آب حیات](https://ur.wikisource.org/wiki/آب_حیات) tiene páginas de texto. La [biblioteca Zubaan-o-Adab](https://zubaan-o-adab.com/books/aab-e-hayat) registra publicación en 1880 y dominio público, pero el recibo del proyecto debe acreditar que el texto Wikisource corresponde a esa edición o a otra edición con derechos revisados.
- **Tailandés:** el [prólogo de ประชุมกาพย์เห่เรือ (2460)](https://th.wikisource.org/wiki/ประชุมกาพย์เห่เรือ_(2460)/คำนำ) contiene texto HTML; el [archivo del libro de 1917](https://th.wikisource.org/wiki/ไฟล์:ประชุมกาพย์เห่เรือ_-_๒๔๖๐.pdf) describe la compilación, sus autores y primera publicación. Es candidato sujeto a revisión de cada contribución y del prólogo, no una aprobación automática. La PR #324 también exploró `นิราศเมืองเพชร` en la compilación [ประชุมนิราศ (๒) - ๒๔๖๖](https://th.wikisource.org/wiki/ไฟล์:ประชุมนิราศ_(๒)_-_๒๔๖๖.pdf), cuya ficha sitúa la publicación en 2465/2466 (1922/1923) y el índice de autor atribuye el poema a Sunthorn Phu; debe confirmarse la página HTML de transcripción, no solo el PDF/índice.
- **Ruso — candidato recuperado:** [Евгений Онегин (Пушкин)/1837 (ДО)/Глава 1](https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)/Глава_1) muestra texto del capítulo, autor 1799–1837, declara dominio público en Rusia y transcripción CC BY-SA. Antes de contabilizar, fijar el `oldid`, el identificador de revisión y verificar que la copia usada corresponde a la edición de 1837.
- **Indonesio — candidato alternativo:** [Azab dan Sengsara](https://id.wikisource.org/wiki/Azab_dan_Sengsara) tiene nueve capítulos, se clasifica como indonesio, indica dominio público en Indonesia y su página declara CC BY-SA para la transcripción. La ficha de [Merari Siregar](https://id.wikisource.org/wiki/Pengarang:Merari_Siregar) señala primera edición de 1920 y muerte en 1941. Falta demostrar que el texto digital corresponde a esa edición; **no usar** la reedición de 2011, que declara derechos reservados.
- **Hebreo:** [לא זכיתי באור מן ההפקר](https://he.wikisource.org/wiki/לא_זכיתי_באור_מן_ההפקר) indica la fecha 1902, pero aparece sin revisión y remite a Project Ben-Yehuda. Verificar la procedencia y licencia de la transcripción.
- **Tamil:** [பாரதியார் கவிதைகள்.pdf](https://commons.wikimedia.org/wiki/File:பாரதியார்_கவிதைகள்.pdf) dispone de una ficha que declara dominio público para el escaneo y registra una revisión de permiso; hay que revisar edición, contenido y alcance de esa evidencia. Requiere una ruta PDF separada. La página de [திருக்குறள், இனிய எளிய உரை](https://ta.wikisource.org/wiki/திருக்குறள்,_இனிய_எளிய_உரை) identifica ediciones 1966–1989 y declara todos los derechos reservados: **no usar**.

### Fuentes descartadas o que no deben confundirse con el idioma objetivo

- **Ruso:** [Капитанская дочка (Пушкин)/1960](https://ru.wikisource.org/wiki/Капитанская_дочка_(Пушкин)/1960_(СО)) usa una colección 1959–1962; [Война и мир](https://ru.wikisource.org/wiki/Война_и_мир_(Толстой)) referencia una colección 1928–1958. El año antiguo de composición/primera publicación no transforma la edición digital citada en una edición anterior a 1931.
- **Persa:** [کلیات سعدی/گلستان](https://fa.wikisource.org/wiki/کلیات_سعدی/گلستان) indica Teherán 1316/1937 y derechos reservados. Se mantiene bloqueada; una edición clásica subyacente no elimina los derechos de esa edición.
- **Turco:** [İntibah.pdf](https://tr.wikisource.org/wiki/Dosya:İntibah.pdf) describe un escaneo de 1900 marcado como dominio público, pero el archivo PDF no puede introducirse como si fuese una página HTML ya extraída.
- **Indonesio:** las fuentes consultadas sobre [Hikayat Abdullah](https://id.wikisource.org/wiki/Hikayat_Abdullah) y su ficha de la [National Library Board de Singapur](https://biblioasia.nlb.gov.sg/all-sections/vol-11-issue-4-jan-mar-2016-hikayat-abdullah-abdul-kadir-munsyi/) describen el original de 1849 como Malay/Jawi. No asignar automáticamente esa obra a indonesio; se requiere un revisor competente y evidencia de la lengua del texto concreto.

## 3A. Hallazgos nuevos posteriores a la línea base

Estos candidatos mejoran la cola de recuperación, pero **no incrementan el contador de adquisición**. La PR dependiente [#324](https://github.com/jmpixelapp-jpg/desarrollo/pull/324) está cerrada y no integrada; sus modificaciones no están activas en la rama #322. En particular:
- `zh`: la página simplificada canónica `阿Q正传` reduce el problema del título de caracteres de ancho completo; la página muestra a Lu Xun y diciembre de 1921.
- `ru`: se verificó la existencia de una página concreta para el capítulo 1 de la edición de 1837 de *Евгений Онегин*, con declaración de dominio público rusa y CC BY-SA.
- `nl`: sustituir para la prueba el texto continuo enorme por `Max Havelaar/Manuscriptindeling/Deel 29`, capítulo/segmento basado en la quinta impresión de 1881 y con licencia CC BY-SA declarada.
- `id`: `Azab dan Sengsara` es un candidato plausible en indonesio, pero falta demostrar que la transcripción corresponde a la edición de 1920–1921.
- `th`: la PR #324 añadió `นิราศเมืองเพชร` de una compilación de 1923; falta fijar una página HTML estable de transcripción y revisar todas las capas de derechos.

La secuencia obligatoria sigue siendo: candidato → verificación de obra/edición/transcripción → descarga privada permitida → hash y recibo de procedencia → observador → revisión de idioma/tag. Ningún candidato se cuenta antes del último paso.

---

## 4. Plan técnico inmediato

1. Resolver zh mediante normalización del título y una prueba de extracción mínima que compare el texto extraído con la revisión real; documentar número de caracteres y causa exacta.
2. Reintentar nl, he y ta con timeout por petición configurable, backoff y límites de tamaño sin aumentar el presupuesto de forma ilimitada. Añadir tests de timeout y reintento.
3. Preparar candidatos de hi, ur y th con evidencia de portada/edición y revisión de licencia por capa; no convertir la fecha del autor en aprobación de la edición.
4. Mantener ru, fa e id bloqueados hasta resolver edición, jurisdicción o correspondencia de lengua.
5. Mantener turco y tamil PDF fuera del importador HTML; desarrollar y probar una ruta PDF independiente si la evidencia documental lo permite.
6. Volver a ejecutar adquisición y observador en el workspace privado. Publicar conteos agregados, sin textos, IDs ni hashes individuales.

## 5. Regla de conteo

Un idioma solo pasa a `acquired` cuando el archivo fuente se obtiene realmente, la revisión/edición y licencias quedan trazadas, el texto supera la extracción, y el observador produce un resultado registrado. Un candidato, un escaneo sin procesar, un catálogo, una ficha de derechos o una página de otro idioma no incrementan cobertura. Ninguno de los hallazgos anteriores demuestra cobertura regional; los tags regionales continúan pendientes de evidencia específica.
