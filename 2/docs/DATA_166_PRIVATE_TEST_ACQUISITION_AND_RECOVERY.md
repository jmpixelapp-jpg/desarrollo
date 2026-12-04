# DATA-166 — adquisición privada y recuperación de escritos en 30 idiomas

**Fecha:** 4 de diciembre de 2026  
**Rama:** `integration/data166-clean-mainline-20261204`, rama limpia basada en main que incorpora DATA-162 y DATA-166  
**Propósito:** pruebas privadas de adquisición, extracción, observación y trazabilidad DATA-30; validación posterior COMPRENSIÓN-30  
**Autorización:** `OWNER-APPROVED-TEST-CORPUS-2026-12-03`  
**Estado:** CI y adquisición real DATA-166 completadas en verde; 25/30 idiomas representados en el último lote de prueba. La revisión sustantiva de derechos y la aceptación lingüística humana siguen pendientes.

## 1. Evidencia de partida

La ejecución real más reciente de DATA-165 fue el workflow [#47281313962](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281313962). Descargó **20 documentos** para 20/30 idiomas base; el observador real completó 18 y marcó 2 parciales, sobre 936.052 puntos de código. Los diez ausentes fueron `zh`, `ru`, `nl`, `hi`, `ur`, `tr`, `fa`, `id`, `he` y `no`. El artefacto agregado [#15815443107](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281313962/artifacts/15815443107) excluyó textos fuente, IDs y hashes por documento. La ejecución comprobó la licencia de transcripción contra una allowlist, pero dejó pendientes los derechos sustantivos de las obras.

## 2. Correcciones funcionales

- Metadatos y HTML de la revisión exacta comparten un único estado del limitador; se evita reiniciar la frecuencia entre endpoints.
- Se reintentan 408/429/500/502/503/504 y errores transitorios de red con backoff acotado y respeto de `Retry-After`.
- Reloj y espera inyectables permiten probar la coordinación real sin depender de tiempos de pared.
- El manifiesto exige el identificador exacto de autorización DATA-162 antes de consultar la red.
- Los resultados conservan estado y motivo por idioma; los logs públicos no imprimen texto, IDs ni hashes por documento.
- Los escritos se guardan solo en `.private-training-corpus/wikisource-test-only/`, ignorado por Git. CI publica exclusivamente el informe agregado.

## 3. Recuperación y revisión de fuentes

- `zh`: vuelve al título canónico simplificado `阿Q正传` de Lu Xun (publicación 1921), para comprobar de nuevo la extracción del texto.
- `ru`: capítulo 1 de la edición 1837 de `Евгений Онегин`; la página identifica a Pushkin (1799–1837) y la publicación inicial de 1825. Se requiere validar licencia y revisión exacta vía API.
- `nl`: `Max Havelaar/Manuscriptindeling/Deel 29`, texto según la quinta impresión de 1881; segmento acotado para evitar el timeout del libro completo.
- `he`: `הכניסיני תחת כנפך`, página hebrea fechada en 1905; falta validar la licencia de transcripción por API.
- `no`: `Et Dukkehjem`, Wikisource declara publicación en 1879 y atribuye el texto a Henrik Ibsen; la propia página advierte que requiere limpieza y que la versión electrónica procede de Projekt Runeberg. Solo cuenta si la licencia de transcripción pasa la allowlist y el observador completa.
- `th`: `นิราศเมืองเพชร`, candidato vinculado a una compilación de 1923; la correspondencia de la transcripción con esa edición sigue en revisión.


- `hi`: se incorpora `निर्मला/१`, primer capítulo de *Nirmala* de Premchand. El índice del ejemplar enlazado informa fecha de publicación de 1928, autor Premchand (1880–1936), obra en hindi y licencia Public Domain Mark para el escaneo; la página del capítulo contiene texto hindi real, referencia oldid `498488` y declara CC BY-SA para la transcripción. El candidato supera el filtro conservador 2026 (autor fallecido en 1936; publicación/edición 1928). Pendiente: que la API MediaWiki devuelva licencia exacta admitida y que el observador complete la extracción. Evidencia: [índice del ejemplar](https://hi.wikisource.org/wiki/चित्र:निर्मला.djvu), [capítulo HTML y revisión](https://hi.wikisource.org/wiki/निर्मला/१).

### Candidatos que se mantienen bloqueados

- La alternativa hindi anterior `भारतेंदु-नाटकावली/६–भारत दुर्दशा` permanece rechazada: la edición del escaneo es de 1935, aunque incluya una fecha interna anterior. Se reemplaza por el candidato verificable `निर्मला/१` de 1928.
- `id`: Wikisumber muestra capítulos de `Azab dan Sengsara`; la bibliografía oficial identifica primera publicación en 1921 y al autor fallecido en 1940, pero todavía no se demostró que la transcripción concreta corresponda a esa edición.
- `ur`, `tr` y `fa`: los candidatos actuales requieren un flujo PDF/manuscrito separado, comprobación del ejemplar y revisión de derechos; no se fuerzan en el importador HTML ni se ejecuta OCR indiscriminado.

Referencias de verificación por idioma: [página hindi](https://hi.wikisource.org/wiki/भारतेंदु-नाटकावली/६–भारत_दुर्दशा), [índice de autor Bharatendu (1850–1885)](https://hi.wikisource.org/wiki/लेखक:भारतेन्दु_हरिश्चंद्र), [ficha de volumen de 1935](https://hi.wikisource.org/wiki/विषयसूची:भारतेंदु_नाटकावली.djvu), [Wikisumber — Azab dan Sengsara](https://id.wikisource.org/wiki/Azab_dan_Sengsara), [base bibliográfica oficial indonesia — obra (1921)](https://dapobas.kemendikdasmen.go.id/home?id=838&show=isidata), [Badan Bahasa — autor (1940)](https://dapobas.kemendikdasmen.go.id/home?id=1181&show=isidata), [hebreo — fecha de 1905](https://he.wikisource.org/wiki/הכניסיני_תחת_כנפך), [noruego — fecha y origen de la transcripción](https://no.wikisource.org/wiki/Et_Dukkehjem), [neerlandés — quinta impresión de 1881](https://nl.wikisource.org/wiki/Max_Havelaar/Manuscriptindeling/Deel_29), [ruso — capítulo de la edición 1837](https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)/Глава_1).


### Candidatos alternativos identificados para la ruta separada de escaneo/PDF

- `fa`: Wellcome Collection cataloga *The Gulistan of Shaik Saday: a complete analysis of the entire Persian text* (Calcutta, 1861), atribuido a Saadi y R. P. Anderson, con Public Domain Mark y lenguas Persian/English; describe 592 páginas. Es una fuente mucho mejor que la edición moderna de 1937 con aviso de derechos reservados, pero es un escaneo de libro bilingüe, no una transcripción HTML. Debe revisarse portada, alcance de los derechos de la traducción inglesa, extracción de la parte persa, calidad de caracteres y licencia/uso del escaneo antes de crear una tarea PDF privada. Referencia: [Wellcome Collection, ficha 1861](https://identity.wellcomecollection.org/works/ugb2msuz).
- `ur`: el portal Urdu in Translation identifica una transcripción página a página de una sección de *Āb-e ḥayāt* basada en el ejemplar de Lucknow, Ihsan Book Depot, 1900, con el escaneo de Toronto disponible en Internet Archive. La obra se publicó inicialmente en 1880 y la edición académica de 1982 se basa en la segunda edición revisada y ampliada de 1883. Sin embargo, la página de transcripción no declara una licencia de reutilización para la transcripción digital; la obra antigua y la copia escaneada no bastan por sí solas para aprobar ese texto en DATA-166. Se mantiene `pending-source-verification` hasta encontrar una transcripción con licencia inequívoca o trabajar desde un escaneo bajo una ruta autorizada separada. Referencias: [procedencia de la transcripción de 1900](https://www.urduintranslation.com/works/aab-e-hayat-ghalib/1?lang=en), [análisis de ediciones 1880/1883/1907](https://dsal.uchicago.edu/books/PK2155.H8413/0003tran.html).

## 4. Criterios de aceptación

1. Typecheck/build y suite completa de Área 2 en verde.
2. Prueba de orquestación que demuestre el intervalo compartido entre metadatos y HTML.
3. Pruebas de reintento de red/HTTP transitorio y de rechazo del manifiesto sin autorización exacta.
4. Adquisición real con pageId/revisionId, licencia de transcripción admitida y observador real.
5. Recuento por idioma basado solo en descargas reales y observaciones completas/parciales; el manifiesto no es cobertura.
6. Informe agregado sin manuscritos, identificadores privados ni hashes individuales.
7. Derechos de obra, edición y transcripción sujetos a revisión independiente; DATA-30, G-DATA-30, G-EXTRACT-30, runtime y COMPRENSIÓN-30 no cambian.

## 5. Comando

```sh
npm run prepare:wikisource-test-corpus -- --dataset-version 2026-12-04
```

El staging permanece en el workspace privado temporal del runner y se elimina al terminar la campaña. Ningún JSONL/texto fuente se incorpora a Git o a artefactos públicos.


## 6. Resultado real DATA-166 — workflow #47288704894

La validación ejecutó typecheck/build de Área 2, la suite completa (**1.221/1.221 pruebas**) y la descarga real secuencial dentro del runner privado. Resultado agregado de esa primera ejecución: **24 escritos descargados realmente en 24/30 idiomas base**; observador real **22 completos y 2 parciales**; **1.054.384 puntos de código** procesados. La API entregó pageId/revisionId para cada registro adquirido, las licencias de transcripción pasaron la allowlist y la atribución se conservó. El informe declara `rightsCertified=false` y `humanRightsReview=pending`: eso no equivale a certificación jurídica ni de naturalidad nativa.

Faltaron seis idiomas base: `zh`, `ur`, `tr`, `sv`, `fa` e `id`. Causas verificadas: `zh` no alcanzó el mínimo de extracción HTML; `sv` agotó el timeout; `ur` no tiene licencia de reutilización de transcripción identificada y falta emparejar la edición exacta; `tr` solo tiene un escaneo 1900 sin página de transcripción verificable; `fa` requiere un proceso PDF independiente; `id` aún no enlaza la transcripción con la edición histórica exacta. Estos huecos no se sustituyeron por candidatos o textos sintéticos.

**Evidencia:** workflow [#47288704894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47288704894); artefacto agregado [#15819481069](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47288704894/artifacts/15819481069) (2.725 bytes). El artefacto solo contiene métricas y estados; el JSONL con textos permaneció en el workspace privado temporal del runner y no se publicó.

**Separación confirmada:** efecto `none` en inventario DATA-30, G-DATA-30, G-EXTRACT-30, runtime, cobertura de entrenamiento externo y COMPRENSIÓN-30. La adquisición de prueba no habilita interpretación ni entrenamiento.



### Sueco (sv) — sustitución de la página extensa que agotó el tiempo

Se conserva el dato histórico del workflow #47288704894 (sv timeout), pero la fila de prueba se reemplazó por `Jerusalem/Kapitel 18`, capítulo del volumen II de *Jerusalem* (1902), de Selma Lagerlöf (1858–1940). La página contiene texto sueco y declara CC BY-SA; la autora lista *Jerusalem* como obra de 1901–1902 y Litteraturbanken identifica el volumen II de 1902. El candidato supera el filtro conservador, pero no se cuenta aún: la siguiente adquisición debe comprobar pageId/revisionId, allowlist y observador real.

Fuentes: [capítulo Wikisource](https://sv.wikisource.org/wiki/Jerusalem/Kapitel_18), [autor y años de las obras](https://sv.wikisource.org/wiki/F%C3%B6rfattare:Selma_Lagerl%C3%B6f), [ejemplar de 1902](https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemII/sida/III/etext).

### Chino (zh) — reemplazo por fuente original de 1922

Se reemplaza el candidato chino anterior (extracción HTML menor al mínimo) por `匆匆` de Zhu Ziqing. La página de Wikisource identifica al autor, la fecha de creación (28 de marzo de 1922) y la publicación original del 11 de abril de 1922 en el número 3 del suplemento literario de *Shishi Xinbao*; describe que el texto cierra con la fecha/lugar de escritura. La ficha declara dominio público y la transcripción CC BY-SA 4.0. El autor murió en 1948; publicación y edición se registran en 1922 y pasan el filtro BR/US conservador. La nueva ejecución debe confirmar pageId/revisionId, licencia API y observador real antes de contarlo.

Fuentes: [texto original y atribución de publicación](https://zh.wikisource.org/zh-hans/匆匆), [ficha biográfica de Zhu Ziqing](https://zh.wikisource.org/zh-hans/Author:朱自清).

### Sueco (sv) — capítulo acotado para evitar el timeout

Se reemplaza la página completa de `Gösta Berlings saga` por `Jerusalem/Kapitel 18`, capítulo del volumen II de *Jerusalem* (1902) de Selma Lagerlöf (1858–1940). La página contiene texto sueco real y declara CC BY-SA; el índice de autora fecha *Jerusalem* en 1901–1902 y el ejemplar de Litteraturbanken identifica el volumen II como edición de 1902. La nueva ejecución debe confirmar pageId/revisionId, licencia API y observador real.

Fuentes: [capítulo Wikisource](https://sv.wikisource.org/wiki/Jerusalem/Kapitel_18), [autor/fechas](https://sv.wikisource.org/wiki/F%C3%B6rfattare:Selma_Lagerl%C3%B6f), [edición de 1902](https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemII/sida/III/etext).
### Persa (fa) — texto HTML de la edición de París de 1857

Se sustituye la vía PDF prevista para Golestán por la transcripción HTML de *Mantiq al-Tayr* (`منطق‌الطیر`). La página de Wikisource identifica a Farid al-Din Attar como autor, al editor Garcin de Tassy, la imprenta real de París y la fecha de 1857; declara la obra en dominio público en Irán y EE. UU., proporciona oldid 172085 y licencia CC BY-SA para el texto transcrito. Encyclopaedia Iranica sitúa la muerte de Attar en 1221. El registro utiliza 1857 como primera edición impresa y edición fuente del ejemplar, no como fecha de composición. Pendiente de descarga API, validación de licencia y observación real: [edición 1857 y derechos](https://fa.wikisource.org/wiki/منطق‌الطیر), [biografía de Attar](https://www.iranicaonline.org/articles/attar-farid-al-din-poet/).
### Turco (tr) — página transcrita de la edición exacta de 1897

Se reemplaza el candidato PDF no transcrito de *İntibah* por la página HTML ya transcrita `Sayfa:Mai ve Siyah (1897).pdf/7`. El índice del ejemplar identifica título, año 1897, imprenta 'Âlem Matbaası y lugar de impresión Estambul; la página 7 contiene texto turco real y declara que fue transcrita, con revisión oldid 160363 y licencia CC BY-SA. La obra de Halit Ziya Uşaklıgil (1865–1945) es dominio público conforme a la ficha de la edición otomana; el umbral conservador de publicación anterior a 1931 también se cumple. La siguiente ejecución debe confirmar pageId/revisionId, licencia API y observador real: [página transcrita 7](https://tr.wikisource.org/wiki/Sayfa:Mai_ve_Siyah_(1897).pdf/7), [índice exacto 1897](https://tr.wikisource.org/wiki/Dizin:Mai_ve_Siyah_(1897).pdf), [biografía de Halit Ziya](https://islamansiklopedisi.org.tr/usakligil-halit-ziya).
### Indonesio (id) — *Student Hidjo*, serial 1918 y edición en libro de 1919

Se sustituye la alternativa de escaneo *Mata Gelap* por la transcripción HTML completa de `Student Hidjo`. La Enciclopedia de Literatura del Ministerio de Educación de Indonesia declara que la novela apareció primero como serial en el diario *Sinar Hindia* en 1918 y se publicó en libro en Semarang en 1919 por N.V. Boekhandel en Drukkerij Masman & Stroink. La página de Wikisumber ofrece capítulos con texto indonesio/malayo histórico y licencia CC BY-SA; su ficha de autor fecha a Marco Kartodikromo (1890–1932) y señala que la obra está en dominio público en Indonesia. El manifiesto conserva 1918 como primera publicación y 1919 como edición impresa concreta. La adquisición real debe confirmar pageId/revisionId, la licencia exacta de la transcripción y la extracción completa antes de contarla: [texto Wikisumber](https://id.wikisource.org/wiki/Student_Hidjo), [evidencia bibliográfica oficial](https://ensiklopedia.kemendikdasmen.go.id/sastra/artikel/Student_Hidjo), [autor y estado de derechos](https://id.wikisource.org/wiki/Pengarang:Marco_Kartodikromo).

## 7. Revalidación final DATA-166 — workflow #47292572340

La repetición posterior a la ampliación del manifiesto terminó en **success** en el workflow [#47292572340](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340). El build/typecheck de Área 2 pasó; la suite completa pasó **1.226/1.226 pruebas**; la adquisición real descargó y procesó **25 documentos en 25/30 idiomas base**, con **23 observaciones completas y 2 parciales** y **1.000.328 puntos de código**. Para los 25 registros se capturaron pageId/revisionId y la licencia de transcripción pasó la allowlist; la atribución se conservó cuando era requerida.

El informe agregado [#15820806523](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47292572340/artifacts/15820806523) (2.335 bytes) contiene métricas y estados solamente. Los textos permanecieron en staging privado temporal; no se publicaron JSONL, manuscritos, IDs ni hashes individuales. `rightsCertified=false` y `humanRightsReview=pending`: la licencia de transcripción técnica no sustituye la revisión de derechos de obra/edición ni la revisión lingüística nativa.

**Cinco idiomas sin adquisición en esta revalidación:**
- `ru`, `nl`, `fa` y `ro`: timeout de los endpoints de Wikisource tras el presupuesto de reintentos.
- `ur`: se mantiene pendiente de fuente y derechos porque la licencia de reutilización de la transcripción digital no está declarada.

Los candidatos chino (`zh`), sueco (`sv`), turco (`tr`) e indonesio (`id`) sí se adquirieron con revisión exacta y licencia allowlisted en esta ejecución. La adquisición técnica permanece aislada: efecto `none` en DATA-30, G-DATA-30, G-EXTRACT-30, runtime/producto, cobertura de entrenamiento externo y COMPRENSIÓN-30.

## 8. Reemplazos de timeout para la siguiente adquisición DATA-166

Los cuatro timeouts de la revalidación 25/30 se sustituyen por páginas o fragmentos de menor tamaño y con edición concreta mejor documentada:

- **Ruso (ru):** reemplaza el capítulo largo de *Eugene Onegin* por «Воды глубокие» de Pushkin, cuatro versos; creación 1833–1835 y primera publicación 1930 en la edición de «Красная Нива», vol. II, p. 222. El texto se imprime a partir del autógrafo. Autor fallecido en 1837. Evidencia: [Wikisource](https://ru.wikisource.org/wiki/Воды_глубокие_(Пушкин)).
- **Neerlandés (nl):** sustituye el segmento de *Max Havelaar* por «Een liedje aan een jong student», poema breve del volumen *De dichtwerken van P.A. de Génestet* (Amsterdam, Gebroeders Kraay, 1877). P.A. de Génestet vivió 1829–1861. Evidencia: [página del poema](https://nl.wikisource.org/wiki/De_G%C3%A9nestet/Een_liedje_aan_een_jong_student); [biografía KB](https://www.kb.nl/themas/nederlandse-poezie/dichters-uit-het-verleden/pa-de-genestet-1829-1861/pa-de-genestet-biografie).
- **Persa (fa):** sustituye la página completa de *Mantiq al-Tayr* por el capítulo `منطق‌الطیر/فی نعت سیدالمرسلین`, dentro del testimonio impreso en París en 1857. Mantiene autor, año de edición y licencia del testimonio; la API debe comprobar la licencia efectiva en esta subpágina. Evidencia: [capítulo](https://fa.wikisource.org/wiki/منطق‌الطیر/فی_نعت_سیدالمرسلین), [ejemplar y derechos](https://fa.wikisource.org/wiki/منطق‌الطیر).
- **Rumano (ro):** sustituye *Luceafărul* por «Somnoroase păsărele», poema breve de Eminescu incluido por primera vez en el volumen *Poesii* aparecido en diciembre de 1883, con 1884 en la portada. Eminescu murió en 1889. Evidencia: [texto Wikisource](https://ro.wikisource.org/wiki/Somnoroase_păsărele...), [registro bibliográfico de la primera edición](https://agerpres.ro/documentare/2024/06/15/documentar-135-de-ani-de-la-moarte-a-poetului-national-al-romanilor-15-iunie--1313381), [biografía/cronología](https://eminescuipotesti.ro/posts/date-diografice-).

Son nuevos candidatos de reintento, no adquisiciones. La siguiente ejecución debe confirmar pageId/revisionId, licencia de transcripción allowlisted, atribución y observador real antes de incrementar el contador.