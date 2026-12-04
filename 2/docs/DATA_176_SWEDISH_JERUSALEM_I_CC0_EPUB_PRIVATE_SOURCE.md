# DATA-176 — fuente sueca CC0 de Litteraturbanken: *Jerusalem I. I Dalarne*

**Fecha:** 4 de diciembre de 2026  
**Idioma base objetivo:** `sv`  
**Estado:** adquisición privada confirmada por CI DATA-163; auditoría aprobada; sin admisión a DATA-30  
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

## 7. Resultado de adquisición privada y auditoría (DATA-176, 4 de diciembre de 2026)

Workflow DATA-176 **success**: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511. Build Área 2 y pruebas del auditor DATA-163: success; descarga oficial del EPUB, extracción y preparación, manifiesto, auditoría y limpieza del workspace privado: success.

| Métrica | Resultado medido |
|---|---:|
| Tamaño del EPUB descargado | 537.412 bytes |
| Documentos XHTML del spine | 20 |
| Texto preparado UTF-8 | 428.103 bytes |
| Puntos de código observados | 404.527 |
| Documento del corpus de prueba | 1 completo / 0 parciales |
| Auditoría DATA-163 | `passed` |
| SHA-256 del EPUB y TXT | calculados y verificados en staging |
| Advertencias de observación | 52 |
| Omitidos | 0 |
| Estado de cobertura del informe | `incomplete` (una muestra / un idioma) |

El preparador sigue el orden del EPUB spine, conserva los límites de párrafo y los saltos semánticos, y convierte las 20 partes de lectura en un único TXT UTF-8 para la auditoría por documento. El texto, manifiesto y hashes sólo existieron en el workspace efímero; la limpieza del directorio terminó success. No se publicó el EPUB, su SHA-256, el texto ni rutas temporales.

Las 52 advertencias se distribuyen en 2 límites de heurística de dirección, 2 límites de perfil de idioma, 2 límites punto/unidad frente a palabra, 2 límites de observación de escritura y 44 advertencias agrupadas de otras capas. No hay omisiones y el auditor no declaró documentos parciales. Estas señales necesitan revisión; `passed` indica que adquisición, integridad y contrato del auditor se cumplieron, no que el sueco esté aprobado semánticamente ni revisado por hablante nativo.

El tag contabilizado es `sv`. El reporte mantiene `coverageStatus=incomplete`; una obra no representa todos los géneros, registros ni variantes regionales suecas. La muestra queda limitada a pruebas privadas y no se admite a DATA-30 ni a gold.

## 7. Resultado de adquisición privada y auditoría (DATA-176, 4 de diciembre de 2026)

Workflow DATA-176 **success**: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511. Build de Área 2, suite de auditoría/guardas (10/10), descarga del EPUB oficial, preparación, manifiesto, auditoría, publicación agregada y limpieza del workspace: success.

| Métrica | Resultado medido |
|---|---:|
| EPUB original | 537.412 bytes |
| Documentos XHTML del spine | 20 |
| TXT preparado | 428.103 bytes |
| Puntos de código observados | 404.527 |
| Documento de corpus | 1 completo / 0 parciales |
| Auditoría DATA-163 | `passed` |
| SHA-256 EPUB/TXT | calculados y verificados en staging |
| Advertencias | 52 |
| Omitidos | 0 |
| Cobertura del informe | `incomplete` (muestra aislada) |

La extracción sigue el orden del spine, conserva límites de párrafo y prepara un único TXT UTF-8. La auditoría dividió el texto en dos chunks en límites de grafema, sin omisiones. El TXT, el manifiesto y los hashes existieron sólo en el staging temporal; la limpieza terminó success. El informe público no contiene pasajes, hashes ni paths privados.

Las 52 advertencias son: 2 límites heurísticos de dirección, 2 límites de perfil lingüístico, 2 límites punto/unidad frente a palabra, 2 límites de observación de escritura y 44 advertencias de otras capas. No son fallos de adquisición, pero requieren revisión. No se certifica revisión nativa ni calidad semántica gold.

El tag acreditado es únicamente `sv`. No se infieren variantes regionales; la muestra no se añade a DATA-30 de producción, entrenamiento, producto ni runtime.
