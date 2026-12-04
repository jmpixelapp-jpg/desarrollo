# DATA-176 — fuente sueca CC0 de Litteraturbanken: *Jerusalem I. I Dalarne*

**Fecha:** 4 de diciembre de 2026  
**Idioma base objetivo:** `sv`  
**Estado:** candidata con URL EPUB oficial verificada; prueba binaria automatizada pendiente  
**Uso propuesto:** pruebas técnicas privadas DATA-163 exclusivamente

## 1. Identificación documental

- Obra: *Jerusalem. I. I Dalarne. Berättelse*.
- Autora: Selma Lagerlöf.
- Edición indicada por Litteraturbanken: Albert Bonniers förlag, Stockholm, 1901.
- Fuente: Litteraturbanken, e-text/EPUB, URN `urn:nbn:se:lb-lb53884-etext`.
- Página oficial de la obra: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemI/
- Página e-text/metadatos: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemI/sida/III/etext?om-boken
- Descarga EPUB, enlace visible en el botón oficial `Ladda ner epub (542 KB)`: https://litteraturbanken.se/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub
- URN estable: https://urn.kb.se/resolve?urn=urn:nbn:se:lb-lb53884-etext

Litteraturbanken identifica la edición de 1901, señala que el ejemplar base pertenece a la biblioteca de la Universidad de Gotemburgo y declara que la edición subyacente no tiene restricciones de copyright conocidas y que el e-book se ofrece bajo CC0. Pide citar Litteraturbanken al reutilizarlo. El catálogo general de la institución explica que los e-texts se basan en primeras ediciones impresas o ediciones académicas posteriores y se revisan cuidadosamente; la edición concreta y cualquier capa editorial aún deben confirmarse en el EPUB.

## 2. Derechos y jurisdicción preliminares

Svenska Akademien registra el fallecimiento de Selma Lagerlöf el 16 de marzo de 1940. El artículo 41 de la Lei brasileira 9.610/1998 establece setenta años contados desde el 1 de enero del año siguiente al fallecimiento. El cálculo de cribado del proyecto, para una autora fallecida en 1940, sitúa el fin del plazo patrimonial el 31 de diciembre de 2010 y la entrada en dominio público el 1 de enero de 2011 en Brasil. La página oficial de Litteraturbanken declara además CC0 para el e-book concreto.

Este registro es una revisión documental técnica y no un dictamen jurídico. Antes de admitir la muestra se deben inspeccionar los metadatos internos del EPUB, confirmar idioma/autor/edición/estructura y comprobar que no incorpora una introducción, aparato crítico o traducción con derechos diferentes.

## 3. Prueba técnica DATA-176

Se añadió `2/scripts/probe-litteraturbanken-jerusalem-epub.mjs` y el workflow aislado `.github/workflows/area2-litteraturbanken-jerusalem-epub-probe.yml`. El script obtiene el EPUB por su enlace oficial exacto, inspecciona el directorio ZIP, localiza el package document OPF, sigue el spine, cuenta documentos XHTML y calcula métricas de texto sin imprimir fragmentos ni escribir el archivo al disco.

El informe no incluye pasajes, digest SHA-256, rutas privadas ni contenido fuente. El hash se calcula en memoria para poder verificar la integridad del artefacto dentro del probe, pero no se publica. La descarga permanece en memoria durante la prueba.

## 4. Criterios de aprobación

1. HTTP correcto y descarga desde HTTPS del host oficial.
2. EPUB ZIP íntegro, con `mimetype`, OPF, manifest y spine válidos.
3. Metadatos coherentes con título/autora/idioma sueco (`sv`) y edición de 1901.
4. Texto visible extraído de los elementos spine; recuento útil suficiente y cero documentos ausentes.
5. Licencia CC0 confirmada en la ficha oficial específica del e-book y revisión de derechos de obra/edición/transcripción separadas.
6. Preparación en staging privado, hash SHA-256, métricas de unidades/grafemas/cobertura del observador DATA-30 y limpieza al finalizar.

## 5. Estado y límites

- La candidata no se considera adquirida hasta que el workflow confirme todos los criterios técnicos.
- Aun con el probe aprobado, no se incorpora automáticamente a `verified-github-source-catalog.json`: esa colección sólo representa fuentes GitHub con commits/manifiestos fijados. La fuente Litteraturbanken requiere un registro/adaptador externo propio.
- El tag acreditable será `sv`; no se inferirán variantes regionales.
- Uso privado de pruebas solamente: no DATA-30 de producción, entrenamiento, producto, runtime, gold, benchmark semántico, publicación o redistribución.
- No se cambian `G-DATA-30`, `G-EXTRACT-30` ni se desbloquea COMPRENSIÓN-30.

## 6. Referencias

- Litteraturbanken, ficha *Jerusalem I. I Dalarne* (1901), CC0 y URL EPUB: https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemI/
- EPUB oficial: https://litteraturbanken.se/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub
- Litteraturbanken, descripción de sus e-texts y e-books: https://litteraturbanken.se/om/english.html
- Svenska Akademien, biografía y fecha de fallecimiento (16 de marzo de 1940): https://www.svenskaakademien.se/svenska-akademien/ledamotsregister/selma-lagerl%C3%B6f
- Lei 9.610/1998, art. 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm

**Resultado de CI:** pendiente al crear la ficha. Se actualizará con el resultado medido y sin contenido fuente.
