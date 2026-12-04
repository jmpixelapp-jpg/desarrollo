> **ACLARACIÓN DE PRECEDENCIA — 4 de diciembre de 2026.** Esta ficha conserva el historial de autorizaciones y de DATA-154, pero contiene versiones y correcciones sucesivas que no deben leerse aisladamente. Para la autorización limitada vigente de descarga y uso privado de escritos externos en pruebas técnicas DATA-30 y validación posterior COMPRENSIÓN-30, consultar [DATA-162](DATA_162_DATA30_COMPREHENSION_TEST_CORPUS_PERMISSION_AND_GUARDS.md), que documenta la aprobación específica posterior del propietario. Esa excepción limitada prevalece solo para las operaciones que enumera; entrenamiento, perfiles, producto, redistribución y otros usos externos continúan prohibidos salvo autorización específica independiente. La regla general de referencia-only permanece en `PROJECT_PERMISSIONS.md` y `AGENTS.md`.
>
## CORRECCIÓN VIGENTE DEL PROPIETARIO — REFERENCIA Y DESARROLLO INDEPENDIENTE (2026-12-04)

Esta instrucción **sustituye y revoca cualquier autorización anterior más amplia** que pudiera interpretarse como permiso para incorporar material de terceros al producto o entrenar modelos con él.

El propietario permite consultar material de terceros, incluido material protegido por derechos de autor, **únicamente como referencia lícita para estudiar y desarrollar de manera independiente recursos y contenido originales del proyecto**. No se autoriza copiar, reproducir, traducir, adaptar, redistribuir, publicar ni incluir obras, corpus, diccionarios, traducciones, transcripciones, anotaciones, modelos/pesos o recursos derivados de terceros en el producto, sus paquetes o sus datasets. Tampoco se autoriza utilizarlos para entrenar o ajustar modelos del proyecto. Esta autorización no sustituye permisos de titulares ni excepciones legales aplicables.

Se pueden estudiar características generales no protegibles (patrones lingüísticos, reglas, estructuras gramaticales, frecuencias agregadas y técnicas) e implementarlas con código propio y contenido redactado desde cero, sin reproducir expresión protegida ni conjuntos sustanciales de las fuentes. Una paráfrasis, traducción, embedding o transformación no elimina automáticamente derechos de autor. Mantener procedencia y notas de auditoría.

**CC0 y dominio público verificado:** no quedan automáticamente autorizados para incorporación o entrenamiento; requieren aprobación específica documentada para el recurso y la operación concreta. Código, bibliotecas, runtimes y servicios de terceros conservan sus licencias propias. No volver a pedir autorización general para consulta lícita como referencia y desarrollo independiente; sí bloquear cualquier incorporación/entrenamiento que no tenga aprobación específica documentada.

---

# DATA-155 — autorización de textos externos para pruebas y recuperación de cobertura Wikisource

