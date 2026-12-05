# DATA-201 — revisión de candidato de corpus indonesio

**Fecha:** 5 de diciembre de 2026.
**Estado:** candidato investigado; adquisición bloqueada hasta localizar la edición original o una transcripción con licencia y procedencia inequívocas.

## Candidato

- Obra: *Azab dan Sengsara*.
- Autor: Merari Siregar (13 de julio de 1896 – 23 de abril de 1941).
- Primera publicación documentada: Balai Poestaka, 1920; también se catalogó una edición de Weltevreden de 1921, de 125 páginas.
- Idioma del objetivo DATA-30: base `id`, con variantes registradas `id` e `id-ID`. Algunos catálogos bibliográficos pueden expresar el nombre con el código de tres letras `ind`; para la adquisición del proyecto debe usarse el identificador exacto `id` del registro 30/97.
- El texto original podría haber superado los plazos ordinarios de vida más 70 años en Indonesia y Brasil. Esto NO autoriza automáticamente cualquier reimpresión, aparato editorial, ilustración, modernización o transcripción.

## Evidencia

1. Badan Bahasa registra la publicación Balai Pustaka de 1920: https://dapobas.kemendikdasmen.go.id/home?id=1181&show=isidata.
2. El catálogo de la Biblioteca de Jakarta registra una edición Balai Pustaka de 1921, 125 páginas: https://kios-perpustakaan.jakarta.go.id/catalogue/detail/336952.
3. Open Library identifica el registro Harvard/OCLC 23777084 para la edición de 1921, 125 páginas. El registro MARC confirma Weltevreden, Balai Poestaka, 1921 y la colección Great Collections Microfilming Project, pero no entrega el archivo de imagen: https://openlibrary.org/books/OL47908193M/Azab_dan_sengsara y https://openlibrary.org/show-records/harvard_bibliographic_metadata/ab.bib.11.20150123.full.mrc:33365080:570.
4. Wikisource identifica el fallecimiento de Merari Siregar el 23-04-1941 y cataloga la primera edición de 1920: https://id.wikisource.org/wiki/Pengarang:Merari_Siregar. Una biografía independiente coincide en la fecha: https://tokoh.id/tokoh/ensiklopedi/merari-siregar/.
5. La versión Wikisource/Commons Azab dan Sengsara (2011) es la trigésima impresión de una edición preparada por el equipo editorial de Balai Pustaka; su propia página señala que los derechos de reproducción están protegidos y condiciona la reproducción a autorización. No se usará para entrenamiento: https://id.wikisource.org/wiki/Azab_dan_Sengsara_(2011).
6. La Ley indonesia 28/2014, artículo 58(1), establece vida del autor más 70 años, contados desde el 1 de enero siguiente al fallecimiento. Fuente WIPO Lex: https://www.wipo.int/wipolex/en/legislation/details/15600; texto oficial: https://peraturan.bpk.go.id/Details/38690/uu-no-28-tahun-2014.
7. Para el alcance brasileño, Lei 9.610/1998 art. 41: https://www.planalto.gov.br/ccivil_03/leis/l9610.htm.

## Cribado de plazo (no es dictamen legal)

La Ley indonesia 28/2014 art. 58(1) aplica vida del autor más 70 años, contados desde el 1 de enero del año siguiente al fallecimiento. Con el fallecimiento en 1941, el plazo ordinario terminó el 31-12-2011 y el umbral de dominio público del texto original empieza el 01-01-2012. El plazo general brasileño también es vida más 70 años. Es un cribado inicial, no un dictamen: se deben revisar por separado los derechos de cualquier reimpresión, aparato editorial, ilustración, digitalización y transcripción.

## Decisión DATA-30

**No descargar, preparar ni entrenar desde la reimpresión 2011 ni desde la transcripción que reproduce su contenido editorial.** No se encontró un scan accesible y reutilizable de la edición original 1920/1921 ni una transcripción independiente con licencia suficiente.

El candidato queda en cola de investigación, no en allowlist ni en DATA-197. No cuenta como Indonesian adquirido, entrenado ni como cobertura DATA-30.

## Condiciones para reabrir

- Obtener un scan completo de la edición original Balai Poestaka 1920/1921 o una transcripción que reproduzca únicamente el texto original y tenga derechos claramente documentados.
- Confirmar portada, colofón, paginación, editor, fecha y correspondencia bibliográfica.
- Revisar por separado derechos del scan, transcripción, tipografía/edición, prólogos, notas, ilustraciones y modernización.
- Obtener licencia abierta explícita de la fuente digital/transcripción o evidencia verificable de reutilización.
- Fijar source URL, versión/commit, bytes y SHA-256, y validar el idioma Indonesian (ind).
- Solo después crear adaptador de adquisición y ejecutar los diagnósticos DATA-30. Usar el código base del registro `id` y no confundir Indonesian (`id`/bibliográfico `ind`) con Malay (`ms`).

## Próximas búsquedas

- Consultar la colección de microfilm John M. Echols / Cornell y la posibilidad de obtener un derivado digital.
- Consultar Perpusnas, Balai Pustaka y repositorios universitarios para el ejemplar 1920/1921.
- Buscar un segundo candidato Indonesian de autor fallecido antes de 1956 con una edición digital y licencia verificables.

## Candidato indonesio adicional

DATA-202 documenta *Kan Po (Berita Pemerintah)*, un boletín oficial del Gunseikanbu de 1942–1945 cuya copia digital de 640 páginas aparece como dominio público en Wikimedia Commons. La ficha bibliográfica confirma que la copia consultada es una reimpresión de Ryukei Shyosha de 1989; por esa razón no se usa aún. Debe revisarse si las páginas son facsímiles mecánicos sin añadidos editoriales protegidos y completarse la verificación de idioma/estructura antes de permitir adquisición. Véase [DATA-202](DATA_202_KAN_PO_INDONESIAN_GOVERNMENT_GAZETTE_SOURCE_REVIEW.md).
