# DATA-175 — revisión y prueba de acceso a fuente sueca Litteraturbanken

**Fecha:** 4 de diciembre de 2026  
**Idioma objetivo:** sueco (`sv`)  
**Fuente candidata:** Litteraturbanken, *Bannlyst. En berättelse* (Albert Bonniers förlag, Stockholm, 1918)  
**Estado:** bloqueada para adquisición automatizada; el runner recibe el shell genérico, no el e-text  
**Uso propuesto:** pruebas privadas DATA-163 exclusivamente

## 1. Identificación y procedencia

- Obra: *Bannlyst. En berättelse*.
- Autora: Selma Lagerlöf.
- Edición indicada por la fuente: Albert Bonniers förlag, Stockholm, 1918.
- Identificador persistente del e-text: `urn:nbn:se:lb-lb12466589-etext`.
- Página de información y derechos: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/355/etext?om-boken=
- E-text de la primera página que el probe comprobará: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/1/etext

Litteraturbanken declara que la edición digital se basa en la edición de 1918, que la e-book no conoce restricciones de copyright y que su e-text se publica bajo CC0. La página pide citar a Litteraturbanken al reutilizarlo. También afirma que no se hicieron cambios respecto al original, pero en la misma ficha lista tres pares de comparación/lectura en las páginas 126 y 342. Esos tres renglones deben entenderse y cotejarse antes de elevar la fuente a muestra aprobada; no se va a asumir que la frase general elimina la necesidad de revisar las notas específicas.

## 2. Revisión de derechos preliminar

Svenska Akademien registra que Selma Lagerlöf falleció el 16 de marzo de 1940. Bajo el artículo 41 de la Lei brasileira 9.610/1998, el plazo patrimonial de 70 años contado desde el 1 de enero posterior al fallecimiento terminó el 31 de diciembre de 2010; la obra subyacente entró en dominio público en Brasil el 1 de enero de 2011. Litteraturbanken declara de forma separada CC0 para el e-text que aporta.

Esta revisión es un cribado documental del proyecto y no constituye dictamen jurídico. Antes de aceptar el texto, se deben revisar los tres renglones editoriales visibles, la identificación de la edición material y cualquier nota de transcripción que acompañe el e-text.

## 3. Probe técnico creado

Se añadió `2/scripts/probe-litteraturbanken-swedish-cc0.mjs` y el workflow aislado `.github/workflows/area2-litteraturbanken-swedish-probe.yml`. El probe solicita únicamente dos vistas HTTPS del mismo dominio: una página de texto (página 1) y la ficha con procedencia/licencia (página 355 con `om-boken`).

El probe informa solamente estado HTTP, tipo/tamaño de respuesta, longitud de texto visible, título de página, clases HTML relevantes y banderas de metadatos (título, autora, CC0, edición 1918 y nota de cambios). No escribe el texto fuente, no persiste descargas, no genera hashes de contenido ni sube pasajes a logs.

Este primer probe no es un adaptador DATA-163 ni una adquisición. Su función es confirmar que el runner puede acceder de forma determinista a los endpoints e identificar el siguiente trabajo de extracción sin guardar manuscritos.

## 4. Condiciones antes de aprobar la fuente

1. Confirmar que ambas páginas responden por HTTPS en el runner y que la vista de página contiene contenido visible de la obra, no solo navegación.
2. Identificar de forma verificable el número total de páginas y el orden estable de recuperación; no asumir que el ordinal 355 implica automáticamente 355 páginas narrativas.
3. Determinar si existe un EPUB o archivo e-text de descarga oficial, verificando el enlace en la propia página o en un listado oficial. No construir ni adivinar nombres de archivos.
4. Resolver el significado de los tres pares de corrección que la ficha muestra al lado de la declaración de que no se hicieron cambios.
5. Si la fuente supera lo anterior, crear un adaptador específico que descargue el e-text CC0 en un workspace privado, conserve cabeceras/estructura según la fuente, calcule SHA-256, mida puntos de código/unidades y emita sólo resultados agregados.
6. Mantener `sv` como idioma base; no inferir variantes suecas regionales sin material y revisión propios.

## 5. Estado y prohibiciones

- **No adquirido:** no hay todavía texto sueco preparado, no existe recibo de adquisición ni auditoría DATA-163.
- **No se añade** a `verified-github-source-catalog.json`, porque la fuente no es un archivo de ese repositorio ni utiliza el adaptador de GitHub fijado.
- No se admite a DATA-30, entrenamiento, producto, runtime, gold, benchmark, publicación o redistribución.
- No se elevan `G-DATA-30` ni `G-EXTRACT-30`; COMPRENSIÓN-30 continúa bloqueado.

## 6. Referencias

- Litteraturbanken, ficha de *Bannlyst* y CC0 e-text: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/355/etext?om-boken=
- Litteraturbanken, presentación en inglés y descripción de sus e-texts: https://litteraturbanken.se/om/english.html
- Svenska Akademien, Selma Lagerlöf (1858–1940), fallecida el 16 de marzo de 1940: https://www.svenskaakademien.se/svenska-akademien/ledamotsregister/selma-lagerl%C3%B6f
- Lei 9.610/1998, art. 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

**Resultado del probe:** pendiente al crear esta ficha. Se actualizará aquí y en la bitácora con el resultado real del workflow, sin publicar texto fuente.

## Resultado del probe DATA-175

El runner devolvió HTTP 200 para los endpoints de página ensayados, pero el HTML visible correspondía al shell genérico de inicio de Litteraturbanken, no a la obra. La página de metadatos es visible en el índice de búsqueda pública y declara CC0, pero eso no entrega un archivo fuente al adaptador. Además, la ficha de *Bannlyst* lista tres pares de correcciones/lecturas editoriales que requieren explicación antes de preparar un corpus fiable. No se descargó ni guardó texto de *Bannlyst*, no se creó una entrada en los catálogos de adquisición y el idioma sueco no se contabiliza con esta candidata.

DATA-176 seleccionó una alternativa con enlace EPUB oficial explícito: *Jerusalem I. I Dalarne* (1901).