**Fecha de registro:** 2026-12-03 (hora local del propietario).  
**Área responsable:** Carpeta 2 — DATA-30.  
**Estado:** decisión de alcance documentada; inventario de huecos basado en una ejecución real.  
**Relacionado:** PR [#322 — DATA-154 Wikisource test-only acquisition](https://github.com/jmpixelapp-jpg/desarrollo/pull/322), ejecución [47261903682](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261903682).

## 1. Autorización explícita y alcance operativo

El propietario autoriza expresamente buscar en Internet, descargar, preparar y utilizar **textos escritos reales de dominio público verificable o cubiertos por licencias compatibles**, exclusivamente como material de prueba de adquisición, integridad, segmentación, observación y calidad de DATA-30.

La autorización no permite:
- incorporar estos textos externos al corpus original creado por el proyecto;
- etiquetarlos como textos propios, humanos revisados, gold o datos de autoría del propietario;
- utilizarlos para entrenamiento, ajuste de modelos o evaluación de producto bajo esta autorización específica;
- redistribuirlos ni publicarlos cuando la licencia no lo permita;
- ignorar restricciones, privacidad, atribución o condiciones ShareAlike.

Esta autorización específica se aplica a los textos descargados para las pruebas de DATA-30 y es más estrecha que cualquier permiso general que pudiera existir para otros experimentos del repositorio. En caso de duda, mantener el texto externo en el canal de pruebas privadas y no promoverlo a otra colección.

## 2. Comprobaciones obligatorias por obra y transcripción

Antes de aceptar una obra para el conjunto de pruebas, registrar y verificar por separado:

1. **Obra subyacente:** autoría, fecha de fallecimiento cuando aplique, primera publicación, edición concreta, jurisdicciones relevantes y evidencia de dominio público o licencia de la obra.
2. **Transcripción digital:** proveedor, página exacta, `pageId`, `revisionId`, fecha de revisión y licencia declarada por la plataforma. La obra subyacente PD no convierte automáticamente la transcripción en PD.
3. **Condiciones de uso:** licencia exacta, URL canónica, atribución y obligaciones de compartir igual; excluir NC/ND o licencia desconocida salvo permiso específico.
4. **Captura e integridad:** URL HTTPS de metadatos y revisión, idioma/tag exacto, fecha de captura, tamaño, hash SHA-256, transformaciones y resultado del observador.
5. **Separación:** almacenamiento privado fuera de Git; no registrar texto fuente, identificadores de documentos, hashes individuales o rutas privadas en informes públicos agregados.

Una página candidata, un catálogo o una ficha de obra no cuentan como documento adquirido. Una descarga real tampoco acredita por sí sola que los derechos estén certificados.

## 3. Resultado observado de DATA-154

La ejecución real del workflow [47261903682](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47261903682) terminó correctamente en CI y produjo este resultado de adquisición de prueba:

| Métrica | Resultado |
|---|---:|
| Obras/documentos descargados en staging privado | 19 |
| Idiomas base representados | 19/30 |
| Observador completo | 17 |
| Observador parcial | 2 |
| Idiomas sin representación | 11 |
| Derechos certificados | No; revisión independiente pendiente |

Idiomas sin representación en ese run: `zh`, `ru`, `nl`, `hi`, `ur`, `tr`, `fa`, `id`, `he`, `th`, `ta`.

El workflow de DATA-154 no incorporó los textos a DATA-30, no los destinó a entrenamiento y no abrió las puertas G-DATA-30/G-EXTRACT-30 ni COMPRENSIÓN-30. Esta evidencia es de una ruta aislada de prueba y no sustituye la aceptación de DATA-30.

## 4. Clasificación accionable de los 11 huecos

| Idioma | Evidencia o pista localizada | Estado correcto / acción |
|---|---|---|
| Chino mandarín (`zh`) | La página canónica [阿Q正传](https://zh.wikisource.org/zh-hans/阿Q正传) muestra a 鲁迅 y fecha 1921-12; la entrada anterior con caracteres de ancho completo devolvió menos de 120 puntos de código en el extractor. | **Candidato de recuperación.** Corregir el título canónico y validar metadatos, HTML de revisión exacta, licencia de transcripción y tamaño extraído. No contar hasta repetir la descarga real. |
| Ruso (`ru`) | [Евгений Онегин (Пушкин)/1837 (ДО)](https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)) presenta una edición identificada como 1837 y el autor А. С. Пушкин (1799–1837). | **Candidato de recuperación.** Validar por API la licencia de transcripción y descargar la revisión exacta. No sustituir la evidencia de edición por la fecha de creación de la obra. |
| Neerlandés (`nl`) | [Max Havelaar](https://nl.wikisource.org/wiki/Max_Havelaar) identifica una impresión de Rotterdam de 1881; el run falló por timeout. | **Reintento técnico prioritario.** Consultar la revisión/licencia exactas y reintentar con backoff y ritmo compartido entre las llamadas de metadatos y HTML. |
| Hebreo (`he`) | La lista candidata del importador incluye el poema הַכְנִיסִינִי תַּחַת כְּנָפֵךְ (Bialik, 1905); la ejecución terminó en timeout. | **Reintento técnico prioritario.** Validar la edición y licencia en la API; no contar una página de autor como texto. |
| Tamil (`ta`) | La lista candidata incluye கண்ணன் பாட்டு (Subramania Bharati, edición declarada 1917); la ejecución terminó en timeout. | **Reintento técnico prioritario.** Validar edición y licencia de transcripción, y confirmar extracción sustantiva. |
| Hindi (`hi`) | La pista भारत-दुर्दशा/भारतेंदु-नाटकावली tiene indicios de impresión histórica, pero la transcripción localizada declara CC BY-SA y la edición requiere revisión. | **Pendiente de derechos y edición.** No descargar/aceptar hasta resolver la obligación ShareAlike y la edición exacta; no saltar el filtro de licencia. |
| Urdu (`ur`) | Se localizó una página de دیوان غالب y referencias a ediciones de Nawal Kishore Press, pero no se acreditó el año exacto de la edición/transcripción. | **Pendiente de verificación.** Encontrar una edición datada y una licencia de transcripción admisible. |
| Turco (`tr`) | Se localizó un escaneo PDF de İntibah (1900), pero no una transcripción textual HTML de esa misma edición con licencia comprobada. | **Pendiente de formato y derechos.** El importador HTML no debe tratar el PDF como texto extraído; obtener transcripción verificable o preparar un flujo distinto sujeto a revisión. |
| Persa (`fa`) | La transcripción localizada de بوستان سعدی señala edición de 1937 y aviso de derechos reservados. | **Bloqueado por la edición/licencia actual.** No descargarla ni buscar eludir el aviso; localizar otra edición y transcripción compatibles. |
| Indonesio (`id`) | Se encontró un escaneo PDF de Hikajat Soeltan Taboerat (1901), pero la procedencia de la edición, autoría y licencia de cualquier transcripción aún no están completamente acreditadas. | **Pendiente de verificación.** No tratar el escaneo como transcripción licenciada ni inferir idioma/autoría desde el título. |
| Tailandés (`th`) | Una edición moderna de พระอภัยมณี (1964) no es equivalente a una transcripción antigua PD; hay además una pista biográfica de 1927 que no equivale a la obra narrativa buscada. | **Pendiente de obra equivalente.** Encontrar un texto tailandés histórico con edición identificable y licencia digital admisible; no sustituir una novela por una biografía sin registrarlo como otro tipo de texto. |

Las pistas anteriores sirven para orientar una nueva inspección; **no** son certificaciones legales, aprobaciones de licencia ni registros de adquisición. Toda licencia de transcripción se debe leer desde los metadatos de la revisión exacta que vaya a descargarse.

## 5. Hallazgo técnico comunicado al responsable de DATA-154

En revisión de la rama de PR #322 se identificó que la solicitud de metadatos utiliza el objeto compartido `requestPacingState`, pero la solicitud del HTML de la revisión llama a `fetchWikisourceWithRetry` sin pasar ese mismo estado. Por ello, el intervalo mínimo no se conserva entre los dos endpoints de una misma obra.

Se dejó un comentario de revisión en PR #322 (review ID `6182936922`) solicitando:
- pasar el mismo `requestPacingState` a la petición HTML;
- agregar una prueba de orquestación que verifique el tiempo entre ambos endpoints;
- corregir la página canónica de chino y reintentar las entradas con timeout.

Esta nota registra la observación y el aviso; la corrección solo se considerará realizada después de comprobar el cambio y la CI del nuevo HEAD.

## 6. Siguiente orden de ejecución

1. Repetir `zh` usando la página canónica `阿Q正传` y validar que la extracción supere el mínimo sin pérdida del texto.
2. Reintentar `nl`, `he` y `ta` con el limitador de frecuencia compartido y backoff.
3. Completar la verificación de edición y derechos de `ru`; luego descargar su revisión exacta.
4. Mantener `hi`, `ur`, `tr`, `fa`, `id` y `th` bloqueados hasta resolver los requisitos específicos descritos en la matriz.
5. Publicar informes solo agregados; conservar los textos y recibos detallados en el espacio privado.
6. No alterar los contadores DATA-30 ni los gates por la ejecución de pruebas externas.

## 7. Regla de aceptación

El objetivo de este flujo es disponer de pruebas escritas reales, con licencia y procedencia comprobadas, útiles para ejercitar el recorrido de DATA-30. No se declarará “30/30” hasta que existan 30 adquisiciones reales y verificadas bajo este contrato. Aun así, el conjunto externo de pruebas seguirá separado del corpus original DATA-30 y no habilitará COMPRENSIÓN-30 por sí solo.


## 7. Aclaración de alcance posterior — autorización permanente de incorporación al producto (2026-12-04)

Esta ficha documenta el alcance de **una ejecución histórica concreta de pruebas** (DATA-154). La expresión «solo para pruebas» de sus secciones 1–3 describe exclusivamente ese lote y su destino en aquella ejecución; no constituye una prohibición general ni limita autorizaciones posteriores del propietario.

El propietario confirmó expresamente el 2026-12-04 que el permiso permanente de [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) incluye utilizar e incorporar al producto final textos, corpus, diccionarios, traducciones, anotaciones, transcripciones, modelos/pesos y otros recursos lingüísticos de terceros, siempre que la licencia exacta permita el uso, transformación y forma de distribución previstos. Por tanto, queda supersedida cualquier lectura de esta ficha que prohíba globalmente la incorporación de recursos externos al producto.

Los 19 documentos históricos de DATA-154 no cambian de clasificación por esta aclaración: siguen siendo material de prueba y no pasan automáticamente a entrenamiento, gold o producto. Para nuevas adquisiciones, declarar la finalidad autorizada real y aplicar la revisión de derechos por obra y transcripción, licencia, atribución, privacidad, integridad, idioma/variante y SHA-256. CC0/dominio público verificable y CC BY con atribución pueden utilizarse conforme a sus términos; CC BY-SA requiere revisión documentada; NC/ND, licencias desconocidas o restricciones incompatibles permanecen bloqueadas para el uso afectado. No se requiere volver a pedir autorización general al propietario.

Esta aclaración no autoriza copiar código fuente, software, bibliotecas, runtimes o servicios de terceros sin una licencia/permiso propio, ni permite ignorar condiciones de acceso, privacidad o redistribución.


## Corrección vigente del alcance (2026-12-04)

La autorización amplia citada en versiones anteriores queda revocada. Los materiales protegidos por derechos de autor se consultan únicamente como referencia lícita para desarrollar recursos originales e independientes. No copiar, incorporar al producto, redistribuir ni entrenar/ajustar modelos con esos materiales. Los 19 documentos históricos DATA-154 siguen siendo solo material de prueba y no se reclasifican. CC0/dominio público requieren aprobación específica documentada antes de incorporación o entrenamiento.


## Binding correction — owner rule dated 2026-12-04

This historical DATA-154 test record does not authorize future copying, training, product integration, or redistribution. The current policy is [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md): third-party copyrighted material may be consulted only as lawful reference for independent original development. The 19 historical documents remain classified as test material for that past execution and must not be promoted into training, gold, or product datasets. CC0/public-domain resources also require specific documented approval before training or product incorporation. Any earlier wording in this file that appears to grant broader permission is superseded.
