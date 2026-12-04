# DATA-165 — recuperación de candidatos HTML para DATA-154

**Fecha:** 4 de diciembre de 2026  
**Rama:** `area2/data165-recover-wikisource-html-gaps`  
**Base:** PR #322 (DATA-154), sin modificar su rama de trabajo  
**Alcance:** manifiesto separado de pruebas; candidatos Wikisource HTML para idiomas con fallo técnico o fuente reemplazada  
**Estado:** seis candidatos recuperados/reemplazados; adquisición real pendiente de la ejecución actualizada; derechos sustantivos y revisión humana pendientes

## Resultado real anterior

La primera ejecución de DATA-165 (workflow [#47278501784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278501784), artefacto agregado [#15813863939](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47278501784/artifacts/15813863939)) obtuvo 21 páginas en 21/30 idiomas, con 19 observaciones completas y 2 parciales. El pipeline comprobó pageId/revisionId y licencia de transcripción; el informe público no incluyó manuscritos, IDs ni hashes individuales.

Los idiomas ausentes en esa ejecución fueron: `zh`, `ko`, `hi`, `ur`, `tr`, `fa`, `id`, `el`, `da`. Las razones privadas agregadas indicaron: `zh` extracción menor al mínimo; `ko`, `el`, `da` timeout; `hi`, `ur`, `tr`, `fa`, `id` sin evidencia fuente/edición suficiente.

## Candidatos de esta actualización

| Idioma | Cambio | Evidencia de obra/edición | Motivo |
|---|---|---|---|
| Chino (`zh`) | Sustituye *阿Q正传* por *故乡* de Lu Xun | [Wikisource — 故乡](https://zh.wikisource.org/zh-hans/故乡): primera publicación indicada en enero/mayo de 1921; [autor](https://zh.wikisource.org/zh-hans/Author:鲁迅), 1881–1936 | Evita el alias/redirección anterior que producía extracción menor al mínimo. Sigue pendiente comprobar revisión REST y extracción real |
| Ruso (`ru`) | Conserva el capítulo 1 de *Евгений Онегин* | [Capítulo, edición 1837](https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)/Глава_1) | Se descargó en la primera ejecución DATA-165 |
| Neerlandés (`nl`) | Conserva *Max Havelaar*, Deel 29 | [Segmento de la quinta impresión de 1881](https://nl.wikisource.org/wiki/Max_Havelaar/Manuscriptindeling/Deel_29) | Se descargó en la primera ejecución; limita el tamaño en comparación con el libro completo |
| Tailandés (`th`) | Conserva *นิราศเมืองเพชร* | [Texto HTML](https://th.wikisource.org/wiki/นิราศเมืองเพชร) y [volumen de 1923](https://th.wikisource.org/wiki/ไฟล์:ประชุมนิราศ_(๒)_-_๒๔๖๖.pdf) | Se descargó en la primera ejecución; debe confirmarse que la transcripción corresponde a esa edición |
| Griego (`el`) | Sustituye el himno extenso por *Η καταστροφή των Ψαρών* | [Poema](https://el.wikisource.org/wiki/Η_καταστροφή_των_Ψαρών); [índice del autor](https://el.wikisource.org/wiki/Συγγραφέας:Διονύσιος_Σολωμός), que lo fecha en 1824 y registra la vida de Solomos (1798–1857) | Reduce volumen después del timeout; debe alcanzar el mínimo de texto del descargador |
| Danés (`da`) | Sustituye *Den lille Havfrue* por *Nattergalen* | [Texto](https://da.wikisource.org/wiki/Nattergalen); [índice de Hans Christian Andersen](https://da.wikisource.org/wiki/Forfatter:Hans_Christian_Andersen), vida 1805–1875 y obra fechada en 1843 | Reduce volumen después del timeout |

## Idiomas aún bloqueados

- `hi`: la antología digital examinada parece corresponder a una edición posterior (Samvat 1992, aproximadamente 1935), aunque su introducción cite una edición de 1883. No usarla como prueba de una edición anterior sin separar y verificar la edición del texto concreto.
- `ur`: existen poemas de Ghalib transcritos en Wikisource, pero la página indica una compilación moderna de voluntarios; el escaneo histórico de 1879 todavía no está ligado a esa transcripción.
- `tr`: el archivo *İntibah.pdf* es de 1900 y de dominio público según su ficha, pero la página de transcripción `Sayfa:İntibah.pdf/2` aparece como “Metinsiz” (sin texto); no cuenta como texto HTML adquirido.
- `fa`: la edición digital de *Golestan* que se localizó lleva “حقّ طبع محفوظ” (derechos reservados) y fecha 1937; el manuscrito escaneado de 1808 no está aún conectado a una transcripción utilizable.
- `id`: el índice de autor indica primera edición de *Azab dan Sengsara* en 1920 y muerte de Merari Siregar en 1941, pero la página de texto no identifica aún de forma inequívoca la edición de la transcripción; se mantiene pendiente en lugar de atribuir una edición sin prueba.
- `ko`: el texto de 30 capítulos sufrió timeout. El índice del escaneo de 1920 señala que todavía necesita capa OCR; no se debe tratar el PDF como HTML ni realizar OCR indiscriminado.

## Prueba de regresión

`wikisource-test-corpus.test.mjs` lee el manifiesto de producción y verifica para los seis candidatos:
- registro base y tag exacto;
- título de página y edición esperados;
- fechas dentro del filtro conservador;
- evidencia HTTPS;
- elegibilidad del filtro de fechas.

La prueba valida metadatos, no una descarga. Solo el workflow puede acreditar que se descargó una revisión, se validó la licencia REST y se procesó suficiente texto con el observador real.

## Límites y criterios de cierre

1. Candidatura no equivale a certificación jurídica ni lingüística.
2. La licencia de transcripción y los derechos de la obra, traducción y edición se revisan por separado.
3. Los textos adquiridos siguen aislados en el workspace privado, fuera de Git, DATA-30, entrenamiento, runtime y producto.
4. No se infieren variantes regionales ni se incrementa la cobertura de los 97 tags.
5. Los PDFs `ur`, `tr`, `fa` y `ko` requieren un flujo separado y específico, no el importador HTML.
6. Los idiomas pendientes permanecen pendientes; no se sustituyen por textos sintéticos ni por filas de catálogo.

**Siguiente evidencia requerida:** nueva ejecución DATA-154 sobre el manifiesto actualizado y revisión del informe agregado por idioma.
