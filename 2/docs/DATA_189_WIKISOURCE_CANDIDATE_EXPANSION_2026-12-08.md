# DATA-189 — ampliación multilingüe de candidatos Wikisource

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Catálogo:** `data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json`

## Resultado de la modificación

- El catálogo pasó de 10 a 30 candidatos.
- La cobertura de descubrimiento pasó de 8 a 28 idiomas base.
- Se incorporaron 20 idiomas nuevos: `en`, `fr`, `ja`, `pt`, `nl`, `sv`, `pl`, `ru`, `de`, `zh`, `it`, `ko`, `ro`, `fa`, `ur`, `es`, `da`, `he`, `th` y `no`.
- El workflow de descubrimiento dejó de exigir los totales fijos 10/8 y ahora concilia candidatos y conteos por idioma directamente contra el catálogo.

## Obras candidatas incorporadas

| Idioma | Obra / edición candidata | Evidencia de Wikisource |
|---|---|---|
| en | Pride and Prejudice (1813) | https://en.wikisource.org/wiki/Pride_and_Prejudice |
| fr | Les Misérables (1862; edición 1890) | https://fr.wikisource.org/wiki/Les_Mis%C3%A9rables |
| ja | 吾輩は猫である (1905) | https://ja.wikisource.org/wiki/吾輩は猫である |
| pt | Os Lvsiadas (1572, grafía original) | https://pt.wikisource.org/wiki/Os_Lvsiadas |
| nl | Max Havelaar (1860; edición revisada 1881) | https://nl.wikisource.org/wiki/Max_Havelaar |
| sv | Gösta Berlings saga (1891; edición 1919) | https://sv.wikisource.org/wiki/Gösta_Berlings_saga |
| pl | Pan Tadeusz (1834) | https://pl.wikisource.org/wiki/Pan_Tadeusz |
| ru | Война и мир (1863–1869) | https://ru.wikisource.org/wiki/Война_и_мир_(Толстой) |
| de | Faust — Der Tragödie erster Teil (1808) | https://de.wikisource.org/wiki/Faust |
| zh | 紅樓夢（程甲本） (1791) | https://zh.wikisource.org/zh-hans/紅樓夢（程甲本） |
| it | I promessi sposi (edición 1840) | https://it.wikisource.org/wiki/I_promessi_sposi_(1840) |
| ko | 홍길동전 (30장 경판본; impresión histórica 1920) | https://ko.wikisource.org/wiki/홍길동전_(30장_경판본) |
| ro | Amintiri din copilărie | https://ro.wikisource.org/wiki/Amintiri_din_copil%C4%83rie |
| fa | خلاصه شاهنامه (selección incompleta, 1934–1935) | https://fa.wikisource.org/wiki/خلاصه_شاهنامه |
| ur | دیوان غالب — ghazals 1–15, radif alif | https://ur.wikisource.org/wiki/دیوان_غالب/غزلیات/ردیف_الف/ردیف_الف_غزل_1_تا_15 |
| es | El ingenioso hidalgo Don Quixote de la Mancha (1608) | https://es.wikisource.org/wiki/El_ingenioso_hidalgo_Don_Quixote_de_la_Mancha_(1608) |
| da | Den lille Havfrue (1837) | https://da.wikisource.org/wiki/Den_lille_Havfrue |
| he | המתמיד (1898) | https://he.wikisource.org/wiki/המתמיד |
| th | นิราศภูเขาทอง (c. 1830) | https://th.wikisource.org/wiki/นิราศภูเขาทอง |
| no | Norske Folkeeventyr (1852), cuento 1 — ortografía Dano-Norwegian histórica | https://no.wikisource.org/wiki/Norske_Folkeeventyr_(1852)/1 |

## Corrección durante el descubrimiento

La primera ejecución de DATA-148 validó las salvaguardas y resolvió los candidatos anteriores a chino, pero se detuvo al consultar la página china porque el catálogo usaba caracteres simplificados donde el título canónico de Wikisource utiliza caracteres tradicionales. Se corrigió `pageTitle` a `紅樓夢（程甲本）` y se conservó la URL de evidencia. No se descargó texto ni se autorizó entrenamiento durante el intento fallido; la consulta de metadatos se vuelve a ejecutar con el título exacto.
## Pins exactos obtenidos

