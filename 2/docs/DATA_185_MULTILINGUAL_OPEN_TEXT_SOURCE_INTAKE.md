# DATA-185 — Fuente Multilingual Open Text (MOT), release v1.11

**Fecha de revisión:** 6 de diciembre de 2026. **Release fijado:** v1.11, release ID 217453338, publicado el 8 de mayo de 2025. **Repositorio:** https://github.com/bltlab/mot.

La publicación de LREC 2022 describe más de 2.8 millones de artículos y un millón de snippets en 44 idiomas, con material fuente VOA de dominio público y la colección distribuida bajo CC BY 4.0. El README del repositorio para la versión actual lista 43 idiomas. Para el uso de DATA-30 se conservará CC BY 4.0 y atribución por registro como criterio conservador. La licencia MIT del repositorio cubre el software, no sustituye la licencia de los datos.

## Solapamiento confirmado con DATA-30

El release v1.11 publica archivos .tgz por sitio. Los assets seleccionados corresponden a 16 idiomas base del catálogo DATA-30; no demuestran cobertura de variantes regionales.

| ISO-639-3 | Base DATA-30 | Asset | Bytes |
|---|---|---|---:|
| ben | bn | ben_voabangla.tgz | 106095407 |
| cmn | zh | cmn_voachinese.tgz | 757528067 |
| ell | el | ell_gr_voanews.tgz | 43205160 |
| eng | en | eng_voanews.tgz | 916062539 |
| fas | fa | fas_ir_voanews.tgz | 384135156 |
| fra | fr | fra_voaafrique.tgz | 118514957 |
| ind | id | ind_voaindonesia.tgz | 287744924 |
| kor | ko | kor_voakorea.tgz | 343095260 |
| por | pt | por_voaportugues.tgz | 90729276 |
| rus | ru | rus_golosameriki.tgz | 444157097 |
| spa | es | spa_voanoticias.tgz | 158451847 |
| tha | th | tha_voathai.tgz | 60610755 |
| tur | tr | tur_voaturkce.tgz | 264239626 |
| ukr | uk | ukr_ukrainian_voanews.tgz | 126059076 |
| urd | ur | urd_urduvoa.tgz | 267439194 |
| vie | vi | vie_voatiengviet.tgz | 356287673 |

**Total comprimido:** 4,724,356,014 bytes (aprox. 4.40 GiB), antes de descompresión. Debe descargarse en lotes por idioma y con límites configurables.

## Requisitos del importador

1. Fijar release ID/tag y allowlist exacta de assets; verificar que el API de GitHub devuelve los nombres y tamaños esperados.
2. Descargar en streaming solo desde GitHub Releases, validar host final, tamaño y SHA-256 local.
3. Leer tar.gz sin extraer rutas al filesystem; rechazar traversal, rutas absolutas, symlinks, hardlinks y tipos no regulares.
4. Leer JSON UTF-8; extraer párrafos y conservar título, autor, URL, fecha y procedencia cuando estén presentes.
5. Filtrar texto vacío/corto, posibles datos personales, duplicados y metadatos ausentes; registrar motivos de rechazo.
6. Asignar únicamente el idioma base explícito por prefijo ISO-639-3. Nunca inferir tags regionales.
7. Conservar CC BY 4.0 y atribución; no contar estos documentos como corpus original propio.
8. Escribir solo bajo 2/.private-training-corpus/; nunca subir texto fuente, tarballs o identificadores privados a Git/CI.

## Estado

- Fuente, publicación, licencia de colección, release y assets: revisados.
- Inventario de assets para 16 idiomas base: confirmado.
- Importador y extracción JSON/tar.gz: pendientes de implementación y pruebas.
- Descargas y entrenamiento MOT: no ejecutados; no sumar a cobertura.
