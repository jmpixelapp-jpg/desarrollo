# DATA-30 — adquisición de literatura clásica multilingüe CC0

Fecha: 2026-12-06 (hora São Paulo)  
Repositorio de origen: [tideswellgroup/multilingual-classics-markdown](https://github.com/tideswellgroup/multilingual-classics-markdown)  
Revisión fijada: `9b46e42725b2a7409d057eed93498682a3801099`  
Flujo: `.github/workflows/data30-acquire-multilingual-classics-cc0.yml`

## Auditoría de elegibilidad

El manifiesto fijado declara 144 obras en 66 localidades. El repositorio dedica su colección textual bajo CC0-1.0 y declara cada obra como Public Domain in the United States. Su archivo `LICENSE-CONTENT.md` delimita la dedicación CC0 a la selección/markdown/metadatos y explica que no puede renunciar a derechos de terceros que no posea. Los dos casos editoriales especiales conocidos (`sw` y `bo`, que requieren atribución CC-BY) no pertenecen a tags DATA-30 y no se seleccionan.

La selección aplica simultáneamente:
- La localidad BCP-47 del libro debe coincidir literalmente con uno de los 97 tags del registro DATA-30. No se convierte una localidad regional en el idioma base ni se infiere una variante.
- La licencia individual debe ser exactamente `Public domain in the United States`.
- Se excluyen los libros con `text_quality`, `sacred_text` o flags de calidad activos en `QUALITY.md`. Se permiten entradas resueltas; por ejemplo la nota ortográfica histórica de Goethe está marcada como resuelta.
- Se validan título, autor, idioma, año, origen, URL y licencia del frontmatter contra el manifiesto.
- Se fija el SHA del commit upstream, comprueba el tamaño exacto por fichero, valida UTF-8, calcula SHA-256 por libro y rechaza duplicados binarios.
- Se conserva selección/extracto, notas de origen, edición y URL en la procedencia.

## Resultado de la preselección estática

Antes de descargar, el cruce del manifiesto con el registro de 97 tags dio:
- 96 obras con localidad exactamente incluida en el catálogo y licencia PD-US declarada.
- 4 obras excluidas por calidad/procedencia: Tomóchic (ruido OCR señalado), El Zarco (base editorial sin scan), Les Anciens Canadiens (marcadores de notas defectuosos) y Лісова пісня (transcripción sin edición base/scan).
- **92 obras preseleccionadas**, en **35 tags exactos** y **27 idiomas base**, con aproximadamente **2.436.333 palabras** según el contador upstream.
- Los idiomas base sin obras en esta selección son danés (`da`), indonesio (`id`) y rumano (`ro`). Esta fuente no cubre los 97 tags completos.
- Algunos ficheros japoneses y chinos son muy breves; se adquieren como fuentes documentales, pero la salida les marca `metadata-only-too-short-for-current-training` cuando no alcanzan 2.000 palabras.

## Estado de entrenamiento

Este flujo solo descarga y audita texto. **No crea splits train/dev/test, no adjudica objetivos sintácticos/semánticos, no introduce ejemplos sintéticos y no arranca entrenamiento.** Después de la adquisición deberán diseñarse splits por libro completo, revisar ejemplos y decidir la admisibilidad por tarea. Una obra única para una localidad no se dividirá al azar en fragmentos para fingir un conjunto de evaluación independiente.

## Próximo paso

Verificar CI, el número y hashes de los libros descargados y el manifiesto del artefacto. Solo entonces registrar la adquisición como efectiva. Las fuentes seguirán identificadas por su localidad exacta original y nunca como validación de fluidez regional o comprensión.

## Adquisición efectiva

El workflow [47725952580](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47725952580) terminó con éxito y publicó el artefacto **16018479183** (`data30-multilingual-classics-cc0-47725952580`), 6.287.452 bytes ZIP, SHA-256 `ac377bcf54e6fe049afa66ee60eca267eeca998b3da570fd65777d18229a0a0f`.

**Resultado confirmado:** 92 libros; 2.436.333 palabras reportadas por el manifiesto de la fuente; 17.745.289 bytes originales; 35 locales/tag values exactos; 27 idiomas base. Tags: `ar, bn, cs, de-AT, de-DE, el, en-AU, en-CA, en-GB, en-US, es-ES, es-MX, fa, fr-CA, fr-FR, he, hi, it, ja, ko, nl, no, pl, pt-BR, pt-PT, ru, sv, ta, th, tr, uk, ur, vi, zh-Hans, zh-Hant`. Idiomas base aún ausentes: `da, id, ro`.

El importador fijó el commit upstream `9b46e42725b2a7409d057eed93498682a3801099`, seleccionó solo tags del catálogo DATA-30 con coincidencia literal, licencia por libro Public Domain in the United States, CC0 para la contribución de la colección, y exclusión de los cuatro casos con flags activos de calidad/procedencia. Verificó frontmatter, tamaño por libro, UTF-8, SHA-256 y duplicados.

El estado del artefacto permanece `ACQUIRED_PRIVATE_STAGING_NOT_YET_TRAINING_ELIGIBLE`: no se generaron splits ni se iniciaron tareas o entrenamiento. Obras con menos de 2.000 palabras quedan como metadata-only; japonés (710 palabras en total) y zh-Hant (669) no son cobertura útil de entrenamiento.