La segunda ejecución de DATA-148 terminó correctamente: 30 páginas, 28 idiomas base, 0 discrepancias entre licencia declarada y licencia esperada. Se registraron los `pageId` y `revisionId` exactos en `data/source-corpus-intake/wikisource-multilingual-pins-2026-12-08.json`.

- Workflow: [48056905573](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48056905573)
- Artefacto original de metadatos: `16165916139` (SHA-256 `3ae9379bd9ddffd65818e0c5fe87bfc5057eb03d5f27afc19c361b265c114fbb`)
- `sourceTextDownloaded=false`, `sourceRevisionHtmlDownloaded=false`, `trainingAuthorized=false`, `independentRightsCertification=false`.
- 29 candidatos muestran únicamente la licencia por defecto del wiki; no se consideran todavía verificación de licencia específica de cada página. El caso italiano conserva la declaración Dublin Core específica CC BY-SA 3.0.
- Los 30 pins quedan disponibles para preparar manifiestos con revisiones inmutables, pero no se promueven automáticamente a adquisición ni entrenamiento.
## Revisión de licencia italiana

El informe inicial detectó una diferencia en `I promessi sposi (1840)`: el endpoint REST genérico devuelve la licencia por defecto del wiki (`CC-BY-SA-4.0`), mientras que los metadatos Dublin Core de la página declaran explícitamente `CC BY-SA 3.0` y GFDL. Se comprobó la declaración de página y se incorporaron `declaredTranscriptionLicenseId` y `licenseEvidenceUrl` al candidato. El descubridor ahora conserva por separado `pageDeclaredTranscriptionLicenseId` y `siteDefaultTranscriptionLicenseId`; no interpreta la licencia por defecto del sitio como licencia específica de la obra. La atribución/share-alike CC BY-SA 3.0 sigue siendo obligatoria y la revisión final de derechos permanece pendiente.
## Tratamiento de derechos y licencias

Todos los registros nuevos permanecen en `candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review`. La inclusión en el catálogo no equivale a autorización de descarga ni de entrenamiento.

- Cada candidato conserva título, autor, año de publicación, año de fallecimiento, URL de evidencia de obra, URL de evidencia de autor y base jurisdiccional de Brasil.
- La edición italiana declara como expectativa de transcripción `CC-BY-SA-3.0`, distinta de la expectativa general `CC-BY-SA-4.0`; la obligación de atribución y compartir-igual debe preservarse si se confirma.
- La página japonesa tiene una historia de transcripción vinculada a Aozora Bunko; se exige revisar por separado derechos de obra, fuente de la transcripción y licencia de contribuciones.
- La edición china identifica una edición impresa histórica y varios responsables editoriales; la atribución y la capa de edición requieren revisión específica.
- El workflow solo consulta metadatos públicos para obtener `pageId`, `revisionId`, licencia declarada y estado. No descarga texto ni promueve candidatos a entrenamiento.

## Ejecución y validación

- Workflow: `DATA-148 — discover multilingual Wikisource page pins`.
- Salvaguardas unitarias de descubrimiento: correctas antes de iniciar las consultas.
- La comprobación posterior compara los conteos del informe con el catálogo vigente y exige identificadores exactos.
- El informe debe seguir indicando `sourceTextDownloaded=false`, `sourceRevisionHtmlDownloaded=false` y `trainingAuthorized=false`.

## Próximo paso

Revisar el informe de pins candidato por candidato. Solo las páginas con título, revisión, licencia de transcripción y derechos de obra verificados podrán pasar al manifiesto AI-revisado y a la adquisición privada. Los candidatos sin evidencia suficiente permanecen en espera o se descartan.


## Distinción entre catálogo candidato y manifiesto de entrenamiento

El catálogo metadata-only de 30 páginas/28 idiomas y sus pins exactos no es el manifiesto de entrenamiento. El manifiesto activo de adquisición asistida por IA es un conjunto distinto de 29 páginas/27 idiomas. La lista de candidatos no se incorpora automáticamente: cada página necesita revisión de derechos de obra y transcripción, licencia exacta, procedencia y filtro de privacidad. La adquisición/entrenamiento del manifiesto de 29 páginas sigue siendo una ejecución separada.
