# DATA-30 — ampliación de fuentes regionales (15-12-2026)

## Cobertura de descubrimiento, no de entrenamiento

La unión del catálogo multilingüe de 96 candidatos con tres fuentes regionales adicionales representa los **30/30 idiomas base** del registro DATA-30 y **38/97 tags exactos**. Quedan 59 tags regionales sin una fuente candidata en esta unión. Esta cifra describe descubrimiento de fuentes, no textos descargados, corpus aprobado ni muestras consumidas por el optimizador.

| Idioma | Fuente | Evidencia disponible | Estado |
|---|---|---|---|
| Indonesio (id) | Azab dan Sengsara, capítulo 1 | pageId 6930, revisionId 26589; Merari Siregar (1896–1941); primera edición 1920; transcripción CC BY-SA 4.0 | Aprobado para adquisición, todavía no descargado |
| Rumano (ro) | ELTeC-rom | 95 archivos en release formal v0.9.0; 5 archivos adicionales sólo en master; 5.617.353 palabras declaradas en los 95 formales | 100 candidatos metadata-only; 8 autores con fecha de muerte en metadatos y 92 sin ella; derechos brasileños pendientes |
| Danés (da) | Royal Danish Library — ADL | 156 obras, 78 autores, 1851–1945, TEI P5; LOAR marca el dataset Public Domain Mark 1.0 y ofrece un ZIP de 34,59 MB | Lead de dataset; falta manifiesto por archivo y revisión por obra; PDM 1.0 no es CC0; no se infiere da-DK |

## ELTeC-rom: discrepancia de versión conservada

El README de la colección documenta 95 novelas en v0.9.0. El árbol fijado del branch master contiene 100 XML y el TSV de metadatos tiene 100 filas. Se separaron los 95 archivos presentes en el commit del tag v0.9.0 de cinco archivos sólo presentes en master: ROM096, ROM097, ROM100, ROM098 y ROM099. Los cinco adicionales permanecen en hold; no se los presenta como parte del release formal.

La colección declara que todos los textos incluidos son de dominio público y que el marcado textual usa CC BY 4.0. El README no especifica jurisdicción para el dominio público. De las 95 obras del release, sólo 8 de los metadatos actuales incluyen fecha de fallecimiento del autor; 87 no. En la instantánea master de 100 registros, 92 no incluyen esa fecha. Por eso no se autorizó ninguna de estas obras para entrenamiento: se requiere verificar cada autor, edición y plazo brasileño y preservar la atribución CC BY 4.0 del marcado.

## Límites

- No se descargó texto de ELTeC-rom ni del dataset danés ADL.
- La obra indonesia está aprobada para adquisición, pero el texto tampoco se ha descargado.
- Ninguna de estas fuentes se añadió al inventario de escritos originales DATA-30 ni al feed del motor.
- 30/30 idiomas base en descubrimiento no significa 97/97 variantes cubiertas.

## Auditoría reproducible

Comando: npm --prefix 2 run audit:regional-literary-sources

El auditor verifica pins SHA-1, release/master split, derechos por capas, el registro 30/97 y el estado no descargado/no autorizado.
