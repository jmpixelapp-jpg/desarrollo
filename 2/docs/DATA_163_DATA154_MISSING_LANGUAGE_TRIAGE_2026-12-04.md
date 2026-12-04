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
| ur | Candidato alternativo de dominio público identificado; ruta PDF pendiente | El escaneo Deewan-e-Ghalib indica Urdu, publicación 1879 y dominio público en Wikimedia Commons; Ghalib murió en 1869. Aab-e-Hayat también tiene metadatos de 1880/1888 y una biblioteca lo marca Public Domain, pero la ruta digital consultada exige registro para acceder al contenido | Priorizar el escaneo Commons de 1879 con un flujo PDF independiente; verificar portada, idioma del texto, página/revisión y extracción. No intentar saltar autenticación en la biblioteca de 1888 |
| tr | Candidato PD específico confirmado; ruta PDF pendiente | İntibah.pdf identifica a Namık Kemal, fecha 1900 y declara dominio público por reglas históricas del Imperio Otomano; 320 páginas. No es texto HTML | Abrir flujo PDF separado, comprobar si existe capa de texto o si se necesita revisión/transcripción autorizada; registrar la edición, Commons, checksum y resultado sin introducirlo al importador HTML |
| fa | Candidato alternativo PD identificado; ruta manuscrito/escaneo pendiente | La ficha del manuscrito persa گلستان Golestân (IA MS.PERS.15) indica publicación 1808, 254 páginas y Public Domain Mark; la Library of Congress también describe un manuscrito persa de Golestán de principios del siglo XIX como PD/no known restrictions. La impresión de 1937 encontrada antes sigue bloqueada por derechos reservados | Priorizar la fuente manuscrita de 1808/LOC y confirmar escritura persa, catálogo, procedencia y permiso de reutilización del archivo; usar ruta de imagen/PDF separada, sin confundirla con la edición crítica de 1937 |
| id | Candidato alternativo identificado; edición exacta pendiente | `Azab dan Sengsara` está clasificado por Wikisumber como texto en indonesio y su ficha de autor señala primera edición de 1920 y muerte de Merari Siregar en 1941; la página indica dominio público en Indonesia y licencia CC BY-SA para la transcripción. Aún no demuestra que el texto digital corresponda exactamente a la primera edición | Comparar el texto de Wikisumber con una fuente bibliográfica/ejemplar de 1920–1921; confirmar variante lingüística, revisión, atribución y compatibilidad CC BY-SA antes de admitir |
| he | Fuente de corpus con licencia por obra identificada; poema actual sigue pendiente | htext mantiene un inventario grande con licencias separadas: htext-cc0 (dominio público/CC0/textos oficiales), htext-by y htext-by-sa; cada obra tiene registro de derechos por Israel/EE. UU. El poema de Bialik encontrado sigue sin revisar y no debe usarse hasta verificar su registro individual | Investigar la versión CC0 y obtener solo registros con evidencia individual CC0/dominio público, manteniendo cada crédito y origen; no importar el corpus entero ni inferir que Bialik sea CC0 por pertenecer al proyecto |
| th | Candidato nuevo en PR dependiente; no adquirido | La PR cerrada #324 añadió `นิราศเมืองเพชร` vinculado a la compilación de 2466/1923 y a Sunthorn Phu (1786–1855). La ficha de la compilación identifica textos y fecha, pero debe probarse que la página HTML exacta contiene el texto atribuido y no solo el índice | Reabrir/revisar el candidato cuando la ruta de prueba esté autorizada e integrada; confirmar página, revisión, licencia de transcripción, atribución y extracción |
| ta | Candidato con evidencia sólida PD/CC0; ruta PDF pendiente | `பாரதியார் கவிதைகள்.pdf` es un escaneo de 542 páginas (3,33 MB), identificado como Tamil y como poesía de Bharati; la ficha Commons indica digitalización mecánica de obra PD, nacionalización por Tamil Nadu con CC0 y autorización VRT #2019010310001751. La ficha no demuestra que el PDF tenga capa de texto utilizable | Inspeccionar portada y edición; verificar el alcance de CC0/VRT sobre el ejemplar concreto y probar extracción PDF sin OCR automático indiscriminado; mantener fuera del importador HTML |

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
- **Tamil:** [பாரதியார் கவிதைகள்.pdf, Commons](https://commons.wikimedia.org/wiki/File:பாரதியார்_கவிதைகள்.pdf) es un PDF de 542 páginas/3,33 MB identificado como Tamil y Bharati. La ficha declara PD-scan, obra nacionalizada por Tamil Nadu y liberada bajo CC0 1.0, además de VRT ticket #2019010310001751; confirmar la edición concreta y si existe texto seleccionable. [La página de Wikisource](https://ta.wikisource.org/wiki/படிமம்:பாரதியார்_கவிதைகள்.pdf) enlaza páginas 3 y 541; es un escaneo, no una transcripción HTML completa. La página de [திருக்குறள், இனிய எளிய உரை](https://ta.wikisource.org/wiki/திருக்குறள்,_இனிய_எளிய_உரை) identifica ediciones 1966–1989 y declara todos los derechos reservados: **no usar**.

### Rutas de recuperación nuevas, con formato distinto al importador HTML

- **Urdu:** [Deewan-e-Ghalib (1879), Commons](https://commons.wikimedia.org/wiki/File:Deewan-e-Ghalib_(IA_DeewanGalib).pdf) identifica el idioma Urdu, la fecha de publicación 1879 y dominio público. Es un escaneo PDF de 473 páginas, no una transcripción HTML. Como ruta alternativa, [Aab-e-Hayat](https://zubaan-o-adab.com/books/aab-e-hayat) registra 1880 y dominio público; la biblioteca [Amir-ud-Daula](https://amiruddaulapubliclibrary.org/publications/aabehayat-%D8%A2%D8%A8%D8%AD%DB%8C%D8%A7%D8%AA) cataloga una edición Nawal Kishore Press de 1888, pero restringe el contenido a usuarios registrados: no intentar eludir ese control.
- **Persa:** [manuscrito Golestán IA MS.PERS.15](https://commons.wikimedia.org/wiki/File:%DA%AF%D9%84%D8%B3%D8%AA%D8%A7%D9%86_Golest%C3%A2n_(IA_MS.PERS.15).pdf) declara manuscrito persa, publicación 1808, 254 páginas y Public Domain Mark; [Library of Congress — Kitāb-i Gulistān](https://www.loc.gov/item/2016404617/) identifica idioma persa y derechos PD/no conocidos, manuscrito de principios del siglo XIX. Ambos necesitan ruta de imagen/PDF y comprobación de que el material extraído sea legible en escritura persa.
- **Turco:** [İntibah.pdf, Commons/Wikisource](https://commons.wikimedia.org/wiki/File:%C4%B0ntibah.pdf) identifica a Namık Kemal, 1900, HathiTrust y dominio público bajo la nota histórica del Imperio Otomano. El archivo tiene 320 páginas; no equivale a texto HTML. Requiere flujo PDF independiente.
- **Hebreo:** [htext](https://heocr.org/htext.html) publica tres distribuciones separadas con licencias y registros por obra: htext-cc0 (dominio público, CC0 y textos oficiales), htext-by y htext-by-sa; el sitio registra derechos por obra y jurisdicción y fecha de actualización 3-12-2026. Seleccionar solo entradas cuya ficha individual sea CC0/dominio público y registrar el crédito; la página Bialik sin revisar continúa bloqueada.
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


## DATA-166 — corte actualizado de adquisición (4 de diciembre de 2026)

La ejecución más reciente de la iteración DATA-165, workflow [#47281313962](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281313962), descargó 20 escritos en 20/30 idiomas; el observador procesó 18 completos y 2 parciales (936.052 puntos de código). El informe agregado [#15815443107](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281313962/artifacts/15815443107) no incluyó texto, IDs ni hashes individuales. Derechos no certificados; efecto cero en DATA-30, gates, runtime y COMPRENSIÓN-30.

Faltaron diez idiomas base: `zh`, `ru`, `nl`, `hi`, `ur`, `tr`, `fa`, `id`, `he` y `no`. DATA-166 añade reintentos de errores transitorios, el mismo reloj/limitador para metadatos y HTML, y diagnóstico por idioma. Hindi e indonesio permanecen pendientes por falta de correspondencia demostrada entre transcripción y edición exacta. Urdu, turco y persa requieren revisión PDF/edición separada. Noruego necesita reintento y licencia de transcripción verificada.

### Hindi — candidato con edición exacta de 1928 recuperado en DATA-166

Se sustituye el candidato ambiguo de Bharatendu por `निर्मला/१` (capítulo 1 de *Nirmala*). El índice Wikisource del ejemplar identifica a Premchand (1880–1936), publicación 1928, lengua hindi y copia digital de 302 páginas; la propia ficha marca Public Domain para el escaneo. El capítulo HTML asociado contiene texto hindi sustancial, refiere oldid `498488` y declara Creative Commons BY-SA para la transcripción. Cumple el filtro de fecha BR/US previo, pero todavía no se cuenta: la descarga real debe confirmar pageId/revisionId, licencia API exacta, extracción y observador completo. Fuentes: [ficha del ejemplar](https://hi.wikisource.org/wiki/चित्र:निर्मला.djvu), [capítulo](https://hi.wikisource.org/wiki/निर्मला/१).

## DATA-166 — ejecución real del pipeline recuperado (4 de diciembre de 2026)

El workflow [#47288704894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47288704894) confirmó **24/30 idiomas base** con 24 páginas descargadas por revisión exacta, licencia de transcripción allowlisted y observador real. Calidad: **22 observaciones completas, 2 parciales y 1.054.384 puntos de código**. Informe agregado: artefacto [#15819481069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47288704894/artifacts/15819481069); no incluye textos, IDs ni hashes individuales. Derechos de obra/edición/transcripción no están certificados; revisión humana pendiente.

Ausentes: `zh`, `ur`, `tr`, `sv`, `fa`, `id`. `zh` falló por extracción bajo el mínimo; `sv` agotó timeout; `ur` necesita comprobar la licencia de la transcripción y edición exacta; `tr` sigue como escaneo sin transcripción HTML verificada; `fa` requiere pipeline PDF/manuscrito independiente; `id` necesita asociar la transcripción a una edición histórica exacta. No sumar catálogo ni candidatos a la cobertura.

Esta métrica es **solo de pruebas técnicas privadas DATA-162**, no cubre 97 tags regionales, no convierte los textos en corpus propio/humano/gold y no modifica G-DATA-30/G-EXTRACT-30 ni habilita COMPRENSIÓN-30.


## DATA-166 — recuperación de candidato sueco (4 de diciembre de 2026)

Tras el timeout de `Gösta Berlings saga` en el workflow #47288704894, se reemplazó el candidato sueco por `Jerusalem/Kapitel 18`, capítulo del segundo volumen de *Jerusalem* (1902) de Selma Lagerlöf (1858–1940). La página contiene texto sueco real y declara CC BY-SA; el índice de la autora fecha la obra en 1901–1902 y la ficha de Litteraturbanken identifica el volumen II como edición de 1902. Supera el filtro de fechas conservador, pero no se contabiliza hasta confirmar descarga exacta, licencia API y observador.

Fuentes: [capítulo Wikisource](https://sv.wikisource.org/wiki/Jerusalem/Kapitel_18), [autor/fechas](https://sv.wikisource.org/wiki/F%C3%B6rfattare:Selma_Lagerl%C3%B6f), [edición 1902](https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemII/sida/III/etext).

## DATA-166 — recuperación del candidato chino y sueco (4 de diciembre de 2026)

**Chino (`zh`):** se sustituye el candidato que produjo extracción bajo el mínimo por `匆匆` de Zhu Ziqing. Wikisource declara autor, escritura el 28 de marzo de 1922, publicación original el 11 de abril de 1922 en *Shishi Xinbao · Wenxue Xunkan*, número 3, y texto que termina con la fecha/lugar de escritura. La obra aparece como dominio público y la transcripción CC BY-SA 4.0. El autor murió en 1948; 1922/1922 pasa el filtro conservador. Pendiente de descarga API exacta/licencia/observador. [Fuente](https://zh.wikisource.org/zh-hans/匆匆).

**Sueco (`sv`):** se sustituye `Gösta Berlings saga` (timeout) por `Jerusalem/Kapitel 18`, capítulo del volumen II de *Jerusalem* (1902), de Selma Lagerlöf (1858–1940). La página contiene texto sueco y licencia CC BY-SA. Litteraturbanken identifica el volumen II y su edición de 1902. Pendiente de descarga API exacta/licencia/observador. [Capítulo](https://sv.wikisource.org/wiki/Jerusalem/Kapitel_18), [edición](https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemII/sida/III/etext).

Estos dos candidatos reemplazan los dos fallos técnicos previos; no se añaden al contador hasta que el workflow los descargue y procese realmente.
## DATA-166 — recuperación persa por edición HTML fechada

Se sustituye el candidato de escaneo PDF por `منطق‌الطیر` (*Mantiq al-Tayr*), ejemplar de París de 1857. Wikisource identifica en la misma página al autor Farid al-Din Attar, al editor Garcin de Tassy, fecha 1857, dominio público en Irán/EE. UU., revisión oldid 172085 y licencia CC BY-SA de la transcripción. Encyclopaedia Iranica registra que Attar murió en 1221 (reconociendo la escasez de datos biográficos). El manifiesto conserva 1857 como fecha de la edición impresa concreta; no afirma que la obra se compusiera ese año. La descarga real debe confirmar pageId/revisionId, allowlist y observador antes de contarla. Fuentes: [ejemplar 1857](https://fa.wikisource.org/wiki/منطق‌الطیر), [Encyclopaedia Iranica](https://www.iranicaonline.org/articles/attar-farid-al-din-poet/).
## DATA-166 — recuperación turca por página transcrita de la edición 1897

Se sustituye el escaneo de *İntibah* sin capa de transcripción por `Sayfa:Mai ve Siyah (1897).pdf/7`, página transcrita de *Mai ve Siyah*. El índice Wikisource identifica la edición exacta (1897, 'Âlem Matbaası, Estambul); la página 7 contiene texto turco y marca que fue transcrita, revision oldid 160363, con licencia CC BY-SA. La biografía TDV fecha a Halit Ziya Uşaklıgil en 1865–1945; la ficha de la edición otomana marca dominio público. Fecha de obra/edición 1897 pasa el filtro conservador. Pendiente de descarga API, licencia efectiva y observador real: [página 7](https://tr.wikisource.org/wiki/Sayfa:Mai_ve_Siyah_(1897).pdf/7), [índice 1897](https://tr.wikisource.org/wiki/Dizin:Mai_ve_Siyah_(1897).pdf), [biografía TDV](https://islamansiklopedisi.org.tr/usakligil-halit-ziya).
## DATA-166 — recuperación de la fuente indonesia *Student Hidjo*

Se reemplaza la alternativa de escaneo *Mata Gelap* por la transcripción HTML de *Student Hidjo*. La Enciclopedia de Literatura del Ministerio de Educación indonesio confirma serialización en *Sinar Hindia* en 1918 y edición en libro en Semarang, 1919, por N.V. Boekhandel en Drukkerij Masman & Stroink. La ficha de Marco Kartodikromo en Wikisumber informa muerte el 18 de marzo de 1932 y estado de dominio público de sus obras en Indonesia; la página de *Student Hidjo* contiene texto y CC BY-SA. Esto permite marcar un candidato de edición base, pero solo se cuenta tras descargar la revisión exacta, validar licencia API y procesar el texto con el observador: [texto](https://id.wikisource.org/wiki/Student_Hidjo), [ficha bibliográfica oficial](https://ensiklopedia.kemendikdasmen.go.id/sastra/artikel/Student_Hidjo), [autor y derechos](https://id.wikisource.org/wiki/Pengarang:Marco_Kartodikromo).

## DATA-166 — revalidación real posterior a la recuperación del manifiesto

El workflow [#47292572340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340) terminó `success` el 4 de diciembre de 2026. Descargó **25 páginas/revisiones reales en 25/30 idiomas base**; el observador registró **23 completas, 2 parciales y 1.000.328 puntos de código**. Las licencias de transcripción fueron validadas contra la allowlist y se preservó atribución cuando correspondía. El artefacto agregado [#15820806523](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340/artifacts/15820806523) no contiene texto, IDs ni hashes individuales. La suite Área 2 pasó **1.226/1.226 pruebas** antes de habilitar la descarga.

**Huecos finales observados:** `ru`, `nl`, `fa` y `ro` agotaron el timeout; `ur` continúa pendiente porque la fuente de transcripción localizada no declara licencia de reutilización. Los candidatos chino (`匆匆`), sueco (capítulo de *Jerusalem*, 1902), turco (página de *Mai ve Siyah*, 1897) e indonesio (*Student Hidjo*, edición en libro 1919) sí superaron descarga exacta, licencia API y observador real.

No hay certificación de los derechos sustantivos de cada obra/edición ni revisión humana nativa. La cifra **25/30** se refiere exclusivamente al lote privado de prueba DATA-162: no cubre tags regionales, no convierte los textos en corpus propio/humano/gold, no altera G-DATA-30/G-EXTRACT-30 ni habilita COMPRENSIÓN-30.

## DATA-166 — sustituciones breves de los cuatro endpoints con timeout

Para reducir la carga de respuesta se sustituyeron los cuatro candidatos que agotaron timeout en el último lote. Los cambios se mantienen como candidatos, no como cobertura:

- `ru`: «Воды глубокие» de Pushkin, poema de cuatro versos; primera publicación 1930 a partir del autógrafo; autor fallecido en 1837. [Página](https://ru.wikisource.org/wiki/Воды_глубокие_(Пушкин)).
- `nl`: «Een liedje aan een jong student», en *De dichtwerken van P.A. de Génestet* (1877, Amsterdam, Gebroeders Kraay); De Génestet murió en 1861. [Página de edición](https://nl.wikisource.org/wiki/De_G%C3%A9nestet/Een_liedje_aan_een_jong_student), [KB](https://www.kb.nl/themas/nederlandse-poezie/dichters-uit-het-verleden/pa-de-genestet-1829-1861/pa-de-genestet-biografie).
- `fa`: subpágina persa `منطق‌الطیر/فی نعت سیدالمرسلین`, dentro del testimonio de París de 1857; licencia de la API aún por comprobar. [Subpágina](https://fa.wikisource.org/wiki/منطق‌الطیر/فی_نعت_سیدالمرسلین).
- `ro`: «Somnoroase păsărele», incluida por primera vez en *Poesii* (diciembre 1883; portada 1884), de Eminescu (1850–1889). [Texto](https://ro.wikisource.org/wiki/Somnoroase_păsărele...), [evidencia de la primera edición](https://agerpres.ro/documentare/2024/06/15/documentar-135-de-ani-de-la-moarte-a-poetului-national-al-romanilor-15-iunie--1313381).

El objetivo de la siguiente ejecución es reintentar estos cuatro idiomas en el mismo pipeline DATA-162; solo se cuentan los que descarguen revisión exacta, pasen la licencia API y completen el observador.